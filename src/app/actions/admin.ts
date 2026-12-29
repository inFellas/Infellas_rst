"use server";
import { done, fail, req, text, uuid } from "@/lib/action";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { imagesIn, removeImages } from "@/lib/images";
import type { Result } from "@/lib/result";
import { db } from "@/lib/supabase/server";
import { deleteEvent, deletePost, deleteStartup } from "./content";
import { deleteReply, deleteTopic } from "./forum";

// The database checks that the caller is an admin on every one of these.

const okOr = async (error: Parameters<typeof fail>[0] | null, extra: Result = {}): Promise<Result> => (error ? fail(error) : { ok: true, ...extra });

export async function saveOpportunity(id: string | null, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const rolling = req(fd, "rolling") === "1";
  const row = {
    name: req(fd, "name"), organization: req(fd, "organization"), kind: req(fd, "kind"), url: req(fd, "url"), city: text(fd, "city"),
    summary: text(fd, "summary"), conditions: text(fd, "conditions"), support: text(fd, "support"), key_dates: text(fd, "key_dates"),
    summary_en: text(fd, "summary_en"), conditions_en: text(fd, "conditions_en"), support_en: text(fd, "support_en"), key_dates_en: text(fd, "key_dates_en"),
    rolling, deadline: rolling ? null : text(fd, "deadline"), stages: fd.getAll("stages").map(String),
    checked_on: text(fd, "checked_on"), published: req(fd, "published") === "1",
  };
  if (!row.name || !row.organization || !row.kind || !row.url) return fail("missing");
  if (!/^https?:\/\//i.test(row.url)) return fail("link");
  const q = (await db()).from("opportunities");
  const r = id ? await q.update(row).eq("id", id).select("id") : await q.insert(row).select("id");
  return done(r, id ? { message: t("Fırsat kaydedildi.", "Opportunity saved.") } : { to: "/yonetim/firsatlar/" });
}

export async function patchOpportunity(id: string, patch: { published?: boolean; checked?: true }): Promise<Result> {
  const row = patch.checked ? { checked_on: today() } : { published: !!patch.published };
  return done(await (await db()).from("opportunities").update(row).eq("id", id).select("id"));
}

export async function closeOpportunityReport(id: string): Promise<Result> {
  return done(await (await db()).from("opportunity_reports").update({ status: "closed" }).eq("id", id).select("id"));
}

export async function resolveReport(id: string, remove: boolean): Promise<Result> {
  const s = await db();
  const files = remove ? await reportedImages(s, id) : [];
  const { error } = await s.rpc("resolve_report", { p_id: id, p_remove: remove });
  if (!error) await removeImages(s, files);
  return okOr(error);
}

/** The pictures that belong to what was reported, read before it is gone. */
async function reportedImages(s: Awaited<ReturnType<typeof db>>, reportId: string) {
  const { data: r } = await s.from("reports").select("target_type, target_id").eq("id", reportId).maybeSingle();
  if (r?.target_type === "startup") {
    const { data } = await s.from("startups").select("logo_path, cover_path").eq("id", r.target_id).maybeSingle();
    return data ? [data.logo_path, data.cover_path] : [];
  }
  if (r?.target_type === "topic") return imagesIn((await s.from("topics").select("body").eq("id", r.target_id)).data);
  if (r?.target_type === "reply") return imagesIn((await s.from("replies").select("body").eq("id", r.target_id)).data);
  return [];
}

export async function adminDelete(type: string, id: string): Promise<Result> {
  const run = {
    startup: () => deleteStartup(id), event: () => deleteEvent(id), topic: () => deleteTopic(id), reply: () => deleteReply(id),
    comment: () => deletePost("comments", id), update: () => deletePost("updates", id),
  }[type];
  if (!run) return fail("missing");
  return { ...(await run()), to: undefined };
}

export async function setBlocked(id: string, blocked: boolean): Promise<Result> {
  const { error } = await (await db()).rpc("set_blocked", { p_user: id, p_blocked: blocked });
  return okOr(error);
}

export async function addModerator(fd: FormData): Promise<Result> {
  const { t } = await getT();
  const s = await db();
  const { data: p } = await s.from("profiles").select("id").eq("username", req(fd, "username").replace(/^@/, "").toLowerCase()).maybeSingle();
  if (!p) return { error: t("Bu kullanıcı adıyla üye bulunamadı.", "No member has this username.") };
  const { error } = await s.rpc("set_moderator", { p_user: p.id, p_forum: uuid(req(fd, "forum_id")) as string, p_on: true });
  return okOr(error, { message: t("Moderatör eklendi.", "Moderator added.") });
}

export async function removeModerator(user: string, forum: string | null): Promise<Result> {
  const { error } = await (await db()).rpc("set_moderator", { p_user: user, p_forum: forum as string, p_on: false });
  return okOr(error);
}
