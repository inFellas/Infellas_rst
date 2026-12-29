import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { apply } from "@/app/actions/content";
import { StatusTag } from "@/components/application-row";
import { Check } from "@/components/fields";
import { Band } from "@/components/art/art";
import { ActionForm } from "@/components/form";
import { StartupLogo } from "@/components/ui";
import { FIELD_ART, SHARE_IMAGE } from "@/lib/art";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer, signInPath } from "@/lib/viewer";

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (await (await db()).from("roles")
  .select("id, slug, title, kind, skills, work_mode, description, is_open, startups(id, slug, name, tagline, field, stage, city, logo_path, owner_id, opportunity:opportunities(slug, name))").eq("slug", slug).maybeSingle()).data);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).slug);
  if (!r?.startups) return {};
  const title = `${r.title}, ${r.startups.name}`, description = r.description.slice(0, 160);
  return { title, description, openGraph: { title, description, images: [SHARE_IMAGE] } };
}

export default async function Page({ params }: Props) {
  const r = await load((await params).slug);
  const s = r?.startups;
  if (!r || !s) notFound();
  const [{ t, lang }, viewer, supabase] = await Promise.all([getT(), getViewer(), db()]);
  const [mine, member] = viewer ? await Promise.all([
    supabase.from("applications").select("id, status").eq("role_id", r.id).eq("applicant_id", viewer.id).is("ended_at", null).maybeSingle().then((x) => x.data),
    supabase.from("startup_members").select("user_id").eq("startup_id", s.id).eq("user_id", viewer.id).maybeSingle().then((x) => !!x.data),
  ]) : [null, false];
  const path = `/ekip/${r.slug}/`;
  return (
    <>
      <Band art={FIELD_ART[s.field as keyof typeof FIELD_ART]} seed={r.slug} title={r.title}
        above={<Link href={`/startuplar/${s.slug}/`} className="mb-4 inline-flex items-center gap-3 font-semibold hover:underline"><StartupLogo name={s.name} path={s.logo_path} size={44} className="border-white/40!" />{s.name}</Link>}
        about={<p className="flex flex-wrap gap-1.5 [&_.tag]:bg-white [&_.tag]:px-3 [&_.tag]:py-1 [&_.tag]:text-ink">
          <span className="tag">{pick(ROLE_KINDS[r.kind as keyof typeof ROLE_KINDS], lang)}</span>
          <span className="tag">{pick(WORK_MODES[r.work_mode as keyof typeof WORK_MODES], lang)}</span>
          {s.city && <span className="tag">{s.city}</span>}
          <span className="tag">{pick(STAGES[s.stage as keyof typeof STAGES], lang)}</span>
        </p>} />
      <div className="wrap grid gap-x-16 gap-y-10 pt-12 lg:grid-cols-[1fr_24rem]">
      <article>
        <p className="prose-text text-[1.04rem]">{r.description}</p>
        {r.skills.length > 0 && <><h2 className="mt-8">{t("Aranan beceriler", "Skills")}</h2><p className="mt-2 flex flex-wrap gap-1.5">{r.skills.map((k) => <span key={k} className="tag">{k}</span>)}</p></>}
        <h2 className="mt-8">{t("Startup hakkında", "About the startup")}</h2>
        <p className="mt-1.5">{s.tagline} <Link className="link" href={`/startuplar/${s.slug}/`}>{t("Startup sayfası", "Startup page")}</Link></p>
        {s.opportunity && <p className="mt-2 text-ink-2">{t("Hedeflediği fırsat:", "Target opportunity:")} <Link className="link" href={`/firsatlar/${s.opportunity.slug}/`}>{s.opportunity.name}</Link></p>}
      </article>
      <aside>
        <div className="panel">
          {mine ? (
            <><h2>{t("Bu role başvurdun", "You applied for this role")}</h2><p className="my-3"><StatusTag status={mine.status} /></p><Link className="btn" href={`/ekip/basvuru/${mine.id}/`}>{t("Başvurunu aç", "Open your application")}</Link></>
          ) : !r.is_open ? (
            <><h2>{t("Bu rol kapandı", "This role is closed")}</h2><p className="mt-1.5 text-ink-2">{t("Yeni başvuru almıyor.", "It takes no new applications.")} <Link className="link" href="/ekip/">{t("Açık rollere bak", "See open roles")}</Link></p></>
          ) : viewer?.id === s.owner_id ? (
            <><h2>{t("Bu rol senin", "This is your role")}</h2><p className="mt-3 flex flex-wrap gap-2"><Link className="btn" href={`/startuplar/${s.slug}/#roller`}>{t("Rolü yönet", "Manage role")}</Link><Link className="btn" href="/ekip/gelen-basvurular/">{t("Gelen başvurular", "Applications")}</Link></p></>
          ) : member ? (
            <><h2>{t("Bu ekiptesin", "You are on this team")}</h2><Link className="btn mt-3" href={`/calisma-alani/${s.slug}/`}>{t("Çalışma alanını aç", "Open the workspace")}</Link></>
          ) : viewer?.isBlocked ? <p>{t("Hesabın engelli olduğu için başvuramazsın.", "Your account is blocked, so you cannot apply.")}</p>
          : viewer ? (
            <ActionForm action={apply.bind(null, r.id)} className="space-y-4">
              <h2>{t("Başvur", "Apply")}</h2>
              <div>
                <label className="label" htmlFor="message">{t("Ekibe nasıl katkı sağlarsın?", "How would you contribute to the team?")}</label>
                <textarea id="message" name="message" className="field" rows={7} required maxLength={700} />
                <p className="hint">{t("Kurucu bu metni ve profilini görür.", "The founder sees this text and your profile.")}</p>
              </div>
              <Check name="share_links" label={t("GitHub ve LinkedIn bağlantılarımı kurucuya göster", "Show my GitHub and LinkedIn links to the founder")} hint={t("İşaretlemezsen yalnızca kabul edilirsen görünür.", "Otherwise they are visible only if you are accepted.")} />
              <button className="btn btn-primary w-full">{t("Başvuruyu gönder", "Send application")}</button>
            </ActionForm>
          ) : (
            <><h2>{t("Başvur", "Apply")}</h2><p className="mt-1.5 mb-4 text-ink-2">{t("Başvurmak için hesabına giriş yap.", "Sign in to apply.")}</p><Link className="btn btn-primary w-full" href={signInPath(path)}>{t("Giriş yap ve başvur", "Sign in and apply")}</Link></>
          )}
        </div>
      </aside>
      </div>
    </>
  );
}
