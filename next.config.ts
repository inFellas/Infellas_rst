import type { NextConfig } from "next";

// These are written into the browser code while building. Without them the site opens, but nobody can sign in.
const missing = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SITE_URL"].filter((k) => !process.env[k]);
if (process.env.NODE_ENV === "production" && missing.length) {
  throw new Error(`Eksik ortam değişkeni: ${missing.join(", ")}. Sitenin derlendiği yerde (Vercel: Settings > Environment Variables) tanımla, sonra yeniden derle.`);
}

const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  agentRules: false,
  // Titles and link previews are always in the head, for every search engine and chat app.
  htmlLimitedBots: /.*/,
  experimental: { agentUpgrade: false },
  headers: async () => [
    {
      source: "/(.*)",
      // The content security policy is in src/proxy.ts, because it changes with every page.
      headers: [
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      ],
    },
    // A new picture gets a new address (see ART in src/lib/art.ts), so an old copy can be kept for good.
    { source: "/art/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
};
export default config;
