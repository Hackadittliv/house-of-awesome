// @vitest-environment happy-dom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import ProtocolPage from "@/app/awesome-protocol/page";
import FaqPage from "@/app/faq/page";
import TreatmentPage from "@/app/longevity-behandlingar/page";
import { formatDuration, getService } from "@/lib/content";
import { bookingUrl } from "@/lib/links";

it("visar katalogens tider, priser och båda länkarna vid rätt behandling", () => {
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(TreatmentPage));
  expect(page.querySelector("article#tryckkammare")!.textContent).not.toMatch(/rabatt/i);
  expect(page.querySelector('a[href="/medlemskap#medlemspriser"]')).not.toBeNull();
  const options = [
    ["celloxy-ihht", "ihht-50", "longevity_ihht"],
    ["tryckkammare", "hbot-60", "longevity_hbot"],
    ["tryckkammare", "hbot-80", "longevity_hbot"],
    ["rodljus-pemf", "redlight-20", "longevity_redlight"],
    ["ewot", "ewot-15", "longevity_ewot"],
  ];
  for (const [cardId, slug, placement] of options) {
    const card = page.querySelector(`article#${cardId}`)!;
    const service = getService(slug)!;
    expect(card.textContent).toContain(formatDuration(service));
    expect(card.textContent).toContain(service.priceLabel);
    const destinations = Array.from(card.querySelectorAll("a"), link => link.getAttribute("href"));
    expect(destinations).toContain(`/tjanster/${slug}`);
    expect(destinations).toContain(bookingUrl(slug, placement));
  }
});

it("visar styckpris och klippkortspris för rätt behandling på protokollsidan", () => {
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(ProtocolPage));
  const rows = Array.from(page.querySelectorAll("article dl > div"));
  for (const slug of ["ewot-15", "redlight-20"]) {
    const service = getService(slug)!;
    const row = rows.find(item => item.querySelector("dt")?.textContent === `${service.shortName}, ${formatDuration(service)}`);
    expect(row?.querySelector("dd")?.textContent).toBe(service.priceLabel);
  }
});

it("visar samma prisexempel för besökare och i den strukturerade frågan", () => {
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(FaqPage));
  const details = Array.from(page.querySelectorAll("details")).find(item => item.textContent?.includes("Vad kostar det?"));
  const answer = details?.querySelector("p")?.textContent;
  expect(answer).toContain(getService("redlight-20")!.priceLabel);
  const faq = JSON.parse(page.querySelector('script[type="application/ld+json"]')!.textContent!);
  expect(faq.mainEntity).toContainEqual({ "@type": "Question", name: "Vad kostar det?", acceptedAnswer: { "@type": "Answer", text: answer } });
});
