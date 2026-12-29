import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Whether the sign-in in the cookies still has minutes to run, read without checking it. Pages check it themselves. */
function stillFresh(request: NextRequest) {
  const parts = request.cookies.getAll().filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
  if (!parts.length) return true;
  try {
    const raw = parts.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })).map((c) => c.value).join("");
    const json = raw.startsWith("base64-") ? atob(raw.slice(7).replace(/-/g, "+").replace(/_/g, "/")) : raw;
    return Number(/"expires_at":(\d+)/.exec(json)?.[1]) * 1000 > Date.now() + 180_000;
  } catch {
    return false;
  }
}

/** Only scripts this server wrote may run: each page carries a one-time number, and so do its own scripts. */
function policy(nonce: string) {
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL!, dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}`,
    "font-src 'self'",
    `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")}${dev ? " ws:" : ""}`,
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

/** Runs before every page: sets the content security policy, and renews a sign-in that is about to run out. */
export async function proxy(request: NextRequest) {
  const csp = policy(btoa(crypto.randomUUID()));
  // Next.js reads the number from the request and puts it on the scripts it writes.
  request.headers.set("Content-Security-Policy", csp);
  const carryOn = () => {
    const response = NextResponse.next({ request });
    response.headers.set("Content-Security-Policy", csp);
    return response;
  };
  let response = carryOn();
  if (stillFresh(request)) return response;
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list, headers) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = carryOn();
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    },
  );
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|art/|.*\\.(?:svg|png|jpg|webp|avif|ico|txt|xml)$).*)"],
};
