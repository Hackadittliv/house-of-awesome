import { ReferralLink as Link } from "@/components/ReferralLink";
import { notFound } from "next/navigation";

import { WalletLink } from "@/components/WalletLink";
import { Container } from "@/components/Container";
import { Eyebrow } from "@/components/Eyebrow";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { BookingUnavailable } from "@/components/booking/BookingUnavailable";
import { RequestForm } from "@/components/booking/RequestForm";
import { bookingEnabled } from "@/lib/booking/config";
import { bookingCopy as t } from "@/lib/booking/copy";
import { getService, getServices, servicesSnapshot } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

const personalPassServices = new Set(["ewot-15", "ihht-50", "redlight-20", "hbot-60", "hbot-80", "coaching-45"]);

export function generateStaticParams() {
  return getServices().map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps<"/boka/[slug]">) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  return pageMetadata({
    title: `Boka ${service.shortName}`,
    description: service.lead,
    path: `/boka/${service.slug}`,
  });
}

export default async function BookServicePage({ params }: PageProps<"/boka/[slug]">) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();
  const showPersonalPass = service.bookable && personalPassServices.has(slug)
    && servicesSnapshot.services.some((event) => event.slug === slug && event.requires_payment);

  return (
    <Container className="py-16 md:py-24">
      <div className="mx-auto max-w-3xl space-y-8">
        <nav aria-label="Brödsmulor" className="text-sm text-hoa-ink-muted">
          <Link href="/boka" className="hover:text-hoa-gold">
            {t.backToServices}
          </Link>
        </nav>
        <header className="space-y-3">
          <Eyebrow>{service.bookable ? t.listBookableHeading : t.listRequestHeading}</Eyebrow>
          <h1 className="text-3xl leading-tight text-hoa-ink md:text-5xl">{service.name}</h1>
          <p className="text-lg leading-relaxed text-hoa-ink-muted">{service.lead}</p>
        </header>

        {showPersonalPass && (
          <p className="text-sm leading-relaxed text-hoa-ink-muted">
            Har du redan ett personligt klipp för just den här aktiviteten på {service.durationMinutes} minuter?
            Öppna <WalletLink className="font-semibold underline" /> hos Life Is Awesome och välj <strong>Boka tid</strong> på rätt kort.
          </p>
        )}
        {!bookingEnabled ? (
          <BookingUnavailable slug={service.bookable ? service.slug : null} />
        ) : service.bookable ? (
          <BookingFlow slug={service.slug} serviceName={service.name} healthDeclaration={Boolean(service.healthDeclaration)} />
        ) : (
          <div className="space-y-4">
            <p className="text-hoa-ink-muted">{t.listRequestLead}</p>
            <RequestForm serviceSlug={service.slug} serviceName={service.name} />
          </div>
        )}
      </div>
    </Container>
  );
}
