import { Container } from "@/components/Container";
import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { WalletLink } from "@/components/WalletLink";
import { Bullets, Card, Grid, Hero, Section, Steps } from "@/components/v2/ui";
import { formatSek, getMemberships, memberPassPrices, site } from "@/lib/content";
import { bookingUrl, membershipUrl } from "@/lib/links";
import { liveSales247, membershipStatus } from "@/lib/membership-sales";
import { getPageFaqs } from "@/lib/page-faqs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Medlemskap i House of Awesome",
  description: "Jämför Medlemskap för 111 kr och All inclusive för 1 444 kr per månad i Stora Höga. Läs om pass, introduktion och villkor hos Life Is Awesome.",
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

function Invitation() {
  return (
    <aside id="inbjudan" aria-labelledby="inbjudan-rubrik" className="scroll-mt-28">
      <Container className="pt-14 md:pt-20">
        <h2 id="inbjudan-rubrik" className="mb-6 text-center text-xl">Så fungerar din inbjudan</h2>
        <Steps steps={[
          {
            label: "Logga in",
            text: "Använd samma verifierade konto hos Life Is Awesome som du fick inbjudan till. Den gäller bara den medlemsnivå du har erbjudits.",
          },
          {
            label: "Kontrollera tiden",
            text: "Inbjudan gäller i sju dagar. Om försäljningen är öppen för dig behöver du påbörja köpet mer än en timme innan inbjudan går ut.",
          },
          {
            label: "Boka introduktion",
            text: "Ingen tid reserveras automatiskt. Efter betalning bokar du själv en kostnadsfri grundintroduktion. Personalen godkänner vilken utrustning du får använda. Den digitala nyckeln aktiveras separat.",
          },
        ]} />
        <div className="mt-6 space-y-3 text-center">
          <p className="text-sm text-hoa-ink-muted">Vid köp betalar du månadsvis i minst sex månader.</p>
          <CtaLink href={new URL("/auth?next=%2Fmedlem%3Finbjudan%3D247", site.operator.url).href} variant="secondary">
            Logga in som inbjuden
          </CtaLink>
        </div>
      </Container>
    </aside>
  );
}

export default function Page() {
  const live = liveSales247();
  return (
    <>
      <Hero eyebrow="House of Awesome i Stora Höga" title="Medlemskap i huset" lead={`Två medlemskap för dig som vill boka utrustning på egen hand i Stora Höga. ${membershipStatus()}`}>
        <CtaLink href="#medlemskap">Jämför medlemskapen</CtaLink>
        <CtaLink href="#medlemspriser" variant="secondary">Se medlemspriser</CtaLink>
        <div className="flex flex-col items-center">
          <CtaLink href={new URL("/auth?next=%2Fmedlem", site.operator.url).href} variant="ghost">Logga in som medlem</CtaLink>
          <WalletLink className="inline-flex min-h-11 items-center font-display text-sm font-medium" />
          {!live && <CtaLink href="#inbjudan" variant="ghost">Jag har en inbjudan</CtaLink>}
        </div>
      </Hero>
      <Section id="medlemskap" title="Vilket medlemskap passar dig?" lead="Vid köp gäller sex månaders bindningstid och automatisk månadsbetalning. Medlemskapet fortsätter månadsvis tills du säger upp det. Alla priser inkluderar 25 % moms." band>
        <Grid cols={2}>
          {getMemberships().map((plan) => (
            <Card key={plan.priceId} title={plan.name} price={`${formatSek(plan.pricePerMonth)}/mån`} text={plan.tagline} featured={plan.featured}>
              <Bullets items={plan.items} />
              <p className="mt-auto font-medium">Minst {formatSek(plan.pricePerMonth * 6)} under sex månader.</p>
              <CtaLink href={membershipUrl(plan.priceId, "membership_page")} size="sm" className="w-fit">{live ? "Välj" : "Anmäl intresse för"} {plan.name}</CtaLink>
            </Card>
          ))}
        </Grid>
      </Section>
      {!live && <Invitation />}
      <Section id="medlemspriser" title="Vad kostar ett pass?" lead="Med grundmedlemskapet betalar du per pass. Med All inclusive ingår två pass med EWOT per kalendervecka och obegränsat antal pass med rödljus/PEMF.">
        <p className="mx-auto mb-6 max-w-3xl">Priserna per pass gäller när du bokar själv i medlemskalendern. För bemannade tjänster gäller ordinarie priser om ingen rabatt visas i kassan.</p>
        <dl className="mx-auto max-w-3xl divide-y divide-hoa-line">
          {memberPrices.map(([name, price]) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-2 sm:gap-6">
              <dt className="font-semibold">{name}</dt>
              <dd>{price}</dd>
            </div>
          ))}
        </dl>
        <div className="mx-auto mt-6 max-w-3xl space-y-3">
          <p>För medlemsrabatt på utvalda bemannade tjänster behöver du boka hos Life Is Awesome med samma mejladress som på ditt konto. Rabatten gäller inte externa utövare eller event.</p>
          <CtaLink href={new URL("/auth?next=%2Fboka", site.operator.url).href} variant="secondary">Logga in för att boka en bemannad tid</CtaLink>
          <p><CtaLink href={new URL("/villkor#medlemskap-247", site.operator.url).href} variant="ghost">Läs medlemsvillkoren hos Life Is Awesome</CtaLink></p>
        </div>
      </Section>
      <Section title="Så fungerar medlemskapet" band>
        <Grid cols={2}>
          <Card title="Introduktion och digital nyckel" text="Efter betalning bokar du själv din kostnadsfria grundintroduktion. Personalen visar utrustningen och godkänner vilka delar du får använda på egen hand. För tillträde dygnet runt krävs också en aktiverad digital nyckel." />
          <Card title="Celloxy på egen hand" text="När tjänsten är öppen bokar du Celloxy-körkortet i medlemskalendern hos Life Is Awesome efter godkänd grundintroduktion. Första behandlingen med terapeut ingår. Efter terapeutens godkännande kan du boka egna pass och köpa tiokort. Celloxy ingår inte i All inclusive." />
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
