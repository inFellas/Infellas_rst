import Link from "@/components/link";
import { resolveReport } from "@/app/actions/admin";
import { ActionButton } from "@/components/form";
import { Ago, Empty, LoadError, one, Pager, pageOf, PersonLink, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { PAGE_SIZE, REPORT_TARGETS, type ReportTarget } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t, lang }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q), closed = one(q, "durum") === "kapali";
  let query = s.from("reports").select("*, author:profiles!reports_author_id_fkey(username, full_name, avatar_path), reporter:profiles!reports_reporter_id_fkey(username, full_name, avatar_path)", { count: "exact" });
  query = closed ? query.neq("status", "open") : query.eq("status", "open");
  const { data, count, error } = await query.order("created_at", { ascending: !closed }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return (
    <>
      <p className="mb-5 flex gap-2"><Link className={`btn btn-sm ${closed ? "" : "btn-on"}`} href="/yonetim/sikayetler/">{t("Bekleyenler", "Waiting")}</Link><Link className={`btn btn-sm ${closed ? "btn-on" : ""}`} href="/yonetim/sikayetler/?durum=kapali">{t("Sonuçlananlar", "Resolved")}</Link></p>
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((r) => {
          const secret = r.target_type.endsWith("_message");
          return (
            <li key={r.id} className="py-5">
              <p className="flex flex-wrap items-baseline gap-x-3"><span className="tag">{pick(REPORT_TARGETS[r.target_type as ReportTarget], lang)}</span><span>{t("Yazan:", "Author:")} <PersonLink person={r.author} /></span><span className="text-ink-2">{t("Bildiren:", "Reported by:")} <PersonLink person={r.reporter} className="hover:underline" /></span><Ago at={r.created_at} /></p>
              <blockquote className="prose-text mt-2 rounded-lg bg-wash px-4 py-3">{r.snapshot ?? t("Özel mesajın metni, şikâyet sonuçlanınca silindi.", "The private message text was removed when the report was resolved.")}</blockquote>
              <p className="mt-2"><span className="font-medium">{t("Neden:", "Reason:")}</span> {r.reason}</p>
              {closed ? <p className="meta mt-1">{r.status === "removed" ? t("İçerik silindi", "Content deleted") : t("Şikâyet kapatıldı", "Report dismissed")}</p> : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.url && !secret && <Link className="btn btn-sm" href={r.url}>{t("Yerinde gör", "See it in place")}</Link>}
                  {r.target_type === "profile" ? <Link className="btn btn-sm" href={`/yonetim/uyeler/?ara=${r.author?.username ?? ""}`}>{t("Üyeyi yönet", "Manage member")}</Link> : <ActionButton className="btn btn-sm text-nar" action={resolveReport.bind(null, r.id, true)} confirm={{ title: t("İçerik silinsin mi?", "Delete this content?"), body: t("Kalıcı olarak silinir ve şikâyet kapanır.", "It is deleted for good and the report is closed."), yes: t("İçeriği sil", "Delete content") }}>{t("İçeriği sil", "Delete content")}</ActionButton>}
                  <ActionButton className="btn btn-sm" action={resolveReport.bind(null, r.id, false)}>{t("Sorun yok, kapat", "No problem, dismiss")}</ActionButton>
                </div>
              )}
            </li>
          );
        })}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : <Empty icon="shield-check" title={closed ? t("Sonuçlanan şikâyet yok", "No resolved reports") : t("Bekleyen şikâyet yok", "No reports waiting")} />}
    </>
  );
}
