import type { EventTypeInfo } from "@/lib/booking/api";

// Massage ligger i husets egen klinik. Kalendern är den enda källan för
// publicering, tider och pris. LIA verifierar rummet och priset hos Stripe.
export const massage = {
  slug: "massage",
  path: "/boka/massage",
  name: "Massage",
  priceId: "treatment_massage_price",
  lead: "Kontakta oss för att få pris och förslag på tider för massage i Stora Höga.",
  link: "Fråga om massage",
} as const;

export function massageClinic(slug: string) {
  return slug === massage.slug ? { clinic_slug: "hoa" } : {};
}

export function canBookMassage(event: EventTypeInfo | undefined): boolean {
  if (event?.slug !== massage.slug || event.location_type !== "in_person" ||
    event.requires_payment !== true || event.payment_mode !== "online" || event.price_id !== massage.priceId ||
    !Number.isSafeInteger(event.duration_minutes) || event.duration_minutes <= 0 ||
    typeof event.price_label_sv !== "string") return false;
  // Samma fasta pris och gränser som massageAmount i LIA:s massage-checkout.
  const match = event.price_label_sv.trim().match(/^([1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+|[1-9]\d*)\s*kr$/i);
  const ore = match ? Number(match[1].replace(/\s/g, "")) * 100 : 0;
  return Number.isSafeInteger(ore) && ore >= 300 && ore <= 99999999;
}
