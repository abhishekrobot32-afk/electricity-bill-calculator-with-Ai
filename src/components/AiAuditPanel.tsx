import { motion } from "motion/react";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, RefreshCw, Sparkles, TrendingDown } from "lucide-react";
import type { AiAuditResult } from "../types/energy";
import { AnimatedNumber } from "./AnimatedNumber";

interface AiAuditPanelProps {
  audit: AiAuditResult | null;
  isLoading: boolean;
  error: string | null;
  currencySymbol: string;
  onRunAudit: () => void;
}

export function AiAuditPanel({
  audit,
  isLoading,
  error,
  currencySymbol,
  onRunAudit,
}: AiAuditPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            AI Bill & Consumption Audit
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Deep-dive savings plan generated from your active appliances, tariff schedule, and load curve
          </p>
        </div>
        <button
          type="button"
          onClick={onRunAudit}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>{isLoading ? "Analyzing Usage..." : audit ? "Refresh AI Audit" : "Run AI Audit"}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className="md:col-span-2 h-36 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-36 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="md:col-span-3 h-48 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      )}

      {!isLoading && !audit && !error && (
        <div className="py-10 px-4 flex flex-col items-center text-center">
          <TrendingDown className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-3" />
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Ready to analyze your electricity profile
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1 mb-5">
            Run an AI audit to pinpoint your highest-cost appliances, time-of-use peak traps, and exact monthly savings opportunities.
          </p>
          <button
            type="button"
            onClick={onRunAudit}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
          >
            Generate Personalized Audit
          </button>
        </div>
      )}

      {!isLoading && audit && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          {/* Executive Summary + Savings Figures */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Efficiency Status: {audit.efficiencyRating}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {audit.executiveSummary}
              </p>
            </div>

            <div className="lg:col-span-4 lg:pl-6 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col gap-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Potential Monthly Savings
              </div>
              <div className="font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                <AnimatedNumber
                  value={audit.estimatedMonthlySavings}
                  decimals={2}
                  prefix={`${currencySymbol}`}
                  suffix="/mo"
                />
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Approx. {currencySymbol}
                {audit.estimatedAnnualSavings.toFixed(0)} saved annually
              </div>
            </div>
          </div>

          {/* Anomaly Alerts (if any) */}
          {audit.anomalyAlerts && audit.anomalyAlerts.length > 0 && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {audit.anomalyAlerts.map((alert, idx) => (
                <div key={idx} className="py-3 flex items-start gap-3 text-xs">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      alert.severity === "Warning"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  />
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {alert.applianceName}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="text-slate-600 dark:text-slate-300">{alert.message}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Peak-Shift Opportunities */}
          {audit.peakShiftOpportunities && audit.peakShiftOpportunities.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Time-of-Use Load Shift Opportunities
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {audit.peakShiftOpportunities.map((opp, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {opp.title}
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        -{currencySymbol}
                        {opp.monthlySavings.toFixed(2)}/mo
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{opp.fromWindow}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {opp.toWindow}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {opp.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Personalized Appliance Tips */}
          {audit.personalizedTips && audit.personalizedTips.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Personalized Action Plan
              </h4>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {audit.personalizedTips.map((tip, idx) => (
                  <div
                    key={idx}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                          {tip.title}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {tip.targetAppliance}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {tip.impact} Impact
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {tip.actionStep}
                      </p>
                    </div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      Save {currencySymbol}
                      {tip.monthlySavings.toFixed(2)}/mo
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
