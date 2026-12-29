import { CalendarDownload } from "@/components/calendar-download";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteEvent, toggleAttend } from "@/app/actions/content";
import { Band } from "@/components/art/art";
import { ActionButton } from "@/components/form";
import { ReportButton } from "@/components/report";
import { PersonLink } from "@/components/ui";
import { SHARE_IMAGE, wallOf } from "@/lib/art";
import { fmtDateTime, fmtNumber, host, today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { getViewer, signInPath } from "@/lib/viewer";

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (await (await db()).from("events").select("id, slug, owner_id, name, description, starts_at, online, place, url, attendee_count, owner:profiles!events_owner_id_fkey(username, full_name, avatar_path)").eq("slug", slug).maybeSingle()).data);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await load((await params).slug);
  return e ? { title: e.name, description: e.description.slice(0, 160), openGraph: { title: e.name, description: e.description.slice(0, 160), images: [SHARE_IMAGE] } } : {};
}

export default async function Page({ params }: Props) {
  const e = await load((await params).slug);
  if (!e) notFound();
  const [{ t, lang }, viewer, s] = await Promise.all([getT(), getViewer(), db()]);
  const going = viewer ? !!(await s.from("event_attendees").select("event_id").eq("event_id", e.id).maybeSingle()).data : false;
  const path = `/etkinlikler/${e.slug}/`;
  const past = Date.parse(e.starts_at) < Date.parse(`${today()}T00:00:00+03:00`);
  const mine = viewer?.id === e.owner_id && !!viewer;
  return (
    <article>
      <Band art={{ wall: wallOf(e.slug), icon: "calendar-days" }} name={e.slug} seed={e.slug} title={e.name}
        about={<><p className="text-[1.15rem] font-semibold text-white">{fmtDateTime(e.starts_at, lang)}</p><p>{[e.online && t("Çevrim içi", "Online"), e.place].filter(Boolean).join(" / ")}</p></>} />
      <div className="wrap pt-10">
      <p className="prose-text text-[1.04rem]">{e.description}</p>
      {e.url && <p className="mt-4"><a className="link" href={e.url} target="_blank" rel="noopener noreferrer nofollow">{host(e.url)}</a></p>}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {past ? <span className="tag">{t("Bu etkinlik geçti", "This event is over")}</span>
          : viewer ? <ActionButton action={toggleAttend.bind(null, e.id, !going)} pressed={going} className={going ? "btn btn-on" : "btn btn-primary"}>{going ? t("Katılıyorsun, vazgeç", "You are going. Cancel") : t("Katıl", "Join")}</ActionButton>
          : <Link className="btn btn-primary" href={signInPath(path)}>{t("Katıl", "Join")}</Link>}
        {!past && <CalendarDownload entry={{ id: "event-" + e.id, title: e.name, instant: e.starts_at, path, location: e.place || (e.online ? t("Çevrim içi", "Online") : undefined) }} />}
        <span className="text-ink-2">{t(`${fmtNumber(e.attendee_count, lang)} kişi katılıyor`, `${fmtNumber(e.attendee_count, lang)} attending`)}</span>
      </div>
      <p className="meta mt-8">{t("Ekleyen:", "Added by")} <PersonLink person={e.owner} className="link" /></p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        {mine && !viewer.isBlocked && <Link className="btn btn-sm" href={`${path}duzenle/`}>{t("Düzenle", "Edit")}</Link>}
        {(mine || viewer?.isAdmin) && <ActionButton action={deleteEvent.bind(null, e.id)} className="btn-text text-nar" confirm={{ title: t("Etkinlik silinsin mi?", "Delete this event?"), body: t("Etkinlik ve katılım kayıtları kalıcı olarak silinir.", "The event and its attendance records are deleted for good."), yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>}
        {!mine && <ReportButton type="event" id={e.id} signedIn={!!viewer} />}
      </div>
      </div>
    </article>
  );
}
