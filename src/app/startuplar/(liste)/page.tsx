import type { Metadata } from "next";
import Link from "@/components/link";
import { FilterForm } from "@/components/form";
import { SavedSearches } from "@/components/saved-searches";
import { Band, Cover } from "@/components/art/art";
import { StartupCard } from "@/components/rows";
import { Empty, LoadError, one, Options, Pager, pageOf, type Query } from "@/components/ui";
import { FIELD_ART } from "@/lib/art";
import { distinct } from "@/lib/cities";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { FIELDS, PAGE_SIZE, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Startup'lar", "Startups"), description: t("Kurucuların tanıttığı startup'lar ve açık rolleri.", "Startups presented by their founders, with open roles.") };
}

const COLUMNS = "id, created_at, slug, name, tagline, field, stage, city, logo_path, cover_path";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const { t, lang } = await getT();
  const s = await db();
  const page = pageOf(q), hiring = one(q, "rol") === "1";
  let query = s.rpc("search_startups", { q: one(q, "ara"), only_hiring: hiring }, { count: "exact" }).select(`${COLUMNS}, roles(slug, title, is_open)`);
  if (one(q, "alan")) query = query.eq("field", one(q, "alan"));
  if (one(q, "asama")) query = query.eq("stage", one(q, "asama"));
  if (one(q, "sehir")) query = query.eq("city", one(q, "sehir"));
  const [{ data, count, error }, cities] = await Promise.all([
    query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    s.from("startups").select("city").not("city", "is", null).then((r) => distinct(r.data)),
  ]);
  const filtered = Object.keys(q).length > 0;
  return (
    <>
      <Band art={{ wall: "navy", icon: "rocket" }} title={t("Startup'lar", "Startups")} about={t("En yeni üstte. Takip ettiklerin güncelleme paylaşınca bildirim alırsın.", "Newest first. You are notified when the ones you follow post updates.")}
        action={<Link className="btn btn-light" href="/startuplar/yeni/">{t("Startup ekle", "Add a startup")}</Link>} />
      <div className="wrap pt-10">
      <ul aria-label={t("Alana göre", "By field")} className="-mx-4 mb-8 flex gap-3 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:-mx-8 sm:px-8 xl:mx-0 xl:grid xl:grid-cols-12 xl:gap-2.5 xl:px-0">
        {(Object.keys(FIELDS) as (keyof typeof FIELDS)[]).map((k) => {
          const on = one(q, "alan") === k;
          return (
            <li key={k} className="group relative w-[5.6rem] shrink-0 xl:w-auto">
              <Cover art={FIELD_ART[k]} seed={k} iconClass="inset-0 m-auto h-[96%]" className={`aspect-square rounded-2xl transition-shadow! ${on ? "ring-3 ring-accent ring-offset-2" : ""}`} />
              <Link href={on ? "/startuplar/" : `/startuplar/?alan=${k}`} aria-current={on ? "true" : undefined} className={`mt-2 block text-center text-[0.82rem] leading-tight font-semibold after:absolute after:inset-0 group-hover:text-accent ${on ? "text-accent" : ""}`}>{pick(FIELDS[k], lang)}</Link>
            </li>
          );
        })}
      </ul>
      <FilterForm key={JSON.stringify(q)} className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-[1.6fr_repeat(3,1fr)_auto]">
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field col-span-2 lg:col-span-1" aria-label={t("Startup ara", "Search startups")} placeholder={t("Ad, konu veya beceri ara", "Search name, topic or skill")} />
        <select name="alan" defaultValue={one(q, "alan")} className="field" aria-label={t("Alan", "Field")}><option value="">{t("Tüm alanlar", "All fields")}</option><Options from={FIELDS} lang={lang} /></select>
        <select name="asama" defaultValue={one(q, "asama")} className="field" aria-label={t("Aşama", "Stage")}><option value="">{t("Tüm aşamalar", "All stages")}</option><Options from={STAGES} lang={lang} /></select>
        <select name="sehir" defaultValue={one(q, "sehir")} className="field" aria-label={t("Şehir", "City")}><option value="">{t("Tüm şehirler", "All cities")}</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <label className="check"><input type="checkbox" name="rol" value="1" defaultChecked={hiring} className="size-4.5 accent-accent" />{t("Açık rolü olan", "Has open roles")}</label>
      </FilterForm>
      <SavedSearches route="/startuplar/" query={{ ...q, sehir: cities.find((city) => city === one(q, "sehir")) }} />
      {error ? <LoadError /> : data.length ? (
        <><ul className="cards">{data.map((x, i) => <StartupCard key={x.id} s={x} eager={i < 3} />)}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : (
        <Empty icon="rocket" title={filtered ? t("Bu filtrelere uyan startup yok", "No startup matches these filters") : t("Henüz startup eklenmedi", "No startups yet")}>
          {filtered ? <Link className="link" href="/startuplar/">{t("Filtreleri temizle", "Clear the filters")}</Link> : t("İlk tanıtan sen olabilirsin.", "Yours can be the first.")}
        </Empty>
      )}
      </div>
    </>
  );
}
