export type CurrencyCode = "USD" | "EUR" | "GBP" | "INR" | "CAD" | "AUD";

export type TariffMode = "flat" | "tiered" | "tou";

export type ApplianceCategory =
  | "Climate"
  | "Kitchen"
  | "Laundry"
  | "EV & Garage"
  | "Electronics"
  | "Lighting & Always-On";

export type TouPeriod = "off_peak" | "mid_peak" | "on_peak";

export interface ApplianceItem {
  id: string;
  name: string;
  category: ApplianceCategory;
  watts: number;
  hoursPerDay: number;
  quantity: number;
  startHour: number; // 0-23
  isAlwaysOn: boolean;
  active: boolean;
  standbyWatts?: number;
}

export interface TierSlab {
  id: string;
  label: string;
  upToKwh: number | null; // null means unlimited top tier
  ratePerKwh: number;
}

export interface TariffConfig {
  flatRatePerKwh: number;
  fixedMonthlyCharge: number;
  taxPercent: number;
  billingDays: number;
  touRates: {
    offPeak: number;
    midPeak: number;
    onPeak: number;
  };
  tiers: TierSlab[];
  gridCo2KgPerKwh: number;
}

export interface HourlyLoadPoint {
  hour: number;
  label: string;
  period: TouPeriod;
  kw: number;
  costPerHour: number;
  byCategory: Record<ApplianceCategory, number>;
}

export interface ApplianceBreakdown extends ApplianceItem {
  dailyKwh: number;
  monthlyKwh: number;
  monthlyCost: number;
  sharePercent: number;
  primaryPeriod: TouPeriod;
}

export interface TierChargeBreakdown {
  label: string;
  kwhUsed: number;
  rate: number;
  cost: number;
}

export interface BillCalculationResult {
  dailyKwh: number;
  monthlyKwh: number;
  annualKwh: number;
  dailyCost: number;
  monthlyEnergyCost: number;
  monthlyFixedCost: number;
  monthlyTax: number;
  monthlyTotal: number;
  annualTotal: number;
  effectiveRatePerKwh: number;
  monthlyCo2Kg: number;
  peakKw: number;
  peakHour: number;
  baseLoadKw: number;
  hourlyProfile: HourlyLoadPoint[];
  touSplit: {
    offPeakKwh: number;
    midPeakKwh: number;
    onPeakKwh: number;
    offPeakPct: number;
    midPeakPct: number;
    onPeakPct: number;
    offPeakCost: number;
    midPeakCost: number;
    onPeakCost: number;
  };
  tierBreakdown: TierChargeBreakdown[];
  applianceBreakdown: ApplianceBreakdown[];
  categoryTotals: Array<{
    category: ApplianceCategory;
    monthlyKwh: number;
    monthlyCost: number;
    sharePercent: number;
  }>;
}

export interface AiAuditResult {
  executiveSummary: string;
  efficiencyRating: string;
  estimatedMonthlySavings: number;
  estimatedAnnualSavings: number;
  peakShiftOpportunities: Array<{
    title: string;
    applianceName: string;
    fromWindow: string;
    toWindow: string;
    monthlySavings: number;
    explanation: string;
  }>;
  personalizedTips: Array<{
    title: string;
    targetAppliance: string;
    impact: string;
    monthlySavings: number;
    actionStep: string;
  }>;
  anomalyAlerts: Array<{
    severity: string;
    applianceName: string;
    message: string;
  }>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
}
