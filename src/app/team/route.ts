import { LIA_ORIGIN } from "@/lib/referral";

// LIA hanterar inloggningen. Skicka aldrig vidare parametrar från HOA.
export function GET() {
  return new Response(null, {
    status: 307,
    headers: {
      Location: LIA_ORIGIN + "/team",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
