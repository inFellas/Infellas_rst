import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { addPost, removeMember, setRoleOpen, toggleFollow } from "@/app/actions/content";
import { Band } from "@/components/art/art";
import { ActionButton, ActionForm, Reveal } from "@/components/form";
import { PostItem } from "@/components/post-item";
import { ReportButton } from "@/components/report";
import { RoleForm } from "@/components/role-form";
import { Avatar, one, Pager, pageOf, PersonLink, StartupLogo, type Query } from "@/components/ui";
import { FIELD_ART, SHARE_IMAGE } from "@/lib/art";
import { host, imageUrl } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { FIELDS, PAGE_SIZE, ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer, signInPath } from "@/lib/viewer";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const load = cache(async (slug: string) =>
  (await (await db()).from("startups")
    .select("id, slug, owner_id, name, tagline, problem, solution, audience, field, stage, city, logo_path, cover_path, demo_url, created_at, owner:profiles!startups_owner_id_fkey(id, username, full_name, avatar_path), opportunity:opportunities(slug, name), roles(id, slug, title, kind, skills, work_mode, description, is_open, created_at), startup_members(user_id, role_title, hidden, person:profiles(username, full_name, avatar_path))")
    .eq("slug", slug).order("created_at", { referencedTable: "roles", ascending: false }).maybeSingle()).data);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load((await params).slug);
  if (!s) return {};
  const image = s.cover_path ?? s.logo_path;
  return { title: s.name, description: s.tagline, openGraph: { title: s.name, description: s.tagline, images: image ? [imageUrl(image)] : [SHARE_IMAGE] } };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, q] = [await params, await searchParams];
  const s = await load(slug);
  if (!s) notFound();
  const [{ t, lang }, viewer, supabase] = await Promise.all([getT(), getViewer(), db()]);
  const page = pageOf(q);
  const author = "id, body, author_id, created_at, edited_at, author:profiles(username, full_name, avatar_path)";
  const [updates, comments, following] = await Promise.all([
    supabase.from("updates").select(author).eq("startup_id", s.id).order("created_at", { ascending: false }).limit(one(q, "guncelleme") === "hepsi" ? 200 : 5),
    supabase.from("comments").select(author, { count: "exact" }).eq("startup_id", s.id).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    viewer ? supabase.from("follows").select("startup_id").eq("startup_id", s.id).maybeSingle().then((r) => !!r.data) : false,
  ]);
  const path = `/startuplar/${s.slug}/`;
  const isOwner = viewer?.id === s.owner_id;
  const inTeam = isOwner || s.startup_members.some((m) => m.user_id === viewer?.id);
  const active = !!viewer && !viewer.isBlocked;
  const open = s.roles.filter((r) => r.is_open), closed = s.roles.filter((r) => !r.is_open);

  return (
    <>
      <Band art={FIELD_ART[s.field as keyof typeof FIELD_ART]} image={s.cover_path} name={s.slug} seed={s.slug} title={s.name} about={<p className="text-[1.15rem] text-white">{s.tagline}</p>}
        above={<StartupLogo name={s.name} path={s.logo_path} size={76} className="mb-5 border-3! border-white! bg-white" />}
        action={<>
          {inTeam && <Link className="btn btn-light" href={`/calisma-alani/${s.slug}/`}>{t("Çalışma alanı", "Workspace")}</Link>}
          {isOwner && <Link className="btn btn-ghost" href={`${path}duzenle/`}>{t("Düzenle", "Edit")}</Link>}
          {!inTeam && (viewer
            ? <ActionButton action={toggleFollow.bind(null, s.id, !following)} pressed={following} className={following ? "btn btn-ghost" : "btn btn-light"}>{following ? t("Takip ediliyor", "Following") : t("Takip et", "Follow")}</ActionButton>
            : <Link className="btn btn-light" href={signInPath(path)}>{t("Takip et", "Follow")}</Link>)}
        </>} />
      <div className="wrap pt-10">
      {one(q, "yeni") && isOwner && (
        <p role="status" className="notice mb-6 bg-ok-wash text-ok">{t("Startup'ın yayında. Ekip arıyorsan aşağıdan ilk rolünü yayımla.", "Your startup is live. If you need people, publish your first role below.")}</p>
      )}
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_19rem]">
        <div className="min-w-0 space-y-12">
          <div className="space-y-9">
            <section><h2>{t("Sorun", "Problem")}</h2><p className="prose-text mt-1.5">{s.problem}</p></section>
            <section><h2>{t("Çözüm", "Solution")}</h2><p className="prose-text mt-1.5">{s.solution}</p></section>
            <section><h2>{t("Kimin için", "Who it is for")}</h2><p className="prose-text mt-1.5">{s.audience}</p></section>
          </div>

          {(open.length > 0 || isOwner) && (
            <section id="roller">
              <h2>{t("Açık roller", "Open roles")}</h2>
              {open.length > 0 && (
                <ul className="rows mt-3">
                  {open.map((r) => (
                    <li key={r.id} className="py-4">
                      <Link className="title-link" href={`/ekip/${r.slug}/`}>{r.title}</Link>
                      <p className="meta">{pick(ROLE_KINDS[r.kind as keyof typeof ROLE_KINDS], lang)}, {pick(WORK_MODES[r.work_mode as keyof typeof WORK_MODES], lang).toLocaleLowerCase(lang)}</p>
                      {r.skills.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1.5">{r.skills.map((k) => <span key={k} className="tag">{k}</span>)}</p>}
                      {isOwner && active && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-4">
                          <Reveal label={t("Düzenle", "Edit")}><RoleForm startupId={s.id} r={r} /></Reveal>
                          <ActionButton className="btn-text" action={setRoleOpen.bind(null, r.id, false)}>{t("Rolü kapat", "Close role")}</ActionButton>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {isOwner && active && <div className="mt-4"><Reveal className="btn" label={t("Rol ekle", "Add a role")}><RoleForm startupId={s.id} /></Reveal></div>}
              {isOwner && closed.length > 0 && (
                <details className="mt-5">
                  <summary className="font-medium text-ink-2">{t(`Kapalı roller (${closed.length})`, `Closed roles (${closed.length})`)}</summary>
                  <ul className="mt-2 space-y-1.5">{closed.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-4">{r.title}{active && <ActionButton className="btn-text" action={setRoleOpen.bind(null, r.id, true)}>{t("Yeniden aç", "Reopen")}</ActionButton>}</li>)}</ul>
                </details>
              )}
            </section>
          )}

          {(inTeam || (updates.data?.length ?? 0) > 0) && (
            <section id="guncellemeler">
              <h2>{t("Güncellemeler", "Updates")}</h2>
              {inTeam && active && (
                <ActionForm action={addPost.bind(null, "updates", s.id)} reset className="mt-3">
                  <label className="sr-only" htmlFor="u-body">{t("Yeni güncelleme", "New update")}</label>
                  <textarea id="u-body" name="body" className="field" required maxLength={700} placeholder={t("Takipçilerine ne değiştiğini anlat", "Tell your followers what changed")} />
                  <button className="btn btn-primary mt-2">{t("Güncelleme paylaş", "Post update")}</button>
                </ActionForm>
              )}
              <ul className="mt-2 divide-y divide-line">{updates.data?.map((u) => <PostItem key={u.id} table="updates" post={u} viewerId={viewer?.id} canEdit={active} canDelete={isOwner || !!viewer?.isAdmin} />)}</ul>
              {updates.data?.length === 5 && one(q, "guncelleme") !== "hepsi" && <Link className="link" href="?guncelleme=hepsi#guncellemeler">{t("Tüm güncellemeler", "All updates")}</Link>}
            </section>
          )}

          <section id="yorumlar">
            <h2>{t("Yorumlar", "Comments")}{comments.count ? ` (${comments.count})` : ""}</h2>
            {active ? (
              <ActionForm action={addPost.bind(null, "comments", s.id)} reset className="mt-3">
                <label className="sr-only" htmlFor="c-body">{t("Yorumun", "Your comment")}</label>
                <textarea id="c-body" name="body" className="field" required maxLength={700} placeholder={t("Kurucuya soru sor veya geri bildirim ver", "Ask the founder a question or give feedback")} />
                <button className="btn btn-primary mt-2">{t("Yorum yaz", "Post comment")}</button>
              </ActionForm>
            ) : !viewer && <p className="mt-2 text-ink-2"><Link className="link" href={signInPath(path)}>{t("Giriş yap", "Sign in")}</Link>{t(" ve ilk soruyu sor ya da geri bildirim ver.", " to ask a question or give feedback.")}</p>}
            <ul className="mt-2 divide-y divide-line">{comments.data?.map((c) => <PostItem key={c.id} table="comments" post={c} viewerId={viewer?.id} canEdit={active} canDelete={isOwner || !!viewer?.isAdmin} />)}</ul>
            <Pager query={q} total={comments.count ?? 0} size={PAGE_SIZE} />
          </section>
        </div>

        <aside className="space-y-8 text-[0.94rem]">
          <dl className="space-y-3 [&_dt]:text-ink-3">
            <div><dt>{t("Alan", "Field")}</dt><dd>{pick(FIELDS[s.field as keyof typeof FIELDS], lang)}</dd></div>
            <div><dt>{t("Aşama", "Stage")}</dt><dd>{pick(STAGES[s.stage as keyof typeof STAGES], lang)}</dd></div>
            {s.city && <div><dt>{t("Şehir", "City")}</dt><dd>{s.city}</dd></div>}
            {s.demo_url && <div><dt>{t("Tanıtım", "Demo")}</dt><dd><a className="link" href={s.demo_url} target="_blank" rel="noopener noreferrer nofollow">{host(s.demo_url)}</a></dd></div>}
            {s.opportunity && <div><dt>{t("Hedeflediği fırsat", "Target opportunity")}</dt><dd><Link className="link" href={`/firsatlar/${s.opportunity.slug}/`}>{s.opportunity.name}</Link></dd></div>}
          </dl>
          <section>
            <h2 className="mb-3">{t("Ekip", "Team")}</h2>
            <ul className="space-y-3">
              <li className="flex items-center gap-3"><Avatar person={s.owner} /><div><PersonLink person={s.owner} /><p className="meta">{t("Kurucu", "Founder")}</p></div></li>
              {s.startup_members.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3">
                  <Avatar person={m.person} />
                  <div className="min-w-0 flex-1">
                    <PersonLink person={m.person} />
                    <p className="meta">{m.role_title}{m.hidden && ` (${t("listede gizli", "hidden from the list")})`}</p>
                    {isOwner && <ActionButton className="btn-text" action={removeMember.bind(null, s.id, m.user_id)} confirm={{ title: t(`${m.person?.full_name} ekipten çıkarılsın mı?`, `Remove ${m.person?.full_name} from the team?`), body: t("Çalışma alanına erişimi hemen kapanır.", "Their access to the workspace ends at once."), yes: t("Ekipten çıkar", "Remove") }}>{t("Ekipten çıkar", "Remove")}</ActionButton>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          {!isOwner && <ReportButton type="startup" id={s.id} signedIn={!!viewer} />}
        </aside>
      </div>
      </div>
    </>
  );
}
