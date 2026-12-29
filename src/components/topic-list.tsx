import { SavedSearches } from "@/components/saved-searches";
import Link from "@/components/link";
import { CircleCheck, Lock, MessageSquare, Pin } from "lucide-react";
import { fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { PAGE_SIZE, TOPIC_KINDS } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { FilterForm } from "./form";
import { Ago, Avatar, Empty, LoadError, one, Pager, pageOf, PersonLink, type Person, type Query } from "./ui";

export const TOPIC_COLUMNS = "id, slug, title, kind, tags, solved, pinned, locked, vote_count, reply_count, view_count, created_at, last_post_at, author:profiles!topics_author_id_fkey(username, full_name, avatar_path), last_poster:profiles!topics_last_poster_id_fkey(username, full_name, avatar_path), forum:forums!topics_forum_id_fkey(slug, name_tr, name_en)";
export type TopicItem = {
  id: string; slug: string; title: string; kind: string; tags: string[]; solved: boolean; pinned: boolean; locked: boolean;
  vote_count: number; reply_count: number; view_count: number; created_at: string; last_post_at: string;
  author: Person; last_poster: Person; forum: { slug: string; name_tr: string; name_en: string } | null;
};

export async function TopicRow({ x, unread, board }: { x: TopicItem; unread?: boolean; board?: boolean }) {
  const { t, lang } = await getT();
  const n = (v: number) => fmtNumber(v, lang);
  return (
    <li className="grid grid-cols-[2.4rem_1fr] gap-x-3 py-3.5 md:grid-cols-[2.4rem_1fr_4.5rem_4.5rem_11rem] md:items-center md:gap-x-4">
      <Avatar person={x.author} size={38} />
      <div className="min-w-0">
        <p className="leading-snug">
          {x.pinned && <Pin size={14} className="mr-1.5 inline -translate-y-px text-accent" aria-label={t("Sabit", "Pinned")} />}
          {x.locked && <Lock size={14} className="mr-1.5 inline -translate-y-px text-ink-3" aria-label={t("Kilitli", "Locked")} />}
          {x.solved && <CircleCheck size={15} className="mr-1.5 inline -translate-y-px text-ok" aria-label={t("Çözüldü", "Solved")} />}
          <Link href={`/forum/konu/${x.slug}/`} className={`hover:text-accent ${unread ? "font-semibold" : "font-medium text-ink-2"}`}>{x.title}</Link>
          {unread && <span className="sr-only"> ({t("okunmadı", "unread")})</span>}
        </p>
        <p className="meta mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{x.author?.full_name ?? t("Silinmiş üye", "Deleted member")}</span>
          {board && x.forum && <Link className="text-accent hover:underline" href={`/forum/bolum/${x.forum.slug}/`}>{lang === "tr" ? x.forum.name_tr : x.forum.name_en}</Link>}
          <span>{pick(TOPIC_KINDS[x.kind as keyof typeof TOPIC_KINDS], lang)}</span>
          {x.tags.map((tag) => <Link key={tag} className="tag hover:text-ink" href={`/forum/konular/?etiket=${encodeURIComponent(tag)}`}>#{tag}</Link>)}
        </p>
        <p className="meta mt-1 md:hidden">{t(`${n(x.reply_count)} yanıt, ${n(x.vote_count)} yararlı, son:`, `${n(x.reply_count)} replies, ${n(x.vote_count)} helpful, last:`)} <Ago at={x.last_post_at} /></p>
      </div>
      <p className="hidden text-center md:block"><span className="block font-semibold">{n(x.reply_count)}</span><span className="meta">{t("yanıt", x.reply_count === 1 ? "reply" : "replies")}</span></p>
      <p className="hidden text-center md:block" title={t(`${n(x.view_count)} görüntülenme`, `${n(x.view_count)} views`)}><span className="block font-semibold">{n(x.vote_count)}</span><span className="meta">{t("yararlı", "helpful")}</span></p>
      <p className="hidden min-w-0 text-[0.88rem] md:block"><span className="block truncate"><PersonLink person={x.last_poster} className="hover:underline" /></span><Ago at={x.last_post_at} /></p>
    </li>
  );
}

/** Topics with search, order and filters. Shared by a board, a section and the list of everything. */
export async function TopicList({ query: q, forumIds, empty }: { query: Query; forumIds?: string[]; empty?: React.ReactNode }) {
  const [{ t }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const page = pageOf(q), sort = one(q, "sira");
  const find = { q: one(q, "ara"), only_unread: !!viewer && !!one(q, "okunmamis"), only_followed: !!viewer && !!one(q, "takip") };
  // The plain list reads the table itself, which lets the database use its indexes.
  let query = find.q || find.only_unread || find.only_followed
    ? s.rpc("search_topics", find, { count: "exact" }).select(TOPIC_COLUMNS)
    : s.from("topics").select(TOPIC_COLUMNS, { count: "exact" });
  if (forumIds) query = query.in("forum_id", forumIds);
  if (one(q, "yanitsiz")) query = query.eq("reply_count", 0);
  if (one(q, "tur")) query = query.eq("kind", one(q, "tur"));
  if (one(q, "durum") === "cozuldu") query = query.eq("solved", true);
  if (one(q, "durum") === "acik") query = query.eq("solved", false).eq("kind", "soru");
  if (one(q, "etiket")) query = query.contains("tags", [one(q, "etiket")]);
  if (forumIds?.length === 1 && !sort) query = query.order("pinned", { ascending: false });
  if (sort === "oy") query = query.order("vote_count", { ascending: false });
  query = sort === "yeni" || sort === "oy" ? query.order("created_at", { ascending: false }) : query.order("last_post_at", { ascending: false });
  const { data, count, error } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const reads = viewer && data?.length ? await s.from("topic_reads").select("topic_id, read_at").in("topic_id", data.map((x) => x.id)).then((r) => new Map(r.data?.map((x) => [x.topic_id, x.read_at]))) : null;
  const carried = ["okunmamis", "takip", "etiket"].filter((k) => one(q, k));
  const filtered = ["ara", "yanitsiz", "tur", "durum", "etiket"].some((k) => one(q, k));

  return (
    <>
      <FilterForm key={JSON.stringify(q)} className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-[1.8fr_repeat(3,1fr)_auto]">
        {carried.map((k) => <input key={k} type="hidden" name={k} value={one(q, k)} />)}
        <input type="search" name="ara" defaultValue={one(q, "ara")} className="field col-span-2 lg:col-span-1" aria-label={t("Konularda ara", "Search topics")} placeholder={t("Başlık, içerik veya etiket ara", "Search title, text or tag")} />
        <select name="sira" defaultValue={sort} className="field" aria-label={t("Sıralama", "Order")}><option value="">{t("Son yanıta göre", "Latest activity")}</option><option value="yeni">{t("En yeni konular", "Newest")}</option><option value="oy">{t("En çok oy alanlar", "Most helpful")}</option></select>
        <select name="tur" defaultValue={one(q, "tur")} className="field" aria-label={t("Tür", "Type")}><option value="">{t("Soru ve tartışma", "All types")}</option><option value="soru">{t("Yalnız sorular", "Questions")}</option><option value="tartisma">{t("Yalnız tartışmalar", "Discussions")}</option></select>
        <select name="durum" defaultValue={one(q, "durum")} className="field" aria-label={t("Durum", "Status")}><option value="">{t("Her durum", "Any status")}</option><option value="acik">{t("Çözüm bekleyen", "Unsolved")}</option><option value="cozuldu">{t("Çözüldü", "Solved")}</option></select>
        <label className="check"><input type="checkbox" name="yanitsiz" value="1" defaultChecked={!!one(q, "yanitsiz")} className="size-4.5 accent-accent" />{t("Yanıtsız", "Unanswered")}</label>
      </FilterForm>
      {!forumIds && <SavedSearches route="/forum/konular/" query={q} />}
      {one(q, "etiket") && <p className="mb-4">{t("Etiket:", "Tag:")} <strong>#{one(q, "etiket")}</strong> <Link className="link ml-2" href="/forum/konular/">{t("Kaldır", "Clear")}</Link></p>}
      {error ? <LoadError /> : data.length ? (
        <>
          <ul className="rows">{data.map((x) => <TopicRow key={x.id} x={x} board={forumIds?.length !== 1} unread={!reads || !((reads.get(x.id) ?? "") >= x.last_post_at)} />)}</ul>
          <Pager query={q} total={count ?? 0} size={PAGE_SIZE} />
        </>
      ) : filtered ? <Empty icon="search" title={t("Aramana uyan konu yok", "No topic matches")}>{t("Yazımı kontrol et, filtreleri azalt veya yeni bir konu aç.", "Check the spelling, remove filters or open a new topic.")}</Empty>
        : empty ?? <Empty icon="messages-square" title={t("Burada henüz konu yok", "No topics here yet")}><span className="inline-flex items-center gap-2"><MessageSquare size={16} aria-hidden="true" />{t("İlk konuyu açabilirsin.", "You can open the first one.")}</span></Empty>}
    </>
  );
}
