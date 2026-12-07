import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Search, Sparkles, Trash2 } from "lucide-react";
import type {
  ApplianceBreakdown,
  ApplianceCategory,
  ApplianceItem,
  CurrencyCode,
} from "../types/energy";
import { CATEGORIES, CATEGORY_COLORS, HOUSEHOLD_PRESETS } from "../utils/calculator";

interface ApplianceCalculatorProps {
  appliances: ApplianceItem[];
  breakdown: ApplianceBreakdown[];
  currency: CurrencyCode;
  currencySymbol: string;
  onToggleAppliance: (id: string) => void;
  onUpdateAppliance: (id: string, patch: Partial<ApplianceItem>) => void;
  onAddAppliance: (item: ApplianceItem) => void;
  onRemoveAppliance: (id: string) => void;
  onApplyPreset: (items: ApplianceItem[], recommendedBudget?: number) => void;
}

export function ApplianceCalculator({
  appliances,
  breakdown,
  currency,
  currencySymbol,
  onToggleAppliance,
  onUpdateAppliance,
  onAddAppliance,
  onRemoveAppliance,
  onApplyPreset,
}: ApplianceCalculatorProps) {
  const [selectedCategory, setSelectedCategory] = useState<ApplianceCategory | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Add custom appliance state
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ApplianceCategory>("Electronics");
  const [newWatts, setNewWatts] = useState(250);
  const [newHours, setNewHours] = useState(4);
  const [newStartHour, setNewStartHour] = useState(18);
  const [newQty, setNewQty] = useState(1);

  // AI Smart Home Estimator state
  const [aiPrompt, setAiPrompt] = useState("");
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [activeProfileLabel, setActiveProfileLabel] = useState<string>("Indian 3-BHK Home");

  const breakdownMap = useMemo(() => {
    const map = new Map<string, ApplianceBreakdown>();
    for (const b of breakdown) map.set(b.id, b);
    return map;
  }, [breakdown]);

  const filteredAppliances = useMemo(() => {
    return appliances.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (searchQuery.trim() && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [appliances, selectedCategory, searchQuery]);

  async function handleAiEstimate(e: React.FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim() || isEstimating) return;
    setIsEstimating(true);
    setEstimateError(null);
    try {
      const res = await fetch("/api/ai/estimate-home", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiPrompt.trim(), currency }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to estimate home profile.");
      }
      if (Array.isArray(data.appliances) && data.appliances.length > 0) {
        const mapped: ApplianceItem[] = data.appliances.map(
          (
            a: {
              name: string;
              category: ApplianceCategory;
              watts: number;
              hoursPerDay: number;
              quantity: number;
              startHour: number;
              isAlwaysOn: boolean;
            },
            idx: number
          ) => ({
            id: `ai-${Date.now()}-${idx}`,
            name: a.name,
            category: CATEGORIES.includes(a.category) ? a.category : "Electronics",
            watts: Math.max(5, Number(a.watts) || 100),
            hoursPerDay: Math.min(24, Math.max(0.5, Number(a.hoursPerDay) || 2)),
            quantity: Math.max(1, Number(a.quantity) || 1),
            startHour: Math.min(23, Math.max(0, Number(a.startHour) || 18)),
            isAlwaysOn: Boolean(a.isAlwaysOn),
            active: true,
          })
        );
        onApplyPreset(mapped, data.recommendedBudget);
        setActiveProfileLabel(data.profileTitle || "Custom AI Profile");
        setAiPrompt("");
      }
    } catch (err) {
      setEstimateError(err instanceof Error ? err.message : "Failed to estimate profile.");
    } finally {
      setIsEstimating(false);
    }
  }

  function handleCreateAppliance(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddAppliance({
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      watts: Math.max(1, Number(newWatts) || 100),
      hoursPerDay: Math.min(24, Math.max(0.25, Number(newHours) || 1)),
      quantity: Math.max(1, Number(newQty) || 1),
      startHour: Math.min(23, Math.max(0, Number(newStartHour) || 18)),
      isAlwaysOn: newHours >= 24,
      active: true,
    });
    setNewName("");
    setShowAddForm(false);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Presets + AI Smart Home Builder */}
      <div className="flex flex-col gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Appliance Load Inventory
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Active profile: {activeProfileLabel} · Toggle devices, adjust wattage, or shift run hours
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {HOUSEHOLD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onApplyPreset(preset.appliances);
                  setActiveProfileLabel(preset.name);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeProfileLabel === preset.name
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Natural-Language AI Home Auto-Configurator */}
        <form onSubmit={handleAiEstimate} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Describe your home (e.g. "3-BHK in Bengaluru with 2 split ACs, geyser, RO purifier & EV scooter")'
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={isEstimating || !aiPrompt.trim()}
            className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isEstimating ? "Building Profile..." : "Auto-Configure with AI"}
          </button>
        </form>
        {estimateError && (
          <p className="text-xs text-red-600 dark:text-red-400">{estimateError}</p>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto max-w-full">
          {(["All", ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter appliances..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Appliance</span>
          </button>
        </div>
      </div>

      {/* Expandable Add Appliance Form */}
      <AnimatePresence initial={false}>
        {showAddForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleCreateAppliance}
            className="grid grid-cols-1 sm:grid-cols-6 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60"
          >
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Appliance Name
              </span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Dehumidifier"
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Category
              </span>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ApplianceCategory)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Power (W)
              </span>
              <input
                type="number"
                min={1}
                value={newWatts}
                onChange={(e) => setNewWatts(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Hours/Day & Qty
              </span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={24}
                  value={newHours}
                  onChange={(e) => setNewHours(Number(e.target.value))}
                  className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newQty}
                  onChange={(e) => setNewQty(Number(e.target.value))}
                  className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </label>
            <div className="flex items-end gap-2">
              <label className="flex-1 flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Start Hr
                </span>
                <select
                  value={newStartHour}
                  onChange={(e) => setNewStartHour(Number(e.target.value))}
                  className="px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
              >
                Save
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Appliance Table / Ledger Rows */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
        {filteredAppliances.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No appliances match your filter. Adjust the category or add a custom appliance.
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredAppliances.map((item) => {
              const stats = breakdownMap.get(item.id);
              const catColor = CATEGORY_COLORS[item.category];
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: item.active ? 1 : 0.55, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  key={item.id}
                  className="py-3.5 px-2 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                >
                {/* Toggle & Name + Clean Unboxed Metadata */}
                <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.active}
                    aria-label={`Toggle ${item.name}`}
                    onClick={() => onToggleAppliance(item.id)}
                    className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                      item.active ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                        item.active ? "translate-x-5" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.category}
                      <span aria-hidden="true"> · </span>
                      {item.isAlwaysOn
                        ? "24/7 Duty Cycle"
                        : `Starts ${String(item.startHour).padStart(2, "0")}:00`}
                    </div>
                  </div>
                </div>

                {/* Inline Controls: Watts, Hours, Qty, Start Hour */}
                <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Watts</span>
                    <input
                      type="number"
                      min={1}
                      max={25000}
                      value={item.watts}
                      onChange={(e) =>
                        onUpdateAppliance(item.id, { watts: Math.max(1, Number(e.target.value) || 0) })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Hrs/Day</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={24}
                      disabled={item.isAlwaysOn}
                      value={item.hoursPerDay}
                      onChange={(e) =>
                        onUpdateAppliance(item.id, {
                          hoursPerDay: Math.min(24, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-60"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Qty</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={item.quantity}
                      onChange={(e) =>
                        onUpdateAppliance(item.id, {
                          quantity: Math.min(50, Math.max(1, Math.round(Number(e.target.value) || 1))),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Run Time</span>
                    {item.isAlwaysOn ? (
                      <span className="px-2 py-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                        Always On
                      </span>
                    ) : (
                      <select
                        value={item.startHour}
                        onChange={(e) =>
                          onUpdateAppliance(item.id, { startHour: Number(e.target.value) })
                        }
                        className="w-full px-1.5 py-1 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {Array.from({ length: 24 }, (_, h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                </div>

                {/* Output: Monthly kWh, Cost & Remove */}
                <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4">
                  <div className="text-left lg:text-right font-mono tabular-nums">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {currencySymbol}
                      {(stats?.monthlyCost ?? 0).toLocaleString(
                        currency === "INR" ? "en-IN" : undefined,
                        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                      )}
                      /mo
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {(stats?.monthlyKwh ?? 0).toFixed(1)} kWh · {(stats?.sharePercent ?? 0).toFixed(0)}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveAppliance(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
