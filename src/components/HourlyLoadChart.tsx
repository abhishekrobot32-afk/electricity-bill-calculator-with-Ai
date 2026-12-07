import { useState } from "react";
import { motion } from "motion/react";
import type { HourlyLoadPoint, TariffMode } from "../types/energy";
import { CATEGORIES, CATEGORY_COLORS } from "../utils/calculator";

interface HourlyLoadChartProps {
  hourlyProfile: HourlyLoadPoint[];
  simulatedHour: number;
  tariffMode: TariffMode;
  currencySymbol: string;
  onSelectHour: (hour: number) => void;
}

export function HourlyLoadChart({
  hourlyProfile,
  simulatedHour,
  tariffMode,
  currencySymbol,
  onSelectHour,
}: HourlyLoadChartProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const activeHour = hoveredHour ?? simulatedHour;
  const activePoint = hourlyProfile[activeHour] ?? hourlyProfile[0];

  const maxKw = Math.max(2.5, ...hourlyProfile.map((p) => p.kw));
  // Round ceiling to nice 0.5 increment
  const yMax = Math.ceil(maxKw * 2) / 2;

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            24-Hour Consumption & Tariff Curve
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hover or click any hour to inspect stacked appliance draw and tariff window
          </p>
        </div>

        {/* Active Hover/Selected Hour Summary */}
        {activePoint && (
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <div className="text-right">
              <div className="text-slate-500 dark:text-slate-400">
                {String(activePoint.hour).padStart(2, "0")}:00 ·{" "}
                {activePoint.period === "on_peak"
                  ? "On-Peak"
                  : activePoint.period === "off_peak"
                    ? "Off-Peak"
                    : "Mid-Peak"}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activePoint.kw.toFixed(2)} kW · {currencySymbol}
                {activePoint.costPerHour.toFixed(2)}/hr
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bar + TOU Band Chart */}
      <div className="relative pt-6 pb-2 flex-1 flex flex-col justify-end min-h-[240px]">
        {/* Y-Axis grid lines */}
        <div className="relative h-48 w-full flex items-end gap-1.5 sm:gap-2">
          {/* Subtle Horizontal Grid */}
          {[0.25, 0.5, 0.75, 1].map((frac) => (
            <div
              key={frac}
              style={{ bottom: `${frac * 100}%` }}
              className="absolute left-0 right-0 border-t border-dashed border-slate-200/80 dark:border-slate-800/80 pointer-events-none"
            >
              <span className="absolute -top-2.5 left-0 text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 bg-white dark:bg-[#0F1724] pr-1">
                {(yMax * frac).toFixed(1)} kW
              </span>
            </div>
          ))}

          {hourlyProfile.map((point) => {
            const isSelected = point.hour === activeHour;
            const totalHeightPct = Math.min(100, (point.kw / yMax) * 100);
            const periodBg =
              tariffMode === "tou"
                ? point.period === "on_peak"
                  ? "bg-amber-500/10 dark:bg-amber-400/10"
                  : point.period === "off_peak"
                    ? "bg-emerald-500/8 dark:bg-emerald-400/8"
                    : "bg-transparent"
                : "bg-transparent";

            return (
              <motion.button
                key={point.hour}
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onMouseEnter={() => setHoveredHour(point.hour)}
                onMouseLeave={() => setHoveredHour(null)}
                onClick={() => onSelectHour(point.hour)}
                aria-label={`Hour ${point.hour}:00, ${point.kw.toFixed(2)} kilowatts`}
                className={`relative flex-1 h-full flex flex-col justify-end items-center group rounded-t-md transition-colors cursor-pointer ${periodBg} ${
                  isSelected ? "ring-1 ring-emerald-600/70 dark:ring-emerald-400/70" : ""
                }`}
              >
                {/* Stacked Category Segments */}
                <div
                  className="w-full max-w-[18px] flex flex-col-reverse overflow-hidden rounded-t-sm transition-all duration-300"
                  style={{ height: `${Math.max(2, totalHeightPct)}%` }}
                >
                  {CATEGORIES.map((cat) => {
                    const catKw = point.byCategory[cat] ?? 0;
                    if (catKw <= 0 || point.kw <= 0) return null;
                    const segPct = (catKw / point.kw) * 100;
                    return (
                      <motion.div
                        key={cat}
                        layout
                        initial={false}
                        animate={{ opacity: isSelected ? 1 : 0.82 }}
                        transition={{ duration: 0.22 }}
                        style={{
                          height: `${segPct}%`,
                          backgroundColor: CATEGORY_COLORS[cat],
                        }}
                        className="w-full"
                      />
                    );
                  })}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center gap-1.5 sm:gap-2 mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-800">
          {hourlyProfile.map((point) => (
            <div
              key={point.hour}
              className={`flex-1 text-center text-[10px] font-mono tabular-nums ${
                point.hour === activeHour
                  ? "text-slate-900 dark:text-slate-100 font-semibold"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            >
              {point.hour % 3 === 0 ? point.label : ""}
            </div>
          ))}
        </div>
      </div>

      {/* Category & Tariff Legend (Clean inline text, zero pill capsules) */}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block shrink-0"
                style={{ backgroundColor: CATEGORY_COLORS[cat] }}
              />
              <span>{cat}</span>
            </div>
          ))}
        </div>
        {tariffMode === "tou" && (
          <div className="flex items-center gap-3 text-[11px]">
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              Off-Peak 23h–7h
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-400 font-medium">
              On-Peak 16h–21h
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
