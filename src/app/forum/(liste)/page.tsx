import type { Metadata } from "next";
import Link from "@/components/link";
import { Cover } from "@/components/art/art";
import { ForumNav } from "@/components/forum-nav";
import { Ago, Avatar, LoadError, PersonLink } from "@/components/ui";
import { forumArt } from "@/lib/art";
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
  const [forums, latest, top, members] = await Promise.all([
    s.from("forums").select("id, parent_id, slug, name_tr, name_en, about_tr, about_en, topic_count, post_count, last:topics!forums_last_topic_id_fkey(slug, title, last_post_at, last_poster:profiles!topics_last_poster_id_fkey(username, full_name, avatar_path))").order("sort"),
    s.from("topics").select("slug, title, last_post_at").order("last_post_at", { ascending: false }).limit(6).then((r) => r.data ?? []),
    s.from("forum_stats").select("reputation, person:profiles(username, full_name, avatar_path)").gt("reputation", 0).order("reputation", { ascending: false }).limit(5).then((r) => r.data ?? []),
    s.from("profiles").select("id", { count: "exact", head: true }).then((r) => r.count ?? 0),
  ]);
  const n = (v: number) => fmtNumber(v, lang);
  const name = (f: { name_tr: string; name_en: string }) => (lang === "tr" ? f.name_tr : f.name_en);
  const boards = forums.data ?? [];
  // Each board keeps its own totals, so nothing has to be counted here.
  const topics = boards.reduce((sum, f) => sum + f.topic_count, 0), replies = boards.reduce((sum, f) => sum + f.post_count, 0) - topics;

  return (
    <>
      <ForumNav at="boards" />
      <div className="wrap">
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_17rem]">
        <div className="min-w-0 space-y-12">
          {forums.error && <LoadError />}
          {boards.filter((f) => !f.parent_id).map((section) => (
            <section key={section.id} aria-labelledby={section.slug}>
              <div className="group relative mb-3 flex items-center gap-4">
                <Cover art={forumArt(section.slug)} seed={section.slug} iconClass="inset-0 m-auto h-[104%]" className="size-[4.5rem] shrink-0 rounded-2xl" small />
                <h2 id={section.slug} className="text-[1.45rem]"><Link className="after:absolute after:inset-0 group-hover:text-accent" href={`/forum/bolum/${section.slug}/`}>{name(section)}</Link></h2>
              </div>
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
          {latest.length > 0 && <section><h2 className="mb-3 text-[1.12rem]">{t("Son hareketler", "Latest activity")}</h2><ul className="space-y-2.5">{latest.map((x) => <li key={x.slug}><Link className="line-clamp-2 font-medium hover:text-accent" href={`/forum/konu/${x.slug}/?son=1`}>{x.title}</Link><Ago at={x.last_post_at} /></li>)}</ul></section>}
          {top.length > 0 && <section><h2 className="mb-3 text-[1.12rem]">{t("En çok katkı verenler", "Top contributors")}</h2><ul className="space-y-2.5">{top.map((x) => x.person && <li key={x.person.username} className="flex items-center gap-2.5"><Avatar person={x.person} size={30} /><span className="min-w-0 flex-1"><PersonLink person={x.person} /><span className="meta block">{pick(rankOf(x.reputation), lang)}</span></span><span className="font-semibold" title={t("itibar", "reputation")}>{n(x.reputation)}</span></li>)}</ul></section>}
          <section><h2 className="mb-3 text-[1.12rem]">{t("Forumda", "In the forum")}</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1"><dt className="text-ink-2">{t("Konu", "Topics")}</dt><dd>{n(topics)}</dd><dt className="text-ink-2">{t("Yanıt", "Replies")}</dt><dd>{n(replies)}</dd><dt className="text-ink-2">{t("Üye", "Members")}</dt><dd>{n(members)}</dd></dl>
          </section>
        </aside>
      </div>
      </div>
    </>
  );
}
