import {
  HEALTH_DISCLAIMER,
  formatAddress,
  formatDuration,
  formatSek,
  getBookableServices,
  getInquiryServices,
  getMemberships,
  site,
} from "@/lib/content";
import { bookingUrl } from "@/lib/links";
import { membershipStatus } from "@/lib/membership-sales";
import { REBECCA } from "@/lib/rebecca";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const bookable = getBookableServices()
    .map((service) => {
      const facts = [formatDuration(service), service.priceLabel].filter(Boolean).join(". ");
      return `- [${service.name}](${absoluteUrl(`/tjanster/${service.slug}`)}): ${service.lead} ${facts}. Boka: ${bookingUrl(service.slug, "llms")}`;
    })
    .join("\n");

  const inquiry = getInquiryServices()
    .map((service) => `- [${service.name}](${absoluteUrl(`/tjanster/${service.slug}`)}): ${service.lead}`)
    .join("\n");

  const healingOptions = REBECCA.options.map((option) => `${option.label}, ${option.price}`).join(". ");

  const memberships = getMemberships()
    .map((plan) => `- ${plan.name}: ${formatSek(plan.pricePerMonth)} per månad. Minst ${formatSek(plan.pricePerMonth * 6)} under sex månader. ${plan.items.join(", ")}.`)
    .join("\n");

  const body = `# ${site.name}

> ${site.description}

${site.name} är ett hus för träning, återhämtning och longevity på ${formatAddress()}, i Stenungsunds kommun. Huset drivs av ${site.operator.legalName} (org.nr ${site.operator.orgNr}), som också driver ${site.operator.url}. Tidigare namn: ${site.formerName}. Bokning och betalning sker via Life Is Awesome. Den ordinarie kalendern gäller bemannade tider. För obemannade pass krävs betalt medlemskap och godkänd introduktion.

## Kontakt

- Adress: ${formatAddress()}
- Telefon: ${site.contact.phoneDisplay}
- Mejl: ${site.contact.email}
- Öppettider: ${site.hours.members} ${site.hours.staffed}

## Tjänster att boka direkt

${bookable}

## Tjänster efter förfrågan

${inquiry}

- [${REBECCA.service} hos ${REBECCA.name}](${absoluteUrl(REBECCA.requestPath)}): ${healingOptions}. Bokas efter förfrågan.

## Medlemskap (6 månaders bindningstid, automatisk månadsbetalning inklusive 25 % moms)

${membershipStatus()} Läs mer på ${absoluteUrl("/medlemskap")}. Medlemsvillkor finns hos ${site.operator.url}/villkor#medlemskap-247.

${memberships}

## Sidor

- [Tjänster](${absoluteUrl("/tjanster")})
- [Medlemskap](${absoluteUrl("/medlemskap")})
- [Om huset](${absoluteUrl("/om")})
- [Besök och kontakt](${absoluteUrl("/besok")})
- [Behovsanalys](${absoluteUrl("/behovsanalys")}): Personlig uppföljning eller hjälp med utrustning för hem och verksamhet.
- [Frågor och svar](${absoluteUrl("/faq")})
- [Integritetspolicy](${absoluteUrl("/integritetspolicy")})

## Viktigt

${HEALTH_DISCLAIMER}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
