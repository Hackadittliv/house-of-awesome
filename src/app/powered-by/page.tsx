import { Container } from "@/components/Container";
import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { JsonLd } from "@/components/JsonLd";
import { PoweredByExplorer } from "@/components/powered-by/PoweredByExplorer";
import { Section, Steps } from "@/components/v2/ui";
import { fitStyle } from "@/lib/heading";
import { b2bUrl } from "@/lib/links";
import { getPageFaqs } from "@/lib/page-faqs";
import { POWERED_BY_FACILITIES } from "@/lib/powered-by";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const title = "Powered By anläggningar";

export const metadata = pageMetadata({
  title,
  description:
    "Utforska anläggningar i nätverket Powered By Life Is Awesome i Sverige. Hitta bokningsbara platser och se vilka partners som är på väg in.",
  path: "/powered-by",
});

const networkSteps = [
  {
    label: "Hitta en anläggning",
    text: "Använd Sverigekartan för att se House of Awesome och anslutna partneranläggningar på en samlad plats.",
  },
  {
    label: "Boka med tydlig spårning",
    text: "Varje bokning via kartan eller en partners webbplats får en tydlig källtagg så ersättningen hamnar hos rätt anläggning.",
  },
  {
    label: "Långsiktigt Founder upplägg",
    text: "När en kund bokar vidare hos andra anläggningar i nätverket kan kundens ursprungliga terapeut få del av Life Is Awesomes förmedlingsintäkt.",
  },
];

function facilitiesItemListJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Powered By anläggningar",
    itemListElement: POWERED_BY_FACILITIES.map((facility, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: facility.name,
      ...(facility.websiteUrl ? { url: facility.websiteUrl } : {}),
    })),
  };
}

export default function PoweredByPage() {
  const partnerInquiryHref = b2bUrl("powered_by");

  return (
    <>
      <section className="hoa-surface-dark py-12 md:py-20">
        <Container className="space-y-6">
          <div className="@container max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-hoa-gold">
              Nätverk i Sverige
            </p>
            <h1 className="hoa-h1 text-hoa-ink" style={fitStyle(title)}>
              {title}
            </h1>
            <p className="text-lg leading-relaxed text-hoa-ink-muted md:text-xl">
              Powered By samlar utvalda platser för träning, återhämtning och longevity runt om i Sverige.
              House of Awesome i Stora Höga är navet och fler partneranläggningar kopplas på löpande.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <CtaLink href="#karta">Se anläggningar på kartan</CtaLink>
              <CtaLink href={partnerInquiryHref} variant="secondary">
                Anslut din anläggning
              </CtaLink>
            </div>
          </div>
        </Container>
      </section>

      <Section
        id="karta"
        eyebrow="Översikt"
        title="Anläggningar och partners"
        lead="Klicka på en markör eller ett kort för att se vad som är bokningsbart idag och vilka anläggningar som väntar på sina slutliga bokningslänkar."
        band
      >
        <PoweredByExplorer b2bHref={partnerInquiryHref} />
      </Section>

      <Section
        id="sa-fungerar-det"
        eyebrow="Samarbetsmodell"
        title="Så fungerar Powered By och Founder"
      >
        <Steps steps={networkSteps} />
        <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-hoa-line p-6 md:p-8">
          <h3 className="text-2xl text-hoa-ink">Vill ni ansluta er anläggning?</h3>
          <p className="mt-3 leading-relaxed text-hoa-ink-muted">
            Vi bygger ett öppet nätverk med gemensam bokningskoppling, tydlig källspårning och rättvis
            intäktsdelning baserad på faktiska betalda bokningar. Hör av er så går vi igenom teknik,
            bokningslänk och upplägg tillsammans.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaLink href={partnerInquiryHref}>Läs mer för verksamheter</CtaLink>
            <CtaLink href="/besok" variant="secondary">
              Kontakta oss om partnerskap
            </CtaLink>
          </div>
        </div>
      </Section>

      <FaqSection items={getPageFaqs("powered-by")} band />

      <JsonLd data={facilitiesItemListJsonLd()} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Startsida", path: "/" },
          { name: "Powered By anläggningar", path: "/powered-by" },
        ])}
      />
    </>
  );
}
