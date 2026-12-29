import Link from "@/components/link";
import { setBlocked } from "@/app/actions/admin";
import { ActionButton, FilterForm } from "@/components/form";
import { Empty, LoadError, one, Pager, pageOf, type Query } from "@/components/ui";
import { fmtDate, fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t, lang }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q);
  const { data, error } = await s.rpc("admin_members", { p_q: one(q, "ara"), p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE });
  return (
    <>
      <FilterForm className="mb-6"><input type="search" name="ara" defaultValue={one(q, "ara")} className="field max-w-md" aria-label={t("Üye ara", "Search members")} placeholder={t("Ad, kullanıcı adı veya e-posta ara", "Search name, username or e-mail")} /></FilterForm>
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5">
            <div className="min-w-0 flex-1 basis-72"><Link className="title-link" href={`/uye/${m.username}/`}>{m.full_name}</Link>{m.is_admin && <span className="tag tag-accent ml-2">{t("Yönetici", "Admin")}</span>}{m.is_blocked && <span className="tag tag-nar ml-2">{t("Engelli", "Blocked")}</span>}
              <p className="break-all text-[0.92rem] text-ink-2">{m.email}</p><p className="meta">{t("Katılım:", "Joined")} {fmtDate(m.created_at, lang)}, {fmtNumber(m.startup_count, lang)} startup</p></div>
            {!m.is_admin && (m.is_blocked
              ? <ActionButton className="btn btn-sm" action={setBlocked.bind(null, m.id, false)}>{t("Engeli kaldır", "Unblock")}</ActionButton>
              : <ActionButton className="btn btn-sm text-nar" action={setBlocked.bind(null, m.id, true)} confirm={{ title: t(`${m.full_name} engellensin mi?`, `Block ${m.full_name}?`), body: t("Siteyi okuyabilir ve kendi içeriğini silebilir; yeni içerik ekleyemez, başvuramaz ve mesaj yazamaz.", "They can read the site and delete their own content, but cannot post, apply or send messages."), yes: t("Engelle", "Block") }}>{t("Engelle", "Block")}</ActionButton>)}
          </li>
        ))}</ul><Pager query={q} total={Number(data[0].total)} size={PAGE_SIZE} /></>
      ) : <Empty icon="search" title={t("Üye bulunamadı", "No members found")} />}
    </>
  );
}
