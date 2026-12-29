import type { Metadata } from "next";
import Link from "@/components/link";
import { CityList } from "@/components/fields";
import { FilterForm } from "@/components/form";
import { TeamTabs } from "@/components/team-tabs";
import { Avatar, Empty, LoadError, one, Pager, pageOf, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Ekip arayan kişiler", "People looking for a team") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const [{ t }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const page = pageOf(q), hours = viewer ? parseInt(one(q, "saat")) || undefined : undefined;
  const { data, count, error } = await s.rpc("search_people", { q: one(q, "ara"), p_city: one(q, "sehir"), p_hours: hours }, { count: "exact" })
    .select("id, username, full_name, avatar_path, created_at, profile_details(title, city, skills), profile_member_details(weekly_hours)")
    .order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return (
    <>
      <TeamTabs at="people" />
      <div className="wrap">
      <CityList />
      <FilterForm className="mb-6 grid gap-2.5 sm:grid-cols-3">
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field" aria-label={t("Beceri ara", "Search skills")} placeholder={t("Beceri veya unvan ara", "Search skill or title")} />
        <input type="search" name="sehir" defaultValue={one(q, "sehir")} className="field" list="cities" aria-label={t("Şehir", "City")} placeholder={t("Şehir", "City")} />
        {viewer && <select name="saat" defaultValue={one(q, "saat")} className="field" aria-label={t("Haftalık uygunluk", "Weekly availability")}><option value="">{t("Her uygunluk", "Any availability")}</option>{[5, 10, 20, 30, 40].map((h) => <option key={h} value={h}>{t(`Haftada en az ${h} saat`, `At least ${h} hours a week`)}</option>)}</select>}
        <button className="sr-only">{t("Ara", "Search")}</button>
      </FilterForm>
      {error ? <LoadError /> : data.length ? (
        <>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((p) => (
              <li key={p.id} className="group relative flex gap-4 rounded-2xl border border-line p-5 transition-[border-color,box-shadow] duration-300 hover:border-accent hover:shadow-[0_18px_40px_-24px_rgb(22_40_164/0.55)]">
                <Avatar person={p} size={60} />
                <div className="min-w-0">
                  <Link className="title-link text-[1.12rem] after:absolute after:inset-0" href={`/uye/${p.username}/`}>{p.full_name}</Link>
                  <p className="text-ink-2">{[p.profile_details?.title, p.profile_details?.city, p.profile_member_details?.weekly_hours && t(`haftada ${p.profile_member_details.weekly_hours} saat`, `${p.profile_member_details.weekly_hours} hours a week`)].filter(Boolean).join(", ")}</p>
                  {!!p.profile_details?.skills.length && <p className="mt-1.5 flex flex-wrap gap-1.5">{p.profile_details.skills.slice(0, 8).map((k) => <span key={k} className="tag">{k}</span>)}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Pager query={q} total={count ?? 0} size={PAGE_SIZE} />
        </>
      ) : <Empty icon="users" title={t("Burada kimse görünmüyor", "Nobody is listed here")}>{t("Yalnızca \"Ekip arıyorum\" seçeneğini açan üyeler listelenir.", "Only members who turned on \"I am looking for a team\" are listed.")} <Link className="link" href="/ayarlar/tercihler/">{t("Kendini listele", "List yourself")}</Link></Empty>}
      </div>
    </>
  );
}
