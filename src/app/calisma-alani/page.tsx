import Link from "@/components/link";
import { ApplicationRow } from "@/components/application-row";
import { Band } from "@/components/art/art";
import { DaysLeft, OpportunityRow } from "@/components/rows";
import { Empty, StartupLogo } from "@/components/ui";
import { dayOf, fmtDate, today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Çalışma alanı", "Workspace") }; }

export default async function Page() {
  const viewer = await requireViewer("/calisma-alani/");
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const cols = "id, slug, name, tagline, logo_path, opportunity:opportunities(slug, name, deadline, checked_on)";
  const [own, teams, mine, incoming, saved, deadlines, events] = await Promise.all([
    s.from("startups").select(cols).eq("owner_id", viewer.id).order("created_at"),
    s.from("startup_members").select(`role_title, startup:startups(${cols})`).eq("user_id", viewer.id).order("joined_at"),
    s.from("applications").select("id, status, created_at, ended_at, roles(title), startups(name, logo_path)").eq("applicant_id", viewer.id).order("created_at", { ascending: false }).limit(5),
    s.from("applications").select("id, status, created_at, ended_at, roles(title), startups!inner(name, logo_path, owner_id), applicant:profiles(username, full_name, avatar_path)").eq("startups.owner_id", viewer.id).eq("status", "pending").order("created_at", { ascending: false }).limit(5),
    s.from("saved_opportunities").select("opportunity:opportunities(id, slug, name, organization, kind, city, summary, summary_en, deadline, rolling, checked_on)").order("created_at", { ascending: false }).limit(20),
    s.from("opportunities").select("slug, name, deadline, checked_on, saved_opportunities!inner(user_id)").eq("saved_opportunities.user_id", viewer.id).gte("deadline", today()).order("deadline").order("slug").limit(10),
    s.from("event_attendees").select("event:events!inner(slug, name, starts_at)").gte("event.starts_at", `${today()}T00:00:00+03:00`),
  ]);
  const all = [...(own.data ?? []).map((x) => ({ ...x, role: t("Kurucu", "Founder") })), ...(teams.data ?? []).flatMap((m) => (m.startup ? [{ ...m.startup, role: m.role_title }] : []))];
  const dates = all.length ? (await s.from("workspace_items").select("title, due_on, startup:startups(slug, name)").eq("kind", "date").in("startup_id", all.map((x) => x.id)).gte("due_on", today()).order("due_on").limit(20)).data ?? [] : [];
  const opportunities = (saved.data ?? []).flatMap((x) => x.opportunity ?? []);
  const due = (checked: string | null) => (checked ? t("son başvuru", "deadline") : t("son başvuru, doğrulanmalı", "deadline, to be verified"));
  const upcoming = [
    ...dates.map((d) => ({ at: d.due_on!, title: d.title!, from: d.startup?.name ?? "", href: `/calisma-alani/${d.startup?.slug}/takvim/` })),
    ...all.flatMap((x) => (x.opportunity?.deadline && x.opportunity.deadline >= today() ? [{ at: x.opportunity.deadline, title: x.opportunity.name, from: due(x.opportunity.checked_on), href: `/firsatlar/${x.opportunity.slug}/` }] : [])),
    ...(deadlines.data ?? opportunities).flatMap((o) => (o.deadline && o.deadline >= today() ? [{ at: o.deadline, title: o.name, from: due(o.checked_on), href: `/firsatlar/${o.slug}/` }] : [])),
    ...(events.data ?? []).flatMap((e) => (e.event ? [{ at: dayOf(e.event.starts_at), title: e.event.name, from: t("etkinlik", "event"), href: `/etkinlikler/${e.event.slug}/` }] : [])),
  ].filter((x, i, a) => a.findIndex((y) => y.href === x.href && y.title === x.title && y.at === x.at) === i).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 10);

  return (
    <>
      <Band art={{ wall: "navy", icon: "kanban" }} title={t("Çalışma alanı", "Workspace")}
        action={upcoming[0] && <Link href={upcoming[0].href} className="group flex items-end gap-5"><DaysLeft deadline={upcoming[0].at} rolling={false} /><span className="pb-0.5 leading-tight"><span className="font-semibold group-hover:underline">{upcoming[0].title}</span>{upcoming[0].from && <><br /><span className="text-white/80">{upcoming[0].from}</span></>}</span></Link>} />
      <div className="wrap pt-12">
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-12">
          <section>
            <h2 className="mb-3">{t("Startup'larım ve ekiplerim", "My startups and teams")}</h2>
            {all.length ? (
              <ul className="rows">{all.map((x) => (
                <li key={x.id} className="flex items-center gap-4 py-4"><StartupLogo name={x.name} path={x.logo_path} />
                  <div className="min-w-0 flex-1"><Link className="title-link" href={`/calisma-alani/${x.slug}/`}>{x.name}</Link><p className="text-[0.92rem] text-ink-2">{x.role}</p></div>
                  <Link className="btn btn-sm" href={`/startuplar/${x.slug}/`}>{t("Tanıtım sayfası", "Public page")}</Link></li>
              ))}</ul>
            ) : <Empty icon="handshake" title={t("Henüz bir ekipte değilsin", "You are not on a team yet")}><Link className="link" href="/startuplar/yeni/">{t("Startup'ını ekle", "Add your startup")}</Link> {t("veya", "or")} <Link className="link" href="/ekip/">{t("bir role başvur", "apply for a role")}</Link>.</Empty>}
          </section>
          {!!incoming.data?.length && <section><h2 className="mb-3">{t("Karar bekleyen başvurular", "Applications waiting for you")}</h2><ul className="rows">{incoming.data.map((a) => <ApplicationRow key={a.id} a={a} />)}</ul><p className="mt-3"><Link className="link" href="/ekip/gelen-basvurular/">{t("Tüm gelen başvurular", "All received applications")}</Link></p></section>}
          {!!mine.data?.length && <section><h2 className="mb-3">{t("Başvurularım", "My applications")}</h2><ul className="rows">{mine.data.map((a) => <ApplicationRow key={a.id} a={a} />)}</ul><p className="mt-3"><Link className="link" href="/ekip/basvurularim/">{t("Tüm başvurularım", "All my applications")}</Link></p></section>}
          <section><h2 className="mb-3">{t("Kaydettiğim fırsatlar", "Saved opportunities")}</h2>
            {opportunities.length ? <ul className="rows">{opportunities.map((o, i) => <OpportunityRow key={o.id} o={o} order={i} />)}</ul> : <Empty icon="bookmark" title={t("Kayıtlı fırsatın yok", "No saved opportunities")}>{t("Kaydettiklerin burada toplanır ve son tarihi yaklaşınca bildirim alırsın.", "Saved ones gather here, and you are notified before they close.")} <Link className="link" href="/firsatlar/">{t("Fırsatlara bak", "See opportunities")}</Link></Empty>}
          </section>
        </div>
        <aside><h2 className="mb-3">{t("Yaklaşan tarihler", "Coming up")}</h2>
          {upcoming.length ? <ol className="space-y-3.5">{upcoming.map((x, i) => <li key={i}><Link className="font-medium hover:text-accent" href={x.href}>{x.title}</Link><p className="meta">{fmtDate(x.at, lang)}{x.from && `, ${x.from}`}</p></li>)}</ol> : <p className="text-ink-2">{t("Önümüzde tarih yok.", "Nothing scheduled.")}</p>}
        </aside>
      </div>
      </div>
    </>
  );
}
