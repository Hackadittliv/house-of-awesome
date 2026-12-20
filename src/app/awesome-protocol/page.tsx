import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { Card, Grid, Hero, Section, Steps } from "@/components/v2/ui";
import { formatDuration, getService } from "@/lib/content";
import { bookingUrl } from "@/lib/links";
import { getPageFaqs } from "@/lib/page-faqs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "The Awesome Protocol",
  description: "Vårt signaturpass på 60 minuter: kraft, syre och ljus i Zazen Scalar-fältet.",
  path: "/awesome-protocol",
});

export default function Page() {
  return (
    <>
      <Hero eyebrow="Signaturpass" title="The Awesome Protocol" lead="60 minuter, tre steg. Ett komplett pass för styrka, kondition och återhämtning.">
        <CtaLink href={bookingUrl("awesome-protocol", "protocol_hero")}>Boka ett provpass</CtaLink>
      </Hero>
      <Section>
        <Steps steps={[
          { label: "Ca 25 min", title: "Kraft", text: "Kettlebells och funktionell styrka för hela kroppen." },
          { label: "Ca 20 min", title: "Syre", text: "EWOT, intervallträning med högkoncentrerat syre via mask." },
          { label: "15 min", title: "Ljus", text: "Rödljus som avslut. Ett skönt sätt att varva ner." },
        ]} />
        <p className="mt-8 text-center text-sm text-hoa-ink-muted">Vill du boka hela signaturpasset med coach hjälper vi dig att hitta en tid.</p>
      </Section>
      <Section band>
        <Grid cols={4}>
          <Card title="För vem" text="Dig som vill få ut mest av lite tid, oavsett ålder eller träningsvana." />
          <Card title="Hur ofta" text="En till två gånger i veckan räcker långt." />
          <Card title="Första gången" text="Vi går igenom allt med dig och mäter din startpunkt med InBody." />
          <Card title="Priser för separata pass">
            <dl className="space-y-3 text-sm leading-relaxed text-hoa-ink/80">
              {["ewot-15", "redlight-20"].map(getService).map(service => service && (
                <div key={service.slug}>
                  <dt className="font-semibold">{[service.shortName, formatDuration(service)].filter(Boolean).join(", ")}</dt>
                  <dd>{service.priceLabel ?? "Enligt förfrågan"}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Grid>
      </Section>
      <FaqSection items={getPageFaqs("awesome-protocol")} />
    </>
  );
}
