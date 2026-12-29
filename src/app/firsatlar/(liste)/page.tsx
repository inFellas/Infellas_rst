import type { Metadata } from "next";
import Link from "@/components/link";
import { FilterForm } from "@/components/form";
import { SavedSearches } from "@/components/saved-searches";
import { Band, Cover } from "@/components/art/art";
import { OpportunityCard } from "@/components/rows";
import { Empty, LoadError, one, Options, Pager, pageOf, type Query } from "@/components/ui";
import { KIND_ART } from "@/lib/art";
import { distinct } from "@/lib/cities";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { OPPORTUNITY_KINDS, PAGE_SIZE, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Fırsatlar", "Opportunities"), description: t("Yarışma, hibe, kuluçka ve teknoparklar; son başvuru tarihine göre.", "Competitions, grants, incubators and technology parks, by deadline.") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const { t, lang } = await getT();
  const s = await db();
  const page = pageOf(q), past = one(q, "gecmis") === "1", until = one(q, "sure");
  let query = s.rpc("search_opportunities", { q: one(q, "ara") }, { count: "exact" })
    .select("id, slug, name, organization, kind, city, summary, summary_en, deadline, rolling, checked_on").eq("published", true);
  if (one(q, "tur")) query = query.eq("kind", one(q, "tur"));
  if (one(q, "asama")) query = query.contains("stages", [one(q, "asama")]);
  if (one(q, "sehir")) query = query.eq("city", one(q, "sehir"));
  if (past) query = query.lt("deadline", today());
  else if (until === "acik") query = query.eq("rolling", true);
  else if (/^\d{1,3}$/.test(until)) {
    const end = new Date(Date.parse(today()) + Number(until) * 864e5).toISOString().slice(0, 10);
    query = query.gte("deadline", today()).lte("deadline", end);
  } else query = query.or(`deadline.gte.${today()},deadline.is.null`);
  const [{ data, count, error }, cities, kinds] = await Promise.all([
    query.order("deadline", { ascending: !past, nullsFirst: false }).order("rolling", { ascending: false }).order("name").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    s.from("opportunities").select("city").eq("published", true).not("city", "is", null).then((r) => distinct(r.data)),
    s.from("opportunities").select("kind").eq("published", true).or(`deadline.gte.${today()},deadline.is.null`).then((r) => r.data ?? []),
  ]);
  const filtered = Object.keys(q).length > 0;

  return (
    <>
      <Band art={KIND_ART.yarisma} title={t("Fırsatlar", "Opportunities")} about={t("“Doğrulanmalı” yazan bilgiler henüz resmî sayfadan kontrol edilmedi. Başvurmadan önce resmî sayfaya bak.", "Details marked “to be verified” have not been checked on the official page yet. Check it before you apply.")}
        action={<Link className="btn btn-ghost" href="/etkinlikler/">{t("Etkinliklere bak", "See events")}</Link>} />
      <div className="wrap pt-10">
      <ul className="mb-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(Object.keys(KIND_ART) as (keyof typeof KIND_ART)[]).map((k) => {
          const on = one(q, "tur") === k, n = kinds.filter((x) => x.kind === k).length;
          return (
            <li key={k} className="group relative">
              <Cover art={KIND_ART[k]} seed={k} iconClass="right-[-6%] bottom-[-10%] h-[80%] sm:bottom-[-18%] sm:h-[118%]" className={`aspect-[1/1] sm:aspect-[5/3] rounded-2xl transition-shadow! ${on ? "ring-4 ring-accent ring-offset-3" : ""}`}>
                <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(120deg,rgb(5_8_40/0.6),transparent_65%)]" />
                <Link href={on ? "/firsatlar/" : `/firsatlar/?tur=${k}`} aria-current={on ? "true" : undefined} className="absolute top-4 left-4 max-w-[9.5rem] text-[1.08rem] leading-tight font-[680] text-white [font-stretch:112%] after:absolute after:-top-4 after:-left-4 after:h-[40rem] after:w-[60rem]">{pick(OPPORTUNITY_KINDS[k], lang)}</Link>
                <p className="absolute bottom-3.5 left-4 text-[0.9rem] font-semibold text-white">{t(`${n} açık`, `${n} open`)}</p>
              </Cover>
            </li>
          );
        })}
      </ul>
      <FilterForm key={JSON.stringify(q)} className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-[1.6fr_repeat(4,1fr)_auto]">
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field col-span-2 lg:col-span-1" aria-label={t("Fırsat ara", "Search opportunities")} placeholder={t("Ad, kurum veya şehir ara", "Search name, organisation or city")} />
        <select name="tur" defaultValue={one(q, "tur")} className="field" aria-label={t("Tür", "Type")}><option value="">{t("Tüm türler", "All types")}</option><Options from={OPPORTUNITY_KINDS} lang={lang} /></select>
        <select name="asama" defaultValue={one(q, "asama")} className="field" aria-label={t("Aşama", "Stage")}><option value="">{t("Tüm aşamalar", "All stages")}</option><Options from={STAGES} lang={lang} /></select>
        <select name="sehir" defaultValue={one(q, "sehir")} className="field" aria-label={t("Şehir", "City")}><option value="">{t("Tüm şehirler", "All cities")}</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <select name="sure" defaultValue={until} className="field" aria-label={t("Son tarih", "Deadline")}>
          <option value="">{t("Tüm tarihler", "Any deadline")}</option>
          <option value="0">{t("Bugün", "Today")}</option>
          {/^\d{1,3}$/.test(until) && !["0", "7", "30", "90"].includes(until) && <option value={until}>{t(`${until} gün içinde`, `Within ${until} ${until === "1" ? "day" : "days"}`)}</option>}
          <option value="7">{t("7 gün içinde", "Within 7 days")}</option><option value="30">{t("30 gün içinde", "Within 30 days")}</option><option value="90">{t("90 gün içinde", "Within 90 days")}</option>
          <option value="acik">{t("Sürekli açık", "Always open")}</option>
        </select>
        <label className="check"><input type="checkbox" name="gecmis" value="1" defaultChecked={past} className="size-4.5 accent-accent" />{t("Geçmişi göster", "Show past")}</label>
      </FilterForm>
      <SavedSearches route="/firsatlar/" query={{ ...q, sehir: cities.find((city) => city === one(q, "sehir")) }} />
      {error ? <LoadError /> : data.length ? (
        <>
          <ul className="cards">{data.map((o, i) => <OpportunityCard key={o.id} o={o} eager={i < 4} wide={i === 0 && page === 1 && !filtered && !!o.deadline} />)}</ul>
          <Pager query={q} total={count ?? 0} size={PAGE_SIZE} />
        </>
      ) : (
        <Empty icon="search" title={filtered ? t("Bu filtrelere uyan fırsat yok", "No opportunity matches these filters") : t("Şu an açık fırsat yok", "No open opportunities right now")}>
          {filtered ? <Link className="link" href="/firsatlar/">{t("Filtreleri temizle", "Clear the filters")}</Link> : <Link className="link" href="/firsatlar/?gecmis=1">{t("Geçmiş fırsatlara bak", "See past opportunities")}</Link>}
        </Empty>
      )}
      </div>
    </>
  );
}
