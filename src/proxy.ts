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

// Refreshes the session cookie so pages always see a valid sign-in.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (stillFresh(request)) return response;
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list, headers) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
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
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|ico|txt|xml)$).*)"],
};
