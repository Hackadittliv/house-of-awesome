import { liaSupabaseAnonKey, liaSupabaseUrl } from "@/lib/booking/config";
import { useEffect, useState } from "react";

type Service = {
  slug: string;
  title: string;
  description: string;
  duration: number;
  price: string;
  bookable: boolean;
};

export type Therapist = {
  slug: string;
  name: string;
  bio: string;
  photo: string;
  services: Service[];
};

export const isTherapistSlug = (slug: string) => /^hoa-terapi-[a-z0-9-]{1,89}$/.test(slug);

function isService(value: unknown): value is Service {
  if (!value || typeof value !== "object") return false;
  const service = value as Partial<Service>;
  return typeof service.slug === "string" && isTherapistSlug(service.slug)
    && typeof service.title === "string" && !!service.title.trim()
    && typeof service.description === "string" && typeof service.price === "string"
    && typeof service.duration === "number" && Number.isInteger(service.duration) && service.duration > 0
    && typeof service.bookable === "boolean";
}

// Hämta bara den publika katalogen. Skicka inga uppgifter från den aktuella sidan.
async function fetchTherapists(signal: AbortSignal): Promise<Therapist[]> {
  if (!liaSupabaseUrl || !liaSupabaseAnonKey) return [];
  const response = await fetch(liaSupabaseUrl + "/rest/v1/rpc/therapist_directory", {
    method: "POST",
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: {
      apikey: liaSupabaseAnonKey,
      Authorization: "Bearer " + liaSupabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: "{}",
    signal,
  });
  if (!response.ok) return [];
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    if (!row || typeof row.slug !== "string" || typeof row.name !== "string" || !row.name.trim()
      || typeof row.bio !== "string" || !Array.isArray(row.services)) return [];
    const services = row.services.filter(isService);
    if (!services.length) return [];
    const photo = typeof row.photo === "string" && /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(row.photo)
      ? row.photo : "";
    return [{ slug: row.slug, name: row.name, bio: row.bio, photo, services }];
  });
}

export function useTherapists() {
  const [therapists, setTherapists] = useState<Therapist[] | null>(null);
  useEffect(() => {
    let active: AbortController | undefined;
    const refresh = () => {
      active?.abort();
      active = new AbortController();
      const { signal } = active;
      void fetchTherapists(signal).catch(() => []).then((rows) => {
        if (!signal.aborted) setTherapists(rows);
      });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      active?.abort();
    };
  }, []);
  return therapists;
}
