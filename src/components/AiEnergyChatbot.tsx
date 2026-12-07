import { Fragment, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, ArrowUp, Bot, RotateCcw, Sparkles, User } from "lucide-react";
import type {
  ApplianceBreakdown,
  BillCalculationResult,
  ChatMessage,
  CurrencyCode,
  TariffConfig,
  TariffMode,
} from "../types/energy";

interface AiEnergyChatbotProps {
  currency: CurrencyCode;
  currencySymbol: string;
  tariffMode: TariffMode;
  tariffConfig: TariffConfig;
  budgetTarget: number;
  liveKw: number;
  result: BillCalculationResult;
  compact?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Why is my projected electricity bill this high?",
  "Which 2 appliances should I adjust first to cut 15%?",
  "How much do I save shifting heavy loads to Off-Peak?",
  "Analyze my standby phantom load and daily kWh cost",
];

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const content = isBullet ? trimmed.slice(2) : line;

    // Parse **bold** segments safely in React without HTML injection
    const parts = content.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={pIdx} className="font-semibold text-slate-900 dark:text-slate-50">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <Fragment key={pIdx}>{part}</Fragment>;
    });

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-2 pl-1 my-1">
          <span className="text-emerald-600 dark:text-emerald-400 mt-1 text-[10px]">•</span>
          <span>{renderedParts}</span>
        </div>
      );
    }

    if (!trimmed) {
      return <div key={lineIdx} className="h-2" />;
    }

    return (
      <p key={lineIdx} className="leading-relaxed my-0.5">
        {renderedParts}
      </p>
    );
  });
}

export function AiEnergyChatbot({
  currency,
  currencySymbol,
  tariffMode,
  tariffConfig,
  budgetTarget,
  liveKw,
  result,
  compact = false,
}: AiEnergyChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: `Hello! I'm connected to your live calculator (${result.monthlyKwh.toFixed(0)} kWh/mo · ${currencySymbol}${result.monthlyTotal.toFixed(2)}). Ask me how to trim peak charges, compare tariff rates, or optimize specific appliances.`,
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  function buildTelemetryContext() {
    const activeAppliances = result.applianceBreakdown
      .filter((a: ApplianceBreakdown) => a.active)
      .map((a: ApplianceBreakdown) => ({
        name: a.name,
        category: a.category,
        watts: a.watts,
        quantity: a.quantity,
        hoursPerDay: a.hoursPerDay,
        schedule: a.isAlwaysOn ? "24/7 duty cycle" : `${String(a.startHour).padStart(2, "0")}:00`,
        monthlyKwh: Number(a.monthlyKwh.toFixed(1)),
        monthlyCost: Number(a.monthlyCost.toFixed(2)),
        primaryPeriod: a.primaryPeriod,
      }));

    return {
      currency,
      currencySymbol,
      tariffMode,
      tariffConfig,
      liveKw,
      dailyKwh: result.dailyKwh,
      dailyCost: result.dailyCost,
      monthlyKwh: result.monthlyKwh,
      monthlyTotal: result.monthlyTotal,
      budgetTarget,
      onPeakPct: result.touSplit.onPeakPct,
      midPeakPct: result.touSplit.midPeakPct,
      offPeakPct: result.touSplit.offPeakPct,
      topAppliances: activeAppliances.slice(0, 4),
      activeAppliances,
    };
  }

  async function sendMessage(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: Date.now(),
    };
    const modelPlaceholderId = `model-${Date.now()}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: modelPlaceholderId, role: "model", text: "", timestamp: Date.now() },
    ]);
    setInput("");
    setIsStreaming(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, text: m.text })),
          context: buildTelemetryContext(),
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          const payload = JSON.parse(payloadStr) as {
            text?: string;
            done?: boolean;
            error?: string;
          };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelPlaceholderId ? { ...m, text: m.text + payload.text } : m
              )
            );
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to reach AI advisor.";
      setError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== modelPlaceholderId || m.text.length > 0));
    } finally {
      setIsStreaming(false);
    }
  }

  function handleResetChat() {
    setError(null);
    setMessages([
      {
        id: "welcome",
        role: "model",
        text: `Chat cleared. Ready with your updated telemetry (${result.monthlyKwh.toFixed(0)} kWh/mo · ${currencySymbol}${result.monthlyTotal.toFixed(2)}). What would you like to optimize?`,
        timestamp: Date.now(),
      },
    ]);
  }

  return (
    <div className={`flex flex-col ${compact ? "h-full" : "h-[540px]"}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-600/10 dark:bg-emerald-500/15 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              WattLedger Energy Advisor
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
              Synced: {liveKw.toFixed(2)} kW live · {currencySymbol}
              {result.monthlyTotal.toFixed(0)}/mo
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleResetChat}
          title="New conversation"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Messages Viewport */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto py-4 space-y-4 pr-1"
      >
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex items-start gap-2.5 ${
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                msg.role === "user"
                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                  : "bg-emerald-600/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {msg.role === "user" ? (
                <User className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
            </div>

            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] ${
                msg.role === "user"
                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                  : "bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              {msg.text ? (
                renderFormattedText(msg.text)
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  Analyzing consumption telemetry...
                </span>
              )}
            </div>
          </motion.div>
        ))}

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Prompt Starters */}
      <div className="flex flex-wrap gap-1.5 pb-3 pt-2 border-t border-slate-100 dark:border-slate-800/70">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isStreaming}
            onClick={() => sendMessage(prompt)}
            className="text-left px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your bill, peak rates, or appliance savings..."
          className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
