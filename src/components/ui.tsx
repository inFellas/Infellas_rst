import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmtAgo, fmtDateTime, imageUrl } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick, type Label, type Lang } from "@/lib/lang";

export type Person = { username: string; full_name: string; avatar_path: string | null } | null;

export function Avatar({ person, size = 36 }: { person: Person; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (person?.avatar_path)
    return <img src={imageUrl(person.avatar_path)} alt="" style={style} loading="lazy" className="shrink-0 rounded-full object-cover" />;
  const initials = person ? person.full_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr") : "";
  return (
    <span aria-hidden="true" style={style} className="inline-flex shrink-0 items-center justify-center rounded-full bg-wash font-semibold text-ink-2">
      {initials}
    </span>
  );
}

export async function PersonLink({ person, className = "title-link" }: { person: Person; className?: string }) {
  const { t } = await getT();
  if (!person) return <span className="text-ink-3">{t("Silinmiş üye", "Deleted member")}</span>;
  return <Link href={`/uye/${person.username}/`} className={className}>{person.full_name}</Link>;
}

export function StartupLogo({ name, path, size = 48 }: { name: string; path: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (path) return <img src={imageUrl(path)} alt="" loading="lazy" style={style} className="shrink-0 rounded-lg border border-line object-cover" />;
  return (
    <span aria-hidden="true" style={style} className="inline-flex shrink-0 items-center justify-center rounded-lg border border-line bg-wash font-semibold text-ink-2">
      {name.trim()[0]?.toLocaleUpperCase("tr")}
    </span>
  );
}

export async function Ago({ at, edited }: { at: string; edited?: string | null }) {
  const { lang, t } = await getT();
  return (
    <span className="meta">
      <time dateTime={at} title={fmtDateTime(at, lang)}>{fmtAgo(at, lang)}</time>
      {edited && <span title={fmtDateTime(edited, lang)}> ({t("düzenlendi", "edited")})</span>}
    </span>
  );
}

export function PageHead({ title, about, action }: { title: string; about?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1>{title}</h1>
        {about && <p className="mt-1.5 max-w-[62ch] text-ink-2">{about}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-wash px-6 py-10">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1.5 max-w-[60ch] text-ink-2">{children}</div>}
    </div>
  );
}

export async function LoadError() {
  const { t } = await getT();
  return (
    <div role="alert" className="notice bg-nar-wash text-nar">
      {t("Bu liste yüklenemedi. Sayfayı yenileyip yeniden dene.", "This list could not be loaded. Refresh the page and try again.")}
    </div>
  );
}

export function Options({ from, lang }: { from: Record<string, Label>; lang: Lang }) {
  return Object.entries(from).map(([value, label]) => <option key={value} value={value}>{pick(label, lang)}</option>);
}

export type Query = Record<string, string | string[] | undefined>;
export const one = (q: Query, k: string) => (typeof q[k] === "string" ? (q[k] as string).slice(0, 200) : "");
export const pageOf = (q: Query) => Math.min(Math.max(1, parseInt(one(q, "sayfa")) || 1), 10000);

export async function Pager({ query, total, size }: { query: Query; total: number; size: number }) {
  const { t } = await getT();
  const page = pageOf(query);
  const last = Math.ceil(total / size);
  if (last <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (typeof v === "string" && k !== "sayfa") q.set(k, v);
    if (p > 1) q.set("sayfa", String(p));
    return `?${q}`;
  };
  const shown = [...new Set([1, page - 1, page, page + 1, last])].filter((p) => p >= 1 && p <= last);
  return (
    <nav aria-label={t("Sayfalar", "Pages")} className="mt-6 flex items-center gap-1">
      {page > 1 && <Link className="icon-btn" href={href(page - 1)} aria-label={t("Önceki sayfa", "Previous page")}><ChevronLeft size={18} /></Link>}
      {shown.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - shown[i - 1] > 1 && <span className="px-1 text-ink-3" aria-hidden="true">…</span>}
          <Link href={href(p)} aria-current={p === page ? "page" : undefined}
            className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full px-2 font-medium ${p === page ? "bg-ink text-white" : "hover:bg-wash"}`}>{p}</Link>
        </span>
      ))}
      {page < last && <Link className="icon-btn" href={href(page + 1)} aria-label={t("Sonraki sayfa", "Next page")}><ChevronRight size={18} /></Link>}
    </nav>
  );
}
