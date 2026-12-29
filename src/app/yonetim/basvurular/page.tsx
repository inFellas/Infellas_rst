import Link from "@/components/link";
import { StatusTag } from "@/components/application-row";
import { Empty, LoadError, Pager, pageOf, type Query } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t, lang }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q);
  const { data, error } = await s.rpc("admin_applications", { p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE });
  if (error) return <LoadError />;
  return (
    <>
      <p className="mb-5 text-ink-2">{t("Başvuru metni, mesajlar ve çalışma alanları yöneticiye gösterilmez.", "Application texts, messages and workspaces are not shown to admins.")}</p>
      {data.length ? (
        <><ul className="rows">{data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5"><p className="min-w-0 flex-1 basis-72"><Link className="title-link" href={`/uye/${a.username}/`}>{a.applicant}</Link> <span className="text-ink-2">{t("başvurdu:", "applied to")}</span> <Link className="title-link" href={`/startuplar/${a.startup_slug}/`}>{a.startup}</Link><span className="meta block">{a.role}, {fmtDate(a.created_at, lang)}</span></p><StatusTag status={a.status} /></li>
        ))}</ul><Pager query={q} total={Number(data[0].total)} size={PAGE_SIZE} /></>
      ) : <Empty icon="handshake" title={t("Henüz başvuru yok", "No applications yet")} />}
    </>
  );
}
