import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { motion } from "motion/react";
import type { BillCalculationResult, TariffConfig, TariffMode } from "../types/energy";
import { AnimatedNumber } from "./AnimatedNumber";

interface TariffAndBudgetPanelProps {
  tariffMode: TariffMode;
  onChangeTariffMode: (mode: TariffMode) => void;
  tariffConfig: TariffConfig;
  onUpdateTariffConfig: (next: TariffConfig) => void;
  budgetTarget: number;
  onChangeBudgetTarget: (val: number) => void;
  currencySymbol: string;
  result: BillCalculationResult;
  onOptimizeTouSchedule: () => void;
}

export function TariffAndBudgetPanel({
  tariffMode,
  onChangeTariffMode,
  tariffConfig,
  onUpdateTariffConfig,
  budgetTarget,
  onChangeBudgetTarget,
  currencySymbol,
  result,
  onOptimizeTouSchedule,
}: TariffAndBudgetPanelProps) {
  const budgetRatio = budgetTarget > 0 ? result.monthlyTotal / budgetTarget : 0;
  const budgetStatus =
    budgetRatio > 1.02
      ? { label: "Over Budget", color: "text-red-600 dark:text-red-400", bar: "bg-red-600" }
      : budgetRatio > 0.85
        ? { label: "Near Limit", color: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" }
        : { label: "Within Budget", color: "text-emerald-700 dark:text-emerald-400", bar: "bg-emerald-600" };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Tariff Configuration */}
      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Utility Tariff Structure
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch billing models to compare flat, tiered slab, and time-of-use rates
            </p>
          </div>

          {/* Interactive Segmented Tariff Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            {(
              [
                { id: "tou", label: "Time-of-Use" },
                { id: "tiered", label: "Tiered Slabs" },
                { id: "flat", label: "Flat Rate" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTariffMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tariffMode === tab.id
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode-specific rate controls */}
        {tariffMode === "flat" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Flat Energy Rate ({currencySymbol}/kWh)
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={tariffConfig.flatRatePerKwh}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    flatRatePerKwh: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Fixed Service Charge ({currencySymbol}/mo)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                value={tariffConfig.fixedMonthlyCharge}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    fixedMonthlyCharge: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Utility Tax & Levies (%)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={tariffConfig.taxPercent}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    taxPercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
          </div>
        )}

        {tariffMode === "tou" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Off-Peak 23h–7h ({currencySymbol}/kWh)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffConfig.touRates.offPeak}
                  onChange={(e) =>
                    onUpdateTariffConfig({
                      ...tariffConfig,
                      touRates: {
                        ...tariffConfig.touRates,
                        offPeak: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mid-Peak 7h–16h ({currencySymbol}/kWh)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffConfig.touRates.midPeak}
                  onChange={(e) =>
                    onUpdateTariffConfig({
                      ...tariffConfig,
                      touRates: {
                        ...tariffConfig.touRates,
                        midPeak: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  On-Peak 16h–21h ({currencySymbol}/kWh)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffConfig.touRates.onPeak}
                  onChange={(e) =>
                    onUpdateTariffConfig({
                      ...tariffConfig,
                      touRates: {
                        ...tariffConfig.touRates,
                        onPeak: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </label>
            </div>

            {/* TOU Distribution Split & One-Click Shift Action */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Monthly kWh by tariff period
                </span>
                {result.touSplit.onPeakPct > 20 && (
                  <button
                    type="button"
                    onClick={onOptimizeTouSchedule}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Shift EV & laundry to Off-Peak (23:00)</span>
                  </button>
                )}
              </div>

              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                <motion.div
                  className="bg-emerald-600 h-full"
                  initial={false}
                  animate={{ width: `${result.touSplit.offPeakPct}%` }}
                  transition={{ duration: 0.35 }}
                />
                <motion.div
                  className="bg-slate-400 dark:bg-slate-500 h-full"
                  initial={false}
                  animate={{ width: `${result.touSplit.midPeakPct}%` }}
                  transition={{ duration: 0.35 }}
                />
                <motion.div
                  className="bg-amber-500 h-full"
                  initial={false}
                  animate={{ width: `${result.touSplit.onPeakPct}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-1">
                <div>
                  <div className="text-emerald-700 dark:text-emerald-400 font-medium">
                    Off-Peak {result.touSplit.offPeakPct.toFixed(0)}%
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {result.touSplit.offPeakKwh.toFixed(0)} kWh · {currencySymbol}
                    {result.touSplit.offPeakCost.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-700 dark:text-slate-300 font-medium">
                    Mid-Peak {result.touSplit.midPeakPct.toFixed(0)}%
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {result.touSplit.midPeakKwh.toFixed(0)} kWh · {currencySymbol}
                    {result.touSplit.midPeakCost.toFixed(2)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-amber-700 dark:text-amber-400 font-medium">
                    On-Peak {result.touSplit.onPeakPct.toFixed(0)}%
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {result.touSplit.onPeakKwh.toFixed(0)} kWh · {currencySymbol}
                    {result.touSplit.onPeakCost.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tariffMode === "tiered" && (
          <div className="flex flex-col gap-3">
            {tariffConfig.tiers.map((tier, idx) => {
              const breakdown = result.tierBreakdown[idx];
              const fillPct =
                result.monthlyKwh > 0 && breakdown
                  ? Math.min(100, (breakdown.kwhUsed / result.monthlyKwh) * 100)
                  : 0;
              return (
                <div
                  key={tier.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                >
                  <div className="min-w-[160px] flex-1">
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {tier.label}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className="h-full bg-emerald-600 rounded-full"
                        initial={false}
                        animate={{ width: `${fillPct}%` }}
                        transition={{ duration: 0.35 }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{currencySymbol}/kWh</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={tier.ratePerKwh}
                        onChange={(e) => {
                          const nextTiers = tariffConfig.tiers.map((t, i) =>
                            i === idx ? { ...t, ratePerKwh: Math.max(0, Number(e.target.value) || 0) } : t
                          );
                          onUpdateTariffConfig({ ...tariffConfig, tiers: nextTiers });
                        }}
                        className="w-20 px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </label>
                    <div className="w-28 text-right font-mono tabular-nums text-xs">
                      <div className="text-slate-900 dark:text-slate-100 font-medium">
                        {currencySymbol}
                        {(breakdown?.cost ?? 0).toFixed(2)}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {(breakdown?.kwhUsed ?? 0).toFixed(0)} kWh
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Shared Billing Days & Fixed Charge Row when not in flat */}
        {tariffMode !== "flat" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Fixed Meter Fee ({currencySymbol}/mo)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                value={tariffConfig.fixedMonthlyCharge}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    fixedMonthlyCharge: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Taxes & Fees (%)</span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={tariffConfig.taxPercent}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    taxPercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Billing Cycle (days)</span>
              <input
                type="number"
                min="1"
                max="31"
                value={tariffConfig.billingDays}
                onChange={(e) =>
                  onUpdateTariffConfig({
                    ...tariffConfig,
                    billingDays: Math.min(31, Math.max(1, Math.round(Number(e.target.value) || 30))),
                  })
                }
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        )}
      </div>

      {/* Right: Monthly Ledger & Budget Guardrail */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-5 lg:pl-8 lg:border-l border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Itemized Bill Projection
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tariffConfig.billingDays}-day billing cycle estimate
              </p>
            </div>
            <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${budgetStatus.color}`}>
              {budgetRatio > 0.85 ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{budgetStatus.label}</span>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm mt-2">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">
                Energy Charge ({result.monthlyKwh.toFixed(0)} kWh)
              </dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                <AnimatedNumber value={result.monthlyEnergyCost} decimals={2} prefix={currencySymbol} />
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Fixed Meter & Service Charge</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {currencySymbol}
                {result.monthlyFixedCost.toFixed(2)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">
                Taxes & Grid Levies ({tariffConfig.taxPercent}%)
              </dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                <AnimatedNumber value={result.monthlyTax} decimals={2} prefix={currencySymbol} />
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Projected Monthly Bill</dt>
              <dd className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-50">
                <AnimatedNumber value={result.monthlyTotal} decimals={2} prefix={currencySymbol} />
              </dd>
            </div>
          </dl>
        </div>

        {/* Budget Target Slider */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Monthly Budget Target
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {currencySymbol}
              {budgetTarget.toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={Math.max(20, Math.round(result.monthlyTotal * 0.3))}
            max={Math.max(300, Math.round(result.monthlyTotal * 2))}
            step={currencySymbol === "₹" ? 100 : 5}
            value={budgetTarget}
            onChange={(e) => onChangeBudgetTarget(Number(e.target.value))}
            aria-label="Monthly budget target"
            className="energy-slider w-full bg-slate-200 dark:bg-slate-800"
          />
          <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${budgetStatus.bar}`}
              initial={false}
              animate={{ width: `${Math.min(100, budgetRatio * 100)}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            <span>{(budgetRatio * 100).toFixed(0)}% of target</span>
            <span>Annualized: {currencySymbol}{result.annualTotal.toFixed(0)}/yr</span>
          </div>
        </div>
      </div>
    </div>
  );
}
