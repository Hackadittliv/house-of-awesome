"use client";

import Image from "next/image";

import { Container } from "@/components/Container";
import { site } from "@/lib/content";
import { ReferralAnchor } from "@/components/ReferralLink";
import { useTherapists } from "@/lib/therapist-directory";

export function TherapistDirectory({ standalone = false }: { standalone?: boolean }) {
  const therapists = useTherapists();
  if (!therapists?.length) return null;
  const content = (
    <section aria-labelledby="terapeuter-i-huset" className="space-y-6">
      <h2 id="terapeuter-i-huset" className={standalone ? "text-center text-3xl" : "text-2xl"}>Behandlingar hos våra terapeuter</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {therapists.map((person) => (
          <article key={person.slug} className="hoa-card min-w-0 space-y-5 [overflow-wrap:anywhere] only:mx-auto only:w-full only:max-w-3xl md:only:col-span-2">
            <header className="flex flex-col items-start gap-4 sm:flex-row">
              {person.photo && (
                <Image key={person.photo} src={person.photo} alt={`Porträtt av ${person.name}`} width={128} height={128}
                  unoptimized className="size-24 shrink-0 rounded-full object-cover lg:size-32"
                  onError={(event) => { event.currentTarget.hidden = true; }} />
              )}
              <div className="min-w-0 space-y-2">
                <h3 className="font-display text-xl text-hoa-ink">{person.name}</h3>
                <p className="whitespace-pre-line leading-relaxed text-hoa-ink-muted">{person.bio}</p>
              </div>
            </header>
            <ul>
              {person.services.map((service) => (
                <li key={service.slug} className="space-y-3 border-t border-hoa-line py-5 last:pb-0">
                  <h4 className="font-display text-lg text-hoa-ink">{service.title}</h4>
                  {service.description && <p className="whitespace-pre-line text-sm leading-relaxed text-hoa-ink-muted">{service.description}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-hoa-ink">{service.duration} min{service.price && ` · ${service.price}`}</p>
                    {service.bookable ? (
                      <a className="inline-flex min-h-11 items-center rounded-full bg-hoa-gold px-5 py-2 font-display text-sm font-medium text-hoa-espresso hover:bg-hoa-gold/90"
                        referrerPolicy="no-referrer" href={`${site.booking.base}/${service.slug}?clinic=hoa`}>
                        Välj tid<span className="sr-only"> för {service.title} hos {person.name}</span>
                      </a>
                    ) : (
                      // RequestPage läser window.location när den monteras. Öppna därför det nya dokumentet.
                      <ReferralAnchor href={`/boka/forfragan?tjanst=${service.slug}`}
                        className="inline-flex min-h-11 items-center rounded-full border border-hoa-line px-5 py-2 font-display text-sm font-medium hover:bg-hoa-hover">
                        Skicka förfrågan<span className="sr-only"> för {service.title} hos {person.name}</span>
                      </ReferralAnchor>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
  return standalone ? <Container className="py-12 md:py-16">{content}</Container> : content;
}
