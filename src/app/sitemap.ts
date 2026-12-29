import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";
import { db } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/firsatlar/", "/etkinlikler/", "/fikir-atolyesi/", "/startuplar/", "/ekip/", "/ekip/kisiler/", "/forum/", "/forum/konular/", "/gizlilik/"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = await db();
  const base = siteUrl();
  const [opportunities, events, startups, roles, boards, topics] = await Promise.all([
    s.from("opportunities").select("slug, at:updated_at").eq("published", true).limit(1000),
    s.from("events").select("slug, at:created_at").gte("starts_at", new Date().toISOString()).limit(1000),
    s.from("startups").select("slug, at:updated_at").order("created_at", { ascending: false }).limit(1000),
    s.from("roles").select("slug, at:created_at").eq("is_open", true).order("created_at", { ascending: false }).limit(1000),
    s.from("forums").select("slug"),
    s.from("topics").select("slug, at:last_post_at").order("last_post_at", { ascending: false }).limit(1000),
  ]);
  const list = (path: string, rows: { slug: string; at?: string }[] | null) => (rows ?? []).map((x) => ({ url: `${base}${path}${x.slug}/`, lastModified: x.at }));
  return [
    ...PAGES.map((path) => ({ url: base + path })),
    ...list("/firsatlar/", opportunities.data), ...list("/etkinlikler/", events.data), ...list("/startuplar/", startups.data),
    ...list("/ekip/", roles.data), ...list("/forum/bolum/", boards.data), ...list("/forum/konu/", topics.data),
  ];
}
