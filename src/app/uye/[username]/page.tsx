import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Band } from "@/components/art/art";
import { ReportButton } from "@/components/report";
import { OpportunityRow, StartupRow } from "@/components/rows";
import { TOPIC_COLUMNS, TopicRow } from "@/components/topic-list";
import { Avatar, Empty } from "@/components/ui";
import { SHARE_IMAGE, wallOf } from "@/lib/art";
import { fmtDate, fmtNumber, host, imageUrl } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { BADGES, FIELDS, rankOf } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ username: string }> };
const load = cache(async (username: string) => (await (await db()).from("profiles")
  .select("*, profile_details(*), profile_member_details(*), profile_links(github, linkedin), forum_stats(topics, replies, solutions, reputation), forum_moderators(id)").eq("username", username).maybeSingle()).data);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).username);
  if (!p) return {};
  const description = p.profile_details?.title ?? p.profile_details?.bio?.slice(0, 160) ?? `@${p.username}`;
  return { title: p.full_name, description, openGraph: { title: p.full_name, description, type: "profile", images: p.avatar_path ? [imageUrl(p.avatar_path)] : [SHARE_IMAGE] } };
}

export default async function Page({ params }: Props) {
  const { username } = await params;
  const [p, viewer, { t, lang }, s] = await Promise.all([load(username), getViewer(), getT(), db()]);
  if (!p) notFound();
  const me = viewer?.id === p.id;
  const card = "id, slug, name, tagline, field, stage, city, logo_path, roles(slug, title, is_open)";
  const [startups, teams, topics, follows, saved] = await Promise.all([
    s.from("startups").select(card).eq("owner_id", p.id).order("created_at", { ascending: false }).then((r) => r.data ?? []),
    s.from("startup_members").select(`startup:startups(${card})`).eq("user_id", p.id).then((r) => (r.data ?? []).flatMap((x) => x.startup ?? [])),
    s.from("topics").select(TOPIC_COLUMNS).eq("author_id", p.id).order("created_at", { ascending: false }).limit(10).then((r) => r.data ?? []),
    me ? s.from("follows").select(`startup:startups(${card})`).order("created_at", { ascending: false }).then((r) => (r.data ?? []).flatMap((x) => x.startup ?? [])) : [],
    me ? s.from("saved_opportunities").select("opportunity:opportunities(id, slug, name, organization, kind, city, summary, summary_en, deadline, rolling, checked_on)").order("created_at", { ascending: false }).then((r) => (r.data ?? []).flatMap((x) => x.opportunity ?? [])) : [],
  ]);
  const d = p.profile_details, m = p.profile_member_details, l = p.profile_links, f = p.forum_stats;
  const badges = f ? BADGES.filter((b) => b.earned(f)) : [];
  const n = (v: number) => fmtNumber(v, lang);
  return (
    <>
      <Band art={{ wall: wallOf(p.username) }} seed={p.username} title={p.full_name}
        above={<div className="mb-5"><span className="inline-flex rounded-full border-4 border-white"><Avatar person={p} size={104} /></span></div>}
        about={<><p className="text-[1.12rem] text-white">{[d?.title, d?.city].filter(Boolean).join(", ")}</p><p className="mt-1">@{p.username}{p.seeking_team && <span className="tag ml-3 bg-white! text-ink!">{t("Ekip arıyor", "Looking for a team")}</span>}</p></>}
        action={me && <Link className="btn btn-light" href="/ayarlar/">{t("Profili düzenle", "Edit profile")}</Link>} />
      <div className="wrap pt-12">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-12">
          {!d && <p className="notice bg-wash">{t("Bu üye profil ayrıntılarını yalnızca üyelere gösteriyor.", "This member shows profile details to members only.")}</p>}
          {d?.bio && <p className="prose-text text-[1.06rem]">{d.bio}</p>}
          {m?.experience && <section><h2>{t("Deneyim", "Experience")}</h2><p className="prose-text mt-1.5">{m.experience}</p></section>}
          {startups.length > 0 && <section><h2 className="mb-3">{t("Startup'ları", "Startups")}</h2><ul className="rows">{startups.map((x) => <StartupRow key={x.id} s={x} />)}</ul></section>}
          {teams.length > 0 && <section><h2 className="mb-3">{t("Ekipleri", "Teams")}</h2><ul className="rows">{teams.map((x) => <StartupRow key={x.id} s={x} />)}</ul></section>}
          {topics.length > 0 && <section><h2 className="mb-3">{t("Forum konuları", "Forum topics")}</h2><ul className="rows">{topics.map((x) => <TopicRow key={x.id} x={x} board />)}</ul></section>}
          {me && follows.length > 0 && <section><h2>{t("Takip ettiklerin", "Startups you follow")}</h2><p className="hint mb-3">{t("Yalnızca sen görürsün", "Only you see this")}</p><ul className="rows">{follows.map((x) => <StartupRow key={x.id} s={x} />)}</ul></section>}
          {me && saved.length > 0 && <section><h2>{t("Kaydettiğin fırsatlar", "Opportunities you saved")}</h2><p className="hint mb-3">{t("Yalnızca sen görürsün", "Only you see this")}</p><ul className="rows">{saved.map((o, i) => <OpportunityRow key={o.id} o={o} order={i} />)}</ul></section>}
          {!startups.length && !teams.length && !topics.length && !d?.bio && !m?.experience && d && <Empty icon="user-round" title={me ? t("Profilin henüz boş", "Your profile is still empty") : t("Burada henüz içerik yok", "Nothing here yet")}>{me && <Link className="link" href="/ayarlar/">{t("Kendini tanıt", "Introduce yourself")}</Link>}</Empty>}
        </div>
        <aside className="space-y-7 text-[0.94rem]">
          {!!d?.skills.length && <section><h2 className="mb-2 text-[1.08rem]">{t("Beceriler", "Skills")}</h2><p className="flex flex-wrap gap-1.5">{d.skills.map((k) => <span key={k} className="tag">{k}</span>)}</p></section>}
          {!!m?.fields.length && <section><h2 className="mb-2 text-[1.08rem]">{t("Çalışma alanları", "Fields of work")}</h2><p>{m.fields.map((k) => pick(FIELDS[k as keyof typeof FIELDS], lang)).join(", ")}</p></section>}
          {m?.weekly_hours && <section><h2 className="mb-1 text-[1.08rem]">{t("Haftalık uygunluk", "Weekly availability")}</h2><p>{t(`${m.weekly_hours} saat`, `${m.weekly_hours} hours`)}</p></section>}
          {(d?.website || l?.github || l?.linkedin) && <section><h2 className="mb-1 text-[1.08rem]">{t("Bağlantılar", "Links")}</h2><ul className="space-y-1">{d?.website && <li><a className="link" href={d.website} target="_blank" rel="noopener noreferrer nofollow">{host(d.website)}</a></li>}{l?.github && <li><a className="link" href={l.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>}{l?.linkedin && <li><a className="link" href={l.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>}</ul></section>}
          {f && <section><h2 className="mb-2 text-[1.08rem]">Forum</h2>
            <p className="flex flex-wrap gap-1.5"><span className="tag tag-accent">{pick(rankOf(f.reputation), lang)}</span>{p.forum_moderators.length > 0 && <span className="tag">{t("Moderatör", "Moderator")}</span>}</p>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 [&_dt]:text-ink-2"><dt>{t("İtibar", "Reputation")}</dt><dd>{n(f.reputation)}</dd><dt>{t("Konu", "Topics")}</dt><dd>{n(f.topics)}</dd><dt>{t("Yanıt", "Replies")}</dt><dd>{n(f.replies)}</dd><dt>{t("Seçilen çözüm", "Solutions")}</dt><dd>{n(f.solutions)}</dd></dl>
            {badges.length > 0 && <ul className="mt-3 space-y-1.5">{badges.map((b) => <li key={b.id}><span className="font-medium">{pick(b.label, lang)}</span> <span className="meta">{pick(b.about, lang)}</span></li>)}</ul>}
          </section>}
          <p className="meta">{t("Katılım:", "Joined")} {fmtDate(p.created_at, lang)}</p>
          {!me && <ReportButton type="profile" id={p.id} signedIn={!!viewer} />}
        </aside>
      </div>
      </div>
    </>
  );
}
