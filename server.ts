import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY is not configured")) {
    return {
      status: 500,
      message: "Gemini API key is missing. Please add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key is invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "AI request quota temporarily reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message: raw || "Unexpected error while communicating with AI service.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // 1. Structured AI Energy Audit & Personalized Savings Plan
  app.post("/api/ai/analyze", async (req: Request, res: Response) => {
    try {
      const { currency, currencySymbol, tariffMode, tariffConfig, appliances, metrics, budgetTarget } =
        req.body ?? {};

      if (!Array.isArray(appliances) || !metrics) {
        res.status(400).json({ error: "Appliance list and calculated metrics are required." });
        return;
      }

      const ai = getGeminiClient();

      const activeAppliances = appliances
        .filter((a: { active?: boolean }) => a.active)
        .map((a: {
          name: string;
          category: string;
          watts: number;
          quantity: number;
          hoursPerDay: number;
          startHour: number;
          isAlwaysOn?: boolean;
          monthlyKwh?: number;
          monthlyCost?: number;
        }) => ({
          name: a.name,
          category: a.category,
          watts: a.watts,
          quantity: a.quantity,
          hoursPerDay: a.hoursPerDay,
          schedule: a.isAlwaysOn ? "24/7 duty cycle" : `Starts at ${String(a.startHour).padStart(2, "0")}:00`,
          monthlyKwh: Number((a.monthlyKwh ?? 0).toFixed(1)),
          monthlyCost: Number((a.monthlyCost ?? 0).toFixed(2)),
        }));

      const prompt = `Analyze this household/commercial electricity profile and provide precise, actionable savings recommendations grounded strictly in these real numbers:

Currency: ${currency} (${currencySymbol})
Tariff Mode: ${tariffMode}
Tariff Details: ${JSON.stringify(tariffConfig)}
Monthly Budget Target: ${currencySymbol}${budgetTarget}
Calculated Monthly Usage: ${metrics.monthlyKwh.toFixed(1)} kWh
Calculated Monthly Bill: ${currencySymbol}${metrics.monthlyTotal.toFixed(2)} (Energy: ${currencySymbol}${metrics.monthlyEnergyCost.toFixed(2)}, Fixed + Tax: ${currencySymbol}${(metrics.monthlyFixedCost + metrics.monthlyTax).toFixed(2)})
Time-of-Use Split: On-Peak ${metrics.touSplit.onPeakPct.toFixed(1)}% (${metrics.touSplit.onPeakKwh.toFixed(1)} kWh), Mid-Peak ${metrics.touSplit.midPeakPct.toFixed(1)}%, Off-Peak ${metrics.touSplit.offPeakPct.toFixed(1)}%
Carbon Footprint: ${metrics.monthlyCo2Kg.toFixed(1)} kg CO2e/month

Active Appliances:
${JSON.stringify(activeAppliances, null, 2)}

Requirements:
- Reference the exact appliance names, wattages, hours, and schedules from above.
- Calculate realistic monthly savings in ${currency} (${currencySymbol}) that do not exceed the actual monthly cost of the targeted appliances.
- Suggest practical time-of-use shifts if On-Peak exposure is significant, or runtime/efficiency tweaks for flat/tiered tariffs.
- Keep language crisp, helpful, and human.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are WattLedger's lead residential and commercial energy auditor. Provide mathematically consistent, practical energy optimization plans without generic fluff.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: "2-3 sentence summary of the bill drivers and biggest opportunity.",
              },
              efficiencyRating: {
                type: Type.STRING,
                description: "One of: Optimal, Balanced, Elevated, Critical",
              },
              estimatedMonthlySavings: {
                type: Type.NUMBER,
                description: "Total realistic monthly savings in user currency.",
              },
              estimatedAnnualSavings: {
                type: Type.NUMBER,
                description: "12-month projected savings in user currency.",
              },
              peakShiftOpportunities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    applianceName: { type: Type.STRING },
                    fromWindow: { type: Type.STRING },
                    toWindow: { type: Type.STRING },
                    monthlySavings: { type: Type.NUMBER },
                    explanation: { type: Type.STRING },
                  },
                  required: ["title", "applianceName", "fromWindow", "toWindow", "monthlySavings", "explanation"],
                },
              },
              personalizedTips: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    targetAppliance: { type: Type.STRING },
                    impact: { type: Type.STRING, description: "High, Medium, or Quick Win" },
                    monthlySavings: { type: Type.NUMBER },
                    actionStep: { type: Type.STRING },
                  },
                  required: ["title", "targetAppliance", "impact", "monthlySavings", "actionStep"],
                },
              },
              anomalyAlerts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    severity: { type: Type.STRING, description: "Warning or Info" },
                    applianceName: { type: Type.STRING },
                    message: { type: Type.STRING },
                  },
                  required: ["severity", "applianceName", "message"],
                },
              },
            },
            required: [
              "executiveSummary",
              "efficiencyRating",
              "estimatedMonthlySavings",
              "estimatedAnnualSavings",
              "peakShiftOpportunities",
              "personalizedTips",
              "anomalyAlerts",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Streaming AI Chatbot Advisor grounded in real-time consumption state
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    try {
      const { messages, context } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Chat messages are required." });
        return;
      }

      const ai = getGeminiClient();

      const liveStateSummary = context
        ? `LIVE USER ENERGY TELEMETRY:
- Currency: ${context.currency} (${context.currencySymbol})
- Tariff Plan: ${context.tariffMode} | Rates: ${JSON.stringify(context.tariffConfig)}
- Current Live Power Draw: ${Number(context.liveKw ?? 0).toFixed(2)} kW
- Daily Energy: ${Number(context.dailyKwh ?? 0).toFixed(1)} kWh (${context.currencySymbol}${Number(context.dailyCost ?? 0).toFixed(2)}/day)
- Projected Monthly Bill: ${context.currencySymbol}${Number(context.monthlyTotal ?? 0).toFixed(2)} across ${Number(context.monthlyKwh ?? 0).toFixed(0)} kWh
- Monthly Budget Target: ${context.currencySymbol}${Number(context.budgetTarget ?? 0).toFixed(0)}
- Time-of-Use Breakdown: On-Peak ${Number(context.onPeakPct ?? 0).toFixed(0)}%, Mid-Peak ${Number(context.midPeakPct ?? 0).toFixed(0)}%, Off-Peak ${Number(context.offPeakPct ?? 0).toFixed(0)}%
- Top Energy Consumers: ${JSON.stringify(context.topAppliances ?? [])}
- Full Active Appliances: ${JSON.stringify(context.activeAppliances ?? [])}`
        : "No appliance telemetry attached yet.";

      const systemInstruction = `You are WattLedger AI, an expert personal energy efficiency advisor and utility tariff analyst.
You have direct access to the user's live electricity bill calculator telemetry below.
Always ground your answers in their exact numbers, appliance names, wattages, schedules, and tariff rates.
Be concise, practical, and numerical (show exact kWh and currency savings estimates). Use clean markdown bullet points when listing steps.

${liveStateSummary}`;

      const history = messages.slice(0, -1).map((m: { role: string; text: string }) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: m.text }],
      }));
      const latestMessage = messages[messages.length - 1]?.text ?? "";

      const chat = ai.chats.create({
        model: MODEL_NAME,
        history,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await chat.sendMessageStream({ message: latestMessage });
      for await (const chunk of stream) {
        const text = chunk.text ?? "";
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const formatted = formatGeminiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  // 3. Natural-Language Home Profile Generator
  app.post("/api/ai/estimate-home", async (req: Request, res: Response) => {
    try {
      const { description, currency } = req.body ?? {};
      if (!description || typeof description !== "string") {
        res.status(400).json({ error: "Please provide a short description of your home or office." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate a realistic electricity appliance inventory and monthly budget estimate for this scenario: "${description}". Currency preference: ${currency || "USD"}.`,
        config: {
          systemInstruction:
            "Convert the user's home or workspace description into realistic electrical appliances with accurate wattages (W), daily usage hours, start hour (0-23), and quantities.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              profileTitle: { type: Type.STRING },
              recommendedBudget: { type: Type.NUMBER },
              appliances: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description:
                        "Must be one of: Climate, Kitchen, Laundry, EV & Garage, Electronics, Lighting & Always-On",
                    },
                    watts: { type: Type.NUMBER },
                    hoursPerDay: { type: Type.NUMBER },
                    quantity: { type: Type.INTEGER },
                    startHour: { type: Type.INTEGER, description: "0 to 23" },
                    isAlwaysOn: { type: Type.BOOLEAN },
                  },
                  required: ["name", "category", "watts", "hoursPerDay", "quantity", "startHour", "isAlwaysOn"],
                },
              },
            },
            required: ["profileTitle", "recommendedBudget", "appliances"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Serve Vite dev middleware in development or built dist/ in production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WattLedger server listening on http://localhost:${PORT}`);
  });
}

startServer();
