import { useMemo } from "react";
import { motion } from "motion/react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { CurrencyCode, HourlyLoadPoint, TariffConfig, TariffMode } from "../types/energy";
import { AnimatedNumber } from "./AnimatedNumber";

interface LiveMeterGaugeProps {
  liveKw: number;
  peakKw: number;
  waveformSamples: number[];
  simulatedHour: number;
  isPlaying24h: boolean;
  onTogglePlay24h: () => void;
  onChangeHour: (hour: number) => void;
  onResetLiveClock: () => void;
  hourlyProfile: HourlyLoadPoint[];
  tariffMode: TariffMode;
  tariffConfig: TariffConfig;
  currency: CurrencyCode;
  currencySymbol: string;
}

export function LiveMeterGauge({
  liveKw,
  peakKw,
  waveformSamples,
  simulatedHour,
  isPlaying24h,
  onTogglePlay24h,
  onChangeHour,
  onResetLiveClock,
  hourlyProfile,
  tariffMode,
  tariffConfig,
  currency,
  currencySymbol,
}: LiveMeterGaugeProps) {
  const voltage = currency === "USD" || currency === "CAD" ? 120 : 230;
  const freq = currency === "USD" || currency === "CAD" ? 60 : 50;
  const currentAmps = (liveKw * 1000) / voltage;

  const currentHourPoint = hourlyProfile[((simulatedHour % 24) + 24) % 24];
  const currentPeriod = currentHourPoint?.period ?? "mid_peak";

  const activeRate = useMemo(() => {
    if (tariffMode === "tou") {
      if (currentPeriod === "off_peak") return tariffConfig.touRates.offPeak;
      if (currentPeriod === "on_peak") return tariffConfig.touRates.onPeak;
      return tariffConfig.touRates.midPeak;
    }
    return tariffConfig.flatRatePerKwh;
  }, [tariffMode, currentPeriod, tariffConfig]);

  const hourlyBurnRate = liveKw * activeRate;

  // Arc math for 240-degree precision meter
  const maxScaleKw = Math.max(8, Math.ceil(peakKw * 1.2));
  const ratio = Math.min(1, Math.max(0, liveKw / maxScaleKw));
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const totalArcLen = circumference * arcFraction;
  const dashOffset = totalArcLen * (1 - ratio);
  // Angle in degrees along 240-degree sweep starting at 150deg
  const needleAngleDeg = 150 + ratio * 240;

  const periodLabel =
    currentPeriod === "on_peak"
      ? "On-Peak Window"
      : currentPeriod === "off_peak"
        ? "Off-Peak Window"
        : "Mid-Peak Window";

  const strokeColor =
    currentPeriod === "on_peak" && tariffMode === "tou"
      ? "#D97706"
      : ratio > 0.78
        ? "#DC2626"
        : "#059669";

  // Build oscilloscope SVG polyline path
  const wavePath = useMemo(() => {
    if (waveformSamples.length === 0) return "";
    const width = 260;
    const height = 44;
    const maxVal = Math.max(2, ...waveformSamples, peakKw);
    return waveformSamples
      .map((val, idx) => {
        const x = (idx / Math.max(1, waveformSamples.length - 1)) * width;
        const y = height - 4 - (val / maxVal) * (height - 10);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [waveformSamples, peakKw]);

  const waveAreaPath = useMemo(() => {
    if (!wavePath) return "";
    return `${wavePath} L260,44 L0,44 Z`;
  }, [wavePath]);

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Real-Time Load Telemetry
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {String(simulatedHour).padStart(2, "0")}:00 simulated grid draw · {voltage}V / {freq}Hz
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay24h}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying24h ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying24h ? "Pause 24h" : "Simulate 24h"}</span>
          </button>
          <button
            type="button"
            onClick={onResetLiveClock}
            title="Sync to current clock hour"
            aria-label="Sync to current clock hour"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Radial Arc Meter */}
      <div className="relative flex flex-col items-center justify-center py-5">
        <svg viewBox="0 0 200 164" className="w-52 h-44 overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="gaugeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="65%" stopColor={strokeColor} />
              <stop offset="100%" stopColor={ratio > 0.78 ? "#DC2626" : strokeColor} />
            </linearGradient>
          </defs>

          {/* Subtle rotating outer phase ring when live load is active */}
          {liveKw > 0.05 && (
            <motion.circle
              cx="100"
              cy="96"
              r={91}
              fill="none"
              stroke={strokeColor}
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeDasharray="3 9"
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                ease: "linear",
                duration: Math.max(6, 18 - ratio * 10),
              }}
              style={{ originX: "100px", originY: "96px" }}
            />
          )}

          {/* Tick marks around 240-deg arc */}
          {Array.from({ length: 9 }, (_, idx) => {
            const deg = 150 + (idx / 8) * 240;
            const rad = (deg * Math.PI) / 180;
            const x1 = 100 + Math.cos(rad) * 62;
            const y1 = 96 + Math.sin(rad) * 62;
            const x2 = 100 + Math.cos(rad) * 67;
            const y2 = 96 + Math.sin(rad) * 67;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                className="text-slate-300 dark:text-slate-700"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}

          {/* Background track */}
          <circle
            cx="100"
            cy="96"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${totalArcLen} ${circumference}`}
            transform="rotate(150 100 96)"
          />
          {/* Animated active arc */}
          <motion.circle
            cx="100"
            cy="96"
            r={radius}
            fill="none"
            stroke="url(#gaugeGlow)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${totalArcLen} ${circumference}`}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            transform="rotate(150 100 96)"
          />

          {/* Animated Needle Marker gliding along arc */}
          <motion.g
            animate={{ rotate: needleAngleDeg }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            style={{ originX: "100px", originY: "96px" }}
          >
            <circle
              cx={100 + radius}
              cy={96}
              r="5.5"
              fill="#FFFFFF"
              stroke={strokeColor}
              strokeWidth="3"
            />
          </motion.g>
        </svg>

        {/* Center Readout */}
        <div className="absolute top-[54px] flex flex-col items-center text-center pointer-events-none">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Instantaneous Draw
          </span>
          <div className="font-mono text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            <AnimatedNumber value={liveKw} decimals={2} suffix=" kW" />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono tabular-nums">
            <span>{currentAmps.toFixed(1)} A</span>
            <span aria-hidden="true">·</span>
            <span>
              {currencySymbol}
              {hourlyBurnRate.toFixed(2)}/hr
            </span>
          </div>
        </div>

        {/* Period Status Row (Explicit text + semantic indicator, never color-only) */}
        <div className="flex items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-400 -mt-1">
          <span className="font-medium text-slate-800 dark:text-slate-200">{periodLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {currencySymbol}
            {activeRate.toFixed(3)}/kWh
          </span>
        </div>
      </div>

      {/* Live Waveform Sparkline */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
          <span>Live Load Oscilloscope</span>
          <span className="font-mono tabular-nums">Peak {peakKw.toFixed(2)} kW</span>
        </div>
        <div className="w-full h-11 overflow-hidden">
          <svg viewBox="0 0 260 44" className="w-full h-full preserve-3d" preserveAspectRatio="none">
            <defs>
              <linearGradient id="waveArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {waveAreaPath && <path d={waveAreaPath} fill="url(#waveArea)" />}
            {wavePath && (
              <path
                d={wavePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>

        {/* 24-Hour Time Scrubber */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            <span>Inspect Hour of Day</span>
            <span className="font-mono tabular-nums">
              {String(simulatedHour).padStart(2, "0")}:00
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={23}
            value={simulatedHour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            aria-label="Inspect hour of day"
            className="energy-slider w-full bg-slate-200 dark:bg-slate-800"
          />
        </div>
      </div>
    </div>
  );
}
