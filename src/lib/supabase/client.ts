import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";

/** Import this through `laterDb` unless the page is about signing in: it is the largest piece of browser code. */
export const browserDb = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
