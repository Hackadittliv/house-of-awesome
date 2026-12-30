import { useEffect, useRef } from "react";

import { WalletLink } from "@/components/WalletLink";
import { inputClass, secondaryButtonClass } from "@/components/booking/fields";
import { bookingCopy as t } from "@/lib/booking/copy";
import { formatOre, giftEstimate, lookupBookingGiftCard, type BookingGiftCard } from "@/lib/booking/gift-card";
import { site } from "@/lib/content";

export type BookingGiftState = {
  input: string;
  checking?: boolean;
  error?: string;
  card?: BookingGiftCard;
};

type Props = {
  value: BookingGiftState;
  estimate: ReturnType<typeof giftEstimate>;
  disabled: boolean;
  onChange: (value: BookingGiftState) => void;
};

export function BookingGiftField({ value, estimate, disabled, onChange }: Props) {
  const { input, checking, error, card } = value;
  const pending = useRef<AbortController | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const remove = useRef<HTMLButtonElement>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function edit(next: string) {
    pending.current?.abort();
    onChange({ input: next });
  }

  async function apply() {
    if (disabled || checking || !input.trim()) return;
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    onChange({ input, checking: true });
    const timer = window.setTimeout(() => {
      if (request.signal.aborted) return;
      request.abort();
      onChange({ input, error: t.giftUnavailable });
    }, 8000);
    request.signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
    try {
      const result = await lookupBookingGiftCard(input, request.signal);
      if (request.signal.aborted) return;
      if ("error" in result) {
        onChange({ input, error: t[result.error] });
      } else {
        onChange({ input: result.card.code, card: result.card });
        window.requestAnimationFrame(() => remove.current?.focus());
      }
    } catch {
      if (!request.signal.aborted) onChange({ input, error: t.giftUnavailable });
    } finally {
      window.clearTimeout(timer);
    }
  }

  const hint = error || (checking ? t.giftChecking : input.trim() ? t.giftPending : "");
  const amounts: [string, number][] = [];
  if (card) amounts.push([t.giftBalance, card.balanceOre]);
  if (estimate) {
    amounts.push(
      [t.giftPrice, estimate.price],
      [t.giftApplied, estimate.applied],
      [t.giftDue, estimate.due],
      [t.giftLeft, estimate.left],
    );
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-lia-md border border-hoa-line p-4 text-sm">
      <legend className="px-1 font-medium text-hoa-ink">{t.giftTitle}</legend>
      {card ? (
        <>
          <div className="space-y-3" role="status" aria-atomic="true">
            <p className="text-hoa-gold">{t.giftAdded} •••• {card.code.slice(-4)}</p>
            <dl className="space-y-2 tabular-nums">
              {amounts.map(([label, amount]) => (
                <div key={label} className={`flex flex-wrap justify-between gap-x-3 ${label === t.giftDue
                  ? "border-t border-hoa-line pt-2 font-semibold text-hoa-ink" : "text-hoa-ink-muted"}`}>
                  <dt>{label}</dt>
                  <dd>{formatOre(amount)}</dd>
                </div>
              ))}
            </dl>
            <p className="text-hoa-ink-muted">{estimate ? t.giftEstimate : t.giftUnknown}</p>
            {!estimate?.belowMinimum && <p>{estimate?.due === 0 ? t.giftCovered : t.giftRemainder}</p>}
          </div>
          {estimate?.belowMinimum && <p role="alert">{t.giftMinimum}</p>}
          <button ref={remove} type="button" className={secondaryButtonClass} onClick={() => {
            edit("");
            window.requestAnimationFrame(() => field.current?.focus());
          }}>{t.giftRemove}</button>
        </>
      ) : (
        <>
          <p className="text-hoa-ink-muted">
            {t.giftIntro} Se saldot på dina kopplade presentkort i <WalletLink newTab />.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label htmlFor="gift-code" className="min-w-0 flex-1 text-hoa-ink-muted">
              {t.giftLabel}
              <input
                ref={field}
                id="gift-code"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="gift-hint"
                aria-invalid={Boolean(error && error !== t.giftUnavailable)}
                className={inputClass}
                value={input}
                onChange={event => edit(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void apply();
                  }
                }}
              />
            </label>
            <button type="button" className={secondaryButtonClass} disabled={checking || !input.trim()} onClick={apply}>
              {t.giftApply}
            </button>
            {input && <button type="button" className="min-h-11 underline" onClick={() => {
              edit("");
              field.current?.focus();
            }}>{t.giftClear}</button>}
          </div>
          <p id="gift-hint" className="empty:hidden" role={error ? "alert" : "status"}>{hint}</p>
        </>
      )}
      {(estimate?.belowMinimum || error === t.giftMinimum) && (
        <a className="inline-flex min-h-11 items-center underline" href={`tel:${site.contact.phone}`}>{site.contact.phoneDisplay}</a>
      )}
    </fieldset>
  );
}
