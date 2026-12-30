// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BookingFlow } from "@/components/booking/BookingFlow";
import { bookingCopy as t } from "@/lib/booking/copy";
import { singlePriceOre } from "@/lib/booking/gift-card";

const mount = vi.hoisted(() => vi.fn());
vi.mock("@stripe/stripe-js", () => ({
  loadStripe: async () => ({ createEmbeddedCheckoutPage: async () => ({ mount, destroy: vi.fn() }) }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/boka/test" }));
vi.mock("@/lib/booking/config", async original => ({
  ...await original<typeof import("@/lib/booking/config")>(),
  liaSupabaseUrl: "https://lia.example.invalid", liaSupabaseAnonKey: "test-anon",
  stripePublishableKey: "pk_test_example", bookingEnabled: true,
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let container: HTMLDivElement;
const bookingId = "c2400000-0000-4000-8000-000000000001";
const giftCode = "TEST-GIFT-700";
const lookup = vi.fn<() => Promise<Response>>();
const checkout = vi.fn<() => Promise<Response>>();
const calls: { endpoint: string; body: Record<string, unknown>; init: RequestInit }[] = [];
const requests = (name: string) => calls.filter(({ endpoint }) => endpoint === name);
const active = (ore: number) => Response.json([{ status: "active", remaining_amount_ore: ore, expires_at: "2100-01-01T00:00:00Z" }]);
const submitButton = () => container.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const amount = (label: string) => [...container.querySelectorAll("dt")].find(el => el.textContent === label)?.nextElementSibling?.textContent;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  calls.length = 0;
  mount.mockClear();
  lookup.mockReset().mockImplementation(async () => active(70000));
  checkout.mockReset().mockImplementation(async () => Response.json({ clientSecret: "cs_test_synthetic" }));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  window.sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function openBooking(label = "Från 800 kr (10-kort), styckpris 900 kr", paid = true) {
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const endpoint = url.split("/").at(-1)!;
    calls.push({ endpoint, body: JSON.parse(String(init.body)), init });
    const slot = { start: "2030-01-02T10:00:00Z", end: "2030-01-02T11:00:00Z" };
    const price = { requires_payment: paid, price_id: paid ? "test-price" : null };
    switch (endpoint) {
      case "amb_reach_public_status": return Response.json({ enabled: true });
      case "get-availability": return Response.json({
        event_type: { ...price, slug: "test", title_sv: "Test", duration_minutes: 60, price_label_sv: label, location_type: "in_person" },
        slots: [slot],
      });
      case "lookup_gift_card": return lookup();
      case "create-booking": return Response.json({ ...price, booking_id: bookingId, starts_at: slot.start, cancel_token: "test" });
      case "create-checkout": return checkout();
      default: throw new Error("Oväntat anrop");
    }
  });
  await act(async () => root.render(createElement(BookingFlow, { slug: "test", serviceName: "Test", healthDeclaration: false })));
  await act(async () => container.querySelector<HTMLButtonElement>('[data-testid="slot"]')!.click());
  await fill("#name", "Test");
  await fill("#email", "test@example.invalid");
}

async function fill(selector: string, value: string) {
  const field = container.querySelector<HTMLInputElement>(selector)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function click(label: string) {
  await act(async () => [...container.querySelectorAll("button")].find(button => button.textContent === label)!.click());
}
async function apply(code = giftCode) {
  await fill("#gift-code", code);
  await click(t.giftApply);
}
async function submit() {
  await act(async () => container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
}

describe("presentkort i HOA:s bokningsflöde", () => {
  it("öppnar plånboken i en ny flik utan att skicka med kod eller bokningsuppgifter", async () => {
    await openBooking();
    await fill("#gift-code", giftCode);
    const wallet = container.querySelector<HTMLAnchorElement>('fieldset a[href*="min-planbok"]');
    expect(wallet?.href).toBe("https://lifeisawesome.se/min-planbok");
    expect(wallet?.target).toBe("_blank");
    expect(wallet?.rel).toContain("noopener");
    expect(wallet?.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(wallet?.textContent).toContain("öppnas i ny flik");
    expect(requests("lookup_gift_card")).toHaveLength(0);
    expect(requests("create-booking")).toHaveLength(0);
  });

  it("räknar på styckpriset och skickar endast koden i kassans metadata", async () => {
    await openBooking();
    await apply("  test-gift-700  ");
    const rpc = requests("lookup_gift_card")[0];
    expect(rpc.body).toEqual({ p_code: giftCode });
    expect(rpc.init).toMatchObject({ method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
    expect(new Headers(rpc.init.headers).get("Authorization")).toBe("Bearer test-anon");
    expect(amount(t.giftPrice)).toBe("900 kr");
    expect(amount(t.giftApplied)).toBe("700 kr");
    expect(amount(t.giftDue)).toBe("200 kr");
    expect(amount(t.giftLeft)).toBe("0 kr");
    expect(container.textContent).toContain(t.giftRemainder);
    expect(container.textContent).not.toContain(giftCode);
    await submit();
    expect(requests("create-booking")[0].body).toMatchObject({ site: "hoa" });
    expect(requests("create-checkout")[0].body.metadata).toEqual({ booking_id: bookingId, gift_card_code: giftCode });
    expect(JSON.stringify(calls.map(c => c.body)).split(giftCode)).toHaveLength(3);
    expect(JSON.stringify(sessionStorage) + JSON.stringify(localStorage) + location.href).not.toContain(giftCode);
    expect(mount).toHaveBeenCalledOnce();
  });

  it.each([35000, 70000])("bekräftar i kassan även vid full täckning av %i öre", async price => {
    await openBooking(price / 100 + " kr");
    await apply();
    expect(amount(t.giftApplied)).toBe(price / 100 + " kr");
    expect(amount(t.giftDue)).toBe("0 kr");
    expect(amount(t.giftLeft)).toBe((70000 - price) / 100 + " kr");
    expect(container.textContent).toContain(t.giftCovered);
    expect(container.textContent).not.toContain("Swish");
    await submit();
    expect(mount).toHaveBeenCalledOnce();
  });

  it("visar bara saldo utan säkert styckpris", async () => {
    expect(singlePriceOre("1 500,50 kr")).toBe(150050);
    expect(singlePriceOre("900 kr per månad")).toBeNull();
    await openBooking("Från 800 kr");
    await apply();
    expect(amount(t.giftBalance)).toBe("700 kr");
    expect(amount(t.giftDue)).toBeUndefined();
    expect(container.textContent).toContain(t.giftUnknown);
  });

  it.each([1, 299, 300])("hanterar %i öre kvar utan att avrunda eller gå vidare av misstag", async due => {
    lookup.mockResolvedValueOnce(active(90000 - due));
    await openBooking();
    await apply();
    expect(amount(t.giftDue)).toBe(due === 300 ? "3 kr" : due === 299 ? "2,99 kr" : "0,01 kr");
    expect(submitButton().disabled).toBe(due < 300);
    if (due < 300) {
      expect(container.textContent).toContain(t.giftMinimum);
      await submit();
      expect(requests("create-booking")).toHaveLength(0);
      await click(t.giftRemove);
      expect(submitButton().disabled).toBe(false);
    }
  });

  it.each([
    [[], t.giftInvalid],
    [[{ status: "inactive", remaining_amount_ore: 70000 }], t.giftInvalid],
    [[{ status: "expired" }], t.giftExpired],
    [[{ status: "active", expires_at: "2001-01-01", remaining_amount_ore: 70000 }], t.giftExpired],
    [[{ status: "active", remaining_amount_ore: 0 }], t.giftEmpty],
    [[{ status: "active", remaining_amount_ore: "70000" }], t.giftUnavailable],
  ] as const)("stoppar ogiltigt svar %j och fortsätter först efter rensning", async (reply, message) => {
    lookup.mockResolvedValueOnce(Response.json(reply));
    await openBooking();
    await apply();
    expect(container.textContent).toContain(message);
    await submit();
    expect(requests("create-booking")).toHaveLength(0);
    await click(t.giftClear);
    await submit();
    expect(requests("create-checkout")[0].body.metadata).toEqual({ booking_id: bookingId });
  });

  it("kontrollerar format lokalt och kan göra ett nytt försök efter nätfel", async () => {
    await openBooking();
    await apply("fel!");
    expect(lookup).not.toHaveBeenCalled();
    lookup.mockRejectedValueOnce(new Error("network"));
    await apply();
    expect(container.textContent).toContain(t.giftUnavailable);
    await click(t.giftApply);
    expect(amount(t.giftDue)).toBe("200 kr");
    await click(t.giftRemove);
    await submit();
    expect(requests("create-checkout")[0].body.metadata).toEqual({ booking_id: bookingId });
  });

  it("ignorerar gamla svar även om nätverket ignorerar avbrottet", async () => {
    let resolve!: (response: Response) => void;
    lookup.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    await openBooking();
    await apply("OLD-CODE");
    await submit();
    expect(requests("create-booking")).toHaveLength(0);
    await apply();
    await act(async () => resolve(active(1)));
    expect(amount(t.giftDue)).toBe("200 kr");
    await submit();
    expect(requests("create-checkout")[0].body.metadata).toEqual({ booking_id: bookingId, gift_card_code: giftCode });
  });

  it("kontrollerar koden med Enter, avbryter ett hängande anrop och låter kunden försöka igen", async () => {
    await openBooking();
    vi.useFakeTimers();
    lookup.mockImplementationOnce(() => new Promise(() => {}));
    await fill("#gift-code", giftCode);
    const key = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    await act(async () => container.querySelector("#gift-code")!.dispatchEvent(key));
    expect(key.defaultPrevented).toBe(true);
    expect(container.textContent).toContain(t.giftChecking);
    await act(async () => vi.advanceTimersByTimeAsync(8100));
    expect(container.textContent).toContain(t.giftUnavailable);
    expect(requests("lookup_gift_card")[0].init.signal?.aborted).toBe(true);
    await click(t.giftApply);
    expect(amount(t.giftDue)).toBe("200 kr");
  });

  it("skickar en enda bokning vid dubbelt klick och hanterar en tom kassa", async () => {
    await openBooking();
    await apply();
    checkout.mockResolvedValueOnce(Response.json({ clientSecret: "" }));
    await act(async () => {
      for (let i = 0; i < 2; i++) container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(requests("create-booking")).toHaveLength(1);
    expect(requests("create-checkout")).toHaveLength(1);
    expect(container.textContent).toContain(t.paymentUnavailable);
    expect(mount).not.toHaveBeenCalled();
    await submit();
    expect(requests("create-booking")).toHaveLength(1);
    expect(mount).toHaveBeenCalledOnce();
  });

  it("återanvänder reservationen vid kassafel och kräver ny kontroll när saldot blivit ogiltigt", async () => {
    checkout.mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ error: "Presentkortet kan inte användas" }, { status: 409 }));
    await openBooking();
    await apply();
    await submit();
    expect(container.textContent).toContain(t.paymentUnavailable);
    await submit();
    expect(container.textContent).toContain(t.giftRejected);
    expect(submitButton().disabled).toBe(true);
    await click(t.giftApply);
    await submit();
    expect(requests("create-booking")).toHaveLength(1);
    expect(requests("create-checkout")).toHaveLength(3);
    expect(mount).toHaveBeenCalledOnce();
  });

  it("lämnar vanliga köp utan kod oförändrade", async () => {
    await openBooking();
    await submit();
    expect(lookup).not.toHaveBeenCalled();
    expect(requests("create-checkout")[0].body.metadata).toEqual({ booking_id: bookingId });
    expect(mount).toHaveBeenCalledOnce();
    expect(container.textContent).not.toContain(t.giftClose);
  });

  it.each(["900 kr", "350 kr"])("öppnar samma kassa för %s igen utan att kontrollera reserverat saldo", async label => {
    await openBooking(label);
    await apply();
    await submit();
    const first = requests("create-checkout")[0].body;
    await click(t.giftClose);
    expect(container.querySelector('[data-testid="stripe-embedded-checkout"]')).toBeNull();
    expect(container.textContent).toContain(t.giftPaused);
    lookup.mockResolvedValueOnce(active(0));
    await click(t.giftResume);
    expect(mount).toHaveBeenCalledTimes(2);
    expect(lookup).toHaveBeenCalledOnce();
    expect(requests("create-booking")).toHaveLength(1);
    expect(requests("create-checkout")).toHaveLength(2);
    expect(requests("create-checkout")[1].body).toEqual({ ...first, requestId: expect.any(String) });
  });

  it("återgår till tidsvalet om en stängd kassa inte längre kan öppnas", async () => {
    await openBooking();
    await apply();
    await submit();
    await click(t.giftClose);
    checkout.mockResolvedValueOnce(Response.json({ error: "Booking is not eligible for this checkout" }, { status: 409 }));
    await click(t.giftResume);
    expect(container.textContent).toContain(t.reservationExpired);
    expect(requests("create-booking")).toHaveLength(1);
    await act(async () => container.querySelector<HTMLButtonElement>('[data-testid="slot"]')!.click());
    expect(container.querySelector<HTMLInputElement>("#gift-code")!.value).toBe("");
    expect(container.textContent).not.toContain(t.giftResume);
  });

  it("visar inget presentkortsfält för kostnadsfri bokning", async () => {
    await openBooking("Gratis", false);
    expect(container.querySelector("#gift-code")).toBeNull();
  });
});
