import type { Metadata } from "next";
import Link from "@/components/link";
import { FilterForm } from "@/components/form";
import { SavedSearches } from "@/components/saved-searches";
import { RoleCard } from "@/components/rows";
import { TeamTabs } from "@/components/team-tabs";
import { Empty, LoadError, one, Options, Pager, pageOf, type Query } from "@/components/ui";
import { distinct } from "@/lib/cities";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE, ROLE_KINDS, WORK_MODES } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { uuid } from "@/lib/action";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Ekip bul: açık roller", "Find a team: open roles"), description: t("Startup'ların açtığı kurucu ortak ve ekip üyesi rolleri.", "Co-founder and team member roles opened by startups.") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const [{ t, lang }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const page = pageOf(q), mine = !!viewer && one(q, "bana-uygun") === "1";
  let query = s.rpc("search_roles", { q: one(q, "ara"), only_mine: mine, p_city: one(q, "sehir"), p_opportunity: uuid(q.firsat) ?? undefined }, { count: "exact" })
    .select("id, slug, title, kind, skills, work_mode, is_open, created_at, startups!inner(name, slug, city, logo_path, tagline)");
  if (one(q, "tur")) query = query.eq("kind", one(q, "tur"));
  if (one(q, "calisma")) query = query.eq("work_mode", one(q, "calisma"));
  const [{ data, count, error }, cities, opportunities] = await Promise.all([
    query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    s.from("startups").select("city, roles!inner(id)").eq("roles.is_open", true).not("city", "is", null).then((r) => distinct(r.data)),
    s.from("opportunities").select("id, name").eq("published", true).or(`deadline.gte.${today()},deadline.is.null`).order("name").then((r) => r.data ?? []),
  ]);
  const filtered = Object.keys(q).length > 0;
  const target = opportunities.find((opportunity) => opportunity.id === uuid(q.firsat)?.toLowerCase());
  return (
    <>
      <TeamTabs at="roles" />
      <div className="wrap">
      <FilterForm key={JSON.stringify(q)} className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field col-span-2 lg:col-span-1" aria-label={t("Rol ara", "Search roles")} placeholder={t("Rol, beceri veya startup ara", "Search role, skill or startup")} />
        <select name="tur" defaultValue={one(q, "tur")} className="field" aria-label={t("Rol türü", "Role type")}><option value="">{t("Tüm roller", "All roles")}</option><Options from={ROLE_KINDS} lang={lang} /></select>
        <select name="calisma" defaultValue={one(q, "calisma")} className="field" aria-label={t("Çalışma biçimi", "Work style")}><option value="">{t("Her çalışma biçimi", "Any work style")}</option><Options from={WORK_MODES} lang={lang} /></select>
        <select name="sehir" defaultValue={one(q, "sehir")} className="field" aria-label={t("Şehir", "City")}><option value="">{t("Tüm şehirler", "All cities")}</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <select name="firsat" defaultValue={one(q, "firsat")} className="field" aria-label={t("Hedef fırsat", "Target opportunity")}><option value="">{t("Tüm hedefler", "Any target")}</option>{opportunities.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        {viewer && <label className="check col-span-2 lg:col-span-5"><input type="checkbox" name="bana-uygun" value="1" defaultChecked={mine} className="size-4.5 accent-accent" />{t("Becerilerime uygun", "Matches my skills")}</label>}
      </FilterForm>
      <SavedSearches route="/ekip/" query={{ ...q, sehir: cities.find((city) => city === one(q, "sehir")), firsat: target?.id, "bana-uygun": mine ? "1" : undefined }} opportunityName={target?.name} />
      {error ? <LoadError /> : data.length ? (
        <><ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((r) => <RoleCard key={r.id} r={r} />)}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : (
        <Empty icon="search" title={filtered ? t("Bu filtrelere uyan rol yok", "No role matches these filters") : t("Şu an açık rol yok", "No open roles right now")}>
          {mine ? <>{t("Profilindeki becerilerle eşleşen rol bulunamadı.", "No role matches the skills on your profile.")} <Link className="link" href="/ayarlar/">{t("Becerilerini düzenle", "Edit your skills")}</Link></>
            : filtered ? <Link className="link" href="/ekip/">{t("Filtreleri temizle", "Clear the filters")}</Link>
            : <>{t("Startup'ın varsa ilk rolü sen açabilirsin.", "If you have a startup, you can open the first role.")} <Link className="link" href="/startuplar/yeni/">{t("Startup ekle", "Add a startup")}</Link></>}
        </Empty>
      )}
      </div>
    </>
  );
}
