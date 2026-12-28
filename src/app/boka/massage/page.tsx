import { Container } from "@/components/Container";
import { PageHeader } from "@/components/PageHeader";
import { ReferralLink as Link } from "@/components/ReferralLink";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { bookingEnabled } from "@/lib/booking/config";
import { bookingCopy as t } from "@/lib/booking/copy";
import { massage } from "@/lib/booking/massage";
import { site } from "@/lib/content";
import { telUrl } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Massage i Stora Höga",
  description: massage.lead,
  path: massage.path,
});

export default function MassagePage() {
  return (
    <Container className="py-16 md:py-24">
      <div className="mx-auto max-w-3xl space-y-8">
        <nav aria-label="Brödsmulor" className="text-sm text-hoa-ink-muted">
          <Link href="/boka" className="hover:text-hoa-gold">{t.backToServices}</Link>
        </nav>
        <PageHeader eyebrow={site.name} title={massage.name} lead={`${site.address.street}, ${site.address.city}`} />
        {bookingEnabled ? (
          <BookingFlow slug={massage.slug} serviceName={massage.name} healthDeclaration={false} />
        ) : (
          <div className="space-y-2">
            <p>{t.massageUnavailable}</p>
            <a href={telUrl()} className="inline-flex min-h-11 items-center text-hoa-gold underline">{site.contact.phoneDisplay}</a>
          </div>
        )}
      </div>
    </Container>
  );
}
