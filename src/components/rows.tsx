import Link from "next/link";
import { daysUntil, fmtDate, fmtDateTime, fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { FIELDS, OPPORTUNITY_KINDS, ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import { StartupLogo } from "./ui";

/** Shown beside anything about an opportunity that nobody has checked on the official page yet. */
export async function Unverified() {
  const { t } = await getT();
  return <span className="tag tag-warn align-middle">{t("Doğrulanmalı", "To be verified")}</span>;
}

/**
 * The logo's letter "i" laid on its side: the dot is today, the stroke is the time left.
 * The longer the stroke, the more days until the deadline.
 */
export async function Deadline({ deadline, rolling, checked, order = 0, big }: { deadline: string | null; rolling: boolean; checked: string | null; order?: number; big?: boolean }) {
  const { lang, t } = await getT();
  const days = deadline ? daysUntil(deadline) : null;
  const words = rolling ? t("Sürekli açık", "Always open")
    : days === null ? t("Son tarih:", "Deadline:")
    : days < 0 ? t("Süresi geçti", "Closed")
    : days === 0 ? t("Bugün son gün", "Closes today")
    : t(`${days} gün kaldı`, `${days} ${days === 1 ? "day" : "days"} left`);
  const live = days !== null && days >= 0;
  const color = live && days <= 7 ? "text-nar" : "text-accent";
  const width = rolling ? 100 : live ? Math.min(100, 6 + Math.sqrt(days / 180) * 94) : 0;
  return (
    <div>
      {(rolling || live) && (
        <div aria-hidden="true" className={`flex items-center ${big ? "h-3 gap-1.5" : "h-2 gap-1"} ${color}`}>
          <span className={`shrink-0 rounded-full bg-current ${big ? "size-3" : "size-2"}`} />
          <span className="h-full flex-1">
            <span className={`stroke block h-full rounded-full ${rolling ? "bg-[repeating-linear-gradient(90deg,currentColor_0_14px,transparent_14px_20px)]" : "bg-current"}`} style={{ width: `${width}%`, animationDelay: `${order * 60}ms` }} />
          </span>
        </div>
      )}
      <p className={`text-[0.88rem] ${rolling || live ? "mt-1.5" : ""}`}>
        <span className={live && days <= 7 ? "font-semibold text-nar" : "font-medium"}>{words}</span>
        {deadline && <span className="text-ink-3"> {fmtDate(deadline, lang, true)}</span>}
        {(!checked || (!rolling && !deadline)) && <> <Unverified /></>}
      </p>
    </div>
  );
}

export type OpportunityItem = { slug: string; name: string; organization: string; kind: string; city: string | null; summary: string | null; summary_en: string | null; deadline: string | null; rolling: boolean; checked_on: string | null };
export async function OpportunityRow({ o, order }: { o: OpportunityItem; order?: number }) {
  const { lang, t } = await getT();
  const about = (lang === "en" && o.summary_en) || o.summary;
  return (
    <li className="grid gap-x-10 gap-y-3 py-5 sm:grid-cols-[1fr_15rem]">
      <div>
        <Link href={`/firsatlar/${o.slug}/`} className="title-link text-[1.06rem]">{o.name}</Link>
        <p className="meta">{o.organization}{o.city && `, ${o.city}`}</p>
        {about && <p className="mt-1.5 line-clamp-2 max-w-[68ch] text-ink-2">{about}</p>}
        <p className="mt-2 flex flex-wrap gap-1.5">
          <span className="tag">{pick(OPPORTUNITY_KINDS[o.kind as keyof typeof OPPORTUNITY_KINDS], lang)}</span>
          {!o.checked_on && <span className="tag tag-warn">{t("Bilgiler doğrulanmalı", "Details to be verified")}</span>}
        </p>
      </div>
      <div className="sm:pt-2"><Deadline deadline={o.deadline} rolling={o.rolling} checked={o.checked_on} order={order} /></div>
    </li>
  );
}

export type StartupItem = { slug: string; name: string; tagline: string; field: string; stage: string; city: string | null; logo_path: string | null; roles?: { slug: string; title: string; is_open: boolean }[] };
export async function StartupRow({ s }: { s: StartupItem }) {
  const { lang, t } = await getT();
  const open = (s.roles ?? []).filter((r) => r.is_open);
  return (
    <li className="flex gap-4 py-5">
      <StartupLogo name={s.name} path={s.logo_path} />
      <div className="min-w-0 flex-1">
        <Link href={`/startuplar/${s.slug}/`} className="title-link text-[1.06rem]">{s.name}</Link>
        <p className="text-ink-2">{s.tagline}</p>
        <p className="mt-2 flex flex-wrap gap-1.5">
          <span className="tag">{pick(FIELDS[s.field as keyof typeof FIELDS], lang)}</span>
          <span className="tag">{pick(STAGES[s.stage as keyof typeof STAGES], lang)}</span>
          {s.city && <span className="tag">{s.city}</span>}
        </p>
        {open.length > 0 && (
          <p className="mt-2 text-[0.9rem]">
            <span className="text-ink-3">{t("Arıyor:", "Looking for:")}</span>{" "}
            {open.slice(0, 3).map((r, i) => <span key={r.slug}>{i > 0 && ", "}<Link className="link" href={`/ekip/${r.slug}/`}>{r.title}</Link></span>)}
            {open.length > 3 && t(` ve ${open.length - 3} rol daha`, ` and ${open.length - 3} more`)}
          </p>
        )}
      </div>
    </li>
  );
}

export type RoleItem = { slug: string; title: string; kind: string; skills: string[]; work_mode: string; is_open: boolean; startups: { name: string; slug: string; city: string | null; logo_path: string | null; tagline: string } | null };
export async function RoleRow({ r }: { r: RoleItem }) {
  const { lang } = await getT();
  const s = r.startups;
  if (!s) return null;
  return (
    <li className="flex gap-4 py-5">
      <StartupLogo name={s.name} path={s.logo_path} />
      <div className="grid min-w-0 flex-1 gap-x-8 gap-y-1 sm:grid-cols-[1fr_auto]">
        <div>
          <Link href={`/ekip/${r.slug}/`} className="title-link text-[1.06rem]">{r.title}</Link>
          <p className="text-ink-2"><Link className="hover:underline" href={`/startuplar/${s.slug}/`}>{s.name}</Link>: {s.tagline}</p>
          {r.skills.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{r.skills.slice(0, 6).map((k) => <span key={k} className="tag">{k}</span>)}</p>}
        </div>
        <p className="meta sm:text-right">
          <span className="font-medium text-ink-2">{pick(ROLE_KINDS[r.kind as keyof typeof ROLE_KINDS], lang)}</span>
          <br className="hidden sm:block" /> {pick(WORK_MODES[r.work_mode as keyof typeof WORK_MODES], lang)}{s.city && `, ${s.city}`}
        </p>
      </div>
    </li>
  );
}

export type EventItem = { slug: string; name: string; starts_at: string; online: boolean; place: string | null; attendee_count: number };
export async function EventRow({ e }: { e: EventItem }) {
  const { lang, t } = await getT();
  return (
    <li className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[1fr_auto]">
      <div>
        <Link href={`/etkinlikler/${e.slug}/`} className="title-link text-[1.06rem]">{e.name}</Link>
        <p className="text-ink-2">{fmtDateTime(e.starts_at, lang)}, {[e.online && t("çevrim içi", "online"), e.place].filter(Boolean).join(" / ")}</p>
      </div>
      <p className="meta sm:text-right">{t(`${fmtNumber(e.attendee_count, lang)} katılımcı`, `${fmtNumber(e.attendee_count, lang)} attending`)}</p>
    </li>
  );
}
