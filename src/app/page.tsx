import Link from "next/link";
import { Deadline, EventRow, RoleRow, StartupRow } from "@/components/rows";
import { Mark } from "@/components/logo";
import { TOPIC_COLUMNS, TopicRow } from "@/components/topic-list";
import { one, type Query } from "@/components/ui";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";

const Head = ({ title, href, more }: { title: string; href: string; more: string }) => (
  <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="text-[1.45rem]">{title}</h2><Link className="link whitespace-nowrap" href={href}>{more}</Link></div>
);

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [{ t }, s, q] = await Promise.all([getT(), db(), searchParams]);
  const [closing, startups, roles, topics, events] = await Promise.all([
    s.from("opportunities").select("id, slug, name, organization, deadline, rolling, checked_on").eq("published", true).gte("deadline", today()).order("deadline").limit(6).then((r) => r.data ?? []),
    s.from("startups").select("id, slug, name, tagline, field, stage, city, logo_path, roles(slug, title, is_open)").order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? []),
    s.from("roles").select("id, slug, title, kind, skills, work_mode, is_open, startups(name, slug, city, logo_path, tagline)").eq("is_open", true).order("created_at", { ascending: false }).limit(5).then((r) => r.data ?? []),
    s.from("topics").select(TOPIC_COLUMNS).order("last_post_at", { ascending: false }).limit(8).then((r) => r.data ?? []),
    s.from("events").select("id, slug, name, starts_at, online, place, attendee_count").gte("starts_at", new Date().toISOString()).order("starts_at").limit(4).then((r) => r.data ?? []),
  ]);

  return (
    <>
      {one(q, "hesap") === "silindi" && <p role="status" className="bg-ok-wash px-4 py-3 text-center text-ok">{t("Hesabın silindi.", "Your account was deleted.")}</p>}
      <section className="border-b border-line">
        <div className="wrap grid items-center gap-x-16 gap-y-12 py-14 lg:grid-cols-[1fr_1.05fr] lg:py-20">
          <div>
            <h1 className="max-w-[15ch] text-[clamp(2.3rem,5.4vw,3.7rem)] leading-[1.04] tracking-[-0.025em]" style={{ fontStretch: "85%" }}>{t("Fikrin varsa, ekibin ve yolun da olsun.", "If you have the idea, find the team and the way.")}</h1>
            <p className="mt-5 max-w-[46ch] text-[1.12rem] text-ink-2">{t("Infellas, öğrenci kurucuların yarışma ve destekleri takip ettiği, startup'ını tanıttığı, ekip arkadaşı bulduğu ve birlikte çalıştığı yerdir.", "Infellas is where student founders follow competitions and grants, present their startup, find teammates and work together.")}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link className="btn btn-primary min-h-12 px-6 text-base" href="/firsatlar/">{t("Fırsatlara bak", "See opportunities")}</Link><Link className="btn min-h-12 px-6 text-base" href="/startuplar/yeni/">{t("Startup'ını ekle", "Add your startup")}</Link></div>
          </div>
          {closing.length > 0 ? (
            <section aria-labelledby="closing">
              <div className="mb-5 flex items-baseline justify-between gap-4"><h2 id="closing">{t("Son tarihi yaklaşanlar", "Closing soon")}</h2><Link className="link whitespace-nowrap" href="/firsatlar/">{t("Tüm fırsatlar", "All opportunities")}</Link></div>
              <ul className="space-y-5">{closing.map((o, i) => (
                <li key={o.id} className="relative">
                  <p className="mb-2 leading-snug"><Link href={`/firsatlar/${o.slug}/`} className="title-link after:absolute after:inset-0">{o.name}</Link> <span className="text-[0.88rem] text-ink-3">{o.organization}</span></p>
                  <Deadline deadline={o.deadline} rolling={o.rolling} checked={o.checked_on} order={i} big />
                </li>
              ))}</ul>
            </section>
          ) : <Mark className="hidden h-72 justify-self-center text-ink lg:block" />}
        </div>
      </section>
      <div className="wrap space-y-16 pt-14">
        {topics.length > 0 && <section><Head title={t("Forumda konuşulanlar", "In the forum")} href="/forum/" more={t("Foruma git", "Go to the forum")} /><ul className="rows">{topics.map((x) => <TopicRow key={x.id} x={x} board unread />)}</ul></section>}
        {(startups.length > 0 || roles.length > 0) && (
          <div className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
            {startups.length > 0 && <section className="min-w-0"><Head title={t("Yeni startup'lar", "New startups")} href="/startuplar/" more={t("Tüm startup'lar", "All startups")} /><ul className="rows">{startups.map((x) => <StartupRow key={x.id} s={x} />)}</ul></section>}
            {roles.length > 0 && <section className="min-w-0"><Head title={t("Açık roller", "Open roles")} href="/ekip/" more={t("Tüm roller", "All roles")} /><ul className="rows">{roles.map((r) => <RoleRow key={r.id} r={r} />)}</ul></section>}
          </div>
        )}
        {events.length > 0 && <section><Head title={t("Yaklaşan etkinlikler", "Upcoming events")} href="/etkinlikler/" more={t("Tüm etkinlikler", "All events")} /><ul className="rows">{events.map((e) => <EventRow key={e.id} e={e} />)}</ul></section>}
      </div>
    </>
  );
}
