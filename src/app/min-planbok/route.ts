import { LIA_ORIGIN } from "@/lib/referral";

// A fixed destination. Do not copy query strings, booking details or attribution.
export function GET() {
  return new Response(null, {
    status: 307,
    headers: {
      Location: LIA_ORIGIN + "/min-planbok",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
