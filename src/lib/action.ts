import "server-only";
import { getT } from "./i18n";
import type { Result } from "./result";

/** Reads a text field: trimmed, with single line breaks, or null when empty. */
export const text = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() ? v.replace(/\r\n/g, "\n").trim() : null;
};
export const req = (fd: FormData, k: string) => text(fd, k) ?? "";
export const list = (fd: FormData, k: string) => {
  const seen = new Map<string, string>();
  for (const x of req(fd, k).split(/[,\n]/).map((s) => s.trim()).filter(Boolean)) seen.set(x.toLocaleLowerCase("tr"), x);
  return [...seen.values()];
};
export const uuid = (v: unknown) =>
  typeof v === "string" && /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v) ? v : null;

type DbError = { message: string; code?: string } | null;

/** Turns a database refusal into a sentence that says what to do next. */
export async function fail(error: DbError | "missing" | "link" | "signin"): Promise<Result> {
  const { t } = await getT();
  if (error === "missing") return { error: t("Zorunlu alanları doldur.", "Fill in the required fields.") };
  if (error === "link") return { error: t("Bağlantı http:// veya https:// ile başlamalı.", "Links must start with http:// or https://.") };
  if (error === "signin") return { error: t("Oturumun kapanmış. Yeniden giriş yap.", "You are signed out. Sign in again.") };
  const m = error?.message ?? "";
  if (m.includes("rate_limit")) return { error: t("Bu saat için sınıra ulaştın. Bir süre sonra yeniden dene.", "You reached this hour's limit. Try again later.") };
  if (m.includes("daily_limit")) return { error: t("Bunu bugün çok kez yaptın. Yarın yeniden dene.", "You did this too many times today. Try again tomorrow.") };
  if (m.includes("reserved_name")) return { error: t("Bu ad siteye ayrılmış. Başka bir ad seç.", "This name is reserved for the site. Choose another.") };
  if (m.includes("new_member_links")) return { error: t("Yeni üyeler bir iletiye en fazla 2 bağlantı ekleyebilir.", "New members can add at most 2 links to a post.") };
  if (m.includes("new_member_limit")) return { error: t("Yeni üyeler için günlük ileti sınırına ulaştın. Yarın devam edebilirsin.", "You reached the daily post limit for new members. You can continue tomorrow.") };
  if (m.includes("startup_limit")) return { error: t("En fazla 10 startup ekleyebilirsin. Yenisi için birini sil.", "You can add at most 10 startups. Delete one to add another.") };
  if (m.includes("already_decided")) return { error: t("Bu başvuru zaten sonuçlanmış.", "This application was already decided.") };
  if (error?.code === "23505") return { error: t("Bu kayıt zaten var.", "This already exists.") };
  if (error?.code === "23514" || error?.code === "22001") return { error: t("Alanlardan biri geçersiz ya da çok uzun. Kontrol edip yeniden dene.", "A field is invalid or too long. Check it and try again.") };
  if (error?.code === "42501" || error?.code === "PGRST116") return { error: t("Bunu yapma yetkin yok. Hesabın engellenmiş veya kayıt değişmiş olabilir.", "You are not allowed to do this. Your account may be blocked or the item may have changed.") };
  console.error("db error", error?.code, m);
  return { error: t("Kaydedilemedi. Yazdıkların duruyor, birazdan yeniden dene.", "Could not save. Your text is still here; try again shortly.") };
}

/** Update and delete return no error when nothing matched, so ask for the row back and check it. */
export async function done(r: { error: DbError; data: unknown }, extra: Result = {}): Promise<Result> {
  if (r.error) return fail(r.error);
  if (r.data === null || (Array.isArray(r.data) && r.data.length === 0)) return fail({ message: "", code: "42501" });
  return { ok: true, ...extra };
}
