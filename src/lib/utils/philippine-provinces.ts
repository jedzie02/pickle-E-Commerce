export type ShippingZone =
  | "metro_manila"
  | "luzon"
  | "visayas"
  | "mindanao_remote";

export interface PhilippineProvinceOption {
  name: string;
  zone: ShippingZone;
}

export const SHIPPING_ZONE_LABELS: Record<ShippingZone, string> = {
  metro_manila: "Metro Manila (NCR)",
  luzon: "Luzon (outside NCR)",
  visayas: "Visayas",
  mindanao_remote: "Mindanao & Remote Islands",
};

export const PHILIPPINE_PROVINCES: readonly PhilippineProvinceOption[] = [
  // Metro Manila
  { name: "Metro Manila", zone: "metro_manila" },

  // Luzon (outside NCR, excluding remote island provinces)
  { name: "Abra", zone: "luzon" },
  { name: "Albay", zone: "luzon" },
  { name: "Apayao", zone: "luzon" },
  { name: "Aurora", zone: "luzon" },
  { name: "Bataan", zone: "luzon" },
  { name: "Batangas", zone: "luzon" },
  { name: "Benguet", zone: "luzon" },
  { name: "Bulacan", zone: "luzon" },
  { name: "Cagayan", zone: "luzon" },
  { name: "Camarines Norte", zone: "luzon" },
  { name: "Camarines Sur", zone: "luzon" },
  { name: "Cavite", zone: "luzon" },
  { name: "Ifugao", zone: "luzon" },
  { name: "Ilocos Norte", zone: "luzon" },
  { name: "Ilocos Sur", zone: "luzon" },
  { name: "Isabela", zone: "luzon" },
  { name: "Kalinga", zone: "luzon" },
  { name: "La Union", zone: "luzon" },
  { name: "Laguna", zone: "luzon" },
  { name: "Mountain Province", zone: "luzon" },
  { name: "Nueva Ecija", zone: "luzon" },
  { name: "Nueva Vizcaya", zone: "luzon" },
  { name: "Occidental Mindoro", zone: "luzon" },
  { name: "Oriental Mindoro", zone: "luzon" },
  { name: "Pampanga", zone: "luzon" },
  { name: "Pangasinan", zone: "luzon" },
  { name: "Quezon", zone: "luzon" },
  { name: "Quirino", zone: "luzon" },
  { name: "Rizal", zone: "luzon" },
  { name: "Sorsogon", zone: "luzon" },
  { name: "Tarlac", zone: "luzon" },
  { name: "Zambales", zone: "luzon" },

  // Visayas
  { name: "Aklan", zone: "visayas" },
  { name: "Antique", zone: "visayas" },
  { name: "Biliran", zone: "visayas" },
  { name: "Bohol", zone: "visayas" },
  { name: "Capiz", zone: "visayas" },
  { name: "Cebu", zone: "visayas" },
  { name: "Eastern Samar", zone: "visayas" },
  { name: "Guimaras", zone: "visayas" },
  { name: "Iloilo", zone: "visayas" },
  { name: "Leyte", zone: "visayas" },
  { name: "Negros Occidental", zone: "visayas" },
  { name: "Negros Oriental", zone: "visayas" },
  { name: "Northern Samar", zone: "visayas" },
  { name: "Samar", zone: "visayas" },
  { name: "Siquijor", zone: "visayas" },
  { name: "Southern Leyte", zone: "visayas" },

  // Mindanao & Remote Island Provinces
  { name: "Agusan del Norte", zone: "mindanao_remote" },
  { name: "Agusan del Sur", zone: "mindanao_remote" },
  { name: "Basilan", zone: "mindanao_remote" },
  { name: "Batanes", zone: "mindanao_remote" },
  { name: "Bukidnon", zone: "mindanao_remote" },
  { name: "Camiguin", zone: "mindanao_remote" },
  { name: "Catanduanes", zone: "mindanao_remote" },
  { name: "Cotabato", zone: "mindanao_remote" },
  { name: "Davao de Oro", zone: "mindanao_remote" },
  { name: "Davao del Norte", zone: "mindanao_remote" },
  { name: "Davao del Sur", zone: "mindanao_remote" },
  { name: "Davao Occidental", zone: "mindanao_remote" },
  { name: "Davao Oriental", zone: "mindanao_remote" },
  { name: "Dinagat Islands", zone: "mindanao_remote" },
  { name: "Lanao del Norte", zone: "mindanao_remote" },
  { name: "Lanao del Sur", zone: "mindanao_remote" },
  { name: "Maguindanao del Norte", zone: "mindanao_remote" },
  { name: "Maguindanao del Sur", zone: "mindanao_remote" },
  { name: "Marinduque", zone: "mindanao_remote" },
  { name: "Masbate", zone: "mindanao_remote" },
  { name: "Misamis Occidental", zone: "mindanao_remote" },
  { name: "Misamis Oriental", zone: "mindanao_remote" },
  { name: "Palawan", zone: "mindanao_remote" },
  { name: "Romblon", zone: "mindanao_remote" },
  { name: "Sarangani", zone: "mindanao_remote" },
  { name: "South Cotabato", zone: "mindanao_remote" },
  { name: "Sultan Kudarat", zone: "mindanao_remote" },
  { name: "Sulu", zone: "mindanao_remote" },
  { name: "Surigao del Norte", zone: "mindanao_remote" },
  { name: "Surigao del Sur", zone: "mindanao_remote" },
  { name: "Tawi-Tawi", zone: "mindanao_remote" },
  { name: "Zamboanga del Norte", zone: "mindanao_remote" },
  { name: "Zamboanga del Sur", zone: "mindanao_remote" },
  { name: "Zamboanga Sibugay", zone: "mindanao_remote" },
] as const;

const CITY_AND_ALIAS_ZONES: ReadonlyArray<readonly [string, ShippingZone]> = [
  // Metro Manila / NCR cities & aliases (must precede Luzon province substring checks like "Quezon")
  ["metro manila", "metro_manila"],
  ["ncr", "metro_manila"],
  ["national capital", "metro_manila"],
  ["quezon city", "metro_manila"],
  ["makati", "metro_manila"],
  ["taguig", "metro_manila"],
  ["pasig", "metro_manila"],
  ["mandaluyong", "metro_manila"],
  ["paranaque", "metro_manila"],
  ["las pinas", "metro_manila"],
  ["muntinlupa", "metro_manila"],
  ["marikina", "metro_manila"],
  ["pasay", "metro_manila"],
  ["caloocan", "metro_manila"],
  ["malabon", "metro_manila"],
  ["navotas", "metro_manila"],
  ["valenzuela", "metro_manila"],
  ["san juan", "metro_manila"],
  ["pateros", "metro_manila"],
  ["manila", "metro_manila"],
  // Major non-NCR cities that could collide or appear without province name
  ["cagayan de oro", "mindanao_remote"],
  ["general santos", "mindanao_remote"],
  ["davao", "mindanao_remote"],
  ["zamboanga", "mindanao_remote"],
  ["butuan", "mindanao_remote"],
  ["iligan", "mindanao_remote"],
  ["bacolod", "visayas"],
  ["tacloban", "visayas"],
  ["baguio", "luzon"],
  ["angeles", "luzon"],
  ["olongapo", "luzon"],
];

function normalizeProvince(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const EXACT_ZONE_MAP = new Map<string, ShippingZone>(
  PHILIPPINE_PROVINCES.map((p) => [p.name.toLowerCase(), p.zone])
);

// Check remote/mindanao entries first so island provinces never fall into Luzon.
const ORDERED_PROVINCES = [
  ...PHILIPPINE_PROVINCES.filter((p) => p.zone === "mindanao_remote"),
  ...PHILIPPINE_PROVINCES.filter((p) => p.zone === "visayas"),
  ...PHILIPPINE_PROVINCES.filter((p) => p.zone === "luzon"),
];

/**
 * Resolves a Philippine province name (or legacy free-text string) to one of the
 * four shipping zones. Unknown strings fall back safely to `mindanao_remote`.
 */
export function resolveShippingZone(province: string): ShippingZone {
  const normalized = normalizeProvince(province);
  if (!normalized) {
    return "mindanao_remote";
  }

  const exact = EXACT_ZONE_MAP.get(normalized);
  if (exact) {
    return exact;
  }

  for (const [alias, zone] of CITY_AND_ALIAS_ZONES) {
    if (normalized.includes(alias)) {
      return zone;
    }
  }

  const stripped = normalized.replace(/\s+(province|city)$/, "");
  const exactStripped = EXACT_ZONE_MAP.get(stripped);
  if (exactStripped) {
    return exactStripped;
  }

  for (const entry of ORDERED_PROVINCES) {
    if (normalized.includes(entry.name.toLowerCase())) {
      return entry.zone;
    }
  }

  return "mindanao_remote";
}

const DEFAULT_FREE_THRESHOLD_CENTAVOS = 300000; // ₱3,000.00
const DEFAULT_METRO_MANILA_FEE_CENTAVOS = 15000; // ₱150.00
const DEFAULT_LUZON_FEE_CENTAVOS = 20000; // ₱200.00
const DEFAULT_VISAYAS_FEE_CENTAVOS = 30000; // ₱300.00
const DEFAULT_MINDANAO_REMOTE_FEE_CENTAVOS = 35000; // ₱350.00

export interface ShippingRateConfig {
  metroManilaCentavos?: number;
  luzonCentavos?: number;
  visayasCentavos?: number;
  mindanaoRemoteCentavos?: number;
  freeThresholdCentavos?: number;
}

/**
 * Pure Philippine shipping fee calculation shared by server-side order creation
 * and client-side checkout estimate.
 */
export function calculateShippingFeeCentavos(
  province: string,
  subtotalCentavos: number,
  rates?: ShippingRateConfig
): number {
  const freeThreshold =
    rates?.freeThresholdCentavos ?? DEFAULT_FREE_THRESHOLD_CENTAVOS;
  const metroManilaFee =
    rates?.metroManilaCentavos ?? DEFAULT_METRO_MANILA_FEE_CENTAVOS;
  const luzonFee = rates?.luzonCentavos ?? DEFAULT_LUZON_FEE_CENTAVOS;
  const visayasFee = rates?.visayasCentavos ?? DEFAULT_VISAYAS_FEE_CENTAVOS;
  const mindanaoRemoteFee =
    rates?.mindanaoRemoteCentavos ?? DEFAULT_MINDANAO_REMOTE_FEE_CENTAVOS;

  const zone = resolveShippingZone(province);

  if (
    zone === "metro_manila" &&
    freeThreshold > 0 &&
    subtotalCentavos >= freeThreshold
  ) {
    return 0;
  }

  switch (zone) {
    case "metro_manila":
      return metroManilaFee;
    case "luzon":
      return luzonFee;
    case "visayas":
      return visayasFee;
    case "mindanao_remote":
      return mindanaoRemoteFee;
  }
}
