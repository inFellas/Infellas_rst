"use server";
import { done, fail, list, req, text, uuid } from "@/lib/action";
import { getT } from "@/lib/i18n";
import { REPLIES_PER_PAGE } from "@/lib/options";
import type { Result } from "@/lib/result";
import { imagesIn, removeImages } from "@/lib/images";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export async function saveTopic(id: string | null, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const row = { title: req(fd, "title"), body: req(fd, "body"), kind: req(fd, "kind"), tags: list(fd, "tags").map((x) => x.replace(/^#/, "").toLocaleLowerCase("tr")).filter(Boolean) };
  if (!row.title || !row.body || !row.kind) return fail("missing");
  if (row.tags.length > 5 || row.tags.some((x) => x.length > 40)) return { error: t("En fazla 5 etiket yaz; her biri en fazla 40 karakter.", "Use up to 5 tags of at most 40 characters each.") };
  const s = await db();
  if (id) {
    const r = await s.from("topics").update(row).eq("id", id).select("slug").maybeSingle();
    return done(r, { to: `/forum/konu/${r.data?.slug}/` });
  }
  const forum_id = uuid(fd.get("forum_id"));
  if (!forum_id) return fail("missing");
  const r = await s.from("topics").insert({ ...row, forum_id }).select("slug").single();
  return done(r, { to: `/forum/konu/${r.data?.slug}/` });
}
export async function deleteTopic(id: string): Promise<Result> {
  const s = await db();
  const r = await s.from("topics").delete().eq("id", id).select("body");
  await removeImages(s, imagesIn(r.data));
  return done(r, { to: "/forum/" });
}
/** Counts a view and marks the topic as read for a member. */
export async function viewTopic(id: string, first: boolean): Promise<void> {
  if (uuid(id)) await (await db()).rpc("view_topic", { p_id: id, p_count: !!first });
}
export async function setSolved(id: string, solved: boolean): Promise<Result> {
  if (!solved) {
    const { error } = await (await db()).rpc("choose_solution", { p_topic: id, p_reply: null as never });
    return error ? fail(error) : { ok: true };
  }
  return done(await (await db()).from("topics").update({ solved }).eq("id", id).select("id"));
}
export async function chooseSolution(topicId: string, replyId: string | null): Promise<Result> {
  const { error } = await (await db()).rpc("choose_solution", { p_topic: topicId, p_reply: replyId as never });
  return error ? fail(error) : { ok: true };
}

export async function addReply(topicId: string, slug: string, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const body = text(fd, "body");
  if (!body) return fail("missing");
  const s = await db();
  const r = await s.from("replies").insert({ topic_id: topicId, body }).select("no").single();
  if (r.error?.code === "42501") return { error: t("Yanıt gönderilemedi. Konu kilitlenmiş veya hesabın engellenmiş olabilir.", "Could not reply. The topic may be locked or your account blocked.") };
  if (r.error) return fail(r.error);
  const { count } = await s.from("replies").select("id", { count: "exact", head: true }).eq("topic_id", topicId).lte("no", r.data.no);
  const page = Math.ceil((count ?? 1) / REPLIES_PER_PAGE);
  return { ok: true, to: `/forum/konu/${slug}/${page > 1 ? `?sayfa=${page}` : ""}#ileti-${r.data.no}` };
}
export async function editReply(id: string, fd: FormData): Promise<Result> {
  const body = text(fd, "body");
  if (!body) return fail("missing");
  return done(await (await db()).from("replies").update({ body }).eq("id", id).select("id"));
}
export async function deleteReply(id: string): Promise<Result> {
  const s = await db();
  const r = await s.from("replies").delete().eq("id", id).select("body");
  await removeImages(s, imagesIn(r.data));
  return done(r);
}

export async function toggleVote(topicId: string, on: boolean): Promise<Result> {
  const s = await db();
  const r = on ? await s.from("topic_votes").insert({ topic_id: topicId }) : await s.from("topic_votes").delete().eq("topic_id", topicId);
  return r.error && r.error.code !== "23505" ? fail(r.error) : { ok: true };
}
export async function toggleTopicFollow(topicId: string, on: boolean): Promise<Result> {
  const s = await db();
  const r = on ? await s.from("topic_follows").insert({ topic_id: topicId }) : await s.from("topic_follows").delete().eq("topic_id", topicId);
  return r.error && r.error.code !== "23505" ? fail(r.error) : { ok: true };
}
export async function react(replyId: string, kind: string | null): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  const s = await db();
  if (!kind) {
    const { error } = await s.from("reply_reactions").delete().eq("reply_id", replyId);
    return error ? fail(error) : { ok: true };
  }
  const changed = await s.from("reply_reactions").update({ kind }).eq("reply_id", replyId).select("reply_id");
  if (changed.error) return fail(changed.error);
  if (changed.data.length) return { ok: true };
  const { error } = await s.from("reply_reactions").insert({ reply_id: replyId, kind });
  return error ? fail(error) : { ok: true };
}

export async function moderateTopic(topicId: string, fd: FormData): Promise<Result> {
  const action = req(fd, "action");
  const { error } = await (await db()).rpc("moderate_topic", { p_topic: topicId, p_action: action, p_forum: (uuid(fd.get("forum_id")) ?? undefined), p_reason: req(fd, "reason") || undefined });
  if (error) return fail(error);
  return { ok: true, to: action === "delete" ? "/forum/" : undefined };
}
export async function moderateReply(replyId: string, fd: FormData): Promise<Result> {
  const { error } = await (await db()).rpc("moderate_reply", { p_reply: replyId, p_reason: req(fd, "reason") || undefined });
  return error ? fail(error) : { ok: true };
}
