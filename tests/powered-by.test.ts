import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { findCopyViolations } from "../scripts/copy-rules.mjs";
import PoweredByPage from "@/app/powered-by/page";
import {
  DEFAULT_POWERED_BY_RATES,
  POWERED_BY_FACILITIES,
  buildPartnerEmbedSnippet,
  buildPoweredByBookingUrl,
  calculatePoweredByCommission,
  getPoweredByFacility,
  parsePoweredByAttribution,
  poweredByLedgerToCsv,
} from "@/lib/powered-by";

describe("Powered By anläggningsregister", () => {
  it("innehåller verifierad data för House of Awesome och väntande fält för kommande partners", () => {
    const hoa = getPoweredByFacility("house-of-awesome");
    expect(hoa?.status).toBe("active");
    expect(hoa?.bookingUrl).toBe("/boka");
    expect(hoa?.address).toContain("Stora Höga");

    const vilopunkt = getPoweredByFacility("vilopunkt");
    expect(vilopunkt?.status).toBe("partner_link_pending");
    expect(vilopunkt?.websiteUrl).toBe("https://vilopunkt.se/");
    expect(vilopunkt?.bookingUrl).toBeNull();

    for (const slug of ["ir-bootlabs", "anayah"]) {
      const pending = getPoweredByFacility(slug);
      expect(pending?.status).toBe("coming_soon");
      expect(pending?.bookingUrl).toBeNull();
      expect(pending?.websiteUrl).toBeNull();
      expect(pending?.pendingFields.length).toBeGreaterThan(0);
    }
    expect(POWERED_BY_FACILITIES).toHaveLength(4);
  });
});

describe("Powered By källspårning och bokningslänkar", () => {
  it("läser och validerar pb_source, pb_partner och pb_founder strikt", () => {
    expect(
      parsePoweredByAttribution("?pb_source=partner_site&pb_partner=Vilopunkt&pb_founder=Patrik-1"),
    ).toEqual({
      source: "partner_site",
      partnerSlug: "vilopunkt",
      founderCode: "patrik-1",
    });

    expect(
      parsePoweredByAttribution("?pb_source=unknown&pb_partner=../bad&pb_founder=INVALID SPACE"),
    ).toEqual({
      source: null,
      partnerSlug: null,
      founderCode: null,
    });
  });

  it("lägger på källtaggar utan att skriva över befintlig ref kod", () => {
    const url = buildPoweredByBookingUrl("/boka?ref=LA23456789", {
      source: "powered_by_map",
      partnerSlug: "house-of-awesome",
      founderCode: "terapeut-anna",
    });
    const parsed = new URL(url, "https://houseofawesome.se");
    expect(parsed.pathname).toBe("/boka");
    expect(parsed.searchParams.get("ref")).toBe("LA23456789");
    expect(parsed.searchParams.get("pb_source")).toBe("powered_by_map");
    expect(parsed.searchParams.get("pb_partner")).toBe("house-of-awesome");
    expect(parsed.searchParams.get("pb_founder")).toBe("terapeut-anna");
  });

  it("skapar ren partnerlänk för inbäddning på partnersajt", () => {
    const snippet = buildPartnerEmbedSnippet("vilopunkt", "/boka/hbot-60");
    expect(snippet.href).toContain("https://lifeisawesome.se/boka/hbot-60");
    expect(snippet.href).toContain("pb_source=partner_site");
    expect(snippet.href).toContain("pb_partner=vilopunkt");
    expect(snippet.htmlSnippet).toContain(snippet.href);
  });
});

describe("Powered By och Founder provisionsmotor", () => {
  it("ger 15 procent till partner när kund bokar via partner_site", () => {
    const result = calculatePoweredByCommission({
      source: "partner_site",
      grossAmountOre: 100_000,
      paymentStatus: "paid",
      originPartnerSlug: "vilopunkt",
      bookingFacilitySlug: "house-of-awesome",
      founderCode: null,
    });
    expect(result).toMatchObject({
      eligible: true,
      partnerPayoutOre: 15_000,
      liaRevenueOre: 85_000,
      founderPayoutOre: 0,
    });
  });

  it("ger 15 procent till LIA vid bokning via powered_by_map och 15 procent av LIA intäkten till Founder", () => {
    const result = calculatePoweredByCommission(
      {
        source: "powered_by_map",
        grossAmountOre: 100_000,
        paymentStatus: "paid",
        originPartnerSlug: "vilopunkt",
        bookingFacilitySlug: "vilopunkt",
        founderCode: "founder-alexandra",
      },
      DEFAULT_POWERED_BY_RATES,
    );
    // 1 000 kr => LIA 150 kr (15 000 öre) => Founder 15 % av 150 kr = 22,50 kr (2 250 öre).
    // Plånbok +20 % => 27,00 kr (2 700 öre).
    expect(result).toMatchObject({
      eligible: true,
      partnerPayoutOre: 0,
      liaRevenueOre: 15_000,
      founderPayoutOre: 2_250,
      founderWalletPreviewOre: 2_700,
    });
  });

  it("ger 0 kr för obetalda bokningar och egna köp", () => {
    expect(
      calculatePoweredByCommission({
        source: "powered_by_map",
        grossAmountOre: 100_000,
        paymentStatus: "pending",
        originPartnerSlug: "vilopunkt",
        bookingFacilitySlug: "vilopunkt",
        founderCode: "founder-alexandra",
      }),
    ).toMatchObject({ eligible: false, reason: "payment_not_paid", liaRevenueOre: 0, founderPayoutOre: 0 });

    expect(
      calculatePoweredByCommission({
        source: "partner_site",
        grossAmountOre: 100_000,
        paymentStatus: "paid",
        originPartnerSlug: "vilopunkt",
        bookingFacilitySlug: "house-of-awesome",
        founderCode: "founder-alexandra",
        isSelfPurchase: true,
      }),
    ).toMatchObject({ eligible: false, reason: "self_purchase_excluded", partnerPayoutOre: 0, founderPayoutOre: 0 });
  });

  it("exporterar svensk semikolonseparerad CSV för utbetalningsunderlag", () => {
    const csv = poweredByLedgerToCsv([
      {
        createdAt: "2026-12-08T12:00:00Z",
        bookingRef: "BOK-1001",
        source: "powered_by_map",
        originPartnerSlug: "vilopunkt",
        bookingFacilitySlug: "vilopunkt",
        founderCode: "founder-alexandra",
        grossAmountOre: 100_000,
        partnerPayoutOre: 0,
        liaRevenueOre: 15_000,
        founderPayoutOre: 2_250,
        status: "approved",
      },
    ]);
    expect(csv).toContain("Datum;Bokning;Källa;Partner;Anläggning;Founder");
    expect(csv).toContain("2026-12-08;BOK-1001;powered_by_map;vilopunkt;vilopunkt;founder-alexandra;1000,00;0,00;150,00;22,50;approved");
  });
});

describe("/powered-by sidan", () => {
  it("renderar Sverigekarta, anläggningar, JSON-LD och följer språkreglerna", () => {
    const html = renderToStaticMarkup(createElement(PoweredByPage));
    const visible = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    expect(html).toContain("<svg");
    expect(html).toContain("ItemList");
    expect(html).toContain("BreadcrumbList");
    expect(visible).toContain("Powered By anläggningar");
    expect(visible).toContain("House of Awesome");
    expect(visible).toContain("Vilopunkt");
    expect(visible).toContain("IR Bootlabs");
    expect(visible).toContain("Anayah");
    expect(findCopyViolations(visible)).toEqual([]);
  });
});
