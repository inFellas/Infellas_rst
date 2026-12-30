import type { Lang } from "./lang";

const TZ = "Europe/Istanbul";
const locale = (l: Lang) => (l === "tr" ? "tr-TR" : "en-GB");

// Building one of these takes far longer than using it, and a list page formats a hundred values.
const dates = new Map<string, Intl.DateTimeFormat>();
const numbers = new Map<Lang, Intl.NumberFormat>();
const agos = new Map<Lang, Intl.RelativeTimeFormat>();
function memo<K, V>(from: Map<K, V>, key: K, make: () => V) {
  let made = from.get(key);
  if (!made) from.set(key, (made = make()));
  return made;
}

const DAY = { day: "numeric", month: "long", year: "numeric" } as const;
const FORMATS = {
  day: DAY,
  short: { ...DAY, month: "short" },
  time: { ...DAY, hour: "2-digit", minute: "2-digit" },
  date: { day: "numeric" },
  month: { month: "long" },
  weekday: { weekday: "long" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

/** One date in Istanbul time. A plain YYYY-MM-DD is a calendar day and is never moved. */
export const fmt = (d: string, lang: Lang, as: keyof typeof FORMATS) => {
  const timeZone = d.length === 10 ? "UTC" : TZ;
  return memo(dates, `${lang} ${as} ${timeZone}`, () => new Intl.DateTimeFormat(locale(lang), { timeZone, ...FORMATS[as] })).format(new Date(d));
};
export const fmtDate = (d: string, lang: Lang, short = false) => fmt(d, lang, short ? "short" : "day");
export const fmtDateTime = (d: string, lang: Lang) => fmt(d, lang, "time");
export const fmtNumber = (n: number, lang: Lang) => memo(numbers, lang, () => new Intl.NumberFormat(locale(lang))).format(n);

export function fmtAgo(d: string, lang: Lang) {
  const min = Math.floor((Date.now() - Date.parse(d)) / 6e4);
  if (min < 1) return lang === "tr" ? "az önce" : "just now";
  if (min >= 10080) return fmtDate(d, lang, true);
  const ago = memo(agos, lang, () => new Intl.RelativeTimeFormat(lang, { numeric: "auto" }));
  if (min < 60) return ago.format(-min, "minute");
  if (min < 1440) return ago.format(-Math.floor(min / 60), "hour");
  return ago.format(-Math.floor(min / 1440), "day");
}

// Istanbul keeps UTC+3 all year.
const istanbul = (at: number) => new Date(at + 3 * 36e5).toISOString();

/** The day in Istanbul, as YYYY-MM-DD: of a moment, or `n` days from now. */
export const dayOf = (iso: string) => istanbul(Date.parse(iso)).slice(0, 10);
export const inDays = (n: number) => istanbul(Date.now() + n * 864e5).slice(0, 10);
export const today = () => inDays(0);
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / 864e5);

/** <input type="datetime-local"> values are read and written in Istanbul time. */
export const toLocalInput = (iso: string) => istanbul(Date.parse(iso)).slice(0, 16);
export const fromLocalInput = (v: string) => {
  if (!/^(?!0000)\d{4}-\d\d-\d\dT\d\d:\d\d(:[0-5]\d(\.\d{1,3})?)?$/.test(v)) return null;
  const minute = v.slice(0, 16);
  const at = Date.parse(minute + ":00+03:00");
  return Number.isFinite(at) && istanbul(at).slice(0, 16) === minute ? new Date(at).toISOString() : null;
};

export const imageUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/images/${path}`;
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** An address on this site, or the home page. Parsed the way a browser does, which drops tabs and turns "\" into "/". */
export const safePath = (v: unknown) => {
  if (typeof v !== "string" || !v.startsWith("/")) return "/";
  try {
    const url = new URL(v, "http://site.invalid");
    return url.origin === "http://site.invalid" ? url.pathname.replace(/^\/+/, "/") + url.search + url.hash : "/";
  } catch {
    return "/";
  }
};
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
