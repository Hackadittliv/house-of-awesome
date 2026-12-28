import { liaSupabaseAnonKey, liaSupabaseUrl } from "@/lib/booking/config";

export type BookingGiftCard = { code: string; balanceOre: number };
type LookupResult = { card: BookingGiftCard } | { error: "giftInvalid" | "giftExpired" | "giftEmpty" | "giftUnavailable" };

// Samma format som LIA:s create-checkout. Saldot är bara en förhandsvisning.
export function validGiftCode(code: string): boolean {
  return /^[A-Z0-9-]{6,40}$/.test(code);
}

export async function lookupBookingGiftCard(input: string, signal: AbortSignal): Promise<LookupResult> {
  const code = input.trim().toUpperCase();
  if (!validGiftCode(code)) return { error: "giftInvalid" };
  const response = await fetch(liaSupabaseUrl + "/rest/v1/rpc/lookup_gift_card", {
    method: "POST",
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: {
      apikey: liaSupabaseAnonKey,
      Authorization: "Bearer " + liaSupabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_code: code }),
    signal,
  });
  if (!response.ok) return { error: "giftUnavailable" };
  const data = await response.json();
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { error: "giftInvalid" };
  if (row.status === "expired") return { error: "giftExpired" };
  if (row.status === "depleted") return { error: "giftEmpty" };
  if (row.status !== "active") return { error: "giftInvalid" };
  if (row.expires_at != null) {
    const expires = Date.parse(row.expires_at);
    if (!Number.isFinite(expires)) return { error: "giftUnavailable" };
    if (expires <= Date.now()) return { error: "giftExpired" };
  }
  const balanceOre = row.remaining_amount_ore;
  if (!Number.isSafeInteger(balanceOre)) return { error: "giftUnavailable" };
  if (balanceOre <= 0) return { error: "giftEmpty" };
  return { card: { code, balanceOre } };
}

// Prisraden från get-availability kan även innehålla ett lägre klippkortspris.
// Räkna bara på ett fast pris eller ett uttryckligt styckpris i kronor.
export function singlePriceOre(label: string | null): number | null {
  if (!label) return null;
  const match = label.trim().match(/(?:^|,\s*styckpris\s+)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:,(\d{2}))?\s*kr$/i);
  if (!match) return null;
  const ore = Number(match[1].replace(/\s/g, "")) * 100 + Number(match[2] ?? 0);
  return Number.isSafeInteger(ore) && ore > 0 ? ore : null;
}

export function formatOre(ore: number): string {
  return (ore / 100).toLocaleString("sv-SE", { minimumFractionDigits: ore % 100 ? 2 : 0 }) + " kr";
}

export function giftEstimate(card: BookingGiftCard | undefined, label: string | null) {
  const price = singlePriceOre(label);
  if (!card || !price) return null;
  const applied = Math.min(price, card.balanceOre);
  const due = price - applied;
  return { price, applied, due, left: card.balanceOre - applied, belowMinimum: due > 0 && due < 300 };
}
