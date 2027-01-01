import type { NextConfig } from "next";
import { getAssessmentOrigin } from "./src/lib/assessment";

import { getEventsSourceUrl } from "./src/lib/event-source";

const eventImageOrigin = getEventsSourceUrl()?.origin;
const isProduction = process.env.NODE_ENV === "production";
// Netlify lägger in sitt granskningsverktyg som iframe på förhandsversioner, aldrig i produktion.
const isNetlifyPreview = ["deploy-preview", "branch-deploy"].includes(process.env.CONTEXT ?? "");

// Bokningen anropar LIA:s Supabase direkt från webbläsaren och betalningen sker i Stripes inbäddade kassa.
const liaSupabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_LIA_SUPABASE_URL ?? "").origin;
  } catch {
    return "";
  }
})();
const stripeFrames = "https://js.stripe.com https://checkout.stripe.com https://*.stripe.com";

// Ingen tredjepartskod laddas förrän besökaren har samtyckt. CSP:n tillåter bara de
// analysverktyg som ConsentedTrackers kan ladda efter samtycke. Dev behöver 'unsafe-eval'.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"} https://www.googletagmanager.com https://connect.facebook.net https://js.stripe.com`,
  `img-src 'self' data: blob: https://www.google-analytics.com https://www.googletagmanager.com https://www.facebook.com https://*.stripe.com${eventImageOrigin ? ` ${eventImageOrigin}` : ""}`,
  `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net https://api.stripe.com https://*.stripe.com${liaSupabaseOrigin ? ` ${liaSupabaseOrigin}` : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `frame-src ${stripeFrames} ${getAssessmentOrigin()}${isNetlifyPreview ? " https://app.netlify.com" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com" "https://checkout.stripe.com")' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/portratt/anne-wevers": ["./src/assets/anne-wevers.webp"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Skyddade porträtt måste gå via sin route, aldrig via optimerarens publika cache.
    localPatterns: [
      { pathname: "/images/**", search: "" },
      { pathname: "/_next/static/media/**", search: "" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Next sätter den globala policyn före svaret från /team.
      { source: "/team", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/sessioner", destination: "/tjanster", permanent: true },
      { source: "/behandlingar", destination: "/tjanster", permanent: true },
      { source: "/upplevelsen", destination: "/om", permanent: true },
      { source: "/kontakt", destination: "/besok", permanent: true },
      { source: "/showroom/:path*", destination: "/om#showroom", permanent: true },
      // Manuella behandlingar är dolda sedan oktober 2026.
      { source: "/tjanster/manuella-behandlingar", destination: "/behandlingar-och-samtal", statusCode: 301 },
      { source: "/boka/manuella-behandlingar", destination: "/behandlingar-och-samtal", statusCode: 301 },
    ];
  },
};

export default nextConfig;
