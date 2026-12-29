import Link from "@/components/link";
import { daysUntil, fmtDate, fmtDateTime, fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { ArrowUpRight, Laptop, MapPin, Users } from "lucide-react";
import { FIELD_ART, opportunityArt, wallOf } from "@/lib/art";
import { FIELDS, OPPORTUNITY_KINDS, ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import { Cover } from "./art/art";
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
const kindOf = (k: string) => k as keyof typeof OPPORTUNITY_KINDS;

/** Days left, large, on the picture itself. */
export async function DaysLeft({ deadline, rolling, big }: { deadline: string | null; rolling: boolean; big?: boolean }) {
  const { t } = await getT();
  const days = deadline ? daysUntil(deadline) : null;
  const size = big ? "text-[clamp(4rem,9vw,7rem)]" : "text-[3.4rem]";
  if (rolling || days === null || days < 0)
    return <p className="display text-[1.35rem] leading-tight text-white">{rolling ? t("Sürekli açık", "Always open") : days === null ? t("Tarih bekleniyor", "Date to come") : t("Süresi geçti", "Closed")}</p>;
  return (
    <p className="flex items-end gap-2 text-white">
      <span className={`display leading-[0.8] ${size}`}>{days}</span>
      <span className="pb-0.5 leading-[1.1] font-semibold">{days === 0 ? t("bugün son gün", "closes today") : <>{t("gün", days === 1 ? "day" : "days")}<br />{t("kaldı", "left")}</>}</span>
    </p>
  );
}

const SHADE = <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(200deg,transparent_45%,rgb(5_8_40/0.62))]" />;

export async function OpportunityCard({ o, wide, eager }: { o: OpportunityItem; wide?: boolean; eager?: boolean }) {
  const { lang, t } = await getT();
  const about = (lang === "en" && o.summary_en) || o.summary;
  const art = opportunityArt(o.kind, o.slug);
  return (
    <li className={`group relative ${wide ? "grid items-center gap-x-10 gap-y-4 sm:col-span-full lg:grid-cols-[1.35fr_1fr]" : ""}`}>
      <Cover art={art} seed={o.slug} name={o.slug} eager={eager} className={`rounded-2xl ${wide ? "aspect-[16/9] lg:aspect-[2/1]" : "aspect-[16/10]"}`}>
        {SHADE}
        <p className="absolute top-4 left-4 rounded-full bg-white px-3 py-1 text-[0.8rem] font-semibold text-ink">{pick(OPPORTUNITY_KINDS[kindOf(o.kind)], lang)}</p>
        <div className="absolute bottom-4 left-5"><DaysLeft deadline={o.deadline} rolling={o.rolling} big={wide} /></div>
      </Cover>
      <div className={wide ? "" : "mt-4"}>
        <p className="meta">{o.organization}{o.city && `, ${o.city}`}</p>
        <h3 className={wide ? "mt-1 text-[clamp(1.4rem,2.6vw,2rem)] leading-[1.1] [font-stretch:118%]" : "mt-0.5 text-[1.16rem]"}>
          <Link href={`/firsatlar/${o.slug}/`} className="transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-accent">{o.name}</Link>
        </h3>
        {about && <p className={`mt-1.5 text-ink-2 ${wide ? "text-[1.02rem]" : "line-clamp-2"}`}>{about}</p>}
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.88rem] font-medium">
          {o.rolling ? t("Sürekli açık", "Always open") : <>{t("Son tarih:", "Deadline:")} {o.deadline && fmtDate(o.deadline, lang)}</>}
          {o.checked_on ? !o.rolling && !o.deadline && <Unverified /> : <span className="tag tag-warn">{o.deadline || o.rolling ? t("Bilgiler doğrulanmalı", "Details to be verified") : t("Doğrulanmalı", "To be verified")}</span>}
        </p>
      </div>
    </li>
  );
}

export async function OpportunityRow({ o, order }: { o: OpportunityItem; order?: number }) {
  const { lang, t } = await getT();
  return (
    <li className="group relative grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[7rem_1fr_15rem] sm:gap-x-6">
      <Cover art={opportunityArt(o.kind, o.slug)} seed={o.slug} className="aspect-[4/3] rounded-xl" iconClass="inset-0 m-auto h-full" />
      <div className="min-w-0">
        <Link href={`/firsatlar/${o.slug}/`} className="title-link text-[1.06rem] after:absolute after:inset-0">{o.name}</Link>
        <p className="meta">{o.organization}{o.city && `, ${o.city}`}</p>
        <p className="mt-1.5 flex flex-wrap gap-1.5">
          <span className="tag">{pick(OPPORTUNITY_KINDS[kindOf(o.kind)], lang)}</span>
          {!o.checked_on && <span className="tag tag-warn">{t("Bilgiler doğrulanmalı", "Details to be verified")}</span>}
        </p>
      </div>
      <div className="max-sm:col-span-2"><Deadline deadline={o.deadline} rolling={o.rolling} checked={o.checked_on} order={order} /></div>
    </li>
  );
}

export type StartupItem = { slug: string; name: string; tagline: string; field: string; stage: string; city: string | null; logo_path: string | null; cover_path?: string | null; roles?: { slug: string; title: string; is_open: boolean }[] };
const fieldOf = (f: string) => f as keyof typeof FIELDS;

async function Seeking({ roles, className = "" }: { roles: StartupItem["roles"]; className?: string }) {
  const { t } = await getT();
  const open = (roles ?? []).filter((r) => r.is_open);
  if (!open.length) return null;
  return (
    <p className={`relative z-10 text-[0.9rem] ${className}`}>
      <span className="text-ink-3">{t("Arıyor:", "Looking for:")}</span>{" "}
      {open.slice(0, 3).map((r, i) => <span key={r.slug}>{i > 0 && ", "}<Link className="link" href={`/ekip/${r.slug}/`}>{r.title}</Link></span>)}
      {open.length > 3 && t(` ve ${open.length - 3} rol daha`, ` and ${open.length - 3} more`)}
    </p>
  );
}

export async function StartupCard({ s, eager }: { s: StartupItem; eager?: boolean }) {
  const { lang } = await getT();
  return (
    <li className="group relative">
      <Cover art={FIELD_ART[fieldOf(s.field)]} seed={s.slug} image={s.cover_path} name={s.slug} eager={eager} className="aspect-[16/10] rounded-2xl" />
      <StartupLogo name={s.name} path={s.logo_path} size={64} className="relative z-10 -mt-9 ml-5 border-4! border-white! bg-white" />
      <h3 className="mt-2.5 text-[1.22rem] [font-stretch:114%]"><Link href={`/startuplar/${s.slug}/`} className="transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-accent">{s.name}</Link></h3>
      <p className="mt-0.5 line-clamp-2 text-ink-2">{s.tagline}</p>
      <p className="mt-2.5 flex flex-wrap gap-1.5">
        <span className="tag tag-accent">{pick(FIELDS[fieldOf(s.field)], lang)}</span>
        <span className="tag">{pick(STAGES[s.stage as keyof typeof STAGES], lang)}</span>
        {s.city && <span className="tag">{s.city}</span>}
      </p>
      <Seeking roles={s.roles} className="mt-2.5" />
    </li>
  );
}

export async function StartupRow({ s }: { s: StartupItem }) {
  const { lang } = await getT();
  return (
    <li className="group relative flex gap-4 py-5">
      <StartupLogo name={s.name} path={s.logo_path} />
      <div className="min-w-0 flex-1">
        <Link href={`/startuplar/${s.slug}/`} className="title-link text-[1.08rem] after:absolute after:inset-0">{s.name}</Link>
        <p className="text-ink-2">{s.tagline}</p>
        <p className="mt-2 flex flex-wrap gap-1.5">
          <span className="tag">{pick(FIELDS[fieldOf(s.field)], lang)}</span>
          <span className="tag">{pick(STAGES[s.stage as keyof typeof STAGES], lang)}</span>
          {s.city && <span className="tag">{s.city}</span>}
        </p>
        <Seeking roles={s.roles} className="mt-2" />
      </div>
    </li>
  );
}

export type RoleItem = { slug: string; title: string; kind: string; skills: string[]; work_mode: string; is_open: boolean; startups: { name: string; slug: string; city: string | null; logo_path: string | null; tagline: string } | null };
export async function RoleCard({ r }: { r: RoleItem }) {
  const { lang } = await getT();
  const s = r.startups;
  if (!s) return null;
  return (
    <li className="group relative flex flex-col rounded-2xl border border-line p-6 transition-[border-color,box-shadow] duration-300 hover:border-accent hover:shadow-[0_18px_40px_-24px_rgb(22_40_164/0.55)]">
      <div className="flex items-center gap-3">
        <StartupLogo name={s.name} path={s.logo_path} size={44} />
        <p className="min-w-0 flex-1 truncate font-semibold"><Link className="relative z-10 hover:underline" href={`/startuplar/${s.slug}/`}>{s.name}</Link></p>
        <ArrowUpRight size={22} aria-hidden="true" className="text-ink-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
      </div>
      <h3 className="mt-5 text-[1.45rem] leading-[1.12] font-[680] [font-stretch:120%]"><Link href={`/ekip/${r.slug}/`} className="after:absolute after:inset-0 after:rounded-2xl">{r.title}</Link></h3>
      <p className="mt-1.5 line-clamp-2 text-ink-2">{s.tagline}</p>
      {r.skills.length > 0 && <p className="mt-4 flex flex-wrap gap-1.5">{r.skills.slice(0, 6).map((k) => <span key={k} className="tag">{k}</span>)}</p>}
      <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-5 text-[0.88rem] font-medium text-ink-2">
        <span className="inline-flex items-center gap-1.5"><Users size={15} aria-hidden="true" />{pick(ROLE_KINDS[r.kind as keyof typeof ROLE_KINDS], lang)}</span>
        <span className="inline-flex items-center gap-1.5"><Laptop size={15} aria-hidden="true" />{pick(WORK_MODES[r.work_mode as keyof typeof WORK_MODES], lang)}</span>
        {s.city && <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{s.city}</span>}
      </p>
    </li>
  );
}

export type EventItem = { slug: string; name: string; starts_at: string; online: boolean; place: string | null; attendee_count: number };
export async function EventCard({ e }: { e: EventItem }) {
  const { lang, t } = await getT();
  const at = new Date(e.starts_at), part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { timeZone: "Europe/Istanbul", ...o }).format(at);
  return (
    <li className="group relative">
      <Cover art={{ wall: wallOf(e.slug), icon: "calendar-days" }} seed={e.slug} name={e.slug} className="aspect-[16/10] rounded-2xl" iconClass="right-[1%] bottom-[2%] h-[98%]">
        {SHADE}
        <p className="absolute bottom-4 left-5 flex items-end gap-2 text-white">
          <span className="display text-[3.4rem] leading-[0.8]">{part({ day: "numeric" })}</span>
          <span className="pb-0.5 leading-[1.1] font-semibold">{part({ month: "long" })}<br />{part({ weekday: "long" })}</span>
        </p>
      </Cover>
      <h3 className="mt-4 text-[1.2rem]"><Link href={`/etkinlikler/${e.slug}/`} className="transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-accent">{e.name}</Link></h3>
      <p className="mt-0.5 text-ink-2">{fmtDateTime(e.starts_at, lang)}, {[e.online && t("çevrim içi", "online"), e.place].filter(Boolean).join(" / ")}</p>
      <p className="meta mt-1">{t(`${fmtNumber(e.attendee_count, lang)} katılımcı`, `${fmtNumber(e.attendee_count, lang)} attending`)}</p>
    </li>
  );
}
