import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";
import { db } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = await db();
  const base = siteUrl();
  const [o, st, r, t, f] = await Promise.all([
    s.from("opportunities").select("slug").eq("published", true).limit(1000),
    s.from("startups").select("slug").order("created_at", { ascending: false }).limit(1000),
    s.from("roles").select("slug").eq("is_open", true).order("created_at", { ascending: false }).limit(1000),
    s.from("topics").select("slug").order("last_post_at", { ascending: false }).limit(1000),
    s.from("forums").select("slug"),
  ]);
  const list = (path: string, rows: { slug: string }[] | null) => (rows ?? []).map((x) => ({ url: `${base}${path}${x.slug}/` }));
  return [
    ...["/", "/firsatlar/", "/etkinlikler/", "/fikir-atolyesi/", "/startuplar/", "/ekip/", "/forum/", "/gizlilik/"].map((p) => ({ url: base + p })),
    ...list("/firsatlar/", o.data), ...list("/startuplar/", st.data), ...list("/ekip/", r.data), ...list("/forum/bolum/", f.data), ...list("/forum/konu/", t.data),
  ];
}
