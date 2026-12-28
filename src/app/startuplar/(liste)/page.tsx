import type { Metadata } from "next";
import Link from "next/link";
import { FilterForm } from "@/components/form";
import { StartupRow } from "@/components/rows";
import { Empty, LoadError, one, Options, PageHead, Pager, pageOf, type Query } from "@/components/ui";
import { distinct } from "@/lib/cities";
import { getT } from "@/lib/i18n";
import { FIELDS, PAGE_SIZE, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Startup'lar", "Startups"), description: t("Kurucuların tanıttığı startup'lar ve açık rolleri.", "Startups presented by their founders, with open roles.") };
}

const COLUMNS = "id, created_at, slug, name, tagline, field, stage, city, logo_path";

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
    <div className="wrap pt-10">
      <PageHead title={t("Startup'lar", "Startups")} about={t("En yeni üstte. Takip ettiklerin güncelleme paylaşınca bildirim alırsın.", "Newest first. You are notified when the ones you follow post updates.")}
        action={<Link className="btn btn-primary" href="/startuplar/yeni/">{t("Startup ekle", "Add a startup")}</Link>} />
      <FilterForm className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-[1.6fr_repeat(3,1fr)_auto]">
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field col-span-2 lg:col-span-1" aria-label={t("Startup ara", "Search startups")} placeholder={t("Ad, konu veya beceri ara", "Search name, topic or skill")} />
        <select name="alan" defaultValue={one(q, "alan")} className="field" aria-label={t("Alan", "Field")}><option value="">{t("Tüm alanlar", "All fields")}</option><Options from={FIELDS} lang={lang} /></select>
        <select name="asama" defaultValue={one(q, "asama")} className="field" aria-label={t("Aşama", "Stage")}><option value="">{t("Tüm aşamalar", "All stages")}</option><Options from={STAGES} lang={lang} /></select>
        <select name="sehir" defaultValue={one(q, "sehir")} className="field" aria-label={t("Şehir", "City")}><option value="">{t("Tüm şehirler", "All cities")}</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <label className="flex items-center gap-2 text-[0.92rem]"><input type="checkbox" name="rol" value="1" defaultChecked={hiring} className="size-4.5 accent-accent" />{t("Açık rolü olan", "Has open roles")}</label>
      </FilterForm>
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((x) => <StartupRow key={x.id} s={x} />)}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : (
        <Empty title={filtered ? t("Bu filtrelere uyan startup yok", "No startup matches these filters") : t("Henüz startup eklenmedi", "No startups yet")}>
          {filtered ? <Link className="link" href="/startuplar/">{t("Filtreleri temizle", "Clear the filters")}</Link> : t("İlk tanıtan sen olabilirsin.", "Yours can be the first.")}
        </Empty>
      )}
    </div>
  );
}
