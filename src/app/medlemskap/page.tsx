import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { Bullets, Card, Grid, Hero, Section } from "@/components/v2/ui";
import { formatSek, getMemberships, memberPassPrices, site } from "@/lib/content";
import { bookingUrl, membershipUrl } from "@/lib/links";
import { getPageFaqs } from "@/lib/page-faqs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Medlemskap i House of Awesome",
  description: "Anmäl intresse för Medlemskap för 111 kr eller All inclusive för 1 444 kr per månad i Stora Höga. Anmälan är kostnadsfri och utan bindning.",
  path: "/medlemskap",
});

const memberPrices = [
  ["EWOT", `${formatSek(memberPassPrices.ewot)} per pass`],
  ["Rödljus/PEMF", `${formatSek(memberPassPrices.redlight)} per pass`],
  ["Celloxy IHHT", `${formatSek(memberPassPrices.celloxy)} per pass`],
  ["Celloxy IHHT, 10 pass", "4 444 kr, giltigt i 6 månader från köp"],
  ["Grundintroduktion", "Kostnadsfri"],
  ["Celloxy-körkort", "999 kr inklusive en behandling med terapeut"],
];

export default function Page() {
  return (
    <>
      <Hero eyebrow="House of Awesome i Stora Höga" title="Medlemskap i huset" lead="Vi förbereder två medlemskap för dig som vill boka utrustning på egen hand i Stora Höga. Hos Life Is Awesome kan du redan nu anmäla intresse, kostnadsfritt och utan bindning.">
        <CtaLink href="#medlemskap">Jämför medlemskapen</CtaLink>
        <CtaLink href="#medlemspriser" variant="secondary">Se medlemspriser</CtaLink>
        <CtaLink href={new URL("/auth?next=%2Fmedlem", site.operator.url).href} variant="secondary">Logga in som medlem</CtaLink>
      </Hero>
      <Section id="medlemskap" title="Vilket medlemskap är du intresserad av?" lead="Försäljningen har ännu inte öppnat. När du senare tecknar ett medlemskap gäller sex månaders bindningstid och automatisk månadsbetalning. Alla priser inkluderar 25 % moms." band>
        <Grid cols={2}>
          {getMemberships().map((plan) => (
            <Card key={plan.priceId} title={plan.name} price={`${formatSek(plan.pricePerMonth)}/mån`} text={plan.tagline} featured={plan.featured}>
              <Bullets items={plan.items} />
              <CtaLink href={membershipUrl(plan.priceId, "membership_page")} size="sm" className="mt-auto w-fit">Anmäl intresse för {plan.name}</CtaLink>
            </Card>
          ))}
        </Grid>
      </Section>
      <Section id="medlemspriser" title="Vad kostar ett pass när medlemskapen öppnar?" lead="Med grundmedlemskapet betalar du per pass. Med All inclusive ingår två pass med EWOT per kalendervecka och obegränsat antal pass med rödljus/PEMF.">
        <p className="mx-auto mb-6 max-w-3xl">Medlemspriserna gäller pass du bokar själv. För en behandling med terapeut ser du det ordinarie priset i bokningen. Kontrollera i kassan om du får medlemsrabatt innan du betalar.</p>
        <dl className="mx-auto max-w-3xl divide-y divide-hoa-line">
          {memberPrices.map(([name, price]) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-2 sm:gap-6">
              <dt className="font-semibold">{name}</dt>
              <dd>{price}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Så fungerar det när medlemskapen öppnar" band>
        <Grid cols={2}>
          <Card title="Introduktion och digital nyckel" text="Personalen visar hur utrustningen fungerar och godkänner din kostnadsfria grundintroduktion. För att få tillträde dygnet runt behöver du ett betalt medlemskap, godkänd introduktion och en aktiverad nyckel." />
          <Card title="Celloxy på egen hand" text="Ditt första Celloxy-pass görs med terapeut. När terapeuten godkänt ditt Celloxy-körkort kan du boka enstaka pass och köpa 10-kort i medlemsportalen. Celloxy ingår inte i All inclusive." />
          <Card id="gymmet" title="Kettlebellrummet" text="När du bokar utrustning får du också använda kettlebellrummet under din bokade tid. Rummet rymmer fyra personer samtidigt och har ingen separat bokning." />
          <Card title="Om du behöver avboka" text="Avboka senast 24 timmar före passet för att få tillbaka betalningen, klippet eller platsen i veckokvoten. Vid senare avbokning eller uteblivet besök förbrukas passet." />
        </Grid>
      </Section>
      <Section id="baslager" title="Träna med coach eller boka med terapeut">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <p>Basläger är funktionell träning med kettlebells och vikter, ledd av coach Lucas ”Raw” Eliasson.</p>
          <p>Även utan medlemskap kan du boka utrustning med terapeut under bemannade tider. Då behöver du ingen medlemsintroduktion.</p>
          <CtaLink href={bookingUrl(null, "membership_staffed")}>Se bemannade tider</CtaLink>
        </div>
      </Section>
      <FaqSection items={getPageFaqs("medlemskap")} band />
    </>
  );
}
