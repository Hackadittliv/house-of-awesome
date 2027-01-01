"use client";

import { ClientOnly } from "@/components/booking/ClientOnly";
import { RequestForm } from "@/components/booking/RequestForm";
import { ReferralLink } from "@/components/ReferralLink";
import { isTherapistSlug, useTherapists } from "@/lib/therapist-directory";

function TherapistRequest({ slug }: { slug: string }) {
  // Bara tjänstens identifierare följer med i länken. Slå upp namnen i den publika katalogen.
  const therapists = useTherapists();
  if (!therapists) return <p role="status">Hämtar tjänsten…</p>;
  for (const person of therapists) {
    const service = person.services.find((item) => item.slug === slug);
    if (service) {
      return <RequestForm serviceSlug={slug} serviceName={`${service.title} hos ${person.name}`} />;
    }
  }
  return (
    <p role="status">
      Vi hittar inte tjänsten just nu.{" "}
      <ReferralLink className="underline" href="/boka">Se alla tjänster</ReferralLink>
    </p>
  );
}

function RequestFromQuery({ services }: { services: Record<string, string> }) {
  const slug = new URLSearchParams(window.location.search).get("tjanst");
  if (slug && isTherapistSlug(slug)) return <TherapistRequest key={slug} slug={slug} />;
  const known = slug && services[slug] ? slug : null;
  return <RequestForm serviceSlug={known} serviceName={known ? services[known] : null} />;
}

/** Läser ?tjanst= i webbläsaren så att sidan kan förrenderas statiskt. */
export function RequestPage({ services }: { services: Record<string, string> }) {
  return (
    <ClientOnly>
      <RequestFromQuery services={services} />
    </ClientOnly>
  );
}
