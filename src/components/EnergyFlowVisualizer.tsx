import { motion } from "motion/react";
import type { ApplianceCategory, HourlyLoadPoint, TariffMode } from "../types/energy";
import { CATEGORIES, CATEGORY_COLORS } from "../utils/calculator";

interface EnergyFlowVisualizerProps {
  currentHourPoint: HourlyLoadPoint;
  liveKw: number;
  tariffMode: TariffMode;
}

export function EnergyFlowVisualizer({
  currentHourPoint,
  liveKw,
  tariffMode,
}: EnergyFlowVisualizerProps) {
  const activeCategories = CATEGORIES.map((cat) => ({
    category: cat,
    kw: currentHourPoint?.byCategory[cat] ?? 0,
    color: CATEGORY_COLORS[cat],
  }));

  const maxCatKw = Math.max(0.5, ...activeCategories.map((c) => c.kw));
  const isOnPeak = tariffMode === "tou" && currentHourPoint?.period === "on_peak";

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Live Circuit Flow Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time energy routing from utility meter across active home circuits
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          {isOnPeak ? "High-Tariff Dispatch" : "Standard Grid Dispatch"} · {liveKw.toFixed(2)} kW
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-5">
        {/* Left: Grid Meter Source Node */}
        <motion.div
          animate={{ scale: liveKw > 0.1 ? [1, 1.012, 1] : 1 }}
          transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
          className="lg:col-span-3 flex flex-col justify-center p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Main Utility Feed</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {liveKw.toFixed(2)} kW
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {String(currentHourPoint?.hour ?? 0).padStart(2, "0")}:00 hour slice
          </div>
        </motion.div>

        {/* Center: Animated SVG Conduit Bus */}
        <div className="hidden lg:block lg:col-span-3 h-44">
          <svg viewBox="0 0 180 180" className="w-full h-full" aria-hidden="true">
            {activeCategories.map((item, idx) => {
              const targetY = 15 + idx * 30;
              const active = item.kw > 0.01;
              const strokeW = active ? 1.75 + (item.kw / maxCatKw) * 2.5 : 1;
              const duration = active ? Math.max(0.65, 2.2 - (item.kw / maxCatKw) * 1.3) : 0;
              const pathD = `M 0,90 C 80,90 95,${targetY} 180,${targetY}`;

              return (
                <g key={item.category}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeWidth={strokeW}
                  />
                  {active && (
                    <>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={item.color}
                        strokeOpacity="0.25"
                        strokeWidth={strokeW}
                      />
                      <motion.path
                        d={pathD}
                        fill="none"
                        stroke={item.color}
                        strokeWidth={strokeW + 0.5}
                        strokeLinecap="round"
                        strokeDasharray="6 14"
                        initial={{ strokeDashoffset: 40 }}
                        animate={{ strokeDashoffset: 0 }}
                        transition={{
                          repeat: Infinity,
                          ease: "linear",
                          duration,
                        }}
                      />
                      <circle cx="177" cy={targetY} r="3" fill={item.color} />
                    </>
                  )}
                </g>
              );
            })}
            <circle cx="3" cy="90" r="4" fill="#059669" />
          </svg>
        </div>

        {/* Right: Category Load Bars */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {activeCategories.map((item) => {
            const share = liveKw > 0 ? (item.kw / liveKw) * 100 : 0;
            return (
              <div key={item.category} className="flex flex-col gap-1.5 py-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                    {item.category}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0 ml-2">
                    {item.kw.toFixed(2)} kW ({share.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: item.color }}
                    initial={false}
                    animate={{ width: `${Math.min(100, share)}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
