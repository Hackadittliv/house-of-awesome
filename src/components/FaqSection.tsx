import { FaqList } from "@/components/FaqList";
import { HeadingText } from "@/components/HeadingText";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/v2/ui";
import { fitStyle } from "@/lib/heading";
import { faqJsonLd } from "@/lib/seo";
import type { FaqItem } from "@/lib/types";

type FaqSectionProps = {
  items: FaqItem[];
  title?: string;
  eyebrow?: string;
  band?: boolean;
  id?: string;
  embedded?: boolean;
};

/**
 * Synkad sektion för vanliga frågor: exakt samma frågor och svar visas i HTML
 * och i FAQPage JSON-LD.
 */
export function FaqSection({
  items,
  title = "Vanliga frågor",
  eyebrow = "Frågor och svar",
  band = false,
  id = "vanliga-fragor",
  embedded = false,
}: FaqSectionProps) {
  if (items.length === 0) return null;

  if (embedded) {
    return (
      <>
        <section aria-labelledby={`${id}-rubrik`} className="@container mt-14 md:mt-16">
          <h2 id={`${id}-rubrik`} className="hoa-h2 text-hoa-ink" style={fitStyle(title)}>
            <HeadingText text={title} />
          </h2>
          <FaqList items={items} heading="h3" className="mt-6 max-w-3xl" />
        </section>
        <JsonLd data={faqJsonLd(items)} />
      </>
    );
  }

  return (
    <>
      <Section id={id} titleId={`${id}-rubrik`} eyebrow={eyebrow} title={title} band={band}>
        <FaqList items={items} heading="h3" className="mx-auto max-w-3xl" />
      </Section>
      <JsonLd data={faqJsonLd(items)} />
    </>
  );
}
