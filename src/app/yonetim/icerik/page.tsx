import Link from "@/components/link";
import { adminDelete } from "@/app/actions/admin";
import { ActionButton, FilterForm } from "@/components/form";
import { Ago, Empty, LoadError, one, Pager, pageOf, PersonLink, type Person, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

const WHO = "username, full_name, avatar_path";
type Row = { id: string; title: string; href: string; at: string; by: Person };

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q), from = (page - 1) * PAGE_SIZE, to = from + PAGE_SIZE - 1, find = one(q, "ara");
  const like = `%${find.replace(/[\\%_]/g, "\\$&")}%`;
  const kinds = { startup: t("Startup'lar", "Startups"), comment: t("Yorumlar", "Comments"), update: t("Güncellemeler", "Updates"), topic: t("Konular", "Topics"), reply: t("Yanıtlar", "Replies"), event: t("Etkinlikler", "Events") };
  const kind = (one(q, "tur") in kinds ? one(q, "tur") : "startup") as keyof typeof kinds;
  const exact = { count: "exact" } as const, newest = { ascending: false } as const;

  const load = async (): Promise<{ rows: Row[] | null; total: number }> => {
    if (kind === "startup") {
      const r = await s.rpc("search_startups", { q: find }, exact).select(`id, name, slug, created_at, owner:profiles!startups_owner_id_fkey(${WHO})`).order("created_at", newest).range(from, to);
      return { rows: r.data?.map((x) => ({ id: x.id, title: x.name, href: `/startuplar/${x.slug}/`, at: x.created_at, by: x.owner })) ?? null, total: r.count ?? 0 };
    }
    if (kind === "event") {
      const r = await s.rpc("search_events", { q: find }, exact).select(`id, name, slug, created_at, owner:profiles!events_owner_id_fkey(${WHO})`).order("created_at", newest).range(from, to);
      return { rows: r.data?.map((x) => ({ id: x.id, title: x.name, href: `/etkinlikler/${x.slug}/`, at: x.created_at, by: x.owner })) ?? null, total: r.count ?? 0 };
    }
    if (kind === "topic") {
      const r = await s.rpc("search_topics", { q: find }, exact).select(`id, title, slug, created_at, author:profiles!topics_author_id_fkey(${WHO})`).order("created_at", newest).range(from, to);
      return { rows: r.data?.map((x) => ({ id: x.id, title: x.title, href: `/forum/konu/${x.slug}/`, at: x.created_at, by: x.author })) ?? null, total: r.count ?? 0 };
    }
    if (kind === "reply") {
      const r = await s.from("replies").select(`id, body, created_at, author:profiles!replies_author_id_fkey(${WHO})`, exact).ilike("body", like).order("created_at", newest).range(from, to);
      return { rows: r.data?.map((x) => ({ id: x.id, title: x.body, href: `/forum/ileti/${x.id}/`, at: x.created_at, by: x.author })) ?? null, total: r.count ?? 0 };
    }
    const r = await s.from(kind === "comment" ? "comments" : "updates").select(`id, body, created_at, author:profiles(${WHO}), startup:startups(slug)`, exact).ilike("body", like).order("created_at", newest).range(from, to);
    return { rows: r.data?.map((x) => ({ id: x.id, title: x.body, href: `/startuplar/${x.startup?.slug}/`, at: x.created_at, by: x.author })) ?? null, total: r.count ?? 0 };
  };
  const { rows, total } = await load();
  return (
    <>
      <FilterForm key={kind} className="mb-6 grid max-w-2xl gap-2.5 sm:grid-cols-[12rem_1fr]">
        <select name="tur" defaultValue={kind} className="field" aria-label={t("İçerik türü", "Content type")}>{Object.entries(kinds).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input type="search" name="ara" defaultValue={find} className="field" aria-label={t("İçerik ara", "Search content")} placeholder={t("İçerikte ara", "Search the content")} />
      </FilterForm>
      {!rows ? <LoadError /> : rows.length ? (
        <><ul className="rows">{rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start gap-4 py-3.5">
            <div className="min-w-0 flex-1 basis-72"><Link className="title-link line-clamp-2 break-words" href={r.href}>{r.title}</Link><p className="meta"><PersonLink person={r.by} className="hover:underline" />, <Ago at={r.at} /></p></div>
            <ActionButton className="btn btn-sm text-nar" action={adminDelete.bind(null, kind, r.id)} confirm={{ title: t("Kalıcı olarak silinsin mi?", "Delete for good?"), body: `"${r.title.slice(0, 120)}"${kind === "startup" ? t(" Rolleri, başvuruları ve çalışma alanı da silinir.", " Its roles, applications and workspace are deleted too.") : kind === "topic" ? t(" Yanıtları da silinir.", " Its replies are deleted too.") : ""}`, yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>
          </li>
        ))}</ul><Pager query={q} total={total} size={PAGE_SIZE} /></>
      ) : <Empty icon="search" title={t("İçerik bulunamadı", "No content found")} />}
    </>
  );
}
