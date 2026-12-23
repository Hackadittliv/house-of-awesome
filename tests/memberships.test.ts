// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import MedlemskapPage from "@/app/medlemskap/page";
import { GET as getLlms } from "@/app/llms.txt/route";

vi.mock("@/lib/reach-status", () => ({
  programEnabled: () => true,
  subscribeProgram: () => () => {},
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const invitationUrl = "https://lifeisawesome.se/auth?next=%2Fmedlem%3Finbjudan%3D247";

afterEach(() => {
  vi.unstubAllEnvs();
  window.history.replaceState({}, "", "/");
});

it.each(["enabled", "true", "ENABLED", "enabled ", "", undefined])("öppnar medlemsval för alla bara vid exakt säljsignal (%s)", async value => {
  vi.stubEnv("VITE_LIA247_LIVE_SALES", value);
  const live = value === "enabled";
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(MedlemskapPage));
  const text = page.textContent!;
  expect(text).toContain("666 kr under sex månader");
  expect(text).toContain("8 664 kr under sex månader");
  expect(text.includes("Försäljningen har ännu inte öppnat för alla")).toBe(!live);
  expect(page.querySelectorAll('a[href*="inbjudan"]')).toHaveLength(live ? 0 : 1);
  expect(text.includes("Logga in som inbjuden")).toBe(!live);
  expect(text).toContain(live ? "Välj All inclusive" : "Anmäl intresse för All inclusive");
  expect(text).not.toContain(live ? "Anmäl intresse för" : "Välj All inclusive");
  expect(page.querySelector('a[href="https://lifeisawesome.se/auth?next=%2Fboka"]')).not.toBeNull();
  expect(page.querySelector('a[href="https://lifeisawesome.se/villkor#medlemskap-247"]')).not.toBeNull();
  expect(page.querySelector('form, a[href*="stripe.com"]')).toBeNull();
  expect((await getLlms().text()).includes("Försäljningen har ännu inte öppnat för alla")).toBe(!live);
});

it("visar inbjudan till betalt medlemskap separat från den kostnadsfria intresseanmälan", () => {
  vi.stubEnv("VITE_LIA247_LIVE_SALES", undefined);
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(MedlemskapPage));
  const invitation = page.querySelector(`a[href="${invitationUrl}"]`)?.closest("aside");
  expect(invitation?.textContent).toContain("ditt verifierade konto hos Life Is Awesome");
  expect(invitation?.textContent).toContain("betalar du månadsvis i minst sex månader");
  expect(page.textContent).toContain("kostnadsfritt och utan bindning");
  expect(page.querySelectorAll('#medlemskap a[href*="medlem?plan="]')).toHaveLength(2);
});

function expectStaffedDiscount(text: string) {
  expect(text).toContain("10 % rabatt på utvalda bemannade tjänster");
  expect(text).toContain("Logga in och välj en tid inom din betalda medlemsperiod");
  expect(text).toContain("visas i kassan");
  expect(text).toContain("kan inte kombineras med presentkort eller andra rabatter");
  expect(text).not.toMatch(/rabatt på (?:husets )?övrig[at] utbud/i);
}

it("visar samma begränsningar för medlemsrabatten i erbjudandet, frågesvaret och FAQPage", () => {
  const page = document.createElement("main");
  page.innerHTML = renderToStaticMarkup(createElement(MedlemskapPage));
  expectStaffedDiscount(page.querySelector("#medlemskap")!.textContent!);
  const question = "När gäller medlemsrabatten?";
  const faq = page.querySelector("#vanliga-fragor")!;
  const details = Array.from(faq.querySelectorAll("details")).find(item => item.textContent?.includes(question));
  const answer = details!.querySelector("p")!.textContent!;
  expectStaffedDiscount(answer);
  expect(faq.textContent).not.toContain("rabatt på övrigt utbud");
  const schema = JSON.parse(page.querySelector('script[type="application/ld+json"]')!.textContent!);
  expect(schema.mainEntity).toContainEqual({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } });
});

it.each([
  ["?ref=LAABCDEFGH&email=private%40example.invalid", "LAABCDEFGH"],
  ["?ref=INVALID", null],
  ["", null],
])("väljer plan hos LIA och behåller en giltig tipskod från %s", async (search, code) => {
  vi.stubEnv("VITE_LIA247_LIVE_SALES", "");
  window.history.replaceState({}, "", "/medlemskap" + search);
  const container = document.createElement("main");
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(MedlemskapPage)));
    const links = Array.from(container.querySelectorAll<HTMLAnchorElement>("#medlemskap a"));
    expect(links).toHaveLength(2);
    expect(links.map(link => new URL(link.href).searchParams.get("plan")))
      .toEqual(["hoa_247_member_monthly", "hoa_247_all_inclusive_monthly"]);
    expect(links.map(link => link.textContent)).toEqual(["Anmäl intresse för Medlemskap", "Anmäl intresse för All inclusive"]);
    for (const link of links) {
      const url = new URL(link.href);
      expect(url.origin + url.pathname).toBe("https://lifeisawesome.se/medlem");
      expect(url.searchParams.get("ref")).toBe(code);
      expect(url.searchParams.get("utm_source")).toBe("houseofawesome");
      expect(url.searchParams.has("email")).toBe(false);
    }
    const login = Array.from(container.querySelectorAll("a")).find(link => link.textContent === "Logga in som medlem");
    expect(login?.href).toBe("https://lifeisawesome.se/auth?next=%2Fmedlem");
    const invitation = Array.from(container.querySelectorAll("a")).find(link => link.textContent === "Logga in som inbjuden");
    expect(invitation?.href).toBe(invitationUrl);
    const terms = container.textContent ?? "";
    for (const phrase of ["Försäljningen har ännu inte öppnat", "kostnadsfritt och utan bindning", "111 kr/mån", "1 444 kr/mån", "sex månaders bindningstid", "25 % moms", "999 kr", "4 444 kr", "155 kr", "333 kr", "555 kr", "24 timmar", "Celloxy ingår inte", "ingen separat bokning"]) {
      expect(terms).toContain(phrase);
    }
    expect(container.querySelector("form")).toBeNull();
  } finally {
    await act(async () => root.unmount());
  }
});

it("publicerar samma medlemskap och bindningstid i sajtens textkatalog", async () => {
  vi.stubEnv("VITE_LIA247_LIVE_SALES", "");
  const catalog = (await getLlms().text()).split("## Medlemskap")[1].split("## Sidor")[0];
  expect(catalog).toContain("Försäljningen har ännu inte öppnat");
  expect(catalog).toContain("6 månaders bindningstid");
  expect(catalog).toContain("Medlemskap: 111 kr");
  expect(catalog).toContain("All inclusive: 1 444 kr");
  expectStaffedDiscount(catalog);
  expect(catalog).not.toContain("Longevity Plus");
});
