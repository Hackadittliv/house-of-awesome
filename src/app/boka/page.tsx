import { ReferralLink as Link } from "@/components/ReferralLink";

import { Container } from "@/components/Container";
import { PageHeader } from "@/components/PageHeader";
import { WalletLink } from "@/components/WalletLink";
import { BookingUnavailable } from "@/components/booking/BookingUnavailable";
import { CancelLinkForwarder } from "@/components/booking/CancelLinkForwarder";
import { TherapistDirectory } from "@/components/booking/TherapistDirectory";
import { AgreedActivity } from "@/components/giftcard/AgreedActivity";
import { ANNE_BOOKING_URL, anneRequestDetail } from "@/lib/anne";
import { bookingEnabled } from "@/lib/booking/config";
import { bookingCopy as t } from "@/lib/booking/copy";
import { massage } from "@/lib/booking/massage";
import { optionDetail } from "@/lib/booking/offer-line";
import { formatDuration, getBookableServices, getInquiryServices } from "@/lib/content";
import { longevity } from "@/lib/longevity-content";
import { REBECCA } from "@/lib/rebecca";
import { pageMetadata } from "@/lib/seo";
import type { Service } from "@/lib/types";

export const metadata = pageMetadata({
  title: t.listTitle,
  description: t.listLead,
  path: "/boka",
});

// Tid och pris när de finns, annars tjänstens befintliga ingress. Inga påhittade priser.
function inquiryDetail(service: Service): string | null {
  const facts = [formatDuration(service), service.priceLabel].filter(Boolean).join(" · ");
  if (facts) return facts;
  const lead = service.lead.trim();
  return lead || null;
}

// Egna förfrågningsadresser. De ligger inte i tjänstekatalogen, eftersom en katalogpost
// också skulle skapa en sida under /boka/[slug].
const personRequests = [
  {
    id: "rebecca",
    name: `${REBECCA.service} hos ${REBECCA.name}`,
    href: REBECCA.requestPath,
    detail: optionDetail(REBECCA.options),
  },
  {
    id: "anne",
    name: "Rådgivning hos Anne Wevers",
    href: ANNE_BOOKING_URL,
    detail: anneRequestDetail(longevity.anne.secondaryCta?.heading, longevity.anne.lead),
  },
] as const;

export default function BookingIndexPage() {
  const bookable = getBookableServices();
  const inquiry = [
    ...getInquiryServices().map((service) => ({
      id: service.slug,
      name: service.name,
      href: `/boka/forfragan?tjanst=${service.slug}`,
      detail: inquiryDetail(service),
    })),
    ...personRequests,
    { id: massage.slug, name: massage.name, href: massage.path, detail: "Fråga om pris och tid" },
  ];

  return (
    <Container className="space-y-14 py-16 md:py-24">
      <CancelLinkForwarder />
      <PageHeader eyebrow="Bokning" title={t.listTitle} lead={t.listLead} />

      <aside aria-label="Min plånbok" className="mx-auto flex max-w-3xl flex-col items-start gap-4 border-y border-hoa-line py-5 sm:flex-row sm:items-center sm:gap-6">
        <div className="space-y-1 text-sm leading-relaxed text-hoa-ink-muted">
          <p className="font-medium text-hoa-ink">Logga in hos Life Is Awesome. Du behöver inget 24/7-medlemskap.</p>
          <p>
            Se saldot på presentkort som är kopplade till ditt konto och vilka aktiviteter dina personliga klipp gäller för.
            Varje klipp gäller bara för dig och den angivna aktiviteten. Klippen fungerar inte som ett fritt saldo.
          </p>
          <p>
            Som hälsoambassadör ser du din godkända Awesome-kredit separat.
          </p>
        </div>
        <WalletLink className="inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-full border border-hoa-line px-6 font-display text-sm font-medium hover:bg-hoa-hover sm:w-auto" />
      </aside>

      {!bookingEnabled ? (
        <div className="mx-auto max-w-2xl">
          <BookingUnavailable slug={null} />
        </div>
      ) : (
        <>
          <section aria-labelledby="bookable" className="space-y-5">
            <h2 id="bookable" className="text-2xl text-hoa-ink">
              {t.listBookableHeading}
            </h2>
            <div id="presentkort" className="max-w-3xl scroll-mt-32 space-y-3 text-hoa-ink-muted">
              <p>
                <strong className="text-hoa-ink">Ditt presentkort gäller hos Life Is Awesome.</strong> Välj en tjänst med betalning online och en ledig tid.
                Ange koden före betalning. Pengar som blir över finns kvar på presentkortet.
                Kostar besöket mer betalar du mellanskillnaden med kort.
              </p>
              <AgreedActivity />
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {bookable.map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/boka/${service.slug}`}
                    className="flex h-full flex-col gap-2 rounded-lia-lg border border-hoa-line bg-hoa-card p-5 transition-colors hover:border-hoa-gold"
                  >
                    <span className="font-display text-lg text-hoa-ink">{service.name}</span>
                    <span className="text-sm text-hoa-ink-muted">
                      {[formatDuration(service), service.priceLabel].filter(Boolean).join(" · ")}
                    </span>
                    <span className="mt-auto pt-2 text-sm text-hoa-gold">{t.chooseTime}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <TherapistDirectory />

          <section aria-labelledby="request" className="space-y-5">
            <div className="space-y-2">
              <h2 id="request" className="text-2xl text-hoa-ink">
                {t.listRequestHeading}
              </h2>
              <p className="text-hoa-ink-muted">{t.listRequestLead}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {inquiry.map((service) => (
                <li key={service.id}>
                  <Link
                    href={service.href}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-lia-md border border-hoa-line px-4 py-3 text-hoa-ink transition-colors hover:border-hoa-gold"
                  >
                    <span className="min-w-0">
                      <span className="block">{service.name}</span>
                      {service.detail ? (
                        <span className="mt-1 block text-sm text-hoa-ink-muted">{service.detail}</span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-sm text-hoa-gold">{t.sendRequest}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </Container>
  );
}
