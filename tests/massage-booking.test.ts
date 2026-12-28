// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BookingIndex from "@/app/boka/page";
import MassagePage, { metadata } from "@/app/boka/massage/page";
import Services from "@/app/tjanster/page";
import Treatments from "@/app/behandlingar-och-samtal/page";
import { bookingCopy as t } from "@/lib/booking/copy";
import { createBooking, getAvailability } from "@/lib/booking/api";

const config = vi.hoisted(() => ({ key: "pk_test_example", mount: vi.fn() }));
vi.mock("@stripe/stripe-js", () => ({
  loadStripe: async () => ({ createEmbeddedCheckoutPage: async () => ({ mount: config.mount, destroy: vi.fn() }) }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/boka/massage", useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/lib/booking/config", async original => ({
  ...await original<typeof import("@/lib/booking/config")>(),
  liaSupabaseUrl: "https://lia.example.invalid", liaSupabaseAnonKey: "test-anon", bookingEnabled: true,
  get stripePublishableKey() { return config.key; },
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let page: HTMLDivElement;
const slot = { start: "2030-01-02T10:00:00Z", end: "2030-01-02T11:00:00Z" };
const event = {
  slug: "massage", title_sv: "Test", location_type: "in_person", duration_minutes: 60,
  requires_payment: true, payment_mode: "online", price_id: "treatment_massage_price", price_label_sv: "900 kr",
};
const booking = {
  booking_id: "c2400000-0000-4000-8000-000000000001", starts_at: slot.start, ends_at: slot.end,
  cancel_token: "synthetic", requires_payment: true, price_id: event.price_id,
};
const calls: { endpoint: string; body: Record<string, unknown> }[] = [];
const sent = (endpoint: string) => calls.filter(c => c.endpoint === endpoint).map(c => c.body);
const availability = vi.fn<() => Response>();
const reserve = vi.fn<() => Response>();

beforeEach(() => {
  config.key = "pk_test_example";
  config.mount.mockClear();
  page = document.createElement("div");
  document.body.appendChild(page);
  root = createRoot(page);
  calls.length = 0;
  availability.mockReset().mockImplementation(() => Response.json({ event_type: event, slots: [slot] }));
  reserve.mockReset().mockImplementation(() => Response.json(booking));
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const endpoint = url.split("/").at(-1)!;
    calls.push({ endpoint, body: JSON.parse(String(init.body)) });
    switch (endpoint) {
      case "amb_reach_public_status": return Response.json({ enabled: false });
      case "get-availability": return availability();
      case "create-booking": return reserve();
      case "lookup_gift_card": return Response.json([{ status: "active", remaining_amount_ore: 70000 }]);
      case "create-checkout": return Response.json({ clientSecret: "cs_test_synthetic" });
      case "request-consultation": return Response.json({ ok: true });
      default: throw new Error("Oväntat anrop");
    }
  });
});
afterEach(() => {
  act(() => root.unmount());
  page.remove();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

async function open() {
  await act(async () => root.render(createElement(MassagePage)));
  expect(sent("get-availability")[0]).toMatchObject({ event_type_slug: "massage", clinic_slug: "hoa" });
}
async function fill(id: string, value: string) {
  const field = page.querySelector<HTMLInputElement>("#" + id)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function click(selector: string) {
  await act(async () => page.querySelector<HTMLButtonElement>(selector)!.click());
}
async function choose() {
  await open();
  await click('[data-testid="slot"]');
  await fill("name", "Testperson");
  await fill("email", "test@example.invalid");
}
function expectInquiry() {
  expect(page.textContent).toContain(t.massageLead);
  expect(page.textContent).toContain(t.massagePrivacy);
  expect(page.querySelector('a[href="/boka#presentkort"]')).not.toBeNull();
  expect(page.querySelector('[data-testid="slot"], #gift-code, textarea')).toBeNull();
  expect(reserve).not.toHaveBeenCalled();
  expect(sent("create-checkout")).toHaveLength(0);
}

describe("massage på HOA", () => {
  it("länkar till samma massagebokning från bokning, tjänster och behandlingar", () => {
    expect(metadata.alternates?.canonical).toBe("/boka/massage");
    const index = renderToStaticMarkup(createElement(BookingIndex));
    expect(index).toContain('id="presentkort"');
    expect(index).toContain("kvar på presentkortet");
    expect(index).toContain("mellanskillnaden med kort");
    for (const component of [BookingIndex, Services, Treatments]) {
      expect(renderToStaticMarkup(createElement(component))).toContain('href="/boka/massage"');
    }
  });

  it.each([404, 409, 503])("visar bara förfrågan när kalendern svarar %s", async status => {
    availability.mockReturnValueOnce(Response.json({}, { status }));
    await open();
    expectInquiry();
  });

  it.each([
    { slug: "test" }, { payment_mode: "on_site" }, { requires_payment: false }, { location_type: "phone" },
    { duration_minutes: 0 }, { price_id: null }, { price_id: "other" }, { price_label_sv: "Från 900 kr" },
    { price_label_sv: "0 kr" }, { price_label_sv: "2 kr" }, { price_label_sv: "1 000 000 kr" },
    { price_label_sv: "9 0 kr" }, { price_label_sv: null },
  ])("tar ingen reservation vid bristfällig tjänst %j", async override => {
    availability.mockReturnValueOnce(Response.json({ event_type: { ...event, ...override }, slots: [slot] }));
    await open();
    expectInquiry();
  });

  it("visar förfrågan även när Stripe saknas", async () => {
    config.key = "";
    await open();
    expectInquiry();
  });

  it("erbjuder både nästa vecka och förfrågan om inga tider finns just nu", async () => {
    availability.mockReturnValueOnce(Response.json({ event_type: event, slots: [] }));
    await open();
    expectInquiry();
    await click('button[aria-label="Senare dagar"]');
    expect(page.querySelector('[data-testid="slot"]')).not.toBeNull();
  });

  it("skickar en kontaktförfrågan om massage utan betalningsuppgifter", async () => {
    availability.mockReturnValueOnce(Response.json({}, { status: 404 }));
    await open();
    await fill("first_name", "Test");
    await fill("last_name", "Person");
    await fill("email", "test@example.invalid");
    await fill("phone", "000000000");
    await click('input[type="checkbox"]');
    await click('button[type="submit"]');
    expect(sent("request-consultation")).toEqual([expect.objectContaining({
      site: "hoa", source_slug: "hoa:massage", message: "Tjänst: Massage", interest_type: "other",
    })]);
    expect(page.textContent).toContain(t.requestSent);
    expect(reserve).not.toHaveBeenCalled();
    expect(sent("create-checkout")).toHaveLength(0);
  });

  it.each([{ price_id: null }, { price_id: "other" }, { requires_payment: false }, { booking_id: "" }])(
    "bekräftar aldrig gratis vid ofullständig bokning %j", async override => {
      reserve.mockReturnValueOnce(Response.json({ ...booking, ...override }));
      await choose();
      await click('button[type="submit"]');
      expect(page.textContent).toContain(t.massagePriceMissing);
      expect(page.querySelector("#gift-code")).toBeNull();
      expect(sent("create-checkout")).toHaveLength(0);
      expect(window.sessionStorage.getItem("hoa-booking-confirmation")).toBeNull();
    },
  );

  it.each([["900 kr", true], ["1 200 kr", false]] as const)("öppnar ordinarie kassa för testpriset %s, presentkort %s", async (price, gift) => {
    availability.mockReturnValueOnce(Response.json({ event_type: { ...event, price_label_sv: price }, slots: [slot] }));
    await choose();
    if (gift) {
      await fill("gift-code", "TEST-GIFT-700");
      await act(async () => [...page.querySelectorAll("button")].find(button => button.textContent === t.giftApply)!.click());
      expect(page.querySelector("fieldset")?.textContent).toContain("Kvar att betala200 kr");
    }
    await click('button[type="submit"]');
    expect(sent("create-booking")).toEqual([expect.objectContaining({ clinic_slug: "hoa", site: "hoa", event_type_slug: "massage" })]);
    expect(JSON.stringify(sent("create-booking"))).not.toContain("TEST-GIFT");
    expect(sent("create-checkout")).toEqual([expect.objectContaining({
      priceId: event.price_id, metadata: { booking_id: booking.booking_id, ...(gift ? { gift_card_code: "TEST-GIFT-700" } : {}) },
    })]);
    expect(config.mount).toHaveBeenCalledOnce();
  });

  it("låter övriga tjänster fortsätta använda LIA:s ordinarie klinik", async () => {
    await getAvailability("ihht-50", "2030-01-01", "2030-01-07");
    await createBooking({ eventTypeSlug: "ihht-50", startAt: slot.start, name: "Test", email: "test@example.invalid",
      phone: "", notes: "", locationType: "in_person", utm: {} });
    for (const endpoint of ["get-availability", "create-booking"]) expect(sent(endpoint)[0]).not.toHaveProperty("clinic_slug");
  });
});
