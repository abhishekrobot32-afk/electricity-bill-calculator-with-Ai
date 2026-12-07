import type {
  ApplianceBreakdown,
  ApplianceCategory,
  ApplianceItem,
  BillCalculationResult,
  CurrencyCode,
  HourlyLoadPoint,
  TariffConfig,
  TariffMode,
  TierChargeBreakdown,
  TouPeriod,
} from "../types/energy";

export const CATEGORIES: ApplianceCategory[] = [
  "Climate",
  "EV & Garage",
  "Kitchen",
  "Laundry",
  "Electronics",
  "Lighting & Always-On",
];

export const CATEGORY_COLORS: Record<ApplianceCategory, string> = {
  Climate: "#059669",
  "EV & Garage": "#0284C7",
  Kitchen: "#D97706",
  Laundry: "#7C3AED",
  Electronics: "#0D9488",
  "Lighting & Always-On": "#64748B",
};

export interface CurrencyPreset {
  code: CurrencyCode;
  symbol: string;
  label: string;
  defaultTariff: TariffConfig;
  defaultBudget: number;
}

export const CURRENCY_PRESETS: Record<CurrencyCode, CurrencyPreset> = {
  USD: {
    code: "USD",
    symbol: "$",
    label: "USD ($)",
    defaultBudget: 180,
    defaultTariff: {
      flatRatePerKwh: 0.17,
      fixedMonthlyCharge: 14.5,
      taxPercent: 6.5,
      billingDays: 30,
      touRates: { offPeak: 0.11, midPeak: 0.17, onPeak: 0.34 },
      tiers: [
        { id: "t1", label: "Tier 1 (0–300 kWh)", upToKwh: 300, ratePerKwh: 0.13 },
        { id: "t2", label: "Tier 2 (301–750 kWh)", upToKwh: 750, ratePerKwh: 0.19 },
        { id: "t3", label: "Tier 3 (750+ kWh)", upToKwh: null, ratePerKwh: 0.27 },
      ],
      gridCo2KgPerKwh: 0.386,
    },
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    label: "EUR (€)",
    defaultBudget: 210,
    defaultTariff: {
      flatRatePerKwh: 0.29,
      fixedMonthlyCharge: 12.0,
      taxPercent: 19.0,
      billingDays: 30,
      touRates: { offPeak: 0.21, midPeak: 0.29, onPeak: 0.42 },
      tiers: [
        { id: "t1", label: "Base Block (0–250 kWh)", upToKwh: 250, ratePerKwh: 0.25 },
        { id: "t2", label: "Standard (251–600 kWh)", upToKwh: 600, ratePerKwh: 0.31 },
        { id: "t3", label: "High Load (600+ kWh)", upToKwh: null, ratePerKwh: 0.39 },
      ],
      gridCo2KgPerKwh: 0.255,
    },
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    label: "GBP (£)",
    defaultBudget: 165,
    defaultTariff: {
      flatRatePerKwh: 0.24,
      fixedMonthlyCharge: 18.0,
      taxPercent: 5.0,
      billingDays: 30,
      touRates: { offPeak: 0.08, midPeak: 0.24, onPeak: 0.39 },
      tiers: [
        { id: "t1", label: "Essential (0–250 kWh)", upToKwh: 250, ratePerKwh: 0.22 },
        { id: "t2", label: "Standard (251–600 kWh)", upToKwh: 600, ratePerKwh: 0.26 },
        { id: "t3", label: "Peak Block (600+ kWh)", upToKwh: null, ratePerKwh: 0.33 },
      ],
      gridCo2KgPerKwh: 0.207,
    },
  },
  INR: {
    code: "INR",
    symbol: "₹",
    label: "INR (₹)",
    defaultBudget: 5500,
    defaultTariff: {
      flatRatePerKwh: 7.5,
      fixedMonthlyCharge: 250,
      taxPercent: 8.0,
      billingDays: 30,
      touRates: { offPeak: 5.5, midPeak: 7.5, onPeak: 10.8 },
      tiers: [
        { id: "t1", label: "Slab 1 (0–200 kWh)", upToKwh: 200, ratePerKwh: 4.5 },
        { id: "t2", label: "Slab 2 (201–500 kWh)", upToKwh: 500, ratePerKwh: 7.2 },
        { id: "t3", label: "Slab 3 (500+ kWh)", upToKwh: null, ratePerKwh: 9.8 },
      ],
      gridCo2KgPerKwh: 0.708,
    },
  },
  CAD: {
    code: "CAD",
    symbol: "C$",
    label: "CAD (C$)",
    defaultBudget: 160,
    defaultTariff: {
      flatRatePerKwh: 0.14,
      fixedMonthlyCharge: 16.0,
      taxPercent: 13.0,
      billingDays: 30,
      touRates: { offPeak: 0.087, midPeak: 0.122, onPeak: 0.182 },
      tiers: [
        { id: "t1", label: "Tier 1 (0–600 kWh)", upToKwh: 600, ratePerKwh: 0.103 },
        { id: "t2", label: "Tier 2 (601–1000 kWh)", upToKwh: 1000, ratePerKwh: 0.125 },
        { id: "t3", label: "Tier 3 (1000+ kWh)", upToKwh: null, ratePerKwh: 0.155 },
      ],
      gridCo2KgPerKwh: 0.11,
    },
  },
  AUD: {
    code: "AUD",
    symbol: "A$",
    label: "AUD (A$)",
    defaultBudget: 230,
    defaultTariff: {
      flatRatePerKwh: 0.31,
      fixedMonthlyCharge: 32.0,
      taxPercent: 10.0,
      billingDays: 30,
      touRates: { offPeak: 0.19, midPeak: 0.29, onPeak: 0.52 },
      tiers: [
        { id: "t1", label: "Block 1 (0–300 kWh)", upToKwh: 300, ratePerKwh: 0.27 },
        { id: "t2", label: "Block 2 (301–700 kWh)", upToKwh: 700, ratePerKwh: 0.33 },
        { id: "t3", label: "Block 3 (700+ kWh)", upToKwh: null, ratePerKwh: 0.41 },
      ],
      gridCo2KgPerKwh: 0.54,
    },
  },
};

export interface HouseholdPreset {
  id: string;
  name: string;
  subtitle: string;
  appliances: ApplianceItem[];
}

export const HOUSEHOLD_PRESETS: HouseholdPreset[] = [
  {
    id: "indian_3bhk",
    name: "Indian 3-BHK Home",
    subtitle: "Inverter ACs, geyser, ceiling fans, RO purifier & home office",
    appliances: [
      {
        id: "split_ac_in",
        name: "1.5 Ton Inverter Split AC",
        category: "Climate",
        watts: 1450,
        hoursPerDay: 6,
        quantity: 2,
        startHour: 21,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 6,
      },
      {
        id: "geyser_in",
        name: "Storage Water Heater (Geyser)",
        category: "Climate",
        watts: 2000,
        hoursPerDay: 1.5,
        quantity: 1,
        startHour: 7,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "fans_in",
        name: "BLDC & Ceiling Fans",
        category: "Climate",
        watts: 65,
        hoursPerDay: 14,
        quantity: 4,
        startHour: 8,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "fridge_in",
        name: "Double-Door Inverter Fridge",
        category: "Kitchen",
        watts: 150,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
      {
        id: "induction_in",
        name: "Induction Cooktop & Mixer",
        category: "Kitchen",
        watts: 1800,
        hoursPerDay: 1.5,
        quantity: 1,
        startHour: 19,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "washer_in",
        name: "Front-Load Washing Machine",
        category: "Laundry",
        watts: 1200,
        hoursPerDay: 1,
        quantity: 1,
        startHour: 9,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "ev_scooter_in",
        name: "EV Two-Wheeler / Car Charger",
        category: "EV & Garage",
        watts: 1500,
        hoursPerDay: 2.5,
        quantity: 1,
        startHour: 23,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "workstation_in",
        name: "Workstation & Monitor",
        category: "Electronics",
        watts: 240,
        hoursPerDay: 8,
        quantity: 1,
        startHour: 10,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 10,
      },
      {
        id: "ro_led_in",
        name: "RO Purifier, LEDs & Wi-Fi Router",
        category: "Lighting & Always-On",
        watts: 110,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
    ],
  },
  {
    id: "smart_home",
    name: "EV + Smart Villa",
    subtitle: "Central AC, heat pump water heater & Level 2 EV",
    appliances: [
      {
        id: "ac",
        name: "Central Air Conditioner",
        category: "Climate",
        watts: 3200,
        hoursPerDay: 5,
        quantity: 1,
        startHour: 14,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 8,
      },
      {
        id: "ev",
        name: "EV Level 2 Charger",
        category: "EV & Garage",
        watts: 7200,
        hoursPerDay: 2,
        quantity: 1,
        startHour: 18,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 5,
      },
      {
        id: "water_heater",
        name: "Electric Water Heater",
        category: "Climate",
        watts: 3800,
        hoursPerDay: 2.5,
        quantity: 1,
        startHour: 6,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "fridge",
        name: "Inverter Refrigerator",
        category: "Kitchen",
        watts: 165,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
      {
        id: "induction",
        name: "Induction Cooktop & Oven",
        category: "Kitchen",
        watts: 2100,
        hoursPerDay: 1.5,
        quantity: 1,
        startHour: 18,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "washer_dryer",
        name: "Heat-Pump Washer & Dryer",
        category: "Laundry",
        watts: 2400,
        hoursPerDay: 1,
        quantity: 1,
        startHour: 17,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "workstation",
        name: "Home Office Workstation",
        category: "Electronics",
        watts: 320,
        hoursPerDay: 8,
        quantity: 1,
        startHour: 9,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 12,
      },
      {
        id: "tv_media",
        name: "65\" OLED TV & Audio",
        category: "Electronics",
        watts: 155,
        hoursPerDay: 4,
        quantity: 1,
        startHour: 19,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 6,
      },
      {
        id: "lighting_hub",
        name: "LED Lighting & Wi-Fi Mesh",
        category: "Lighting & Always-On",
        watts: 95,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
    ],
  },
  {
    id: "apartment",
    name: "1-Bed Urban Apartment",
    subtitle: "Compact split AC, electric range & remote desk",
    appliances: [
      {
        id: "split_ac",
        name: "Inverter Split AC",
        category: "Climate",
        watts: 1250,
        hoursPerDay: 6,
        quantity: 1,
        startHour: 16,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "fridge_apt",
        name: "Compact Refrigerator",
        category: "Kitchen",
        watts: 120,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
      {
        id: "kettle_cook",
        name: "Microwave & Air Fryer",
        category: "Kitchen",
        watts: 1450,
        hoursPerDay: 1,
        quantity: 1,
        startHour: 19,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "washer_apt",
        name: "Front-Load Washer",
        category: "Laundry",
        watts: 900,
        hoursPerDay: 1,
        quantity: 1,
        startHour: 20,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "laptop_desk",
        name: "Laptop + Ultrawide Monitor",
        category: "Electronics",
        watts: 160,
        hoursPerDay: 9,
        quantity: 1,
        startHour: 9,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "led_apt",
        name: "LED Lights & Router",
        category: "Lighting & Always-On",
        watts: 55,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
    ],
  },
  {
    id: "studio_office",
    name: "Creative Studio / Small Office",
    subtitle: "Multi-desk workstations, HVAC & server rack",
    appliances: [
      {
        id: "office_hvac",
        name: "Commercial HVAC Zone",
        category: "Climate",
        watts: 4200,
        hoursPerDay: 9,
        quantity: 1,
        startHour: 8,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "workstations",
        name: "Pro Workstations & Dual Displays",
        category: "Electronics",
        watts: 380,
        hoursPerDay: 9,
        quantity: 4,
        startHour: 9,
        isAlwaysOn: false,
        active: true,
        standbyWatts: 18,
      },
      {
        id: "server_nas",
        name: "NAS & Network Rack",
        category: "Lighting & Always-On",
        watts: 240,
        hoursPerDay: 24,
        quantity: 1,
        startHour: 0,
        isAlwaysOn: true,
        active: true,
      },
      {
        id: "espresso",
        name: "Commercial Espresso Machine",
        category: "Kitchen",
        watts: 1850,
        hoursPerDay: 2,
        quantity: 1,
        startHour: 8,
        isAlwaysOn: false,
        active: true,
      },
      {
        id: "office_lighting",
        name: "Architectural LED Panels",
        category: "Lighting & Always-On",
        watts: 320,
        hoursPerDay: 10,
        quantity: 1,
        startHour: 8,
        isAlwaysOn: false,
        active: true,
      },
    ],
  },
];

export function getTouPeriodForHour(hour: number): TouPeriod {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 16 && h < 21) return "on_peak"; // 4 PM - 9 PM
  if (h >= 23 || h < 7) return "off_peak"; // 11 PM - 7 AM
  return "mid_peak"; // 7 AM - 4 PM, 9 PM - 11 PM
}

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return "12a";
  if (h < 12) return `${h}a`;
  if (h === 12) return "12p";
  return `${h - 12}p`;
}

export function calculateBill(
  appliances: ApplianceItem[],
  tariffMode: TariffMode,
  tariffConfig: TariffConfig
): BillCalculationResult {
  const billingDays = Math.max(1, tariffConfig.billingDays || 30);

  // Initialize 24-hour buckets
  const hourlyProfile: HourlyLoadPoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    period: getTouPeriodForHour(hour),
    kw: 0,
    costPerHour: 0,
    byCategory: {
      Climate: 0,
      "EV & Garage": 0,
      Kitchen: 0,
      Laundry: 0,
      Electronics: 0,
      "Lighting & Always-On": 0,
    },
  }));

  // Track per-appliance TOU kWh
  const applianceHourLoads: Map<
    string,
    { dailyKwh: number; offPeakKwh: number; midPeakKwh: number; onPeakKwh: number }
  > = new Map();

  for (const item of appliances) {
    if (!item.active) {
      applianceHourLoads.set(item.id, {
        dailyKwh: 0,
        offPeakKwh: 0,
        midPeakKwh: 0,
        onPeakKwh: 0,
      });
      continue;
    }

    const totalKw = (Math.max(0, item.watts) * Math.max(1, item.quantity)) / 1000;
    const standbyKw = ((item.standbyWatts ?? 0) * Math.max(1, item.quantity)) / 1000;
    const clampedHours = Math.min(24, Math.max(0, item.hoursPerDay));

    let offPeakKwh = 0;
    let midPeakKwh = 0;
    let onPeakKwh = 0;

    if (item.isAlwaysOn) {
      // Distribute evenly across 24 hours
      const effectiveKwPerHour = (totalKw * clampedHours) / 24;
      for (let h = 0; h < 24; h++) {
        hourlyProfile[h].kw += effectiveKwPerHour;
        hourlyProfile[h].byCategory[item.category] += effectiveKwPerHour;
        const period = hourlyProfile[h].period;
        if (period === "off_peak") offPeakKwh += effectiveKwPerHour;
        else if (period === "mid_peak") midPeakKwh += effectiveKwPerHour;
        else onPeakKwh += effectiveKwPerHour;
      }
    } else {
      // Allocate active window starting at startHour
      const activeHourMap = new Array<number>(24).fill(0);
      let remaining = clampedHours;
      let cursor = ((Math.floor(item.startHour) % 24) + 24) % 24;
      let guard = 0;
      while (remaining > 0 && guard < 24) {
        const fraction = Math.min(1, remaining);
        activeHourMap[cursor] += fraction;
        remaining -= fraction;
        cursor = (cursor + 1) % 24;
        guard++;
      }

      for (let h = 0; h < 24; h++) {
        const activeFraction = activeHourMap[h];
        const standbyFraction = Math.max(0, 1 - activeFraction);
        const hourKw = totalKw * activeFraction + standbyKw * standbyFraction;
        hourlyProfile[h].kw += hourKw;
        hourlyProfile[h].byCategory[item.category] += hourKw;

        const period = hourlyProfile[h].period;
        if (period === "off_peak") offPeakKwh += hourKw;
        else if (period === "mid_peak") midPeakKwh += hourKw;
        else onPeakKwh += hourKw;
      }
    }

    const dailyKwh = offPeakKwh + midPeakKwh + onPeakKwh;
    applianceHourLoads.set(item.id, {
      dailyKwh,
      offPeakKwh,
      midPeakKwh,
      onPeakKwh,
    });
  }

  // Sum daily totals and TOU splits
  let dailyKwh = 0;
  let offPeakDailyKwh = 0;
  let midPeakDailyKwh = 0;
  let onPeakDailyKwh = 0;
  let peakKw = 0;
  let peakHour = 0;
  let baseLoadKw = Infinity;

  for (const pt of hourlyProfile) {
    dailyKwh += pt.kw;
    if (pt.period === "off_peak") offPeakDailyKwh += pt.kw;
    else if (pt.period === "mid_peak") midPeakDailyKwh += pt.kw;
    else onPeakDailyKwh += pt.kw;

    if (pt.kw > peakKw) {
      peakKw = pt.kw;
      peakHour = pt.hour;
    }
    if (pt.kw < baseLoadKw) {
      baseLoadKw = pt.kw;
    }

    const hourlyRate =
      tariffMode === "tou"
        ? pt.period === "off_peak"
          ? tariffConfig.touRates.offPeak
          : pt.period === "mid_peak"
            ? tariffConfig.touRates.midPeak
            : tariffConfig.touRates.onPeak
        : tariffConfig.flatRatePerKwh;
    pt.costPerHour = pt.kw * hourlyRate;
  }

  if (baseLoadKw === Infinity) baseLoadKw = 0;

  const monthlyKwh = dailyKwh * billingDays;
  const annualKwh = dailyKwh * 365;

  const offPeakKwh = offPeakDailyKwh * billingDays;
  const midPeakKwh = midPeakDailyKwh * billingDays;
  const onPeakKwh = onPeakDailyKwh * billingDays;

  const safeMonthlyKwh = monthlyKwh > 0 ? monthlyKwh : 1;
  const offPeakPct = monthlyKwh > 0 ? (offPeakKwh / safeMonthlyKwh) * 100 : 0;
  const midPeakPct = monthlyKwh > 0 ? (midPeakKwh / safeMonthlyKwh) * 100 : 0;
  const onPeakPct = monthlyKwh > 0 ? (onPeakKwh / safeMonthlyKwh) * 100 : 0;

  // Calculate Energy Cost by Tariff Mode
  let monthlyEnergyCost = 0;
  const tierBreakdown: TierChargeBreakdown[] = [];

  if (tariffMode === "flat") {
    monthlyEnergyCost = monthlyKwh * tariffConfig.flatRatePerKwh;
  } else if (tariffMode === "tou") {
    monthlyEnergyCost =
      offPeakKwh * tariffConfig.touRates.offPeak +
      midPeakKwh * tariffConfig.touRates.midPeak +
      onPeakKwh * tariffConfig.touRates.onPeak;
  } else {
    // Tiered slabs
    let remainingKwh = monthlyKwh;
    let prevCap = 0;
    const sortedTiers = [...tariffConfig.tiers].sort((a, b) => {
      if (a.upToKwh === null) return 1;
      if (b.upToKwh === null) return -1;
      return a.upToKwh - b.upToKwh;
    });

    for (const tier of sortedTiers) {
      if (remainingKwh <= 0) {
        tierBreakdown.push({
          label: tier.label,
          kwhUsed: 0,
          rate: tier.ratePerKwh,
          cost: 0,
        });
        continue;
      }
      const slabCapacity = tier.upToKwh === null ? remainingKwh : Math.max(0, tier.upToKwh - prevCap);
      const kwhInSlab = Math.min(remainingKwh, slabCapacity);
      const costInSlab = kwhInSlab * tier.ratePerKwh;
      monthlyEnergyCost += costInSlab;
      tierBreakdown.push({
        label: tier.label,
        kwhUsed: kwhInSlab,
        rate: tier.ratePerKwh,
        cost: costInSlab,
      });
      remainingKwh -= kwhInSlab;
      if (tier.upToKwh !== null) prevCap = tier.upToKwh;
    }
  }

  const monthlyFixedCost = Math.max(0, tariffConfig.fixedMonthlyCharge);
  const preTaxSubtotal = monthlyEnergyCost + monthlyFixedCost;
  const monthlyTax = preTaxSubtotal * (Math.max(0, tariffConfig.taxPercent) / 100);
  const monthlyTotal = preTaxSubtotal + monthlyTax;
  const dailyCost = monthlyTotal / billingDays;
  const annualTotal = (monthlyTotal / billingDays) * 365;
  const effectiveRatePerKwh = monthlyKwh > 0 ? monthlyEnergyCost / monthlyKwh : tariffConfig.flatRatePerKwh;
  const monthlyCo2Kg = monthlyKwh * tariffConfig.gridCo2KgPerKwh;

  // Per-appliance monthly cost attribution
  const applianceBreakdown: ApplianceBreakdown[] = appliances
    .map((item) => {
      const load = applianceHourLoads.get(item.id)!;
      const itemMonthlyKwh = load.dailyKwh * billingDays;
      let itemMonthlyCost = 0;

      if (item.active && itemMonthlyKwh > 0) {
        if (tariffMode === "tou") {
          itemMonthlyCost =
            load.offPeakKwh * billingDays * tariffConfig.touRates.offPeak +
            load.midPeakKwh * billingDays * tariffConfig.touRates.midPeak +
            load.onPeakKwh * billingDays * tariffConfig.touRates.onPeak;
        } else {
          itemMonthlyCost = itemMonthlyKwh * effectiveRatePerKwh;
        }
      }

      const maxTou = Math.max(load.offPeakKwh, load.midPeakKwh, load.onPeakKwh);
      let primaryPeriod: TouPeriod = "mid_peak";
      if (maxTou === load.onPeakKwh && load.onPeakKwh > 0) primaryPeriod = "on_peak";
      else if (maxTou === load.offPeakKwh && load.offPeakKwh > 0) primaryPeriod = "off_peak";

      return {
        ...item,
        dailyKwh: load.dailyKwh,
        monthlyKwh: itemMonthlyKwh,
        monthlyCost: itemMonthlyCost,
        sharePercent: monthlyKwh > 0 ? (itemMonthlyKwh / monthlyKwh) * 100 : 0,
        primaryPeriod,
      };
    })
    .sort((a, b) => b.monthlyKwh - a.monthlyKwh);

  const categoryTotals = CATEGORIES.map((category) => {
    const items = applianceBreakdown.filter((a) => a.category === category && a.active);
    const catKwh = items.reduce((s, a) => s + a.monthlyKwh, 0);
    const catCost = items.reduce((s, a) => s + a.monthlyCost, 0);
    return {
      category,
      monthlyKwh: catKwh,
      monthlyCost: catCost,
      sharePercent: monthlyKwh > 0 ? (catKwh / monthlyKwh) * 100 : 0,
    };
  }).sort((a, b) => b.monthlyKwh - a.monthlyKwh);

  return {
    dailyKwh,
    monthlyKwh,
    annualKwh,
    dailyCost,
    monthlyEnergyCost,
    monthlyFixedCost,
    monthlyTax,
    monthlyTotal,
    annualTotal,
    effectiveRatePerKwh,
    monthlyCo2Kg,
    peakKw,
    peakHour,
    baseLoadKw,
    hourlyProfile,
    touSplit: {
      offPeakKwh,
      midPeakKwh,
      onPeakKwh,
      offPeakPct,
      midPeakPct,
      onPeakPct,
      offPeakCost: offPeakKwh * tariffConfig.touRates.offPeak,
      midPeakCost: midPeakKwh * tariffConfig.touRates.midPeak,
      onPeakCost: onPeakKwh * tariffConfig.touRates.onPeak,
    },
    tierBreakdown,
    applianceBreakdown,
    categoryTotals,
  };
}
