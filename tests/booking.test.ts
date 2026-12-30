import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { findCopyViolations } from "../scripts/copy-rules.mjs";
import BookServicePage from "@/app/boka/[slug]/page";
import BookingIndexPage from "@/app/boka/page";
import ShopPage from "@/app/butik/page";
import { ANNE_BOOKING_URL, anneRequestDetail } from "@/lib/anne";
import { bookingCopy } from "@/lib/booking/copy";
import { addDays, groupSlotsByDay, interestFor, stockholmDate, utmFrom } from "@/lib/booking/format";
import { optionDetail } from "@/lib/booking/offer-line";
import { formatDuration, getBookableServices, getInquiryServices } from "@/lib/content";
import { longevity } from "@/lib/longevity-content";
import { bookingUrl, inquiryUrl, liaBookingUrl, telUrl } from "@/lib/links";
import { REBECCA } from "@/lib/rebecca";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => undefined }),
}));

const bookingConfig = vi.hoisted(() => ({ enabled: true }));

vi.mock("@/lib/booking/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/booking/config")>()),
  get bookingEnabled() {
    return bookingConfig.enabled;
  },
}));

describe("bokningstexter", () => {
  it.each([true, false])("förklarar plånboken oberoende av lokal bokning (%s)", (enabled) => {
    bookingConfig.enabled = enabled;
    const html = renderToStaticMarkup(createElement(BookingIndexPage));
    const wallet = html.match(/<aside aria-label="Min plånbok"[^>]*>([\s\S]*?)<\/aside>/)?.[1];
    expect(wallet).toContain('href="https://lifeisawesome.se/min-planbok"');
    expect(wallet).toContain("Du behöver inget 24/7-medlemskap");
    expect(wallet).toContain("presentkort som är kopplade till ditt konto");
    expect(wallet).toContain("vilka aktiviteter dina personliga klipp gäller för");
    expect(wallet).toContain("Varje klipp gäller bara för dig och den angivna aktiviteten");
    expect(wallet).toContain("inte som ett fritt saldo");
    expect(wallet).toContain("godkända Awesome-kredit separat");
    expect(wallet).not.toMatch(/Epassi|Swish|massage|checkout|\?plan=/i);
  });

  it("visar hur kunden använder presentkort för en avtalad aktivitet hos LIA", () => {
    bookingConfig.enabled = true;
    for (const component of [BookingIndexPage, ShopPage]) {
      const html = renderToStaticMarkup(createElement(component));
      expect(html).toContain("gäller hos Life Is Awesome");
      expect(html).toContain("avtalad aktivitet när Life Is Awesome AB är säljare");
      expect(html).toContain(`href="${telUrl()}"`);
      expect(html).toContain("säg att du har presentkort");
      expect(html).toContain("Skicka inte koden");
    }
  });

  it.each(Object.entries(bookingCopy))("%s följer copy-reglerna", (_key, text) => {
    expect(findCopyViolations(text)).toEqual([]);
  });
});

describe("personliga klipp på tjänstens bokningssida", () => {
  async function renderService(slug: string) {
    bookingConfig.enabled = true;
    return renderToStaticMarkup(await BookServicePage({
      params: Promise.resolve({ slug }),
      searchParams: Promise.resolve({}),
    }));
  }

  it.each(["ewot-15", "ihht-50", "redlight-20", "hbot-60", "hbot-80", "coaching-45"])(
    "hänvisar till befintligt klipp för rätt aktivitet och längd på %s", async (slug) => {
      const html = await renderService(slug);
      expect(html).toContain(`Har du redan ett personligt klipp för just den här aktiviteten på ${slug.split("-")[1]} minuter?`);
      expect(html).toContain('href="https://lifeisawesome.se/min-planbok"');
      expect(html).toContain("Boka tid");
      expect(html).not.toMatch(/Epassi/i);
    },
  );

  it.each(["forsta-halsosamtal", ...getInquiryServices().map((service) => service.slug)])(
    "erbjuder inget klipp för %s", async (slug) => {
      const html = await renderService(slug);
      expect(html).not.toContain("personligt klipp");
      expect(html).not.toContain('href="https://lifeisawesome.se/min-planbok"');
    },
  );
});

describe("bokningslänkar när HOA-bokningen är på", () => {
  it.each(getBookableServices().map((service) => service.slug))("%s bokas på houseofawesome.se", (slug) => {
    expect(bookingUrl(slug, "test", true)).toBe(`/boka/${slug}`);
  });

  it.each(getInquiryServices().map((service) => service.slug))("%s går till förfrågan med tjänsten", (slug) => {
    expect(inquiryUrl(slug, "card", true)).toBe(`/boka/forfragan?tjanst=${slug}`);
  });

  it("startsidan för bokning ligger på HOA", () => {
    expect(bookingUrl(null, "header", true)).toBe("/boka");
  });

  it("reservlänken går fortfarande till LIA med utm", () => {
    const url = new URL(liaBookingUrl("hbot-60", "booking_fallback"));
    expect(url.origin).toBe("https://lifeisawesome.se");
    expect(url.searchParams.get("utm_source")).toBe("houseofawesome");
  });
});

describe("bokningshjälpare", () => {
  it("räknar dagar över månadsskifte", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
    expect(addDays("2026-11-02", -7)).toBe("2026-10-26");
  });

  it("grupperar tider per dag i svensk tid", () => {
    const days = groupSlotsByDay([
      { start: "2026-11-02T23:30:00Z", end: "2026-11-03T00:30:00Z" },
      { start: "2026-11-02T08:00:00Z", end: "2026-11-02T09:00:00Z" },
    ]);
    expect(days.size).toBe(2);
    expect(days.get("2026-11-03")).toHaveLength(1);
    expect(stockholmDate(new Date("2026-11-02T23:30:00Z"))).toBe("2026-11-03");
  });

  it("förfrågan får samma intressekategori som i LIA:s formulär", () => {
    expect(interestFor("hbot-60")).toBe("hbot");
    expect(interestFor("ihht-50")).toBe("celloxy");
    expect(interestFor("coaching-45")).toBe("coaching");
    expect(interestFor("forsta-halsosamtal")).toBe("free_10min");
    expect(interestFor("vitamindropp")).toBe("other");
    expect(interestFor(null)).toBe("other");
  });

  it("tar bara med kända utm-parametrar", () => {
    expect(utmFrom("?utm_source=ig&utm_campaign=host&avboka=x&email=a@b.se")).toEqual({
      utm_source: "ig",
      utm_campaign: "host",
    });
  });
});

function mutedLine(anchor: string): string | undefined {
  return anchor.match(/text-hoa-ink-muted">([^<]*)</)?.[1];
}

describe("underrad för tid och pris", () => {
  it("sammanfattar tidsalternativen och visar pris när det finns", () => {
    expect(optionDetail(REBECCA.options)).toBe("45, 60 eller 90 minuter · från 650 kr");
    expect(optionDetail([{ label: "30 min", price: "550 kr" }])).toBe("30 minuter · 550 kr");
    expect(optionDetail([
      { label: "30 min", price: "550 kr" },
      { label: "50 min", price: "550 kr" },
    ])).toBe("30 eller 50 minuter · 550 kr");
    expect(optionDetail([
      { label: "20 minuter", price: "95 €" },
      { label: "40 minuter", price: "150 €" },
    ])).toBe("20 eller 40 minuter");
    expect(optionDetail([])).toBeNull();
    expect(findCopyViolations(optionDetail(REBECCA.options)!)).toEqual([]);
  });

  it("tar Annes tid och pris från den publicerade rubriken", () => {
    const heading = longevity.anne.secondaryCta?.heading;
    expect(heading).toContain("20 minuter · 95 €");
    expect(anneRequestDetail(heading, longevity.anne.lead)).toBe("20 minuter · 95 €");
    expect(anneRequestDetail("Bara en rubrik", longevity.anne.lead)).toBe(longevity.anne.lead);
    expect(anneRequestDetail(undefined, "  ingress  ")).toBe("ingress");
  });
});

describe("personförfrågningar på /boka", () => {
  const people = [
    {
      name: `${REBECCA.service} hos ${REBECCA.name}`,
      href: "/boka/forfragan/rebecca",
      detail: "45, 60 eller 90 minuter · från 650 kr",
    },
    {
      name: "Rådgivning hos Anne Wevers",
      href: "/boka/forfragan?tjanst=anne-wevers",
      detail: "20 minuter · 95 €",
    },
  ];

  it("listar Rebecca och Anne under förfrågan, efter katalogtjänsterna", () => {
    bookingConfig.enabled = true;
    expect(REBECCA.requestPath).toBe(people[0].href);
    expect(ANNE_BOOKING_URL).toBe(people[1].href);

    const html = renderToStaticMarkup(createElement(BookingIndexPage));
    const requestStart = html.indexOf('id="request"');
    const bookableStart = html.indexOf('id="bookable"');
    expect(requestStart).toBeGreaterThan(bookableStart);
    const request = html.slice(requestStart, html.indexOf("</section>", requestStart));
    const bookable = html.slice(bookableStart, html.indexOf("</section>", bookableStart));
    const anchors = [...request.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map((match) => match[0]);
    const lastCatalog = anchors.findLastIndex((anchor) => anchor.includes("/boka/forfragan?tjanst=") && !anchor.includes("anne-wevers"));

    expect(lastCatalog).toBe(getInquiryServices().length - 1);
    expect(anchors).toHaveLength(getInquiryServices().length + people.length + 1);
    expect(anchors.at(-1)).toContain('href="/boka/massage"');
    expect(anchors.at(-1)).toContain("Fråga om pris och tid");
    expect(bookable).not.toContain('href="/boka/massage"');
    getInquiryServices().forEach((service, index) => {
      const facts = [formatDuration(service), service.priceLabel].filter(Boolean).join(" · ");
      expect(anchors[index]).toContain(`href="/boka/forfragan?tjanst=${service.slug}"`);
      expect(mutedLine(anchors[index])).toBe(facts || service.lead);
    });
    expect(mutedLine(anchors[getInquiryServices().findIndex((service) => service.slug === "awesome-protocol")])).toBe("60 minuter");
    people.forEach((person, index) => {
      const anchor = anchors[lastCatalog + 1 + index];
      const href = person.href.replaceAll("&", "&amp;");
      expect(anchor).toContain(`href="${href}"`);
      expect(anchor).toContain(person.name);
      expect(anchor).toContain(bookingCopy.sendRequest);
      expect(mutedLine(anchor)).toBe(person.detail);
      expect(anchor).not.toContain(bookingCopy.chooseTime);
      expect(bookable).not.toContain(href);
    });

    expect(html).not.toContain("/boka/healing-emht");
    expect(request).toContain('href="/boka/forfragan?tjanst=awesome-protocol"');
    expect(findCopyViolations(people.map((person) => person.name).join("\n"))).toEqual([]);
  });
});
