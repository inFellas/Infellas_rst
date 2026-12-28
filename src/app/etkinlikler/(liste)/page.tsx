import type { Metadata } from "next";
import Link from "next/link";
import { FilterForm } from "@/components/form";
import { EventRow } from "@/components/rows";
import { Empty, LoadError, one, PageHead, Pager, pageOf, type Query } from "@/components/ui";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Etkinlikler", "Events"), description: t("Üyelerin eklediği buluşma, atölye ve sunum günleri.", "Meetups, workshops and demo days added by members.") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const { t } = await getT();
  const page = pageOf(q);
  const { data, count, error } = await (await db()).rpc("search_events", { q: one(q, "ara") }, { count: "exact" })
    .select("id, slug, name, starts_at, online, place, attendee_count").gte("starts_at", `${today()}T00:00:00+03:00`)
    .order("starts_at").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return (
    <div className="wrap pt-10">
      <PageHead title={t("Etkinlikler", "Events")} about={t("Buluşma, atölye ve sunum günleri. Katıldıkların takvimine düşer.", "Meetups, workshops and demo days. The ones you join appear in your calendar.")}
        action={<Link className="btn btn-primary" href="/etkinlikler/yeni/">{t("Etkinlik ekle", "Add an event")}</Link>} />
      <FilterForm className="mb-6 max-w-md"><input type="search" name="ara" defaultValue={one(q, "ara")} className="field" aria-label={t("Etkinlik ara", "Search events")} placeholder={t("Ad, açıklama veya yer ara", "Search name, description or place")} /></FilterForm>
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((e) => <EventRow key={e.id} e={e} />)}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : <Empty title={t("Yaklaşan etkinlik yok", "No upcoming events")}>{t("Düzenlediğin veya bildiğin bir etkinliği ekleyebilirsin.", "Add one you are organising or know about.")}</Empty>}
    </div>
  );
}
