"use server";
import { cookies } from "next/headers";
import { done, fail, list, req, text } from "@/lib/action";
import { getT } from "@/lib/i18n";
import { removeImages, tidyImages } from "@/lib/images";
import { NOTIFICATION_KINDS } from "@/lib/options";
import type { Result } from "@/lib/result";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export async function setLang(lang: "tr" | "en"): Promise<Result> {
  if (lang !== "tr" && lang !== "en") return {};
  (await cookies()).set("lang", lang, { maxAge: 31536000, path: "/", sameSite: "lax" });
  const viewer = await getViewer();
  if (viewer) await (await db()).from("user_settings").update({ lang }).eq("user_id", viewer.id);
  return { ok: true };
}

export async function openNote(id: string): Promise<Result> {
  await (await db()).from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  return { ok: true };
}

export async function readAll(): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  const { error } = await (await db()).from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", viewer.id).is("read_at", null);
  return error ? fail(error) : { ok: true };
}

export async function saveProfile(fd: FormData): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  const { t } = await getT();
  const supabase = await db();
  const username = req(fd, "username").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(username))
    return { error: t("Kullanıcı adı 3-30 karakter olmalı; küçük harf, rakam ve tire kullanabilirsin.", "Usernames are 3-30 characters: lower-case letters, digits and hyphens.") };
  if (!text(fd, "full_name")) return fail("missing");
  const skills = list(fd, "skills");
  if (skills.length > 20 || skills.some((s) => s.length > 40))
    return { error: t("En fazla 20 beceri yazabilirsin; her biri en fazla 40 karakter.", "You can list up to 20 skills of at most 40 characters each.") };
  const hours = text(fd, "weekly_hours");
  const avatar_path = text(fd, "avatar_path");

  const p = await supabase.from("profiles").update({ username, full_name: req(fd, "full_name"), avatar_path }).eq("id", viewer.id).select("id");
  if (p.error?.code === "23505") return { error: t("Bu kullanıcı adı alınmış. Başka bir ad dene.", "This username is taken. Try another.") };
  if (p.error || !p.data.length) return done(p);
  const [d, m, l] = await Promise.all([
    supabase.from("profile_details").update({ title: text(fd, "title"), bio: text(fd, "bio"), city: text(fd, "city"), skills, website: text(fd, "website") }).eq("user_id", viewer.id).select("user_id"),
    supabase.from("profile_member_details").update({ fields: fd.getAll("fields").map(String), experience: text(fd, "experience"), weekly_hours: hours ? Number(hours) : null }).eq("user_id", viewer.id).select("user_id"),
    supabase.from("profile_links").update({ github: text(fd, "github"), linkedin: text(fd, "linkedin") }).eq("user_id", viewer.id).select("user_id"),
  ]);
  if (l.error?.code === "23514")
    return { error: t("GitHub bağlantısı https://github.com/ ile, LinkedIn bağlantısı https://linkedin.com/ ile başlamalı.", "The GitHub link must start with https://github.com/ and the LinkedIn link with https://linkedin.com/.") };
  const bad = [d, m, l].find((r) => r.error);
  if (bad?.error) return fail(bad.error);
  await removeImages(supabase, [viewer.avatar_path !== avatar_path && viewer.avatar_path]);
  tidyImages(supabase);
  return { ok: true, message: t("Profilin kaydedildi.", "Your profile is saved.") };
}

export async function savePreferences(fd: FormData): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  const { t } = await getT();
  const supabase = await db();
  const on = new Set(fd.getAll("notify"));
  const muted = Object.keys(NOTIFICATION_KINDS).filter((k) => !on.has(k));
  const s = await supabase.from("user_settings").update({ muted }).eq("user_id", viewer.id).select("user_id");
  if (s.error) return fail(s.error);
  if (!viewer.isBlocked) {
    const [a, b] = await Promise.all([
      supabase.from("profiles").update({ seeking_team: fd.has("seeking_team") }).eq("id", viewer.id),
      supabase.from("profile_details").update({ members_only: fd.has("members_only") }).eq("user_id", viewer.id),
    ]);
    if (a.error || b.error) return fail(a.error ?? b.error);
  }
  return { ok: true, message: t("Tercihlerin kaydedildi.", "Your preferences are saved.") };
}

export async function removeLogin(method: string): Promise<Result> {
  const { t } = await getT();
  const { data, error } = await (await db()).rpc("remove_login", { p_method: method });
  if (error) return fail(error);
  if (data === "last") return { error: t("Son giriş yöntemini kaldıramazsın. Önce başka bir yöntem ekle.", "You cannot remove your last sign-in method. Add another first.") };
  return data === "ok" ? { ok: true } : fail({ message: "", code: "42501" });
}

export async function deleteAccount(fd: FormData): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  const { t } = await getT();
  if (!fd.has("sure")) return { error: t("Devam etmek için sonucu anladığını işaretle.", "Tick the box to confirm you understand the result.") };
  const supabase = await db();
  const files = (await supabase.storage.from("images").list(viewer.id, { limit: 1000 })).data ?? [];
  const { data, error } = await supabase.rpc("delete_account", { p_password: req(fd, "password") });
  if (error) return fail(error);
  if (data === "wrong") return { error: t("Şifre yanlış.", "Wrong password.") };
  if (data === "rate_limit") return { error: t("Çok fazla deneme yaptın. Bir saat sonra yeniden dene.", "Too many attempts. Try again in an hour.") };
  if (data === "signin") return { error: t("Güvenlik için çıkış yapıp yeniden giriş yap, sonra 10 dakika içinde bu adımı tekrarla.", "For your safety, sign out and in again, then repeat this step within 10 minutes.") };
  // The access token outlives the account for a few minutes, long enough to remove its own files.
  if (files.length) await supabase.storage.from("images").remove(files.map((f) => `${viewer.id}/${f.name}`));
  await forgetSignIn();
  return { ok: true, to: "/?hesap=silindi" };
}

export async function signOut(): Promise<Result> {
  await (await db()).auth.signOut({ scope: "local" });
  await forgetSignIn(); // also when the auth server could not be reached
  return { ok: true };
}

async function forgetSignIn() {
  const store = await cookies();
  for (const c of store.getAll()) if (c.name.startsWith("sb-")) store.delete(c.name);
}
