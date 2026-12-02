import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import TreatmentsPage from "@/app/behandlingar-och-samtal/page";
import HomePage from "@/app/page";
import { GET } from "@/app/llms.txt/route";
import { offerGroup } from "@/lib/nav";
import { REBECCA } from "@/lib/rebecca";
import { businessJsonLd } from "@/lib/seo";
import { findCopyViolations } from "../scripts/copy-rules.mjs";

describe("healing efter förfrågan", () => {
  it("visar Rebeccas aktuella priser i kort och presentation", () => {
    const html = renderToStaticMarkup(createElement(TreatmentsPage));
    for (const option of REBECCA.options) {
      expect(html.split(`>${option.price}<`).length - 1).toBeGreaterThanOrEqual(2);
      expect(html.split(option.label).length - 1).toBeGreaterThanOrEqual(2);
    }
    expect(html).toContain(`href="${REBECCA.requestPath}"`);
    expect(html).not.toMatch(/950 kr|750 kr|75 min|sandra|svensk klassisk massage|Lisa Dalwér|manuella-behandlingar/i);
    expect(html).toContain("1 500 kr");
  });

  it("länkar till healing från menyn och till Rebeccas formulär från startsidan", () => {
    const sections = offerGroup.items.flatMap((item) => item.sections ?? []);
    expect(sections).toContainEqual({
      href: "/behandlingar-och-samtal#healing", label: "Healing",
    });
    expect(sections.map((section) => section.href)).not.toContain("/behandlingar-och-samtal#massage");
    const html = renderToStaticMarkup(createElement(HomePage));
    expect(html).not.toMatch(/sandra/i);
    const inquiry = [...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)]
      .map((match) => match[0])
      .find((section) => section.includes('aria-labelledby="forfragan"'))!;
    expect(inquiry).toContain(`href="${REBECCA.requestPath}"`);
  });

  it("publicerar healingalternativen under förfrågningar i llms.txt", async () => {
    const text = await GET().text();
    const inquiry = text.split("## Tjänster efter förfrågan")[1].split("## Medlemskap")[0];
    expect(inquiry).toContain(REBECCA.name);
    expect(inquiry).toContain(REBECCA.requestPath);
    for (const option of REBECCA.options) expect(inquiry).toContain(`${option.label}, ${option.price}`);
    expect(inquiry).not.toMatch(/950 kr|750 kr|75 min/);
    expect(text).not.toMatch(/sandra/i);
  });

  it("publicerar korrekta SEK-priser och förfrågningslänkar i JSON-LD", () => {
    const catalog = businessJsonLd()["@graph"][0].hasOfferCatalog;
    const offers = catalog!.itemListElement.filter((offer) => "price" in offer);
    expect(offers.map((offer) => offer.price)).toEqual([1050, 1550, 650]);
    for (const offer of offers) {
      expect(offer).toMatchObject({
        priceCurrency: "SEK",
        url: expect.stringMatching(/\/boka\/forfragan\/rebecca$/),
        itemOffered: { description: expect.stringContaining("Bokas efter förfrågan.") },
      });
      expect(offer.itemOffered).not.toHaveProperty("potentialAction");
    }
  });

  it("följer språkreglerna i presentationen av Rebecca", () => {
    const copy = [REBECCA.intro, REBECCA.service, ...REBECCA.options.map((o) => `${o.label}, ${o.price}`)];
    for (const text of copy) expect(findCopyViolations(text)).toEqual([]);
  });
});
