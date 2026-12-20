import { CtaLink } from "@/components/CtaLink";
import { FaqSection } from "@/components/FaqSection";
import { Bullets, Card, Grid, Hero, Section } from "@/components/v2/ui";
import { formatDuration, formatSek, getService, memberPassPrices, site } from "@/lib/content";
import { SHORT_CALL_SLUG, bookingUrl, inquiryUrl } from "@/lib/links";
import { getPageFaqs } from "@/lib/page-faqs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Longevity-behandlingar",
  description: "Jämför tid och pris för Celloxy IHHT, tryckkammare, rödljus med PEMF och EWOT. Boka ett bemannat pass hos House of Awesome i Stora Höga.",
  path: "/longevity-behandlingar",
});

function SessionOption({ slug, placement }: { slug: string; placement: string }) {
  const service = getService(slug);
  if (!service) return null;
  const duration = formatDuration(service);

  return (
    <div className="space-y-2 border-t border-hoa-line pt-4">
      <p className="font-semibold text-hoa-ink">{duration ? `Bemannat pass · ${duration}` : "Bemannat pass"}</p>
      <dl className="text-sm leading-relaxed text-hoa-ink">
        <dt className="text-hoa-ink-muted">Ordinarie pris</dt>
        <dd>{service.priceLabel ?? "Enligt förfrågan"}</dd>
      </dl>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <CtaLink href={service.bookable ? bookingUrl(slug, placement) : inquiryUrl(slug, placement)} size="sm">
          {service.bookable ? "Boka" : "Fråga om"} {service.shortName}
        </CtaLink>
        <CtaLink href={`/tjanster/${slug}`} variant="secondary" size="sm">
          Läs mer<span className="sr-only"> om {service.shortName}</span>
        </CtaLink>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <Hero eyebrow="House of Awesome i Stora Höga" title="Longevity-behandlingar" lead={`Jämför längd och pris för fyra behandlingar på ${site.address.street} i ${site.address.city}. Här kan du boka ett bemannat pass eller prata med oss först.`}>
        <CtaLink href={bookingUrl(null, "longevity_hero")}>Boka behandling</CtaLink>
        <CtaLink href={bookingUrl(SHORT_CALL_SLUG, "longevity_hero")} variant="secondary">Kostnadsfri rådgivning</CtaLink>
      </Hero>
      <Section>
        <Grid cols={2}>
          <Card id="celloxy-ihht" title="Celloxy IHHT" image={{ src: "/images/celloxy-ihht.webp", alt: "Kvinna vilar i en behandlingsstol med Celloxy-mask, bredvid står Celloxy-maskinen" }} text={<>
            <p className="mb-3 text-hoa-ink-muted">Intermittent hypoxi-hyperoxi-träning. Växlar mellan 16 och 9 % syre och upp till 36 % syre.</p>
            <p>Tänk höghöjdsträning, fast bekvämt liggande. Du andas växelvis syrefattig och syrerik luft genom en mask. Metoden utgår från forskningen om hur cellerna känner av syre. Allt du behöver göra är att andas och slappna av.</p>
          </>}>
            <Bullets items={["Ett lugnt sätt att arbeta med kondition och uthållighet", "Upplevelsen är individuell"]} />
            <p className="text-xs text-hoa-ink-muted">Övervakad session. Lämplighet bedöms före start.</p>
            <SessionOption slug="ihht-50" placement="longevity_ihht" />
            <p className="text-sm leading-relaxed text-hoa-ink-muted">När medlemskapen öppnar kan du boka Celloxy på egen hand för {formatSek(memberPassPrices.celloxy)} per pass efter godkänt Celloxy-körkort. Priset gäller även med All inclusive.</p>
          </Card>
          <Card id="tryckkammare" title="Tryckkammare (HBOT)" image={{ src: "/images/tryckkammare-hoa.webp", alt: "Den vita tryckkammaren i House of Awesome med en bänk i ljust trä" }} text={<>
            <p className="mb-3 text-hoa-ink-muted">1,5 ATA med 93 till 95 % syre.</p>
            <p>Luta dig tillbaka och vila. En stund av lugn för både kropp och huvud, oavsett om du tränar hårt eller bara vill ge dig själv något extra.</p>
          </>}>
            <Bullets items={["En del av din återhämtning efter träning", "Lugn tid i en avskild miljö", "Upplevelsen är individuell"]} />
            <p className="text-xs text-hoa-ink-muted">Hälsodeklaration före första behandlingen, bland annat för öronproblem och klaustrofobi.</p>
            <SessionOption slug="hbot-60" placement="longevity_hbot" />
            <SessionOption slug="hbot-80" placement="longevity_hbot" />
            <p className="text-sm leading-relaxed text-hoa-ink-muted">När medlemskapen öppnar omfattas tryckkammaren av husets medlemsrabatt.</p>
          </Card>
          <Card id="rodljus-pemf" title="Rödljus + PEMF" image={{ src: "/images/rodljus.webp", alt: "En person ligger avslappnad under rödljuspanelen i House of Awesome" }} text={<p>Rött ljus på 660 nm kombinerat med PEMF. Du ligger bekvämt och slappnar av i en lugn och behaglig behandling.</p>}>
            <Bullets items={["Ett skönt avslut efter träningen", "Särskilt uppskattat under de mörka årstiderna"]} />
            <SessionOption slug="redlight-20" placement="longevity_redlight" />
            <p className="text-sm leading-relaxed text-hoa-ink-muted">När medlemskapen öppnar kostar ett pass på egen hand {formatSek(memberPassPrices.redlight)} med Medlemskap. Med All inclusive ingår obegränsat antal pass.</p>
          </Card>
          <Card id="ewot" title="EWOT" text={<p>Intervallträning med högkoncentrerat syre via mask. Kort, intensivt och tidseffektivt. Hjärtat i The Awesome Protocol.</p>}>
            <Bullets items={["Ett nytt sätt att utmana kondition och uthållighet", "Intensitet anpassad efter din nivå", "Kombinera med rödljus för ett komplett pass"]} />
            <SessionOption slug="ewot-15" placement="longevity_ewot" />
            <p className="text-sm leading-relaxed text-hoa-ink-muted">När medlemskapen öppnar kostar ett pass på egen hand {formatSek(memberPassPrices.ewot)} med Medlemskap. Med All inclusive ingår två pass per kalendervecka. Ytterligare pass kostar {formatSek(memberPassPrices.ewot)} styck.</p>
          </Card>
        </Grid>
        <div className="mt-8 text-center">
          <CtaLink href="/medlemskap#medlemspriser" variant="ghost">Se priser och villkor för de kommande medlemskapen</CtaLink>
        </div>
      </Section>
      <FaqSection items={getPageFaqs("longevity-behandlingar")} band />
    </>
  );
}
