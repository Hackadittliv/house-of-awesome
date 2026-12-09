"use client";

import { useMemo, useState } from "react";

import { CtaLink } from "@/components/CtaLink";
import {
  POWERED_BY_FACILITIES,
  buildPoweredByBookingUrl,
  type PoweredByFacility,
  type PoweredByStatus,
} from "@/lib/powered-by";

type FilterOption = "all" | "active" | "upcoming";

const STATUS_LABEL: Record<PoweredByStatus, string> = {
  active: "Bokningsbar nu",
  partner_link_pending: "Partnerlänk på väg",
  coming_soon: "Förberedd plats",
};

const MAP_PINS: Record<string, { x: number; y: number }> = {
  "house-of-awesome": { x: 108, y: 266 },
  vilopunkt: { x: 112, y: 286 },
};

function statusBadgeClass(status: PoweredByStatus): string {
  if (status === "active") return "border-hoa-gold/50 bg-hoa-gold/15 text-hoa-gold";
  if (status === "partner_link_pending") return "border-hoa-line bg-hoa-card/60 text-hoa-ink";
  return "border-hoa-line bg-transparent text-hoa-ink-muted";
}

function facilityMatchesFilter(facility: PoweredByFacility, filter: FilterOption): boolean {
  if (filter === "all") return true;
  if (filter === "active") return facility.status === "active";
  return facility.status !== "active";
}

export function PoweredByExplorer({ b2bHref }: { b2bHref: string }) {
  const [filter, setFilter] = useState<FilterOption>("all");
  const [selectedSlug, setSelectedSlug] = useState<string>(POWERED_BY_FACILITIES[0].slug);

  const visibleFacilities = useMemo(
    () => POWERED_BY_FACILITIES.filter((item) => facilityMatchesFilter(item, filter)),
    [filter],
  );

  const selected = useMemo(
    () => visibleFacilities.find((item) => item.slug === selectedSlug) ?? visibleFacilities[0] ?? POWERED_BY_FACILITIES[0],
    [visibleFacilities, selectedSlug],
  );

  const pinnedFacilities = useMemo(
    () => POWERED_BY_FACILITIES.filter((item) => Boolean(MAP_PINS[item.slug])),
    [],
  );

  function handleFilterChange(nextFilter: FilterOption) {
    setFilter(nextFilter);
    const nextVisible = POWERED_BY_FACILITIES.filter((item) => facilityMatchesFilter(item, nextFilter));
    if (nextVisible.length > 0 && !nextVisible.some((item) => item.slug === selectedSlug)) {
      setSelectedSlug(nextVisible[0].slug);
    }
  }

  const activeBookingHref = selected.bookingUrl
    ? buildPoweredByBookingUrl(selected.bookingUrl, {
        source: "powered_by_map",
        partnerSlug: selected.slug,
      })
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filtrera anläggningar" className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "Alla i nätverket" },
              { id: "active", label: "Bokningsbara nu" },
              { id: "upcoming", label: "På väg in" },
            ] as const
          ).map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleFilterChange(option.id)}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-hoa-gold bg-hoa-gold text-hoa-espresso"
                    : "border-hoa-line bg-transparent text-hoa-ink hover:border-hoa-gold"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-hoa-ink-muted">
          Visar {visibleFacilities.length} av {POWERED_BY_FACILITIES.length} platser i Powered By
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="hoa-surface-dark flex flex-col justify-between rounded-2xl border border-hoa-line p-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-hoa-gold">Sverigekarta</p>
            <h3 className="text-2xl text-hoa-ink">Hitta närmaste anläggning</h3>
            <p className="text-sm leading-relaxed text-hoa-ink-muted">
              Välj en markör på kartan eller en anläggning i listan för att se ort, utbud och aktuell bokningsstatus.
            </p>
          </div>

          <div className="my-6 flex items-center justify-center rounded-xl border border-hoa-line/70 bg-hoa-bg/60 p-4">
            <svg
              viewBox="0 0 280 420"
              role="group"
              aria-label="Sverigekarta med Powered By anläggningar"
              className="h-auto w-full max-w-[260px]"
            >
              <path
                aria-hidden="true"
                d="M172 18 L194 42 L212 72 L208 106 L224 134 L214 166 L192 198 L196 232 L182 268 L174 304 L158 346 L138 384 L112 396 L94 374 L104 336 L98 296 L94 260 L108 228 L106 188 L118 148 L132 108 L146 66 L156 34 Z"
                fill="rgba(201, 169, 106, 0.12)"
                stroke="rgba(201, 169, 106, 0.55)"
                strokeWidth="2"
              />
              <circle aria-hidden="true" cx="192" cy="242" r="2.5" fill="rgba(245, 241, 232, 0.45)" />
              <text aria-hidden="true" x="200" y="245" fill="rgba(245, 241, 232, 0.55)" fontSize="9">
                Stockholm
              </text>
              <circle aria-hidden="true" cx="116" cy="378" r="2.5" fill="rgba(245, 241, 232, 0.45)" />
              <text aria-hidden="true" x="124" y="381" fill="rgba(245, 241, 232, 0.55)" fontSize="9">
                Malmö
              </text>

              {pinnedFacilities.map((facility) => {
                const coords = MAP_PINS[facility.slug];
                const isSelected = selected.slug === facility.slug;
                return (
                  <g
                    key={facility.slug}
                    role="button"
                    tabIndex={0}
                    aria-label={`${facility.name} i ${facility.city}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setFilter("all");
                      setSelectedSlug(facility.slug);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setFilter("all");
                        setSelectedSlug(facility.slug);
                      }
                    }}
                    className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hoa-gold"
                  >
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r={isSelected ? 11 : 7}
                      fill={facility.status === "active" ? "rgba(201, 169, 106, 0.28)" : "rgba(245, 241, 232, 0.14)"}
                    />
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r={isSelected ? 5.5 : 4.5}
                      fill={facility.status === "active" ? "#C9A96A" : "#F5F1E8"}
                      stroke="#14110F"
                      strokeWidth="1.5"
                    />
                    <text
                      x={coords.x + 12}
                      y={coords.y + 3}
                      fill={isSelected ? "#C9A96A" : "#F5F1E8"}
                      fontSize="10"
                      fontWeight={isSelected ? "700" : "500"}
                    >
                      {facility.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="space-y-4 border-t border-hoa-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-hoa-gold">{selected.region}</p>
                <h4 className="text-2xl text-hoa-ink">{selected.name}</h4>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeClass(selected.status)}`}>
                {STATUS_LABEL[selected.status]}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-hoa-ink-muted">{selected.summary}</p>
            {selected.address ? (
              <p className="text-sm text-hoa-ink">Adress: {selected.address}</p>
            ) : (
              <p className="text-sm text-hoa-ink-muted">Ort: {selected.city}</p>
            )}
            {selected.offerings.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {selected.offerings.map((item) => (
                  <li key={item} className="rounded-full border border-hoa-line px-3 py-1 text-xs text-hoa-ink">
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-3 pt-1">
              {activeBookingHref ? (
                <CtaLink href={activeBookingHref}>Boka hos {selected.name}</CtaLink>
              ) : null}
              {selected.websiteUrl && selected.slug !== "house-of-awesome" ? (
                <a
                  href={selected.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-12 max-w-full items-center justify-center gap-2 rounded-full px-6 text-center font-display text-sm font-medium no-underline transition-colors sm:px-8 ${
                    activeBookingHref
                      ? "border border-hoa-line bg-hoa-bg text-hoa-ink hover:bg-hoa-hover"
                      : "bg-hoa-gold text-hoa-espresso hover:bg-hoa-gold/90"
                  }`}
                >
                  Besök {selected.name} (öppnas i ny flik)
                </a>
              ) : !activeBookingHref ? (
                <CtaLink href={b2bHref} variant="secondary">
                  Anmäl intresse som partner
                </CtaLink>
              ) : null}
            </div>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-4">
          {visibleFacilities.map((facility) => {
            const isSelected = facility.slug === selected.slug;
            return (
              <li
                key={facility.slug}
                className={`rounded-2xl border p-5 transition-colors ${
                  isSelected ? "border-hoa-gold bg-hoa-bg/5" : "border-hoa-line bg-transparent"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlug(facility.slug)}
                  aria-pressed={isSelected}
                  className="w-full text-left"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hoa-bronze">
                        {facility.city}
                      </p>
                      <h3 className="mt-1 text-xl text-hoa-ink">{facility.name}</h3>
                    </div>
                    <span className="rounded-full border border-hoa-line px-3 py-1 text-xs font-medium text-hoa-ink-muted">
                      {STATUS_LABEL[facility.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-hoa-ink-muted">{facility.summary}</p>
                  {facility.offerings.length > 0 ? (
                    <p className="mt-3 text-xs text-hoa-ink/80">Utbud: {facility.offerings.join(", ")}</p>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
