import { CalendarDownload } from "@/components/calendar-download";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Bookmark, ExternalLink } from "lucide-react";
import { reportOpportunity, toggleSaved } from "@/app/actions/content";
import { ActionButton, ActionForm, Reveal } from "@/components/form";
import { Band } from "@/components/art/art";
import { DaysLeft, Deadline, StartupRow, Unverified } from "@/components/rows";
import { opportunityArt, SHARE_IMAGE } from "@/lib/art";
import { daysUntil, fmtDate, host } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { OPPORTUNITY_KINDS, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { getViewer, signInPath } from "@/lib/viewer";

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (await (await db()).from("opportunities").select("id, slug, name, organization, kind, summary, conditions, support, key_dates, summary_en, conditions_en, support_en, key_dates_en, deadline, rolling, stages, city, url, checked_on, published").eq("slug", slug).maybeSingle()).data);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = await load((await params).slug);
  if (!o) return {};
  const { t } = await getT();
  const description = `${o.summary ?? o.organization}${o.checked_on ? "" : t(" (Bilgiler doğrulanmalı)", " (Details to be verified)")}`;
  return { title: o.name, description, openGraph: { title: o.name, description, images: [SHARE_IMAGE] } };
}

export default async function Page({ params }: Props) {
  const o = await load((await params).slug);
  if (!o) notFound();
  const [{ t, lang }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const [saved, startups] = await Promise.all([
    viewer ? s.from("saved_opportunities").select("opportunity_id").eq("opportunity_id", o.id).maybeSingle().then((r) => !!r.data) : false,
    s.from("startups").select("id, slug, name, tagline, field, stage, city, logo_path, roles!inner(slug, title, is_open)").eq("opportunity_id", o.id).eq("roles.is_open", true).order("created_at", { ascending: false }).limit(20).then((r) => r.data ?? []),
  ]);
  const path = `/firsatlar/${o.slug}/`;
  const unknown = <Unverified />;
  // Until an admin confirms the official page, what we did find is marked as well.
  const mark = !o.checked_on && <> <Unverified /></>;
  const en = lang === "en";
  const sections: [string, string | null][] = [
    [t("Başvuru koşulları", "Who can apply"), (en && o.conditions_en) || o.conditions],
    [t("Sağlanan destek", "What you get"), (en && o.support_en) || o.support],
    [t("Önemli tarihler", "Key dates"), (en && o.key_dates_en) || o.key_dates],
  ];
  const closed = !!o.deadline && daysUntil(o.deadline) < 0;

  return (
    <>
      <Band art={opportunityArt(o.kind, o.slug)} name={o.slug} seed={o.slug} title={o.name} above={<p className="mb-3 font-semibold">{o.organization}</p>}
        about={((en && o.summary_en) || o.summary) && <p>{(en && o.summary_en) || o.summary}{mark}</p>}
        action={<DaysLeft deadline={o.deadline} rolling={o.rolling} />} />
      <div className="wrap grid gap-x-16 gap-y-10 pt-12 lg:grid-cols-[1fr_21rem]">
      <article>
        {!o.published && <p className="notice mb-6 bg-warn-wash text-warn">{t("Bu fırsat yayında değil. Yalnızca yöneticiler görür.", "This opportunity is unpublished. Only admins see it.")}</p>}
        {sections.map(([title, body]) => (
          <section key={title} className="mb-10"><h2>{title}{body && mark}</h2><div className="prose-text mt-2">{body ?? unknown}</div></section>
        ))}
        {startups.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-3">{t("Bu fırsatı hedefleyen ve ekip arayanlar", "Startups aiming for this and looking for people")}</h2>
            <ul className="rows">{startups.map((x) => <StartupRow key={x.id} s={x} />)}</ul>
          </section>
        )}
      </article>
      <aside className="self-start lg:sticky lg:top-24 lg:rounded-2xl lg:border lg:border-line lg:p-6">
        <Deadline deadline={o.deadline} rolling={o.rolling} checked={o.checked_on} big />
        <a href={o.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full">{closed ? t("Resmî sayfaya git", "Go to the official page") : t("Resmî sayfada başvur", "Apply on the official page")}<ExternalLink size={16} aria-hidden="true" /></a>
        <p className="hint text-center">{host(o.url)}</p>
        <div className="mt-3">
          {viewer ? (
            <ActionButton action={toggleSaved.bind(null, o.id, !saved)} pressed={saved} className={`btn w-full ${saved ? "btn-on" : ""}`}><Bookmark size={16} fill={saved ? "currentColor" : "none"} aria-hidden="true" />{saved ? t("Kaydedildi", "Saved") : t("Kaydet", "Save")}</ActionButton>
          ) : <Link href={signInPath(path)} className="btn w-full"><Bookmark size={16} aria-hidden="true" />{t("Kaydet", "Save")}</Link>}
        </div>
        {!closed && o.deadline && !o.rolling && (
          <div className="mt-3 [&>button]:w-full">
            <CalendarDownload entry={{ id: "deadline-" + o.id, title: t("Son başvuru", "Deadline") + " · " + o.name, day: o.deadline, path }} />
          </div>
        )}
        <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[0.93rem] [&_dt]:text-ink-3">
          <div><dt>{t("Tür", "Type")}</dt><dd>{pick(OPPORTUNITY_KINDS[o.kind as keyof typeof OPPORTUNITY_KINDS], lang)}</dd></div>
          <div><dt>{t("Uygun aşama", "Suitable stage")}</dt><dd>{o.stages.length ? o.stages.map((x) => pick(STAGES[x as keyof typeof STAGES], lang)).join(", ") : unknown}{o.stages.length > 0 && mark}</dd></div>
          <div><dt>{t("Şehir", "City")}</dt><dd>{o.city ?? unknown}{o.city && mark}</dd></div>
          <div><dt>{t("Son kontrol", "Last checked")}</dt><dd>{o.checked_on ? fmtDate(o.checked_on, lang) : unknown}</dd></div>
        </dl>
        <div className="mt-5">
          {viewer ? (
            <Reveal label={t("Bilgi yanlış", "Something is wrong")}>
              <ActionForm action={reportOpportunity.bind(null, o.id)} reset>
                <label className="label" htmlFor="body">{t("Hangi bilgi yanlış?", "What is wrong?")}</label>
                <textarea id="body" name="body" className="field" required maxLength={700} />
                <button className="btn btn-sm mt-2">{t("Bildir", "Send")}</button>
              </ActionForm>
            </Reveal>
          ) : <Link className="btn-text" href={signInPath(path)}>{t("Bilgi yanlış", "Something is wrong")}</Link>}
        </div>
      </aside>
      </div>
    </>
  );
}
