import Link from "@/components/link";
import { closeOpportunityReport, patchOpportunity } from "@/app/actions/admin";
import { ActionButton, FilterForm } from "@/components/form";
import { Ago, Empty, LoadError, one, Pager, pageOf, type Query } from "@/components/ui";
import { fmtDate, today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick, type Label } from "@/lib/lang";
import { OPPORTUNITY_KINDS, PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t, lang }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q);
  const [notes, { data, count, error }] = await Promise.all([
    s.from("opportunity_reports").select("id, body, created_at, opportunity:opportunities(id, name)").eq("status", "open").order("created_at").limit(50),
    s.rpc("search_opportunities", { q: one(q, "ara") }, { count: "exact" }).select("id, slug, name, organization, kind, deadline, rolling, checked_on, published").order("deadline", { nullsFirst: false }).order("name").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
  ]);
  return (
    <>
      {!!notes.data?.length && (
        <section id="bildirimler" className="mb-10"><h2 className="mb-3">{t("\"Bilgi yanlış\" bildirimleri", "Wrong-information notes")}</h2>
          <ul className="rows">{notes.data.map((r) => <li key={r.id} className="flex flex-wrap items-start gap-4 py-4"><div className="min-w-0 flex-1 basis-72"><Link className="title-link" href={`/yonetim/firsatlar/${r.opportunity?.id}/`}>{r.opportunity?.name}</Link><p className="prose-text">{r.body}</p><Ago at={r.created_at} /></div><ActionButton className="btn btn-sm" action={closeOpportunityReport.bind(null, r.id)}>{t("İncelendi, kapat", "Reviewed, close")}</ActionButton></li>)}</ul></section>
      )}
      <div className="mb-5 flex flex-wrap gap-3">
        <FilterForm className="min-w-60 flex-1"><input type="search" name="ara" defaultValue={one(q, "ara")} className="field max-w-md" aria-label={t("Fırsat ara", "Search opportunities")} placeholder={t("Ad, kurum veya şehir ara", "Search name, organisation or city")} /></FilterForm>
        <Link className="btn btn-primary" href="/yonetim/firsatlar/yeni/">{t("Fırsat ekle", "Add opportunity")}</Link>
      </div>
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5">
            <div className="min-w-0 flex-1 basis-72"><Link className="title-link" href={`/yonetim/firsatlar/${o.id}/`}>{o.name}</Link>{!o.published && <span className="tag tag-warn ml-2">{t("Yayında değil", "Unpublished")}</span>}
              <p className="meta">{o.organization}, {pick(OPPORTUNITY_KINDS[o.kind as keyof typeof OPPORTUNITY_KINDS] as Label, lang)}. {o.rolling ? t("Sürekli açık", "Always open") : o.deadline ? `${o.deadline < today() ? t("Süresi geçti", "Closed") : t("Son tarih", "Deadline")}: ${fmtDate(o.deadline, lang)}` : t("Son tarih doğrulanmalı", "Deadline to be verified")}. {t("Kontrol:", "Checked:")} {o.checked_on ? fmtDate(o.checked_on, lang) : t("yapılmadı", "never")}</p></div>
            <ActionButton className="btn btn-sm" action={patchOpportunity.bind(null, o.id, { checked: true })}>{t("Bugün kontrol ettim", "Checked today")}</ActionButton>
            <ActionButton className="btn btn-sm" action={patchOpportunity.bind(null, o.id, { published: !o.published })}>{o.published ? t("Yayından kaldır", "Unpublish") : t("Yayımla", "Publish")}</ActionButton>
          </li>
        ))}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : <Empty icon="search" title={t("Fırsat bulunamadı", "No opportunities found")} />}
    </>
  );
}
