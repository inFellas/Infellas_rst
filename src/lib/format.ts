import type { Lang } from "./lang";

const TZ = "Europe/Istanbul";
const locale = (l: Lang) => (l === "tr" ? "tr-TR" : "en-GB");

/** Today in Istanbul, as YYYY-MM-DD. */
export const inDays = (n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(Date.now() + n * 864e5);
export const today = () => inDays(0);
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / 864e5);

export const fmtDate = (d: string, lang: Lang, short = false) =>
  new Intl.DateTimeFormat(locale(lang), {
    timeZone: d.length === 10 ? "UTC" : TZ, day: "numeric", month: short ? "short" : "long", year: "numeric",
  }).format(new Date(d));

export const fmtDateTime = (d: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(d));

export const fmtNumber = (n: number, lang: Lang) => new Intl.NumberFormat(locale(lang)).format(n);

export function fmtAgo(d: string, lang: Lang) {
  const min = Math.floor((Date.now() - Date.parse(d)) / 6e4);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (min < 1) return lang === "tr" ? "az önce" : "just now";
  if (min < 60) return rtf.format(-min, "minute");
  if (min < 1440) return rtf.format(-Math.floor(min / 60), "hour");
  if (min < 10080) return rtf.format(-Math.floor(min / 1440), "day");
  return fmtDate(d, lang, true);
}

/** <input type="datetime-local"> values are read and written in Istanbul time (UTC+3 all year). */
export const toLocalInput = (iso: string) => new Date(Date.parse(iso) + 3 * 36e5).toISOString().slice(0, 16);
export const fromLocalInput = (v: string) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? new Date(v.slice(0, 16) + ":00+03:00").toISOString() : null);

export const imageUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/images/${path}`;
export const siteUrl = () => {
  const v = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";
  return (v.startsWith("http") ? v : `https://${v}`).replace(/\/$/, "");
};
/** Only same-site paths are followed after sign-in. */
export const safePath = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "/");
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
