import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RebeccaRequestPage, { metadata as rebeccaMetadata } from "@/app/boka/forfragan/rebecca/page";
import { RequestForm } from "@/components/booking/RequestForm";
import { REBECCA } from "@/lib/rebecca";

const config = vi.hoisted(() => ({ enabled: true }));

vi.mock("@/lib/booking/config", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/booking/config")>(),
  get bookingEnabled() { return config.enabled; },
}));

// Rendera formulärets initiala HTML i Node utan att simulera webbläsarinteraktion.
vi.mock("@/components/booking/ClientOnly", () => ({
  ClientOnly: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("@/components/booking/RequestForm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/booking/RequestForm")>();
  return { RequestForm: vi.fn(actual.RequestForm) };
});

beforeEach(() => {
  config.enabled = true;
  vi.clearAllMocks();
});

describe("Rebeccas förfrågningssida", () => {
  it("visar rätt upplägg och adresserar förfrågan till Rebecca", () => {
    const options = [
      "60 min: samtal + 45 min healingbehandling, 1 050 kr",
      "90 min: healingbehandling med kompletterande metod efter önskemål, 1 550 kr",
      "45 min: healingbehandling på distans, med telefonsamtal före och efter, 650 kr",
    ];
    const html = renderToStaticMarkup(createElement(RebeccaRequestPage));
    expect(rebeccaMetadata.alternates?.canonical).toBe("/boka/forfragan/rebecca");
    expect([...html.matchAll(/<option[^>]*>(.*?)<\/option>/g)].map((match) => match[1])).toEqual(options);
    expect(html).toContain('<select id="option" name="option"');
    expect(html).toContain("Skicka förfrågan");
    const props = vi.mocked(RequestForm).mock.calls[0][0];
    expect(props.options).toEqual(options);
    expect(props.serviceSlug).toBe("healing-emht");
    expect(props.route).toBe("rebecca");
  });

  it("använder Rebeccas reservkontakt när backend saknas", () => {
    config.enabled = false;
    const html = renderToStaticMarkup(createElement(RebeccaRequestPage));
    expect(html).toContain(`mailto:${REBECCA.fallbackEmail}?subject=${encodeURIComponent("Förfrågan om healing")}`);
    expect(html).not.toContain("<form");
    expect(RequestForm).not.toHaveBeenCalled();
  });
});
