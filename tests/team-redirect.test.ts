import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GET } from "@/app/team/route";
import { SiteFooter } from "@/components/SiteFooter";
import { ConsentProvider } from "@/components/consent/ConsentProvider";
import { referralHref } from "@/lib/referral";
import nextConfig from "../next.config";

describe("Mitt team", () => {
  it("visar en personallänk i sidfoten utan att skicka med hänvisande sida", () => {
    const html = renderToStaticMarkup(createElement(ConsentProvider, null, createElement(SiteFooter)));
    const staff = html.match(/<nav aria-label="För personal"[^>]*>(.*?)<\/nav>/)?.[1];
    const link = staff?.match(/<a [^>]*>Mitt team<\/a>/)?.[0];
    expect(link).toContain('href="/team"');
    expect(link).toMatch(/referrerpolicy="no-referrer"/i);
    expect(link).toContain('rel="noreferrer nofollow"');
  });

  it.each(["/team", "https://lifeisawesome.se/team"])("lägger aldrig till tipskod för %s", href => {
    expect(referralHref(href, "LAABCDEFGH")).toBe(href);
  });

  it("ersätter den globala hänvisningspolicyn redan innan Next hanterar /team", async () => {
    const response = await unstable_getResponseFromNextConfig({ url: "https://houseofawesome.se/team", nextConfig });
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("leder bara till LIA:s fasta teamadress även med tipskod och annan returadress", () => {
    const handle: (request: Request) => Response = GET;
    const result = handle(new Request("https://houseofawesome.se/team?ref=LAABCDEFGH&next=https://example.invalid&source=test"));
    expect(result.status).toBe(307);
    expect(result.headers.get("location")).toBe("https://lifeisawesome.se/team");
    expect(result.headers.get("referrer-policy")).toBe("no-referrer");
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(result.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(result.headers.has("set-cookie")).toBe(false);
    expect(result.body).toBeNull();
  });
});
