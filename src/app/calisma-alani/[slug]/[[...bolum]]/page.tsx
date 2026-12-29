import Link from "@/components/link";
import { notFound } from "next/navigation";
import { addItem, deleteItem, leaveTeam, sendTeamMessage, setDone, setHidden } from "@/app/actions/content";
import { Band } from "@/components/art/art";
import { Chat } from "@/components/chat";
import { TextArea, TextField } from "@/components/fields";
import { ActionButton, ActionForm } from "@/components/form";
import { Live } from "@/components/live";
import { TeamSwitch } from "@/components/team-switch";
import { Ago, Empty, PersonLink, StartupLogo } from "@/components/ui";
import { FIELD_ART } from "@/lib/art";
import { daysUntil, fmtDate, host, today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

const SECTIONS = ["gorevler", "notlar", "takvim", "dosyalar", "mesajlar"] as const;
const KIND = { gorevler: "task", notlar: "note", takvim: "date", dosyalar: "file" } as const;
type Props = { params: Promise<{ slug: string; bolum?: string[] }> };

export async function generateMetadata() { const { t } = await getT(); return { title: t("Çalışma alanı", "Workspace"), robots: { index: false } }; }

export default async function Page({ params }: Props) {
  const { slug, bolum } = await params;
  const at = (bolum?.[0] ?? "gorevler") as (typeof SECTIONS)[number];
  if (!SECTIONS.includes(at) || (bolum?.length ?? 0) > 1) notFound();
  const viewer = await requireViewer(`/calisma-alani/${slug}/${bolum ? `${at}/` : ""}`);
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data: x } = await s.from("startups").select("id, slug, name, field, owner_id, logo_path, opportunity:opportunities(slug, name, deadline, checked_on)").eq("slug", slug).maybeSingle();
  if (!x) notFound();
  const { data: me } = await s.from("startup_members").select("hidden, role_title").eq("startup_id", x.id).eq("user_id", viewer.id).maybeSingle();
  const isOwner = x.owner_id === viewer.id;
  if (!isOwner && !me) notFound();
  const active = !viewer.isBlocked;
  const [own, joined, items, messages, events] = await Promise.all([
    s.from("startups").select("slug, name").eq("owner_id", viewer.id),
    s.from("startup_members").select("startup:startups(slug, name)").eq("user_id", viewer.id),
    at === "mesajlar" ? null : s.from("workspace_items").select("*, author:profiles(username, full_name, avatar_path)").eq("startup_id", x.id).eq("kind", KIND[at]).order("created_at", { ascending: false }).limit(500).then((r) => r.data),
    at === "mesajlar" ? s.from("team_messages").select("id, body, created_at, author_id, author:profiles(full_name)").eq("startup_id", x.id).order("created_at", { ascending: false }).limit(300).then((r) => r.data) : null,
    at === "takvim" ? s.from("event_attendees").select("event:events(slug, name, starts_at)").then((r) => r.data) : null,
  ]);
  const teams = [...(own.data ?? []), ...(joined.data ?? []).flatMap((m) => m.startup ?? [])];
  const labels = { gorevler: t("Görevler", "Tasks"), notlar: t("Notlar", "Notes"), takvim: t("Takvim", "Calendar"), dosyalar: t("Dosyalar", "Files"), mesajlar: t("Mesajlar", "Messages") };
  const del = (id: string, what: string) => active && (
    <ActionButton className="btn-text" action={deleteItem.bind(null, id)} confirm={{ title: t(`"${what.slice(0, 60)}" silinsin mi?`, `Delete "${what.slice(0, 60)}"?`), body: t("Ekipteki herkes için silinir.", "It is deleted for the whole team."), yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>
  );
  const rows = items ?? [];
  const finished = rows.filter((r) => r.done).length;

  return (
    <>
      <Band compact art={FIELD_ART[x.field as keyof typeof FIELD_ART]} seed={x.slug} title={x.name}
        above={<p className="mb-3 flex items-center gap-3"><StartupLogo name={x.name} path={x.logo_path} size={44} className="border-2! border-white! bg-white" /><Link className="font-semibold text-white/90 hover:underline" href="/calisma-alani/">{t("Çalışma alanı", "Workspace")}</Link></p>}
        action={<><Link className="btn btn-ghost btn-sm" href={`/startuplar/${x.slug}/`}>{t("Tanıtım sayfası", "Public page")}</Link>{teams.length > 1 && <TeamSwitch teams={teams} at={x.slug} />}</>} />
      <div className="wrap pt-7">
      <nav className="tabs mb-7" aria-label={t("Çalışma alanı bölümleri", "Workspace sections")}>{SECTIONS.map((k) => <Link key={k} href={`/calisma-alani/${x.slug}/${k === "gorevler" ? "" : `${k}/`}`} aria-current={k === at ? "page" : undefined}>{labels[k]}</Link>)}</nav>

      <div className="max-w-[52rem]">
        {at === "gorevler" && (
          <>
            {active && <ActionForm action={addItem.bind(null, x.id, "task")} reset className="mb-5"><div className="flex gap-2"><label className="sr-only" htmlFor="title">{t("Yeni görev", "New task")}</label><input id="title" name="title" className="field" required maxLength={200} placeholder={t("Yeni görev yaz", "Write a new task")} /><button className="btn btn-primary">{t("Ekle", "Add")}</button></div></ActionForm>}
            {rows.length ? (
              <>
                <p className="mb-2 text-ink-2">{t(`${rows.length} görevden ${finished} tanesi bitti`, `${finished} of ${rows.length} tasks done`)}</p>
                <div aria-hidden="true" className="mb-4 h-2 overflow-hidden rounded-full bg-wash"><span className="block h-full rounded-full bg-accent" style={{ width: `${(finished / rows.length) * 100}%` }} /></div>
                <ul className="rows">{[...rows].sort((a, b) => Number(a.done) - Number(b.done)).map((r) => (
                  <li key={r.id} className="flex items-start gap-3 py-3">
                    <ActionButton className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[0.8rem] ${r.done ? "border-accent bg-accent text-white" : "border-line-2 hover:border-accent"}`} pressed={r.done} title={r.done ? t(`"${r.title}" bitmedi olarak işaretle`, `Mark "${r.title}" as not done`) : t(`"${r.title}" tamamlandı olarak işaretle`, `Mark "${r.title}" as done`)} action={setDone.bind(null, r.id, !r.done)}>{r.done && "✓"}</ActionButton>
                    <div className="min-w-0 flex-1"><p className={`break-words ${r.done ? "text-ink-3 line-through" : ""}`}>{r.title}</p><p className="meta"><PersonLink person={r.author} className="hover:underline" />, <Ago at={r.created_at} /></p></div>
                    {del(r.id, r.title!)}
                  </li>
                ))}</ul>
              </>
            ) : <Empty icon="kanban" title={t("Henüz görev yok", "No tasks yet")}>{t("İlk işi yaz, ekipteki herkes görsün.", "Write the first one; everyone on the team sees it.")}</Empty>}
          </>
        )}

        {at === "notlar" && (
          <>
            {active && <ActionForm action={addItem.bind(null, x.id, "note")} reset className="mb-7 space-y-3"><TextArea name="body" label={t("Yeni not", "New note")} required /><button className="btn btn-primary">{t("Notu ekle", "Add note")}</button></ActionForm>}
            {rows.length ? <ul className="rows">{rows.map((r) => <li key={r.id} className="py-4"><div className="mb-1 flex flex-wrap items-baseline gap-x-2"><PersonLink person={r.author} /><Ago at={r.created_at} /><div className="ml-auto">{del(r.id, r.body!)}</div></div><p className="prose-text">{r.body}</p></li>)}</ul>
              : <Empty icon="pen-line" title={t("Henüz not yok", "No notes yet")}>{t("Toplantı kararlarını ve fikirleri burada tut.", "Keep decisions and ideas here.")}</Empty>}
          </>
        )}

        {at === "takvim" && (() => {
          const dates = [
            ...rows.map((r) => ({ key: r.id, at: r.due_on!, title: r.title!, from: r.author?.full_name ?? t("Silinmiş üye", "Deleted member"), href: "", id: r.id })),
            ...(x.opportunity?.deadline ? [{ key: "o", at: x.opportunity.deadline, title: x.opportunity.name, from: x.opportunity.checked_on ? t("hedeflenen fırsatın son tarihi", "deadline of the target opportunity") : t("hedeflenen fırsatın son tarihi, doğrulanmalı", "deadline of the target opportunity, to be verified"), href: `/firsatlar/${x.opportunity.slug}/`, id: "" }] : []),
            ...(events ?? []).flatMap((e) => (e.event ? [{ key: e.event.slug, at: new Date(Date.parse(e.event.starts_at) + 3 * 36e5).toISOString().slice(0, 10), title: e.event.name, from: t("katıldığın etkinlik, yalnızca sen görürsün", "an event you joined, only you see it"), href: `/etkinlikler/${e.event.slug}/`, id: "" }] : [])),
          ].sort((a, b) => a.at.localeCompare(b.at));
          const next = dates.filter((d) => d.at >= today()), past = dates.filter((d) => d.at < today()).reverse();
          const row = (d: (typeof dates)[number]) => {
            const n = daysUntil(d.at);
            return (
              <li key={d.key} className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[10rem_1fr_auto] sm:items-baseline">
                <p className="font-semibold">{fmtDate(d.at, lang)}</p>
                <div>{d.href ? <Link className="title-link" href={d.href}>{d.title}</Link> : <p>{d.title}</p>}<p className="meta">{d.from}</p></div>
                <div className="meta flex items-center gap-4">{n === 0 ? t("bugün", "today") : n > 0 ? t(`${n} gün sonra`, `in ${n} days`) : ""}{d.id && del(d.id, d.title)}</div>
              </li>
            );
          };
          return (
            <>
              {active && <ActionForm action={addItem.bind(null, x.id, "date")} reset className="mb-7"><div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end"><TextField name="title" label={t("Ne var?", "What is it?")} required /><TextField name="due_on" type="date" label={t("Tarih", "Date")} required /><button className="btn btn-primary">{t("Tarih ekle", "Add date")}</button></div></ActionForm>}
              {next.length ? <ul className="rows">{next.map(row)}</ul> : <Empty icon="calendar-days" title={t("Önümüzde tarih yok", "Nothing coming up")}>{t("Ekibin tarihleri, hedeflenen fırsatın son günü ve katıldığın etkinlikler burada görünür.", "Team dates, your target opportunity's deadline and events you joined appear here.")}</Empty>}
              {past.length > 0 && <details className="mt-7"><summary className="font-medium text-ink-2">{t(`Geçmiş tarihler (${past.length})`, `Past dates (${past.length})`)}</summary><ul className="rows mt-3">{past.map(row)}</ul></details>}
            </>
          );
        })()}

        {at === "dosyalar" && (
          <>
            {active && <ActionForm action={addItem.bind(null, x.id, "file")} reset className="mb-7"><div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"><TextField name="title" label={t("Dosya adı", "File name")} required /><TextField name="url" type="url" label={t("Bağlantı", "Link")} required placeholder="https://" /><button className="btn btn-primary">{t("Bağlantı ekle", "Add link")}</button></div></ActionForm>}
            {rows.length ? <ul className="rows">{rows.map((r) => <li key={r.id} className="flex items-start gap-4 py-3.5"><div className="min-w-0 flex-1"><a className="title-link break-words" href={r.url!} target="_blank" rel="noopener noreferrer">{r.title}</a><p className="meta">{host(r.url!)}, <PersonLink person={r.author} className="hover:underline" />, <Ago at={r.created_at} /></p></div>{del(r.id, r.title!)}</li>)}</ul>
              : <Empty icon="bookmark" title={t("Henüz dosya bağlantısı yok", "No file links yet")}>{t("Drive, Figma veya GitHub bağlantılarını buraya ekle.", "Add your Drive, Figma or GitHub links here.")}</Empty>}
          </>
        )}

        {at === "mesajlar" && (
          <>
            <Live table="team_messages" filter={`startup_id=eq.${x.id}`} />
            <Chat kind="team_message" messages={(messages ?? []).reverse()} viewerId={viewer.id} send={active ? sendTeamMessage.bind(null, x.id) : undefined} />
          </>
        )}
      </div>

      {me && (
        <section className="mt-14 max-w-[52rem] border-t border-line pt-6">
          <h2>{t("Üyeliğin", "Your membership")}</h2>
          <p className="mt-1 mb-4 text-ink-2">{me.hidden ? t("Tanıtım sayfasındaki ekip listesinde görünmüyorsun.", "You are hidden from the team list on the public page.") : t("Tanıtım sayfasındaki ekip listesinde görünüyorsun.", "You appear in the team list on the public page.")}</p>
          <div className="flex flex-wrap gap-3">
            <ActionButton action={setHidden.bind(null, x.id, !me.hidden)}>{me.hidden ? t("Listede görün", "Show me in the list") : t("Listede görünme", "Hide me from the list")}</ActionButton>
            <ActionButton className="btn text-nar" action={leaveTeam.bind(null, x.id)} confirm={{ title: t("Ekipten ayrılıyor musun?", "Leave the team?"), body: t("Çalışma alanına erişimin hemen kapanır. Yazdıkların ekipte kalır.", "Your access to the workspace ends at once. What you wrote stays with the team."), yes: t("Ayrıl", "Leave") }}>{t("Ekipten ayrıl", "Leave team")}</ActionButton>
          </div>
        </section>
      )}
      </div>
    </>
  );
}
