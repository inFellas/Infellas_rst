"use server";
import { done, fail, list, req, text, uuid } from "@/lib/action";
import { fromLocalInput } from "@/lib/format";
import { getT } from "@/lib/i18n";
import type { ReportTarget } from "@/lib/options";
import type { Result } from "@/lib/result";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const LINK = /^https?:\/\/[^\s<>"]+$/i;
const okOr = async (error: Parameters<typeof fail>[0] | null, extra: Result = {}): Promise<Result> => (error ? fail(error) : { ok: true, ...extra });

// ------------------------------------------------------------------ reports

export async function report(type: ReportTarget, id: string, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const { error } = await (await db()).from("reports").insert({ target_type: type, target_id: id, reason: req(fd, "reason") });
  if (error?.code === "23505") return { error: t("Bunu zaten şikâyet ettin. Yönetici inceleyecek.", "You already reported this. An admin will review it.") };
  return okOr(error, { message: t("Şikâyetin yöneticiye iletildi.", "Your report was sent to the admin.") });
}

export async function reportOpportunity(id: string, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const { error } = await (await db()).from("opportunity_reports").insert({ opportunity_id: id, body: req(fd, "body") });
  return okOr(error, { message: t("Teşekkürler. Bilgiyi kontrol edeceğiz.", "Thank you. We will check it.") });
}

// ------------------------------------------------------------------ toggles

export async function toggleSaved(id: string, on: boolean): Promise<Result> {
  const s = await db();
  const r = on ? await s.from("saved_opportunities").insert({ opportunity_id: id }) : await s.from("saved_opportunities").delete().eq("opportunity_id", id);
  return okOr(r.error?.code === "23505" ? null : r.error);
}
export async function toggleFollow(id: string, on: boolean): Promise<Result> {
  const s = await db();
  const r = on ? await s.from("follows").insert({ startup_id: id }) : await s.from("follows").delete().eq("startup_id", id);
  return okOr(r.error?.code === "23505" ? null : r.error);
}
export async function toggleAttend(id: string, on: boolean): Promise<Result> {
  const s = await db();
  const r = on ? await s.from("event_attendees").insert({ event_id: id }) : await s.from("event_attendees").delete().eq("event_id", id);
  return okOr(r.error?.code === "23505" ? null : r.error);
}

// ------------------------------------------------------------------- events

export async function saveEvent(id: string | null, fd: FormData): Promise<Result> {
  const starts_at = fromLocalInput(req(fd, "starts_at"));
  const name = text(fd, "name"), description = text(fd, "description"), url = text(fd, "url");
  if (!name || !description || !starts_at) return fail("missing");
  if (url && !LINK.test(url)) return fail("link");
  const online = fd.has("online"), place = text(fd, "place");
  const { t } = await getT();
  if (!online && !place) return { error: t("Yeri yaz veya çevrim içi olduğunu işaretle.", "Enter a place or mark it as online.") };
  const row = { name, description, starts_at, online, place, url };
  const s = await db();
  const r = id ? await s.from("events").update(row).eq("id", id).select("slug").maybeSingle() : await s.from("events").insert(row).select("slug").single();
  return done(r, { to: `/etkinlikler/${r.data?.slug}/` });
}
export async function deleteEvent(id: string): Promise<Result> {
  return done(await (await db()).from("events").delete().eq("id", id).select("id"), { to: "/etkinlikler/" });
}

// ----------------------------------------------------------------- startups

export async function saveStartup(id: string | null, fd: FormData): Promise<Result> {
  const row = {
    name: req(fd, "name"), tagline: req(fd, "tagline"), problem: req(fd, "problem"), solution: req(fd, "solution"), audience: req(fd, "audience"),
    field: req(fd, "field"), stage: req(fd, "stage"), city: text(fd, "city"), logo_path: text(fd, "logo_path"), cover_path: text(fd, "cover_path"),
    demo_url: text(fd, "demo_url"), opportunity_id: uuid(fd.get("opportunity_id")),
  };
  if (!row.name || !row.tagline || !row.problem || !row.solution || !row.audience || !row.field || !row.stage) return fail("missing");
  if (row.demo_url && !LINK.test(row.demo_url)) return fail("link");
  const s = await db();
  const old = id ? (await s.from("startups").select("logo_path, cover_path").eq("id", id).maybeSingle()).data : null;
  const r = id ? await s.from("startups").update(row).eq("id", id).select("slug").maybeSingle() : await s.from("startups").insert(row).select("slug").single();
  if (!r.error && old) {
    const stale = [old.logo_path !== row.logo_path && old.logo_path, old.cover_path !== row.cover_path && old.cover_path].filter((x): x is string => !!x);
    if (stale.length) await s.storage.from("images").remove(stale);
  }
  return done(r, { to: `/startuplar/${r.data?.slug}/${id ? "" : "?yeni=1"}` });
}
export async function deleteStartup(id: string): Promise<Result> {
  const s = await db();
  const r = await s.from("startups").delete().eq("id", id).select("logo_path, cover_path");
  const files = (r.data ?? []).flatMap((x) => [x.logo_path, x.cover_path]).filter((x): x is string => !!x);
  if (files.length) await s.storage.from("images").remove(files);
  return done(r, { to: "/startuplar/" });
}

export async function saveRole(startupId: string, id: string | null, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const row = { title: req(fd, "title"), kind: req(fd, "kind"), skills: list(fd, "skills"), work_mode: req(fd, "work_mode"), description: req(fd, "description") };
  if (!row.title || !row.kind || !row.work_mode || !row.description) return fail("missing");
  if (row.skills.length > 20 || row.skills.some((x) => x.length > 40)) return { error: t("En fazla 20 beceri yaz; her biri en fazla 40 karakter.", "List up to 20 skills of at most 40 characters each.") };
  const s = await db();
  const r = id ? await s.from("roles").update(row).eq("id", id).select("slug").maybeSingle() : await s.from("roles").insert({ ...row, startup_id: startupId }).select("slug").single();
  return done(r, { message: id ? t("Rol kaydedildi.", "Role saved.") : t("Rol yayımlandı.", "Role published.") });
}
export async function setRoleOpen(id: string, is_open: boolean): Promise<Result> {
  return done(await (await db()).from("roles").update({ is_open }).eq("id", id).select("id"));
}

type Post = "comments" | "updates";
export async function addPost(table: Post, startupId: string, fd: FormData): Promise<Result> {
  const body = text(fd, "body");
  if (!body) return fail("missing");
  return okOr((await (await db()).from(table === "updates" ? "updates" : "comments").insert({ startup_id: startupId, body })).error);
}
export async function editPost(table: Post, id: string, fd: FormData): Promise<Result> {
  const body = text(fd, "body");
  if (!body) return fail("missing");
  return done(await (await db()).from(table === "updates" ? "updates" : "comments").update({ body }).eq("id", id).select("id"));
}
export async function deletePost(table: Post, id: string): Promise<Result> {
  return done(await (await db()).from(table === "updates" ? "updates" : "comments").delete().eq("id", id).select("id"));
}

// --------------------------------------------------------------------- team

// startup_id is filled in by the database, which the generated insert type cannot express.
export async function apply(roleId: string, fd: FormData): Promise<Result> {
  const { t } = await getT();
  const message = text(fd, "message");
  if (!message) return fail("missing");
  const r = await (await db()).from("applications").insert({ role_id: roleId, message, share_links: fd.has("share_links") } as never).select("id").single();
  if (r.error?.code === "23505") return { error: t("Bu role zaten başvurdun.", "You already applied for this role.") };
  return done(r, { to: `/ekip/basvuru/${r.data?.id}/` });
}
export async function withdraw(id: string): Promise<Result> {
  return done(await (await db()).from("applications").delete().eq("id", id).select("id"), { to: "/ekip/basvurularim/" });
}
export async function decide(id: string, accept: boolean): Promise<Result> {
  return okOr((await (await db()).rpc("decide_application", { p_id: id, p_accept: accept })).error);
}
export async function sendApplicationMessage(applicationId: string, fd: FormData): Promise<Result> {
  const body = text(fd, "body");
  if (!body) return fail("missing");
  return okOr((await (await db()).from("application_messages").insert({ application_id: applicationId, body })).error);
}
export async function leaveTeam(startupId: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  return done(await (await db()).from("startup_members").delete().eq("startup_id", startupId).eq("user_id", viewer.id).select("user_id"), { to: "/calisma-alani/" });
}
export async function removeMember(startupId: string, userId: string): Promise<Result> {
  return done(await (await db()).from("startup_members").delete().eq("startup_id", startupId).eq("user_id", userId).select("user_id"));
}
export async function setHidden(startupId: string, hidden: boolean): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("signin");
  return done(await (await db()).from("startup_members").update({ hidden }).eq("startup_id", startupId).eq("user_id", viewer.id).select("user_id"));
}

// ---------------------------------------------------------------- workspace

export async function addItem(startupId: string, kind: "task" | "note" | "date" | "file", fd: FormData): Promise<Result> {
  const url = text(fd, "url");
  if (url && !LINK.test(url)) return fail("link");
  return okOr((await (await db()).from("workspace_items").insert({
    startup_id: startupId, kind, title: text(fd, "title"), body: text(fd, "body"), url, due_on: text(fd, "due_on"),
  })).error);
}
export async function setDone(id: string, value: boolean): Promise<Result> {
  return done(await (await db()).from("workspace_items").update({ done: value }).eq("id", id).select("id"));
}
export async function deleteItem(id: string): Promise<Result> {
  return done(await (await db()).from("workspace_items").delete().eq("id", id).select("id"));
}
export async function sendTeamMessage(startupId: string, fd: FormData): Promise<Result> {
  const body = text(fd, "body");
  if (!body) return fail("missing");
  return okOr((await (await db()).from("team_messages").insert({ startup_id: startupId, body })).error);
}
export async function deleteTeamMessage(id: string): Promise<Result> {
  return done(await (await db()).from("team_messages").delete().eq("id", id).select("id"));
}
