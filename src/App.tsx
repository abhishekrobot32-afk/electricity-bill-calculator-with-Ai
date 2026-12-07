import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Download, MessageSquare, Moon, Sparkles, Sun, X } from "lucide-react";
import type {
  AiAuditResult,
  ApplianceItem,
  CurrencyCode,
  TariffConfig,
  TariffMode,
} from "./types/energy";
import {
  calculateBill,
  CURRENCY_PRESETS,
  HOUSEHOLD_PRESETS,
} from "./utils/calculator";
import { AnimatedNumber } from "./components/AnimatedNumber";
import { LiveMeterGauge } from "./components/LiveMeterGauge";
import { HourlyLoadChart } from "./components/HourlyLoadChart";
import { EnergyFlowVisualizer } from "./components/EnergyFlowVisualizer";
import { TariffAndBudgetPanel } from "./components/TariffAndBudgetPanel";
import { ApplianceCalculator } from "./components/ApplianceCalculator";
import { AiAuditPanel } from "./components/AiAuditPanel";
import { AiEnergyChatbot } from "./components/AiEnergyChatbot";
import { InteractiveGridBackground } from "./components/InteractiveGridBackground";

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [tariffMode, setTariffMode] = useState<TariffMode>("tiered");
  const [tariffConfig, setTariffConfig] = useState<TariffConfig>(
    CURRENCY_PRESETS.INR.defaultTariff
  );
  const [budgetTarget, setBudgetTarget] = useState<number>(CURRENCY_PRESETS.INR.defaultBudget);
  const [appliances, setAppliances] = useState<ApplianceItem[]>(
    HOUSEHOLD_PRESETS[0].appliances
  );

  // Real-time telemetry clock & waveform simulation
  const [simulatedHour, setSimulatedHour] = useState<number>(() => new Date().getHours());
  const [isPlaying24h, setIsPlaying24h] = useState<boolean>(false);
  const [jitterTick, setJitterTick] = useState<number>(0);
  const [waveformSamples, setWaveformSamples] = useState<number[]>(() =>
    Array.from({ length: 28 }, () => 1.8)
  );

  // AI Audit state
  const [audit, setAudit] = useState<AiAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Quick slide-over AI Chat drawer
  const [chatDrawerOpen, setChatDrawerOpen] = useState<boolean>(false);

  const currencySymbol = CURRENCY_PRESETS[currency].symbol;
  const numberLocale = currency === "INR" ? "en-IN" : undefined;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  // Core bill calculation
  const result = useMemo(
    () => calculateBill(appliances, tariffMode, tariffConfig),
    [appliances, tariffMode, tariffConfig]
  );

  // Live instantaneous wattage for the selected/simulated hour + realistic duty-cycle micro-variation
  const baseHourKw = result.hourlyProfile[((simulatedHour % 24) + 24) % 24]?.kw ?? 0;
  const liveKw = useMemo(() => {
    if (baseHourKw <= 0.01) return 0;
    const wave =
      Math.sin(jitterTick * 0.7) * 0.035 + Math.cos(jitterTick * 1.3) * 0.02;
    return Math.max(0.02, baseHourKw * (1 + wave));
  }, [baseHourKw, jitterTick]);

  // 1-second live telemetry tick & optional 24h playback
  useEffect(() => {
    const interval = window.setInterval(() => {
      setJitterTick((t) => t + 1);
      if (isPlaying24h) {
        setSimulatedHour((h) => (h + 1) % 24);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying24h]);

  // Push liveKw into oscilloscope buffer
  useEffect(() => {
    setWaveformSamples((prev) => [...prev.slice(-27), liveKw]);
  }, [liveKw]);

  function handleCurrencyChange(nextCurrency: CurrencyCode) {
    const preset = CURRENCY_PRESETS[nextCurrency];
    setCurrency(nextCurrency);
    setTariffConfig(preset.defaultTariff);
    setBudgetTarget(preset.defaultBudget);
    setAudit(null);
  }

  function handleToggleAppliance(id: string) {
    setAppliances((prev) =>
      prev.map((item) => (item.id === id ? { ...item, active: !item.active } : item))
    );
  }

  function handleUpdateAppliance(id: string, patch: Partial<ApplianceItem>) {
    setAppliances((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleAddAppliance(item: ApplianceItem) {
    setAppliances((prev) => [item, ...prev]);
  }

  function handleRemoveAppliance(id: string) {
    setAppliances((prev) => prev.filter((item) => item.id !== id));
  }

  function handleApplyPreset(items: ApplianceItem[], recommendedBudget?: number) {
    setAppliances(items);
    if (typeof recommendedBudget === "number" && recommendedBudget > 0) {
      setBudgetTarget(Math.round(recommendedBudget));
    }
    setAudit(null);
  }

  function handleOptimizeTouSchedule() {
    setAppliances((prev) =>
      prev.map((item) => {
        if (
          !item.isAlwaysOn &&
          (item.category === "EV & Garage" || item.category === "Laundry")
        ) {
          return { ...item, startHour: 23 };
        }
        return item;
      })
    );
  }

  const runAiAudit = useCallback(async () => {
    setIsAuditing(true);
    setAuditError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency,
          currencySymbol,
          tariffMode,
          tariffConfig,
          budgetTarget,
          appliances: result.applianceBreakdown,
          metrics: {
            monthlyKwh: result.monthlyKwh,
            monthlyEnergyCost: result.monthlyEnergyCost,
            monthlyFixedCost: result.monthlyFixedCost,
            monthlyTax: result.monthlyTax,
            monthlyTotal: result.monthlyTotal,
            monthlyCo2Kg: result.monthlyCo2Kg,
            touSplit: result.touSplit,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete AI energy audit.");
      }
      setAudit(data as AiAuditResult);
      document.getElementById("advisor")?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : "Failed to run AI energy audit.");
    } finally {
      setIsAuditing(false);
    }
  }, [currency, currencySymbol, tariffMode, tariffConfig, budgetTarget, result]);

  function handleExportCsv() {
    const rows = [
      ["WattLedger Electricity Bill Summary"],
      ["Currency", currency],
      ["Tariff Mode", tariffMode.toUpperCase()],
      ["Monthly kWh", result.monthlyKwh.toFixed(2)],
      ["Energy Charge", result.monthlyEnergyCost.toFixed(2)],
      ["Fixed Fee", result.monthlyFixedCost.toFixed(2)],
      ["Taxes", result.monthlyTax.toFixed(2)],
      ["Total Monthly Bill", result.monthlyTotal.toFixed(2)],
      ["Annual Estimate", result.annualTotal.toFixed(2)],
      ["CO2 Footprint (kg/mo)", result.monthlyCo2Kg.toFixed(1)],
      [],
      ["Appliance", "Category", "Active", "Watts", "Qty", "Hours/Day", "Start Hour", "Monthly kWh", `Monthly Cost (${currencySymbol})`],
      ...result.applianceBreakdown.map((a) => [
        `"${a.name.replace(/"/g, '""')}"`,
        a.category,
        a.active ? "Yes" : "No",
        String(a.watts),
        String(a.quantity),
        String(a.hoursPerDay),
        a.isAlwaysOn ? "24/7" : `${String(a.startHour).padStart(2, "0")}:00`,
        a.monthlyKwh.toFixed(2),
        a.monthlyCost.toFixed(2),
      ]),
    ];

    const csvContent = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `wattledger-bill-${currency.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const currentHourPoint =
    result.hourlyProfile[((simulatedHour % 24) + 24) % 24] ?? result.hourlyProfile[0];

  const isOnPeakNow =
    tariffMode === "tou" && currentHourPoint?.period === "on_peak";

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#F7F9FB] dark:bg-[#070B12] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <InteractiveGridBackground
          liveKw={liveKw}
          darkMode={darkMode}
          isOnPeak={isOnPeakNow}
        />

        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-30 bg-[#FFFFFF]/90 dark:bg-[#070B12]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <a
              href="#overview"
              className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
            >
              WattLedger
            </a>

            {/* Zone 2: 4 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a
                href="#overview"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Overview
              </a>
              <a
                href="#tariffs"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Tariffs
              </a>
              <a
                href="#appliances"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Appliances
              </a>
              <a
                href="#advisor"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                AI Advisor
              </a>
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={runAiAudit}
                disabled={isAuditing}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAuditing ? "Auditing..." : "Run AI Audit"}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Hero Title + Workspace Toolbar */}
          <motion.section
            id="overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
                  Electricity Bill Calculator & Live Load Analyzer
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
                  Model real-time appliance draw, simulate slab or Time-of-Use tariff shifts, and chat with an AI energy advisor calibrated to your usage.
                </p>
              </div>

              {/* Workspace Toolbar */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2A] text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="text-slate-400">Region</span>
                  <select
                    value={currency}
                    onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                    aria-label="Select currency and regional rates"
                    className="bg-transparent font-mono font-semibold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
                  >
                    {Object.values(CURRENCY_PRESETS).map((preset) => (
                      <option
                        key={preset.code}
                        value={preset.code}
                        className="bg-white dark:bg-slate-900"
                      >
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2A] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => setChatDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2A] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Ask AI Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2A] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 4-Column Full-Width KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
              <div className="p-5 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Projected Monthly Bill
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
                  <AnimatedNumber
                    value={result.monthlyTotal}
                    decimals={2}
                    prefix={currencySymbol}
                    locale={numberLocale}
                  />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {currencySymbol}
                  {result.dailyCost.toLocaleString(numberLocale, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  /day · {currencySymbol}
                  {result.effectiveRatePerKwh.toFixed(2)}/kWh avg
                </span>
              </div>

              <div className="p-5 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Monthly Consumption
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
                  <AnimatedNumber
                    value={result.monthlyKwh}
                    decimals={0}
                    suffix=" kWh"
                    locale={numberLocale}
                  />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {result.dailyKwh.toFixed(1)} kWh/day · {result.annualKwh.toFixed(0)} kWh/yr
                </span>
              </div>

              <div className="p-5 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Live Instantaneous Draw
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-emerald-700 dark:text-emerald-400">
                  <AnimatedNumber value={liveKw} decimals={2} suffix=" kW" />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Peak {result.peakKw.toFixed(2)} kW at {String(result.peakHour).padStart(2, "0")}:00
                </span>
              </div>

              <div className="p-5 flex flex-col justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Monthly Carbon Footprint
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
                  <AnimatedNumber
                    value={result.monthlyCo2Kg}
                    decimals={0}
                    suffix=" kg"
                    locale={numberLocale}
                  />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  CO2e · {tariffConfig.gridCo2KgPerKwh} kg/kWh grid factor
                </span>
              </div>
            </div>

            {/* 2-Column Real-Time Telemetry Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-4 bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6"
              >
                <LiveMeterGauge
                  liveKw={liveKw}
                  peakKw={result.peakKw}
                  waveformSamples={waveformSamples}
                  simulatedHour={simulatedHour}
                  isPlaying24h={isPlaying24h}
                  onTogglePlay24h={() => setIsPlaying24h((p) => !p)}
                  onChangeHour={(h) => {
                    setIsPlaying24h(false);
                    setSimulatedHour(h);
                  }}
                  onResetLiveClock={() => {
                    setIsPlaying24h(false);
                    setSimulatedHour(new Date().getHours());
                  }}
                  hourlyProfile={result.hourlyProfile}
                  tariffMode={tariffMode}
                  tariffConfig={tariffConfig}
                  currency={currency}
                  currencySymbol={currencySymbol}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-8 bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6"
              >
                <HourlyLoadChart
                  hourlyProfile={result.hourlyProfile}
                  simulatedHour={simulatedHour}
                  tariffMode={tariffMode}
                  currencySymbol={currencySymbol}
                  onSelectHour={(h) => {
                    setIsPlaying24h(false);
                    setSimulatedHour(h);
                  }}
                />
              </motion.div>
            </div>

            {/* Animated Circuit Energy Flow */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6"
            >
              <EnergyFlowVisualizer
                currentHourPoint={currentHourPoint}
                liveKw={liveKw}
                tariffMode={tariffMode}
              />
            </motion.div>
          </motion.section>

          {/* Tariff & Itemized Bill Projection */}
          <section
            id="tariffs"
            className="bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6"
          >
            <TariffAndBudgetPanel
              tariffMode={tariffMode}
              onChangeTariffMode={setTariffMode}
              tariffConfig={tariffConfig}
              onUpdateTariffConfig={setTariffConfig}
              budgetTarget={budgetTarget}
              onChangeBudgetTarget={setBudgetTarget}
              currencySymbol={currencySymbol}
              result={result}
              onOptimizeTouSchedule={handleOptimizeTouSchedule}
            />
          </section>

          {/* Appliance Load Inventory & AI Home Auto-Configurator */}
          <section
            id="appliances"
            className="bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6"
          >
            <ApplianceCalculator
              appliances={appliances}
              breakdown={result.applianceBreakdown}
              currency={currency}
              currencySymbol={currencySymbol}
              onToggleAppliance={handleToggleAppliance}
              onUpdateAppliance={handleUpdateAppliance}
              onAddAppliance={handleAddAppliance}
              onRemoveAppliance={handleRemoveAppliance}
              onApplyPreset={handleApplyPreset}
            />
          </section>

          {/* AI Bill Audit + Streaming AI Chatbot Advisor */}
          <section
            id="advisor"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            <div className="lg:col-span-7 bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6">
              <AiAuditPanel
                audit={audit}
                isLoading={isAuditing}
                error={auditError}
                currencySymbol={currencySymbol}
                onRunAudit={runAiAudit}
              />
            </div>

            <div className="lg:col-span-5 bg-white/92 dark:bg-[#0F1724]/88 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-xl p-6">
              <AiEnergyChatbot
                currency={currency}
                currencySymbol={currencySymbol}
                tariffMode={tariffMode}
                tariffConfig={tariffConfig}
                budgetTarget={budgetTarget}
                liveKw={liveKw}
                result={result}
              />
            </div>
          </section>
        </main>

        {/* Quiet Footer */}
        <footer className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 mt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>WattLedger · Precision Electricity Billing & Consumption Intelligence</span>
          <span>Calculations reflect entered wattages, duty cycles, and regional utility tariffs.</span>
        </footer>

        {/* Slide-Over Quick AI Advisor Drawer */}
        <AnimatePresence>
          {chatDrawerOpen && (
            <div className="fixed inset-0 z-50 flex justify-end">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setChatDrawerOpen(false)}
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
              />
              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#131C2A] border-l border-slate-200 dark:border-slate-800 p-5 flex flex-col shadow-xl"
              >
                <div className="flex items-center justify-end pb-2">
                  <button
                    type="button"
                    onClick={() => setChatDrawerOpen(false)}
                    aria-label="Close AI Advisor drawer"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 min-h-0">
                  <AiEnergyChatbot
                    currency={currency}
                    currencySymbol={currencySymbol}
                    tariffMode={tariffMode}
                    tariffConfig={tariffConfig}
                    budgetTarget={budgetTarget}
                    liveKw={liveKw}
                    result={result}
                    compact
                  />
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
