// @vitest-environment happy-dom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Booking from "@/app/boka/page";
import Treatments from "@/app/behandlingar-och-samtal/page";
import Inquiry from "@/app/boka/forfragan/page";
import { TherapistDirectory } from "@/components/booking/TherapistDirectory";
import * as bookingApi from "@/lib/booking/api";

const config = vi.hoisted(() => ({ url: "https://lia.example.invalid" }));
vi.mock("@/lib/booking/config", async original => ({
  ...await original<typeof import("@/lib/booking/config")>(),
  get liaSupabaseUrl() { return config.url; },
  liaSupabaseAnonKey: "test-anon", bookingEnabled: true,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/boka", useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children?: ReactNode }) =>
    createElement("a", { href, "data-client-navigation": true }, children),
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const service = { slug: "hoa-terapi-test", title: "Testpass", description: "På plats i huset",
  duration: 50, price: "750 kr", bookable: true };
const person = { slug: "test", name: "Test Terapeut", bio: "Om terapeuten", photo: "data:image/webp;base64,AAAA",
  services: [service, { ...service, slug: "hoa-terapi-fraga", title: "Frågor & svar", bookable: false }] };
const directory = vi.fn();
let root: Root;
let page: HTMLDivElement;

beforeEach(() => {
  config.url = "https://lia.example.invalid";
  page = document.createElement("div");
  document.body.appendChild(page);
  root = createRoot(page);
  directory.mockReset().mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/therapist_directory")
    ? directory(url, init) : Promise.resolve(Response.json({ enabled: false })));
});
afterEach(() => {
  act(() => root.unmount());
  page.remove();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Terapeuter i huset", () => {
  it.each([["/boka", Booking], ["/behandlingar-och-samtal", Treatments]] as const)(
    "visar tjänster, porträtt och rätt kontaktväg på %s", async (_, Page) => {
      directory.mockResolvedValueOnce(Response.json([person]));
      await act(async () => root.render(createElement(Page)));
      expect(directory).toHaveBeenCalledWith(config.url + "/rest/v1/rpc/therapist_directory", expect.objectContaining({
        method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", body: "{}",
        headers: expect.objectContaining({ apikey: "test-anon" }),
      }));
      const section = page.querySelector('section[aria-labelledby="terapeuter-i-huset"]')!;
      expect(section.textContent).toContain(person.bio);
      expect(section.textContent).toContain(service.description);
      expect(section.textContent).toContain("50 min · 750 kr");
      expect(section.querySelector('img[alt="Porträtt av Test Terapeut"]')?.getAttribute("src")).toBe(person.photo);
      const links = [...section.querySelectorAll("a")].map(link => link.getAttribute("href"));
      expect(links).toEqual(["https://lifeisawesome.se/boka/hoa-terapi-test?clinic=hoa",
        "/boka/forfragan?tjanst=hoa-terapi-fraga"]);
      expect(section.querySelector("a[data-client-navigation]")).toBeNull();
      await act(async () => { window.dispatchEvent(new Event("focus")); });
      expect(page.textContent).not.toContain(person.name);
      expect(page.textContent).toContain("Massage");
    },
  );

  it("hämtar namnen från katalogen när man öppnar formuläret", async () => {
    directory.mockResolvedValueOnce(Response.json([person]));
    window.history.replaceState(null, "", "/boka/forfragan?tjanst=hoa-terapi-fraga&name=Fel");
    await act(async () => root.render(createElement(Inquiry)));
    expect(page.querySelector("form")?.textContent).toContain("Frågor & svar hos Test Terapeut");
    expect(page.textContent).not.toContain("Fel");
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(page.querySelector("form")).toBeNull();
    expect(page.textContent).toContain("Vi hittar inte tjänsten");
  });

  it("stöder lokala JPEG-porträtt och avvisar SVG", async () => {
    const photo = "data:image/jpeg;base64,/9j/2Q==";
    directory.mockResolvedValueOnce(Response.json([{ ...person, photo }]))
      .mockResolvedValueOnce(Response.json([{ ...person, photo: "data:image/svg+xml;base64,AAAA" }]));
    await act(async () => root.render(createElement(TherapistDirectory)));
    expect(page.querySelector("img")?.getAttribute("src")).toBe(photo);
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(page.querySelector("img")).toBeNull();
  });

  it("skickar rätt namn till husets inkorg även med längsta tillåtna namn", async () => {
    const send = vi.spyOn(bookingApi, "requestConsultation").mockResolvedValue({ ok: true });
    const name = "A".repeat(90);
    const title = "B".repeat(100);
    directory.mockResolvedValueOnce(Response.json([{ ...person, name, services: [{ ...service, title, bookable: false }] }]));
    window.history.replaceState(null, "", "/boka/forfragan?tjanst=hoa-terapi-test");
    await act(async () => root.render(createElement(Inquiry)));
    const field = page.querySelector("textarea")!;
    const message = "C".repeat(field.maxLength);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field, message);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => { page.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    const combined = `Tjänst: ${title} hos ${name}\n\n${message}`;
    expect(combined.length).toBe(2000);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      message: combined, sourceSlug: "hoa:hoa-terapi-test", route: undefined,
    }));
  });

  it("påverkar inte övriga sidan utan konfiguration, vid nätfel eller vid ogiltiga tjänster", async () => {
    config.url = "";
    await act(async () => root.render(createElement(TherapistDirectory)));
    expect(directory).not.toHaveBeenCalled();
    config.url = "https://lia.example.invalid";
    directory.mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json([{ ...person, services: [{ ...service, slug: "../annat" }] }]))
      .mockResolvedValueOnce(Response.json([{ ...person, photo: "https://example.invalid/track" }]));
    for (let i = 0; i < 2; i++) {
      await act(async () => { window.dispatchEvent(new Event("focus")); });
      expect(page.childElementCount).toBe(0);
    }
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(page.textContent).toContain(person.name);
    expect(page.querySelector("img")).toBeNull();
  });
});
