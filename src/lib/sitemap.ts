import type { MetadataRoute } from "next";

import history from "../../content/sitemap-history.json";
import { getServices } from "@/lib/content";
import { LONGEVITY_PUBLISHED } from "@/lib/longevity";
import { longevity } from "@/lib/longevity-content";
import { absoluteUrl } from "@/lib/seo";

const dates = new Map(Object.entries(history).map(([path, revision]) => [path, revision.date]));

// Ett okänt datum ska upptäckas före publicering, även när en tjänst kommer från katalogen.
function entry(path: string, priority: number) {
  const lastModified = dates.get(path);
  if (!lastModified) throw new Error(`Ändringsdatum saknas för ${path}`);
  return { url: absoluteUrl(path), lastModified, priority };
}

const pages: { path: keyof typeof history; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/tjanster", priority: 0.9 },
  { path: "/medlemskap", priority: 0.9 },
  { path: "/om", priority: 0.7 },
  { path: "/powered-by", priority: 0.8 },
  { path: "/halsoambassador", priority: 0.7 },
  { path: "/longevity-behandlingar", priority: 0.9 },
  { path: "/funktionsmedicin", priority: 0.8 },
  { path: "/behandlingar-och-samtal", priority: 0.8 },
  { path: "/awesome-protocol", priority: 0.8 },
  { path: "/klinik-24-7", priority: 0.6 },
  { path: "/event-och-lokaler", priority: 0.7 },
  { path: "/longevity-resor", priority: 0.8 },
  { path: "/butik", priority: 0.6 },
  { path: "/zazen-scalar", priority: 0.6 },
  { path: "/besok", priority: 0.8 },
  { path: "/behovsanalys", priority: 0.8 },
  { path: "/faq", priority: 0.6 },
  { path: "/integritetspolicy", priority: 0.2 },
  { path: "/cookies", priority: 0.2 },
];

export function getSitemap(published: boolean = LONGEVITY_PUBLISHED): MetadataRoute.Sitemap {
  return [
    ...(published ? Object.values(longevity).map((page) => entry(page.path, 0.8)) : []),
    ...pages.map(({ path, priority }) => entry(path, priority)),
    ...getServices().map((service) => entry(`/tjanster/${service.slug}`, service.bookable ? 0.8 : 0.6)),
  ];
}
