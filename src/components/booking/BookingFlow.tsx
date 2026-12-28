"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { BookingGiftField, type BookingGiftState } from "@/components/booking/BookingGiftField";
import { EmbeddedCheckout } from "@/components/booking/EmbeddedCheckout";
import { RequestFields } from "@/components/booking/RequestForm";
import { SellerNote } from "@/components/SellerNote";
import { ReferralLink } from "@/components/ReferralLink";
import { Field, Notice, PrivacyText, primaryButtonClass, secondaryButtonClass } from "@/components/booking/fields";
import {
  BookingApiError,
  createBooking,
  createCheckout,
  getAvailability,
  type AvailabilityResult,
  type EventTypeInfo,
  type Slot,
} from "@/lib/booking/api";
import { bookingCopy as t } from "@/lib/booking/copy";
import { addDays, formatDateTime, formatDayLabel, formatTime, groupSlotsByDay, stockholmDate, utmFrom } from "@/lib/booking/format";
import { saveConfirmation } from "@/lib/booking/confirmation";
import { giftEstimate } from "@/lib/booking/gift-card";
import { massage } from "@/lib/booking/massage";
import { stripePublishableKey } from "@/lib/booking/config";
import { CustomerAccountFlow } from "@/components/booking/CustomerAccountFlow";
import type { CustomerAccount } from "@/lib/booking/customer-account";
import { useReferralChoice } from "@/components/booking/ReferralChoice";
import { formatPriceLabel } from "@/lib/content";

const DAYS_PER_PAGE = 7;

type Props = {
  slug: string;
  serviceName: string;
  healthDeclaration: boolean;
};

type Step = "pick" | "form" | "pay";

type PendingPayment = { bookingId: string; priceId: string | null; startAt: string; email: string; ambassadorCode: string | null };

export function locationLabel(type: EventTypeInfo["location_type"]): string {
  if (type === "in_person") return t.locationInPerson;
  if (type === "phone") return t.locationPhone;
  return t.locationMeet;
}

export function BookingFlow(props: Props) {
  return <CustomerAccountFlow>{account => <BookingFields key={props.slug} {...props} account={account} />}</CustomerAccountFlow>;
}

function BookingFields({ slug, serviceName, healthDeclaration, account }: Props & { account: CustomerAccount | null }) {
  const reach = useReferralChoice();
  const [fromDate, setFromDate] = useState(() => stockholmDate(new Date()));
  const [loaded, setLoaded] = useState<{ key: string; result: AvailabilityResult | "error" } | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(account?.email ?? "");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [gift, setGift] = useState<BookingGiftState>({ input: "" });
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);

  const today = useMemo(() => stockholmDate(new Date()), []);
  const toDate = addDays(fromDate, DAYS_PER_PAGE - 1);
  const requestKey = `${slug}|${fromDate}|${reloadKey}`;

  useEffect(() => {
    let active = true;
    getAvailability(slug, fromDate, toDate)
      .then((result) => {
        if (!active) return;
        setLoaded({ key: requestKey, result });
        if (result.kind === "slots") {
          setSelectedDay(result.slots.length ? stockholmDate(new Date(result.slots[0].start)) : null);
        }
      })
      .catch(() => active && setLoaded({ key: requestKey, result: "error" }));
    return () => {
      active = false;
    };
  }, [slug, fromDate, toDate, requestKey]);

  const availability = loaded?.key === requestKey ? loaded.result : null;
  if (availability === "error") return <Notice tone="error">{t.availabilityError}</Notice>;
  if (!availability) return <Notice>{t.loadingTimes}</Notice>;

  const massageInquiry = slug === massage.slug ? (
    <section aria-labelledby="massage-inquiry" className="space-y-5">
      <h2 id="massage-inquiry" className="text-2xl text-hoa-ink">{t.massageInquiry}</h2>
      <p className="text-hoa-ink-muted">{t.massageLead}</p>
      <ReferralLink href="/boka#presentkort" className="block text-hoa-gold underline underline-offset-4">Se tjänster där du kan använda presentkort online</ReferralLink>
      <RequestFields account={account} serviceSlug={slug} serviceName={serviceName} />
    </section>
  ) : null;
  if (massageInquiry && (availability.kind === "request_only" || !stripePublishableKey)) {
    return (
      <div className="space-y-5">
        {submitError && <Notice tone="error">{submitError}</Notice>}
        {massageInquiry}
      </div>
    );
  }

  if (availability.kind === "request_only") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl text-hoa-ink">{t.requestOnlyTitle}</h2>
          <p className="text-hoa-ink-muted">{t.requestOnlyLead}</p>
        </div>
        <RequestFields account={account} serviceSlug={slug} serviceName={serviceName} />
      </div>
    );
  }

  // Utan publik Stripenyckel kan betalningen aldrig visas, så ingen tid reserveras.
  if (availability.eventType.requires_payment && !stripePublishableKey) {
    return (
      <div className="space-y-6">
        <Notice>{t.paymentNeedsRequest}</Notice>
        <RequestFields account={account} serviceSlug={slug} serviceName={serviceName} />
      </div>
    );
  }

  const { eventType, slots } = availability;
  const card = eventType.requires_payment ? gift.card : undefined;
  const estimate = giftEstimate(card, eventType.price_label_sv);
  const giftBlocked = eventType.requires_payment && Boolean((gift.input.trim() && !card) || estimate?.belowMinimum);
  const days = groupSlotsByDay(slots);
  const daySlots = selectedDay ? days.get(selectedDay) ?? [] : [];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!slot || inFlight.current || giftBlocked) return;
    inFlight.current = true;
    setSubmitting(true);
    setSubmitError(null);
    let phase: "booking" | "checkout" = "booking";
    // Den stängda kassan kan redan hålla saldot. Återuppta samma reservation
    // med dess köpare och kod, utan en ny saldokontroll eller tidsbokning.
    const guestEmail = step === "pay" && pendingPayment ? pendingPayment.email : email.trim();
    try {
      // Ett nytt försök efter misslyckad betalstart återanvänder den egna reservationen,
      // annars blockerar den egna hållningen tiden.
      const reusable =
        pendingPayment && pendingPayment.startAt === slot.start && pendingPayment.email === guestEmail ? pendingPayment : null;
      const ambassadorCode = reusable ? reusable.ambassadorCode : reach.accepted;
      let bookingId: string;
      let priceId: string | null;
      if (reusable) {
        bookingId = reusable.bookingId;
        priceId = reusable.priceId;
      } else {
        const booking = await createBooking({
          account,
          eventTypeSlug: eventType.slug,
          startAt: slot.start,
          name: name.trim(),
          email: guestEmail,
          phone: phone.trim(),
          notes: notes.trim(),
          locationType: eventType.location_type,
          utm: utmFrom(window.location.search),
          ambassadorCode,
        });
        // En ofullständig betalreservation får aldrig bli en gratis bekräftelse.
        if ((slug === massage.slug || card || booking.requires_payment) &&
          (booking.requires_payment !== true || typeof booking.booking_id !== "string" || !booking.booking_id.trim() ||
            typeof booking.price_id !== "string" || !booking.price_id.trim() ||
            (slug === massage.slug && booking.price_id !== massage.priceId))) {
          if (slug === massage.slug) setLoaded({ key: requestKey, result: { kind: "request_only" } });
          setSubmitError(slug === massage.slug ? t.massagePriceMissing : t.paymentUnavailable);
          return;
        }
        const requiresPayment = Boolean(booking.requires_payment && booking.price_id);
        saveConfirmation({
          bookingId: booking.booking_id,
          cancelToken: booking.cancel_token,
          startsAt: booking.starts_at,
          title: eventType.title_sv,
          location: locationLabel(eventType.location_type),
          slug,
          requiresPayment,
        });
        if (!requiresPayment) {
          // Hel sidladdning, så att inga spårare från tidigare sidor följer med till tacksidan.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/boka/tack");
          return;
        }
        bookingId = booking.booking_id;
        priceId = booking.price_id ?? null;
        setPendingPayment({ bookingId, priceId, startAt: slot.start, email: guestEmail, ambassadorCode });
      }
      if (!priceId) throw new Error("price missing");
      phase = "checkout";
      const secret = await createCheckout({
        account,
        bookingId,
        priceId,
        giftCardCode: card?.code,
        ambassadorCode,
        email: guestEmail,
        returnUrl: `${window.location.origin}/boka/tack?session_id={CHECKOUT_SESSION_ID}`,
      });
      setClientSecret(secret);
      setStep("pay");
    } catch (error) {
      if (phase === "checkout" && card && error instanceof BookingApiError && /presentkort/i.test(error.message)) {
        setGift({ input: card.code, error: /3 kr/.test(error.message) ? t.giftMinimum : t.giftRejected });
        setStep("form");
      } else if (phase === "checkout" && error instanceof BookingApiError && error.message === "Booking is not eligible for this checkout") {
        setPendingPayment(null);
        setGift({ input: "" });
        setSubmitError(t.reservationExpired);
        setSlot(null);
        setStep("pick");
        setReloadKey((key) => key + 1);
      } else if (phase === "checkout") {
        setSubmitError(t.paymentUnavailable);
      } else if (error instanceof BookingApiError && error.status === 409) {
        setSubmitError(t.slotTaken);
        setSlot(null);
        setStep("pick");
        setReloadKey((key) => key + 1);
      } else if (error instanceof BookingApiError && error.status === 429) {
        setSubmitError(t.tooMany);
      } else {
        setSubmitError(t.bookingError);
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <dl className="grid gap-2 text-sm text-hoa-ink-muted sm:grid-cols-3">
        <div>
          <dt className="sr-only">Längd</dt>
          <dd>
            {eventType.duration_minutes} {t.minutes}
          </dd>
        </div>
        {eventType.price_label_sv ? (
          <div>
            <dt className="sr-only">Pris</dt>
            <dd>{formatPriceLabel(eventType.price_label_sv)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="sr-only">{t.where}</dt>
          <dd>{locationLabel(eventType.location_type)}</dd>
        </div>
      </dl>

      {healthDeclaration ? <Notice>{t.healthDeclarationNote}</Notice> : null}
      {step === "pick" && submitError ? <Notice tone="error">{submitError}</Notice> : null}

      {step === "pick" ? (
        <section aria-labelledby="pick-time" className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="pick-time" className="text-2xl text-hoa-ink">
              {t.chooseTime}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={fromDate <= today}
                onClick={() => setFromDate(addDays(fromDate, -DAYS_PER_PAGE))}
                aria-label={t.previousWeek}
              >
                ‹
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => setFromDate(addDays(fromDate, DAYS_PER_PAGE))}
                aria-label={t.nextWeek}
              >
                ›
              </button>
            </div>
          </div>

          {days.size === 0 ? (
            <>
              <Notice>{t.noTimesThisWeek}</Notice>
              {massageInquiry}
            </>
          ) : (
            <>
              <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Dagar">
                {[...days.keys()].map((day) => (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={day === selectedDay}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-11 shrink-0 rounded-full border px-4 text-sm first-letter:uppercase ${
                      day === selectedDay ? "border-hoa-gold bg-hoa-gold text-hoa-espresso" : "border-hoa-line text-hoa-ink hover:bg-hoa-secondary"
                    }`}
                  >
                    {formatDayLabel(day)}
                  </button>
                ))}
              </div>
              <div>
                <h3 className="mb-3 text-sm text-hoa-ink-muted">{t.timesFor}</h3>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {daySlots.map((candidate) => (
                    <li key={candidate.start}>
                      <button
                        type="button"
                        data-testid="slot"
                        onClick={() => {
                          setSlot(candidate);
                          setSubmitError(null);
                          setStep("form");
                        }}
                        className="min-h-11 w-full rounded-lia-md border border-hoa-line bg-hoa-card text-hoa-ink hover:border-hoa-gold"
                      >
                        {formatTime(candidate.start)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>
      ) : null}

      {step === "form" && slot ? (
        <form onSubmit={submit} className="space-y-5" aria-labelledby="your-details">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lia-md border border-hoa-line bg-hoa-card px-4 py-3">
            <p className="text-hoa-ink">
              <span className="text-sm text-hoa-ink-muted">{t.selected}: </span>
              <span className="inline-block first-letter:uppercase">{formatDateTime(slot.start)}</span>
            </p>
            <button type="button" disabled={submitting} className="text-sm text-hoa-gold underline-offset-4 hover:underline" onClick={() => {
              setGift({ input: "" });
              setStep("pick");
            }}>
              {t.change}
            </button>
          </div>
          <h2 id="your-details" className="text-2xl text-hoa-ink">
            {t.formTitle}
          </h2>
          <Field label={t.name} name="name" required autoComplete="name" maxLength={120} value={name} onChange={setName} />
          <Field label={t.email} name="email" readOnly={!!account} type="email" required autoComplete="email" maxLength={255} value={email} onChange={setEmail} />
          <Field
            label={eventType.phone_required || eventType.location_type === "phone" ? t.phone : t.phoneOptional}
            name="phone"
            type="tel"
            required={eventType.phone_required || eventType.location_type === "phone"}
            autoComplete="tel"
            maxLength={40}
            value={phone}
            onChange={setPhone}
          />
          <Field label={t.notes} name="notes" multiline maxLength={2000} value={notes} onChange={setNotes} />
          <PrivacyText text={t.bookingPrivacy} linkLabel={t.privacyLink} />
          {reach.field}
          {eventType.requires_payment && (
            <BookingGiftField value={gift} estimate={estimate} disabled={submitting} onChange={next => {
              setSubmitError(null);
              setGift(next);
            }} />
          )}
          {submitError ? <Notice tone="error">{submitError}</Notice> : null}
          <button type="submit" className={primaryButtonClass} disabled={submitting || giftBlocked}>
            {submitting ? t.submitting : card ? t.giftContinue : eventType.requires_payment ? t.bookPaid : t.bookFree}
          </button>
        </form>
      ) : null}

      {step === "pay" && (clientSecret || (card && pendingPayment)) ? (
        <section aria-labelledby="payment" className="space-y-4">
          <h2 id="payment" className="text-2xl text-hoa-ink">
            {t.paymentTitle}
          </h2>
          {clientSecret ? (
            <>
              <p className="text-sm text-hoa-ink-muted">{t.paymentLead}</p>
              {card && pendingPayment && (
                <button type="button" className={secondaryButtonClass} onClick={() => setClientSecret(null)}>
                  {t.giftClose}
                </button>
              )}
              <EmbeddedCheckout clientSecret={clientSecret} />
            </>
          ) : (
            <>
              <Notice>{t.giftPaused}</Notice>
              {submitError && <Notice tone="error">{submitError}</Notice>}
              <button type="button" className={primaryButtonClass} onClick={submit} disabled={submitting}>
                {submitting ? t.submitting : t.giftResume}
              </button>
            </>
          )}
          <SellerNote />
        </section>
      ) : null}
    </div>
  );
}
