import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/lib/database.types";

/**
 * A failed read shows up as missing content, so put its reason in the server log. A database that
 * does not answer is given up on after ten seconds: the page then says so instead of hanging.
 */
const logged: typeof fetch = async (input, init) => {
  const r = await fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10_000) });
  const url = new URL(input instanceof Request ? input.url : input);
  if (r.status >= 400 && url.pathname.startsWith("/rest/")) console.error("db", r.status, url.pathname, (await r.clone().text()).slice(0, 300));
  return r;
};

/** Acts with the visitor's own rights. The site has no privileged key; the database enforces every permission. */
export const db = cache(async () => {
  const store = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      // Skip repeated connection attempts only in the offline development preview.
      ...(process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "local-preview"
        ? { db: { retry: false } } : {}),
      global: { fetch: logged },
      cookies: {
        getAll: () => store.getAll(),
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server Components cannot write cookies; proxy.ts refreshes the session instead.
          }
        },
      },
    },
  );
});
