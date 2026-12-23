import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { Card, Grid, Hero, Section, Soon, Steps } from "@/components/v2/ui";
import { liveSales247 } from "@/lib/membership-sales";
import { getPageFaqs } from "@/lib/page-faqs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "24/7-klinik",
  description: "Läs om våra planer för obemannade kliniker med rödljus och Zazen Scalar.",
  path: "/klinik-24-7",
});

export default function Page() {
  return (
    <>
      <Hero eyebrow="Obemannad longevity-klinik" title="Longevity dygnet runt" lead="Vi planerar mindre, obemannade kliniker med rödljus och Zazen Scalar. Söker du medlemskap i vårt hus i Stora Höga?">
        <CtaLink href="/medlemskap">Se medlemskap i Stora Höga</CtaLink>
        {!liveSales247() && <CtaLink href="/medlemskap#inbjudan" variant="ghost">Jag har en inbjudan till huset</CtaLink>}
      </Hero>
      <Section>
        <Grid>
          <Card label="Återhämtning" title="Rödljussäng" text="15 minuter helkroppsljus." />
          <Card label="Fältet" title="Zazen Scalar 300 Core" text="Varje klinik har ett eget Scalar-fält." />
          <Card label="Påfyllning" title="Kaffe & hälsoprodukter" text="Vårt eget longevity-kaffe för 30 kr och ett utvalt sortiment i automaten." />
        </Grid>
      </Section>
      <Section eyebrow="Så fungerar det" title="Så planeras ett besök på en framtida klinik" band>
        <Steps steps={[
          { label: "Körkort", text: "En introduktion i House of Awesome eller digitalt." },
          { label: "Boka", text: "Välj tid i appen. Dörren öppnas med mobilen." },
          { label: "Följ ditt protokoll", text: "Pass och resultat loggas i medlemsportalen." },
        ]} />
        <div className="mt-8 text-center"><Soon>Appen och klinikerna är under planering</Soon></div>
      </Section>
      <FaqSection items={getPageFaqs("klinik-24-7")} />
    </>
  );
}
