import type { Metadata } from "next";
import Link from "next/link";
import { ForumNav } from "@/components/forum-nav";
import { Ago, Avatar, LoadError, PersonLink } from "@/components/ui";
import { fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { rankOf } from "@/lib/options";
import { db } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: "Forum", description: t("Fikir, ekip, yatırım, yazılım, donanım, pazarlama ve hukuk üzerine kurucu forumu.", "A founder forum on ideas, teams, funding, software, hardware, marketing and law.") };
}

export default async function Page() {
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const count = (table: "topics" | "replies" | "profiles") => s.from(table).select("*", { count: "exact", head: true }).then((r) => r.count ?? 0);
  const [forums, latest, top, topics, replies, members] = await Promise.all([
    s.from("forums").select("id, parent_id, slug, name_tr, name_en, about_tr, about_en, topic_count, post_count, last:topics!forums_last_topic_id_fkey(slug, title, last_post_at, last_poster:profiles!topics_last_poster_id_fkey(username, full_name, avatar_path))").order("sort"),
    s.from("topics").select("slug, title, last_post_at").order("last_post_at", { ascending: false }).limit(6).then((r) => r.data ?? []),
    s.from("forum_stats").select("reputation, person:profiles(username, full_name, avatar_path)").gt("reputation", 0).order("reputation", { ascending: false }).limit(5).then((r) => r.data ?? []),
    count("topics"), count("replies"), count("profiles"),
  ]);
  const n = (v: number) => fmtNumber(v, lang);
  const name = (f: { name_tr: string; name_en: string }) => (lang === "tr" ? f.name_tr : f.name_en);
  const boards = forums.data ?? [];

  return (
    <div className="wrap pt-10">
      <ForumNav at="boards" />
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[1fr_17rem]">
        <div className="min-w-0 space-y-9">
          {forums.error && <LoadError />}
          {boards.filter((f) => !f.parent_id).map((section) => (
            <section key={section.id} aria-labelledby={section.slug}>
              <h2 id={section.slug} className="mb-1 text-[1.12rem]"><Link className="hover:text-accent" href={`/forum/bolum/${section.slug}/`}>{name(section)}</Link></h2>
              <ul className="rows">
                {boards.filter((f) => f.parent_id === section.id).map((f) => (
                  <li key={f.id} className="grid gap-x-5 gap-y-1 py-3 md:grid-cols-[1fr_4rem_4rem_15rem] md:items-center">
                    <div className="min-w-0">
                      <Link className="title-link" href={`/forum/bolum/${f.slug}/`}>{name(f)}</Link>
                      <p className="text-[0.88rem] text-ink-2">{lang === "tr" ? f.about_tr : f.about_en}</p>
                    </div>
                    <p className="hidden text-center md:block"><span className="block font-semibold">{n(f.topic_count)}</span><span className="meta">{t("konu", f.topic_count === 1 ? "topic" : "topics")}</span></p>
                    <p className="hidden text-center md:block"><span className="block font-semibold">{n(f.post_count)}</span><span className="meta">{t("ileti", f.post_count === 1 ? "post" : "posts")}</span></p>
                    {f.last ? (
                      <div className="flex min-w-0 items-center gap-2.5 text-[0.88rem]">
                        <Avatar person={f.last.last_poster} size={30} />
                        <p className="min-w-0"><Link className="block truncate font-medium hover:text-accent" href={`/forum/konu/${f.last.slug}/?son=1`}>{f.last.title}</Link><span className="meta block truncate"><PersonLink person={f.last.last_poster} className="hover:underline" />, <Ago at={f.last.last_post_at} /></span></p>
                      </div>
                    ) : <p className="meta hidden md:block">{t("Henüz konu yok", "No topics yet")}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <aside className="space-y-8 text-[0.93rem]">
          <form action="/forum/konular/" role="search"><input type="search" name="ara" className="field" aria-label={t("Forumda ara", "Search the forum")} placeholder={t("Forumda ara", "Search the forum")} /></form>
          {latest.length > 0 && <section><h2 className="mb-2 text-base">{t("Son hareketler", "Latest activity")}</h2><ul className="space-y-2.5">{latest.map((x) => <li key={x.slug}><Link className="line-clamp-2 font-medium hover:text-accent" href={`/forum/konu/${x.slug}/?son=1`}>{x.title}</Link><Ago at={x.last_post_at} /></li>)}</ul></section>}
          {top.length > 0 && <section><h2 className="mb-2 text-base">{t("En çok katkı verenler", "Top contributors")}</h2><ul className="space-y-2.5">{top.map((x) => x.person && <li key={x.person.username} className="flex items-center gap-2.5"><Avatar person={x.person} size={30} /><span className="min-w-0 flex-1"><PersonLink person={x.person} /><span className="meta block">{pick(rankOf(x.reputation), lang)}</span></span><span className="font-semibold" title={t("itibar", "reputation")}>{n(x.reputation)}</span></li>)}</ul></section>}
          <section><h2 className="mb-2 text-base">{t("Forumda", "In the forum")}</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1"><dt className="text-ink-2">{t("Konu", "Topics")}</dt><dd>{n(topics)}</dd><dt className="text-ink-2">{t("Yanıt", "Replies")}</dt><dd>{n(replies)}</dd><dt className="text-ink-2">{t("Üye", "Members")}</dt><dd>{n(members)}</dd></dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
