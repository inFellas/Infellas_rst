import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { CircleCheck, Lock, Pin, ThumbsUp } from "lucide-react";
import { addReply, chooseSolution, deleteReply, deleteTopic, editReply, react, setSolved, toggleTopicFollow, toggleVote } from "@/app/actions/forum";
import { Cover } from "@/components/art/art";
import { Editor, QuoteButton } from "@/components/editor";
import { ActionButton, ActionForm, Reveal } from "@/components/form";
import { MarkRead } from "@/components/mark-read";
import { Markdown } from "@/components/markdown";
import { ModerateReply, ModerateTopic } from "@/components/moderation";
import { ReportButton } from "@/components/report";
import { Ago, Avatar, one, Pager, pageOf, PersonLink, type Query } from "@/components/ui";
import { forumArt, SHARE_IMAGE } from "@/lib/art";
import { fmtDate, fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { rankOf, REACTIONS, REPLIES_PER_PAGE, TOPIC_KINDS } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer, signInPath } from "@/lib/viewer";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const PERSON = "id, username, full_name, avatar_path, created_at, forum_stats(topics, replies, reputation), profile_details(title), forum_moderators(id)";
const load = cache(async (slug: string) => (await (await db()).from("topics")
  .select(`id, slug, forum_id, author_id, title, body, kind, tags, solved, solution_id, pinned, locked, vote_count, reply_count, view_count, last_post_at, created_at, edited_at, author:profiles!topics_author_id_fkey(${PERSON}), forum:forums!topics_forum_id_fkey(id, slug, name_tr, name_en, parent:parent_id(slug, name_tr, name_en))`).eq("slug", slug).maybeSingle()).data);

const plain = (md: string) => md.replace(/[#>*`_[\]!]|\(https?:[^)]*\)/g, "").replace(/\s+/g, " ").trim();

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const x = await load((await params).slug), page = pageOf(await searchParams);
  if (!x) return {};
  const description = plain(x.body).slice(0, 160);
  return { title: x.title, description, alternates: { canonical: `/forum/konu/${x.slug}/${page > 1 ? `?sayfa=${page}` : ""}` }, openGraph: { title: x.title, description, type: "article", images: [SHARE_IMAGE] } };
}

type Writer = { id: string; username: string; full_name: string; avatar_path: string | null; created_at: string; forum_stats: { topics: number; replies: number; reputation: number } | null; profile_details: { title: string | null } | null; forum_moderators: { id: string }[] } | null;

async function Author({ p, starter }: { p: Writer; starter?: boolean }) {
  const { t, lang } = await getT();
  const s = p?.forum_stats;
  return (
    <div className="flex items-center gap-3 md:w-40 md:shrink-0 md:flex-col md:items-start md:gap-2">
      <Avatar person={p} size={48} />
      <div className="min-w-0 text-[0.88rem]">
        <PersonLink person={p} />
        {p && (
          <>
            <p className="text-ink-2">{pick(rankOf(s?.reputation ?? 0), lang)}{p.profile_details?.title && <span className="hidden md:block">{p.profile_details.title}</span>}</p>
            <p className="flex flex-wrap gap-1">{p.forum_moderators.length > 0 && <span className="tag tag-accent">{t("Moderatör", "Moderator")}</span>}{starter && <span className="tag">{t("Konu sahibi", "Topic author")}</span>}</p>
            <p className="meta mt-1 hidden md:block">{t(`${fmtNumber((s?.topics ?? 0) + (s?.replies ?? 0), lang)} ileti, ${fmtNumber(s?.reputation ?? 0, lang)} itibar`, `${fmtNumber((s?.topics ?? 0) + (s?.replies ?? 0), lang)} posts, ${fmtNumber(s?.reputation ?? 0, lang)} reputation`)}<br />{t("Katılım:", "Joined")} {fmtDate(p.created_at, lang, true)}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, q] = [await params, await searchParams];
  const x = await load(slug);
  if (!x || !x.forum) notFound();
  const path = `/forum/konu/${x.slug}/`;
  const lastPage = Math.max(1, Math.ceil(x.reply_count / REPLIES_PER_PAGE));
  if (one(q, "son")) redirect(`${path}${lastPage > 1 ? `?sayfa=${lastPage}` : ""}${x.reply_count ? "#son" : ""}`);
  const [{ t, lang }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const page = pageOf(q);
  const [replies, solution, voted, follows, canMod, forums] = await Promise.all([
    s.from("replies").select(`id, no, body, author_id, created_at, edited_at, reaction_counts, author:profiles!replies_author_id_fkey(${PERSON})`).eq("topic_id", x.id).order("no").range((page - 1) * REPLIES_PER_PAGE, page * REPLIES_PER_PAGE - 1),
    x.solution_id ? s.from("replies").select("id, no, body, author:profiles!replies_author_id_fkey(username, full_name, avatar_path)").eq("id", x.solution_id).maybeSingle().then((r) => r.data) : null,
    viewer ? s.from("topic_votes").select("topic_id").eq("topic_id", x.id).maybeSingle().then((r) => !!r.data) : false,
    viewer ? s.from("topic_follows").select("topic_id").eq("topic_id", x.id).maybeSingle().then((r) => !!r.data) : false,
    viewer ? s.rpc("can_moderate_forum", { p_forum: x.forum_id }).then((r) => !!r.data) : false,
    viewer ? s.from("forums").select("id, parent_id, name_tr, name_en").order("sort").then((r) => r.data ?? []) : [],
  ]);
  const rows = replies.data ?? [];
  const reactions = viewer && rows.length ? await s.from("reply_reactions").select("reply_id, kind").in("reply_id", rows.map((r) => r.id)).then((r) => new Map(r.data?.map((k) => [k.reply_id, k.kind]))) : new Map<string, string>();
  const active = !!viewer && !viewer.isBlocked;
  const mine = active && viewer.id === x.author_id;
  const canReply = active && (!x.locked || canMod);
  const name = (f: { name_tr: string; name_en: string }) => (lang === "tr" ? f.name_tr : f.name_en);
  const groups = forums.filter((f) => !f.parent_id).map((g) => ({ name: name(g), boards: forums.filter((f) => f.parent_id === g.id).map((f) => ({ id: f.id, name: name(f) })) }));
  const parent = x.forum.parent as unknown as { slug: string; name_tr: string; name_en: string } | null;

  return (
    <div className="wrap pt-10">
      <MarkRead id={x.id} seen={x.last_post_at} />
      <nav aria-label={t("Konum", "Breadcrumb")} className="mb-4 text-[0.92rem] font-medium text-ink-3">
        <Link className="hover:underline" href="/forum/">Forum</Link>{parent && <> / <Link className="hover:underline" href={`/forum/bolum/${parent.slug}/`}>{name(parent)}</Link></>} / <Link className="hover:underline" href={`/forum/bolum/${x.forum.slug}/`}>{name(x.forum)}</Link>
      </nav>
      <div className="flex items-center gap-5">
        <Cover art={forumArt((parent ?? x.forum).slug)} seed={x.slug} iconClass="inset-0 m-auto h-[104%]" className="size-20 shrink-0 rounded-2xl max-sm:hidden" small />
        <h1 className="max-w-[34ch] text-[clamp(1.6rem,3.4vw,2.5rem)] leading-[1.08] break-words">{x.title}</h1>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="tag">{pick(TOPIC_KINDS[x.kind as keyof typeof TOPIC_KINDS], lang)}</span>
        {x.solved && <span className="tag tag-ok gap-1"><CircleCheck size={13} aria-hidden="true" />{t("Çözüldü", "Solved")}</span>}
        {x.pinned && <span className="tag tag-accent gap-1"><Pin size={13} aria-hidden="true" />{t("Sabit", "Pinned")}</span>}
        {x.locked && <span className="tag gap-1"><Lock size={13} aria-hidden="true" />{t("Kilitli", "Locked")}</span>}
        {x.tags.map((tag) => <Link key={tag} className="tag hover:text-ink" href={`/forum/konular/?etiket=${encodeURIComponent(tag)}`}>#{tag}</Link>)}
        <span className="meta">{t(`${fmtNumber(x.reply_count, lang)} yanıt, ${fmtNumber(x.view_count, lang)} görüntülenme`, `${fmtNumber(x.reply_count, lang)} replies, ${fmtNumber(x.view_count, lang)} views`)}</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {viewer ? <ActionButton className={`btn btn-sm ${follows ? "btn-on" : ""}`} pressed={follows} action={toggleTopicFollow.bind(null, x.id, !follows)}>{follows ? t("Takip ediliyor", "Following") : t("Takip et", "Follow")}</ActionButton> : <Link className="btn btn-sm" href={signInPath(path)}>{t("Takip et", "Follow")}</Link>}
          {canMod && <ModerateTopic key={`${x.pinned}${x.locked}`} id={x.id} pinned={x.pinned} locked={x.locked} groups={groups} />}
        </span>
      </div>

      <div className="mt-6 border-t border-line">
        {page === 1 && (
          <article className="flex flex-col gap-x-8 gap-y-4 py-7 md:flex-row">
            <Author p={x.author} />
            <div className="min-w-0 flex-1">
              <p className="mb-2"><Ago at={x.created_at} edited={x.edited_at} /></p>
              <Markdown>{x.body}</Markdown>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                {viewer ? <ActionButton className={`btn btn-sm ${voted ? "btn-on" : ""}`} pressed={voted} action={toggleVote.bind(null, x.id, !voted)}><ThumbsUp size={15} aria-hidden="true" />{t("Yararlı", "Helpful")} {x.vote_count > 0 && fmtNumber(x.vote_count, lang)}</ActionButton>
                  : <Link className="btn btn-sm" href={signInPath(path)}><ThumbsUp size={15} aria-hidden="true" />{t("Yararlı", "Helpful")} {x.vote_count > 0 && fmtNumber(x.vote_count, lang)}</Link>}
                {canReply && <QuoteButton username={x.author?.username ?? null} text={x.body}>{t("Alıntıla", "Quote")}</QuoteButton>}
                {mine && <Link className="btn-text" href={`${path}duzenle/`}>{t("Düzenle", "Edit")}</Link>}
                {mine && <ActionButton className="btn-text" action={setSolved.bind(null, x.id, !x.solved)}>{x.solved ? t("Çözülmedi olarak işaretle", "Mark as unsolved") : t("Çözüldü olarak işaretle", "Mark as solved")}</ActionButton>}
                {viewer?.id === x.author_id && viewer && <ActionButton className="btn-text" action={deleteTopic.bind(null, x.id)} confirm={{ title: t("Konu silinsin mi?", "Delete this topic?"), body: t("Bütün yanıtları da kalıcı olarak silinir.", "All its replies are deleted for good too."), yes: t("Konuyu sil", "Delete topic") }}>{t("Sil", "Delete")}</ActionButton>}
                {viewer?.id !== x.author_id && <ReportButton type="topic" id={x.id} signedIn={!!viewer} />}
              </div>
              {solution && x.reply_count > 2 && (
                <section aria-label={t("Seçilen çözüm", "Chosen solution")} className="mt-7 rounded-xl border border-ok/40 bg-ok-wash p-5">
                  <p className="mb-2 flex flex-wrap items-center gap-2 font-semibold text-ok"><CircleCheck size={18} aria-hidden="true" />{t("Çözüm:", "Solution:")} <PersonLink person={solution.author} className="hover:underline" /></p>
                  <Markdown>{solution.body.length > 900 ? `${solution.body.slice(0, 900)}…` : solution.body}</Markdown>
                  <Link className="link mt-2 inline-block" href={`/forum/ileti/${solution.id}/`}>{t("Yanıta git", "Go to the reply")}</Link>
                </section>
              )}
            </div>
          </article>
        )}

        <section id="yanitlar" aria-label={t("Yanıtlar", "Replies")}>
          {rows.map((r, i) => {
            const own = viewer?.id === r.author_id && !!viewer;
            const counts = (r.reaction_counts ?? {}) as Record<string, number>;
            const chosen = reactions.get(r.id);
            const solved = r.id === x.solution_id;
            return (
              <article key={r.id} id={`ileti-${r.no}`} className={`flex scroll-mt-20 flex-col gap-x-8 gap-y-4 border-t border-line py-7 target:bg-accent-wash/50 md:flex-row ${solved ? "-ml-4 border-l-4 border-l-ok pl-3 sm:-ml-6 sm:pl-5" : ""}`}>
                {i === rows.length - 1 && page === lastPage && <span id="son" className="absolute scroll-mt-20" />}
                <Author p={r.author} starter={!!r.author_id && r.author_id === x.author_id} />
                <div className="min-w-0 flex-1">
                  <p className="mb-2 flex items-baseline gap-3"><Ago at={r.created_at} edited={r.edited_at} />{solved && <span className="tag tag-ok">{t("Çözüm", "Solution")}</span>}<Link className="meta ml-auto hover:underline" href={`/forum/ileti/${r.id}/`} aria-label={t(`${r.no}. yanıtın bağlantısı`, `Link to reply ${r.no}`)}>#{r.no}</Link></p>
                  <Markdown>{r.body}</Markdown>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="flex flex-wrap gap-1.5 empty:hidden" role="group" aria-label={t("Tepkiler", "Reactions")}>
                      {Object.entries(REACTIONS).map(([k, label]) => {
                        const n = counts[k] ?? 0, on = chosen === k;
                        if (active && !own) return <ActionButton key={k} className={`btn btn-sm ${on ? "btn-on" : n ? "" : "border-line text-ink-3"}`} pressed={on} action={react.bind(null, r.id, on ? null : k)}>{pick(label, lang)}{n > 0 && ` ${n}`}</ActionButton>;
                        return n > 0 && <span key={k} className="tag">{pick(label, lang)} {n}</span>;
                      })}
                    </span>
                    {canReply && <QuoteButton username={r.author?.username ?? null} text={r.body}>{t("Alıntıla", "Quote")}</QuoteButton>}
                    {(mine || (active && canMod)) && <ActionButton className="btn-text text-ok" action={chooseSolution.bind(null, x.id, solved ? null : r.id)}>{solved ? t("Çözüm seçimini kaldır", "Unset solution") : t("Çözüm olarak seç", "Mark as solution")}</ActionButton>}
                    {own && <ActionButton className="btn-text" action={deleteReply.bind(null, r.id)} confirm={{ title: t("Yanıt silinsin mi?", "Delete this reply?"), body: t("Bu işlem geri alınamaz.", "This cannot be undone."), yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>}
                    {!own && <ReportButton type="reply" id={r.id} signedIn={!!viewer} />}
                    {!own && canMod && <ModerateReply id={r.id} />}
                    {own && active && !x.locked && (
                      <Reveal label={t("Düzenle", "Edit")}>
                        <ActionForm action={editReply.bind(null, r.id)} className="mt-3"><Editor name="body" label={t("Yanıtın", "Your reply")} userId={viewer.id} value={r.body} /><button className="btn btn-sm btn-primary">{t("Kaydet", "Save")}</button></ActionForm>
                      </Reveal>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
      <Pager query={q} total={x.reply_count} size={REPLIES_PER_PAGE} />

      <section id="yanitla" className="mt-8 border-t border-line pt-7 md:pl-48">
        {canReply ? (
          <ActionForm action={addReply.bind(null, x.id, x.slug)} reset>
            <Editor label={t("Yanıtın", "Your reply")} userId={viewer.id} draftKey={`reply-${x.id}`} listenQuotes />
            <button className="btn btn-primary mt-2">{t("Yanıtla", "Post reply")}</button>
          </ActionForm>
        ) : x.locked ? <p className="notice bg-wash">{t("Bu konu kilitli, yeni yanıt yazılamaz.", "This topic is locked. No new replies.")}</p>
          : !viewer && <p><Link className="btn btn-primary" href={signInPath(path)}>{t("Giriş yap ve yanıtla", "Sign in to reply")}</Link></p>}
      </section>
    </div>
  );
}
