import "server-only";

/** Google and GitHub buttons appear once they are switched on in Supabase. */
export async function enabledProviders(): Promise<("google" | "github")[]> {
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! }, next: { revalidate: 300 },
    });
    const { external } = await r.json();
    return (["google", "github"] as const).filter((p) => external?.[p]);
  } catch {
    return [];
  }
}
