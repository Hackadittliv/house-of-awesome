import { LIA_ORIGIN } from "@/lib/referral";

export type PoweredByStatus = "active" | "partner_link_pending" | "coming_soon";
export type PoweredByRole = "flagship" | "partner";
export type PoweredBySource = "partner_site" | "powered_by_map" | "direct";

export interface PoweredByCoordinates {
  lat: number;
  lng: number;
}

export interface PoweredByFacility {
  slug: string;
  name: string;
  status: PoweredByStatus;
  role: PoweredByRole;
  city: string;
  region: string;
  address: string | null;
  coordinates: PoweredByCoordinates | null;
  websiteUrl: string | null;
  bookingUrl: string | null;
  offerings: string[];
  summary: string;
  pendingFields: string[];
}

export interface PoweredByAttribution {
  source: PoweredBySource | null;
  partnerSlug: string | null;
  founderCode: string | null;
}

export interface PoweredByCommissionRates {
  /** Provisionsnivå i räntepunkter (1500 = 15 %) vid bokning via partner eller karta. */
  partnerBookingRateBps: number;
  /** Andel av LIA:s provisionsintäkt i räntepunkter (1500 = 15 %) till kundens Founder. */
  founderShareOfLiaRevenueBps: number;
  /** Valbar kreditbonus i räntepunkter (2000 = +20 % i plånboken) för kalkylstöd. */
  walletCreditBonusBps: number;
}

export interface PoweredByCommissionInput {
  source: PoweredBySource;
  grossAmountOre: number;
  paymentStatus: "paid" | "pending" | "refunded" | "cancelled";
  originPartnerSlug: string | null;
  bookingFacilitySlug: string;
  founderCode: string | null;
  isSelfPurchase?: boolean;
}

export interface PoweredByCommissionBreakdown {
  eligible: boolean;
  reason: string | null;
  source: PoweredBySource;
  grossAmountOre: number;
  partnerPayoutOre: number;
  liaRevenueOre: number;
  founderPayoutOre: number;
  founderWalletPreviewOre: number;
}

export interface PoweredByLedgerRow {
  createdAt: string;
  bookingRef: string;
  source: PoweredBySource;
  originPartnerSlug: string | null;
  bookingFacilitySlug: string;
  founderCode: string | null;
  grossAmountOre: number;
  partnerPayoutOre: number;
  liaRevenueOre: number;
  founderPayoutOre: number;
  status: "pending" | "approved" | "paid" | "void";
}

export const DEFAULT_POWERED_BY_RATES: PoweredByCommissionRates = {
  partnerBookingRateBps: 1500,
  founderShareOfLiaRevenueBps: 1500,
  walletCreditBonusBps: 2000,
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_SOURCES = new Set<PoweredBySource>(["partner_site", "powered_by_map", "direct"]);

/**
 * Samlad anläggningslista för Powered By.
 * Endast verifierade adresser och länkar fylls i här.
 * Väntande partnerlänkar ligger som tomma fält i pendingFields tills partnern bekräftat sin länk.
 */
export const POWERED_BY_FACILITIES: PoweredByFacility[] = [
  {
    slug: "house-of-awesome",
    name: "House of Awesome",
    status: "active",
    role: "flagship",
    city: "Stora Höga",
    region: "Västra Götaland",
    address: "Brålandsvägen 29, 444 60 Stora Höga",
    coordinates: { lat: 57.997, lng: 11.838 },
    websiteUrl: "https://houseofawesome.se/",
    bookingUrl: "/boka",
    offerings: ["Tryckkammare", "Celloxy IHHT", "EWOT", "Rödljus", "Gym"],
    summary: "Flaggskeppshuset i Stora Höga med tryckkammare, Celloxy IHHT, EWOT, rödljus, gym och samtalsrum.",
    pendingFields: [],
  },
  {
    slug: "vilopunkt",
    name: "Vilopunkt",
    status: "partner_link_pending",
    role: "partner",
    city: "Göteborg",
    region: "Västra Götaland",
    address: null,
    coordinates: { lat: 57.624, lng: 11.933 },
    websiteUrl: "https://vilopunkt.se/",
    bookingUrl: null,
    offerings: ["Återhämtning", "Longevity"],
    summary: "Partneranläggning i Göteborg. Direkt bokningslänk kopplas på så snart partnerlänken är bekräftad.",
    pendingFields: ["bookingUrl", "confirmedOfferings"],
  },
  {
    slug: "ir-bootlabs",
    name: "IR Bootlabs",
    status: "coming_soon",
    role: "partner",
    city: "Kommer snart",
    region: "Sverige",
    address: null,
    coordinates: null,
    websiteUrl: null,
    bookingUrl: null,
    offerings: [],
    summary: "Förberedd plats i nätverket. Ort, utbud och direkt bokningslänk aktiveras när partnerunderlaget är inne.",
    pendingFields: ["city", "coordinates", "websiteUrl", "bookingUrl", "confirmedOfferings"],
  },
  {
    slug: "anayah",
    name: "Anayah",
    status: "coming_soon",
    role: "partner",
    city: "Kommer snart",
    region: "Sverige",
    address: null,
    coordinates: null,
    websiteUrl: null,
    bookingUrl: null,
    offerings: [],
    summary: "Förberedd plats i nätverket. Ort, utbud och direkt bokningslänk aktiveras när partnerunderlaget är inne.",
    pendingFields: ["city", "coordinates", "websiteUrl", "bookingUrl", "confirmedOfferings"],
  },
];

export function normalizePoweredBySlug(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 64 || !SLUG_RE.test(normalized)) return null;
  return normalized;
}

export function getPoweredByFacility(slug: string): PoweredByFacility | undefined {
  const normalized = normalizePoweredBySlug(slug);
  if (!normalized) return undefined;
  return POWERED_BY_FACILITIES.find((item) => item.slug === normalized);
}

export function parsePoweredByAttribution(search: string): PoweredByAttribution {
  const params = new URLSearchParams(search);
  const rawSource = params.get("pb_source")?.trim().toLowerCase() ?? "";
  const source = VALID_SOURCES.has(rawSource as PoweredBySource) ? (rawSource as PoweredBySource) : null;
  const partnerSlug = normalizePoweredBySlug(params.get("pb_partner"));
  const founderCode = normalizePoweredBySlug(params.get("pb_founder"));

  return { source, partnerSlug, founderCode };
}

export function buildPoweredByBookingUrl(
  baseUrl: string,
  options: {
    source: PoweredBySource;
    partnerSlug: string;
    founderCode?: string | null;
    origin?: string;
  },
): string {
  const isInternal = baseUrl.startsWith("/") && !baseUrl.startsWith("//");
  const fallbackOrigin = options.origin ?? "https://houseofawesome.se";
  const url = new URL(baseUrl, fallbackOrigin);
  const partnerSlug = normalizePoweredBySlug(options.partnerSlug);
  const founderCode = normalizePoweredBySlug(options.founderCode ?? null);

  if (!url.searchParams.has("pb_source")) url.searchParams.set("pb_source", options.source);
  if (partnerSlug && !url.searchParams.has("pb_partner")) url.searchParams.set("pb_partner", partnerSlug);
  if (founderCode && !url.searchParams.has("pb_founder")) url.searchParams.set("pb_founder", founderCode);
  if (!url.searchParams.has("utm_source")) url.searchParams.set("utm_source", "powered_by");
  if (!url.searchParams.has("utm_medium")) url.searchParams.set("utm_medium", options.source);
  if (partnerSlug && !url.searchParams.has("utm_campaign")) url.searchParams.set("utm_campaign", partnerSlug);

  return isInternal ? url.pathname + url.search + url.hash : url.href;
}

export function buildPartnerEmbedSnippet(partnerSlug: string, targetPath = "/boka"): {
  href: string;
  htmlSnippet: string;
} {
  const safeSlug = normalizePoweredBySlug(partnerSlug) ?? "partner";
  const cleanPath = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  const href = buildPoweredByBookingUrl(`${LIA_ORIGIN}${cleanPath}`, {
    source: "partner_site",
    partnerSlug: safeSlug,
    origin: LIA_ORIGIN,
  });
  const htmlSnippet = `<a href="${href}" rel="noopener">Boka via Powered By Life Is Awesome</a>`;
  return { href, htmlSnippet };
}

function percentBps(amountOre: number, bps: number): number {
  if (amountOre <= 0 || bps <= 0) return 0;
  return Math.round((amountOre * bps) / 10_000);
}

/**
 * Beräknar provisionsfördelning i hela ören.
 * Regler:
 * 1. Endast betalda köp (paymentStatus === "paid") ger ersättning. Egna köp ger 0 kr.
 * 2. partner_site: kund bokar hos LIA/HOA från partnersida => partner får partnerBookingRateBps (15 %).
 * 3. powered_by_map: kund bokar hos partner via Powered By karta => LIA får partnerBookingRateBps (15 %).
 * 4. Founder: om kunden har en registrerad Founder och LIA har en provisionsintäkt (liaRevenueOre > 0),
 *    får Founder founderShareOfLiaRevenueBps (15 %) av LIA:s intäkt.
 */
export function calculatePoweredByCommission(
  input: PoweredByCommissionInput,
  rates: PoweredByCommissionRates = DEFAULT_POWERED_BY_RATES,
): PoweredByCommissionBreakdown {
  const gross = Math.max(0, Math.round(input.grossAmountOre));
  const founderCode = normalizePoweredBySlug(input.founderCode);
  const originPartner = normalizePoweredBySlug(input.originPartnerSlug);

  if (input.paymentStatus !== "paid") {
    return {
      eligible: false,
      reason: "payment_not_paid",
      source: input.source,
      grossAmountOre: gross,
      partnerPayoutOre: 0,
      liaRevenueOre: 0,
      founderPayoutOre: 0,
      founderWalletPreviewOre: 0,
    };
  }

  if (input.isSelfPurchase) {
    return {
      eligible: false,
      reason: "self_purchase_excluded",
      source: input.source,
      grossAmountOre: gross,
      partnerPayoutOre: 0,
      liaRevenueOre: 0,
      founderPayoutOre: 0,
      founderWalletPreviewOre: 0,
    };
  }

  if (gross <= 0) {
    return {
      eligible: false,
      reason: "zero_amount",
      source: input.source,
      grossAmountOre: 0,
      partnerPayoutOre: 0,
      liaRevenueOre: 0,
      founderPayoutOre: 0,
      founderWalletPreviewOre: 0,
    };
  }

  let partnerPayoutOre = 0;
  let liaRevenueOre = 0;

  if (input.source === "partner_site" && originPartner) {
    partnerPayoutOre = percentBps(gross, rates.partnerBookingRateBps);
    liaRevenueOre = Math.max(0, gross - partnerPayoutOre);
  } else if (input.source === "powered_by_map") {
    liaRevenueOre = percentBps(gross, rates.partnerBookingRateBps);
  } else if (input.source === "direct") {
    liaRevenueOre = 0;
  }

  // Founder får andel av LIA:s mottagna provisionsintäkt vid förmedling i nätverket.
  const founderBaseOre = input.source === "powered_by_map" ? liaRevenueOre : 0;
  const founderPayoutOre = founderCode ? percentBps(founderBaseOre, rates.founderShareOfLiaRevenueBps) : 0;
  const founderWalletPreviewOre =
    founderPayoutOre > 0 ? founderPayoutOre + percentBps(founderPayoutOre, rates.walletCreditBonusBps) : 0;

  return {
    eligible: partnerPayoutOre > 0 || liaRevenueOre > 0 || founderPayoutOre > 0,
    reason: null,
    source: input.source,
    grossAmountOre: gross,
    partnerPayoutOre,
    liaRevenueOre,
    founderPayoutOre,
    founderWalletPreviewOre,
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  return /[";\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function formatSek(ore: number): string {
  return (ore / 100).toFixed(2).replace(".", ",");
}

export function poweredByLedgerToCsv(rows: PoweredByLedgerRow[]): string {
  const header = [
    "Datum",
    "Bokning",
    "Källa",
    "Partner",
    "Anläggning",
    "Founder",
    "Brutto kr",
    "Partnerprovision kr",
    "LIA intäkt kr",
    "Founder andel kr",
    "Status",
  ];
  const lines = rows.map((row) =>
    [
      row.createdAt.slice(0, 10),
      row.bookingRef,
      row.source,
      row.originPartnerSlug ?? "",
      row.bookingFacilitySlug,
      row.founderCode ?? "",
      formatSek(row.grossAmountOre),
      formatSek(row.partnerPayoutOre),
      formatSek(row.liaRevenueOre),
      formatSek(row.founderPayoutOre),
      row.status,
    ]
      .map(escapeCsvCell)
      .join(";"),
  );
  return [header.join(";"), ...lines].join("\n");
}
