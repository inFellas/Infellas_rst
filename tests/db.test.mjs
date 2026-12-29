// Permission tests. They run only against the local Supabase stack: `npm run db:start && npm test`.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const env = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { stdio: ["ignore", "pipe", "ignore"] }).toString());
assert.match(env.API_URL, /127\.0\.0\.1|localhost/, "Tests must only run against the local stack");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const root = createClient(env.API_URL, env.SECRET_KEY, opts);
const sql = (q) => execFileSync("psql", [env.DB_URL, "-qAtc", q]).toString().trim();
const anon = createClient(env.API_URL, env.PUBLISHABLE_KEY, opts);
const run = Date.now().toString(36);

async function member(name) {
  const email = `${name.replace(/ /g, "-")}-${run}@example.com`.toLowerCase();
  const { data, error } = await root.auth.admin.createUser({ email, password: "parola-1234", email_confirm: true, user_metadata: { full_name: name } });
  assert.ifError(error);
  const c = createClient(env.API_URL, env.PUBLISHABLE_KEY, opts);
  const s = await c.auth.signInWithPassword({ email, password: "parola-1234" });
  assert.ifError(s.error);
  // Age the account so the new-member caps do not hide the hourly ones.
  sql(`update public.profiles set created_at = now() - interval '10 days' where id = '${data.user.id}'`);
  return Object.assign(c, { uid: data.user.id, email });
}
const ok = (r) => { assert.equal(r.error, null, r.error?.message); return r.data; };
const denied = (r) => assert.ok(r.error || (Array.isArray(r.data) && r.data.length === 0) || r.data === null, "expected refusal, got " + JSON.stringify(r.data));
const startupRow = { name: "Tarla " + run, tagline: "t", problem: "p", solution: "s", audience: "a", field: "tarim", stage: "fikir" };

let owner, ada, can, admin, startup, role, app, board, staffBoard;
before(async () => {
  [owner, ada, can, admin] = await Promise.all(["Owner", "Ada", "Can", "Admin"].map(member));
  sql(`insert into public.admins (user_id) values ('${admin.uid}')`);
  startup = ok(await owner.from("startups").insert(startupRow).select().single());
  role = ok(await owner.from("roles").insert({ startup_id: startup.id, title: "Yazılımcı", kind: "ekip-uyesi", skills: ["React", "Tasarım"], work_mode: "uzaktan", description: "d" }).select().single());
  board = ok(await anon.from("forums").select("id").eq("slug", "web-gelistirme").single()).id;
  staffBoard = ok(await anon.from("forums").select("id").eq("slug", "duyurular").single()).id;
});

test("profile: created once confirmed, only own row editable, protected columns refused", async () => {
  const { data } = await root.auth.admin.createUser({ email: `x-${run}@example.com`, password: "parola-1234" });
  assert.equal(ok(await anon.from("profiles").select("id").eq("id", data.user.id)).length, 0);
  denied(await ada.from("profiles").update({ full_name: "x" }).eq("id", can.uid).select());
  ok(await ada.from("profiles").update({ full_name: "Ada Y" }).eq("id", ada.uid).select().single());
  denied(await ada.from("profiles").update({ created_at: "2020-01-01" }).eq("id", ada.uid));
  denied(await ada.from("profiles").update({ avatar_path: `${can.uid}/a.png` }).eq("id", ada.uid));
  denied(await ada.from("admins").insert({ user_id: ada.uid }));
});

test("profile privacy: members-only details, member fields, links", async () => {
  ok(await ada.from("profile_details").update({ members_only: true, city: "İzmir", skills: ["react"] }).eq("user_id", ada.uid).select().single());
  ok(await ada.from("profile_links").update({ github: "https://github.com/ada" }).eq("user_id", ada.uid).select().single());
  denied(await anon.from("profile_details").select().eq("user_id", ada.uid));
  denied(await anon.from("profile_member_details").select().eq("user_id", ada.uid));
  denied(await anon.from("profile_links").select().eq("user_id", ada.uid));
  denied(await owner.from("profile_links").select().eq("user_id", ada.uid));
  assert.equal(ok(await can.from("profile_details").select().eq("user_id", ada.uid)).length, 1);
  denied(await ada.from("profile_links").update({ github: "javascript:alert(1)" }).eq("user_id", ada.uid));
});

test("startup: only the owner edits; ownership cannot be faked", async () => {
  denied(await ada.from("startups").update({ name: "x" }).eq("id", startup.id).select());
  denied(await ada.from("startups").insert({ ...startupRow, owner_id: owner.uid }));
  denied(await ada.from("startups").delete().eq("id", startup.id).select());
  denied(await ada.from("roles").insert({ startup_id: startup.id, title: "x", kind: "ekip-uyesi", work_mode: "uzaktan", description: "d" }));
  denied(await anon.from("startups").insert(startupRow));
});

test("search tolerates typos and Turkish letters", async () => {
  assert.equal(ok(await anon.rpc("search_roles", { q: "yazlimci" })).some((r) => r.id === role.id), true);
  assert.equal(ok(await anon.rpc("search_startups", { q: "TASARIM tarla" })).some((r) => r.id === startup.id), true);
  assert.equal(ok(await ada.rpc("search_roles", { q: "", only_mine: true })).some((r) => r.id === role.id), true);
  assert.equal(ok(await can.rpc("search_roles", { q: "", only_mine: true })).length, 0);
});

test("application flow", async () => {
  denied(await owner.from("applications").insert({ role_id: role.id, message: "ben" }));
  denied(await ada.from("applications").insert({ role_id: role.id, message: "ben", status: "accepted" }));
  app = ok(await ada.from("applications").insert({ role_id: role.id, message: "ben", share_links: true }).select().single());
  denied(await ada.from("applications").insert({ role_id: role.id, message: "tekrar" }));
  denied(await can.from("applications").select().eq("id", app.id));
  denied(await admin.from("applications").select().eq("id", app.id));
  assert.equal(ok(await owner.from("profile_links").select().eq("user_id", ada.uid)).length, 1, "applicant chose to share");
  ok(await owner.from("application_messages").insert({ application_id: app.id, body: "selam" }));
  denied(await can.from("application_messages").insert({ application_id: app.id, body: "x" }));
  denied(await can.from("application_messages").select().eq("application_id", app.id));
  denied(await ada.from("workspace_items").insert({ startup_id: startup.id, kind: "task", title: "x" }));
  denied(await ada.rpc("decide_application", { p_id: app.id, p_accept: true }));
  denied(await ada.from("applications").update({ status: "accepted" }).eq("id", app.id));
  const c2 = ok(await can.from("applications").insert({ role_id: role.id, message: "ben de" }).select().single());
  denied(await owner.from("profile_links").select().eq("user_id", can.uid));
  assert.equal((await owner.rpc("decide_application", { p_id: c2.id, p_accept: false })).error, null);
  denied(await can.from("application_messages").insert({ application_id: c2.id, body: "x" }));
  denied(await can.from("applications").delete().eq("id", c2.id).select());
  assert.equal((await owner.rpc("decide_application", { p_id: app.id, p_accept: true })).error, null);
  assert.match((await owner.rpc("decide_application", { p_id: app.id, p_accept: false })).error.message, /already_decided/);
  assert.equal(ok(await ada.from("profile_links").select().eq("user_id", owner.uid)).length, 1);
  const kinds = ok(await ada.from("notifications").select("kind")).map((n) => n.kind).sort();
  assert.deepEqual(kinds, ["application_message", "decision"]);
});

test("workspace is closed to outsiders and to admins", async () => {
  const item = ok(await ada.from("workspace_items").insert({ startup_id: startup.id, kind: "task", title: "iş" }).select().single());
  ok(await owner.from("workspace_items").update({ done: true }).eq("id", item.id).select().single());
  const m = ok(await ada.from("team_messages").insert({ startup_id: startup.id, body: "merhaba" }).select().single());
  ok(await ada.from("team_messages").insert({ startup_id: startup.id, body: "ikinci" }));
  assert.equal(ok(await owner.from("notifications").select().eq("kind", "team_message")).length, 1, "one unread per subject");
  for (const c of [can, admin, anon]) {
    denied(await c.from("workspace_items").select().eq("startup_id", startup.id));
    denied(await c.from("team_messages").select().eq("startup_id", startup.id));
  }
  denied(await owner.from("team_messages").delete().eq("id", m.id).select());
  denied(await ada.from("startups").update({ name: "x" }).eq("id", startup.id).select());
  denied(await ada.from("applications").select().neq("applicant_id", ada.uid));
  ok(await ada.from("updates").insert({ startup_id: startup.id, body: "haber" }));
  denied(await can.from("updates").insert({ startup_id: startup.id, body: "haber" }));
});

test("hidden member and leaving", async () => {
  ok(await ada.from("startup_members").update({ hidden: true }).eq("user_id", ada.uid).select().single());
  denied(await anon.from("startup_members").select().eq("startup_id", startup.id));
  denied(await can.from("startup_members").select().eq("startup_id", startup.id));
  denied(await can.from("startup_members").delete().eq("startup_id", startup.id).select());
  ok(await ada.from("startup_members").delete().eq("startup_id", startup.id).select().single());
  denied(await ada.from("workspace_items").select().eq("startup_id", startup.id));
  ok(await ada.from("applications").insert({ role_id: role.id, message: "yeniden" }));
});

test("private message report shows the admin that message only", async () => {
  const msg = ok(await owner.from("application_messages").select("id").eq("application_id", app.id).limit(1).single());
  assert.ok((await can.from("reports").insert({ target_type: "application_message", target_id: msg.id, reason: "x" })).error);
  ok(await ada.from("reports").insert({ target_type: "application_message", target_id: msg.id, reason: "kaba" }));
  denied(await ada.from("reports").select());
  const r = ok(await admin.from("reports").select().eq("target_id", msg.id).single());
  assert.equal(r.snapshot, "selam");
  denied(await admin.from("application_messages").select().eq("application_id", app.id));
  denied(await ada.rpc("resolve_report", { p_id: r.id, p_remove: true }));
  assert.equal((await admin.rpc("resolve_report", { p_id: r.id, p_remove: true })).error, null);
  assert.equal(ok(await owner.from("application_messages").select().eq("id", msg.id)).length, 0);
  assert.equal(ok(await admin.from("reports").select().eq("id", r.id).single()).snapshot, null);
});

test("forum: boards, counters, solution, reactions, mentions, reputation", async () => {
  denied(await ada.from("topics").insert({ forum_id: staffBoard, title: "x", body: "y", kind: "soru" }));
  const t = ok(await ada.from("topics").insert({ forum_id: board, title: "React sorusu", body: "nasıl?", kind: "soru", tags: ["react"] }).select().single());
  const canName = ok(await can.from("profiles").select("username").eq("id", can.uid).single()).username;
  const r1 = ok(await can.from("replies").insert({ topic_id: t.id, body: "şöyle" }).select().single());
  const r2 = ok(await owner.from("replies").insert({ topic_id: t.id, body: `@${canName} haklı` }).select().single());
  assert.deepEqual([r1.no, r2.no], [1, 2]);
  assert.equal(ok(await can.from("notifications").select().eq("kind", "mention")).length, 1);
  assert.equal(ok(await ada.from("notifications").select().eq("kind", "reply")).length, 1);
  denied(await can.from("reply_reactions").insert({ reply_id: r1.id, kind: "yararli" }));
  ok(await ada.from("reply_reactions").insert({ reply_id: r1.id, kind: "yararli" }));
  ok(await owner.from("topic_votes").insert({ topic_id: t.id }));
  denied(await can.from("topic_votes").select().eq("topic_id", t.id));
  denied(await can.rpc("choose_solution", { p_topic: t.id, p_reply: r1.id }));
  assert.equal((await ada.rpc("choose_solution", { p_topic: t.id, p_reply: r1.id })).error, null);
  const now = ok(await anon.from("topics").select().eq("id", t.id).single());
  assert.deepEqual([now.reply_count, now.vote_count, now.solved, now.edited_at], [2, 1, true, null]);
  assert.equal(ok(await anon.from("forum_stats").select().eq("user_id", can.uid).single()).reputation, 11);
  assert.equal(ok(await anon.from("forum_stats").select().eq("user_id", ada.uid).single()).reputation, 2);
  denied(await ada.from("topics").update({ vote_count: 99 }).eq("id", t.id));
  denied(await ada.from("topics").update({ pinned: true }).eq("id", t.id));
  denied(await owner.from("topics").update({ title: "x" }).eq("id", t.id).select());
  assert.ok(ok(await ada.rpc("search_topics", { q: "", only_unread: true })).some((x) => x.id === t.id));
  ok(await ada.rpc("view_topic", { p_id: t.id }));
  assert.ok(!ok(await ada.rpc("search_topics", { q: "", only_unread: true })).some((x) => x.id === t.id));
  ok(await can.from("replies").delete().eq("id", r1.id).select().single());
  const after = ok(await anon.from("topics").select().eq("id", t.id).single());
  assert.deepEqual([after.reply_count, after.solved, after.solution_id], [1, false, null]);
});

test("forum moderation", async () => {
  const t = ok(await ada.from("topics").insert({ forum_id: board, title: "Kilit", body: "y", kind: "tartisma" }).select().single());
  denied(await can.rpc("moderate_topic", { p_topic: t.id, p_action: "lock" }).then((r) => (assert.ok(r.error), r)));
  assert.ok((await can.rpc("set_moderator", { p_user: can.uid, p_forum: null, p_on: true })).error);
  assert.equal((await admin.rpc("set_moderator", { p_user: can.uid, p_forum: board, p_on: true })).error, null);
  assert.equal((await can.rpc("moderate_topic", { p_topic: t.id, p_action: "lock", p_reason: "bitti" })).error, null);
  denied(await owner.from("replies").insert({ topic_id: t.id, body: "x" }));
  ok(await can.from("replies").insert({ topic_id: t.id, body: "moderatör notu" }));
  const other = ok(await anon.from("forums").select("id").eq("slug", "mobil-gelistirme").single()).id;
  assert.equal((await can.rpc("moderate_topic", { p_topic: t.id, p_action: "move", p_forum: other })).error, null);
  assert.ok((await can.rpc("moderate_topic", { p_topic: t.id, p_action: "unlock" })).error, "no rights in the other board");
  assert.equal(ok(await admin.from("moderation_log").select().eq("topic_id", t.id)).length, 2);
});

test("events: attendance is private, total is public", async () => {
  const e = ok(await ada.from("events").insert({ name: "Buluşma", description: "d", starts_at: new Date(Date.now() + 864e5).toISOString(), online: true }).select().single());
  ok(await can.from("event_attendees").insert({ event_id: e.id }));
  denied(await ada.from("event_attendees").select().eq("event_id", e.id));
  assert.equal(ok(await anon.from("events").select("attendee_count").eq("id", e.id).single()).attendee_count, 1);
  denied(await can.from("events").update({ name: "x" }).eq("id", e.id).select());
  const old = ok(await ada.from("events").insert({ name: "Eski", description: "d", starts_at: "2020-01-01", online: true }).select().single());
  denied(await can.from("event_attendees").insert({ event_id: old.id }));
});

test("opportunities: admin only; deadline reminder once", async () => {
  const row = { name: "Yarışma " + run, organization: "K", kind: "yarisma", url: "https://example.com", deadline: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) };
  denied(await ada.from("opportunities").insert(row));
  const o = ok(await admin.from("opportunities").insert(row).select().single());
  ok(await ada.from("saved_opportunities").insert({ opportunity_id: o.id }));
  denied(await admin.from("saved_opportunities").select());
  sql("select private.remind_deadlines()"); 
  sql(`update public.notifications set read_at = now() where kind = 'deadline'`);
  sql("select private.remind_deadlines()");
  assert.equal(ok(await ada.from("notifications").select().eq("kind", "deadline")).length, 1);
  ok(await admin.from("opportunities").update({ published: false }).eq("id", o.id).select().single());
  denied(await anon.from("opportunities").select().eq("id", o.id));
});

test("blocked member: reads and deletes only", async () => {
  const eve = await member("Eve");
  const t = ok(await eve.from("topics").insert({ forum_id: board, title: "a", body: "b", kind: "soru" }).select().single());
  assert.ok((await can.rpc("set_blocked", { p_user: eve.uid, p_blocked: true })).error);
  assert.ok((await admin.rpc("set_blocked", { p_user: admin.uid, p_blocked: true })).error);
  assert.equal((await admin.rpc("set_blocked", { p_user: eve.uid, p_blocked: true })).error, null);
  denied(await eve.from("topics").insert({ forum_id: board, title: "a", body: "b", kind: "soru" }));
  denied(await eve.from("topics").update({ title: "z" }).eq("id", t.id).select());
  denied(await eve.from("comments").insert({ startup_id: startup.id, body: "x" }));
  denied(await eve.from("follows").insert({ startup_id: startup.id }));
  denied(await eve.from("topic_votes").insert({ topic_id: t.id }));
  denied(await eve.from("applications").insert({ role_id: role.id, message: "x" }));
  denied(await eve.from("profiles").update({ full_name: "x" }).eq("id", eve.uid).select());
  ok(await eve.from("topics").delete().eq("id", t.id).select().single());
  assert.equal(ok(await eve.rpc("delete_account", { p_password: "parola-1234" })), "ok");
});

test("hourly limits and startup cap", async () => {
  const zed = await member("Zed");
  for (let i = 0; i < 10; i++) ok(await zed.from("topics").insert({ forum_id: board, title: "a" + i, body: "b", kind: "soru" }));
  assert.match((await zed.from("topics").insert({ forum_id: board, title: "n", body: "b", kind: "soru" })).error.message, /rate_limit/);
  for (let i = 0; i < 10; i++) ok(await zed.from("startups").insert(startupRow));
  assert.match((await zed.from("startups").insert(startupRow)).error.message, /startup_limit/);
  const fresh = await member("Fresh");
  sql(`update public.profiles set created_at = now() where id = '${fresh.uid}'`);
  assert.match((await fresh.from("topics").insert({ forum_id: board, title: "a", body: "https://a.b https://c.d https://e.f", kind: "soru" })).error.message, /new_member_links/);
});

test("account deletion keeps forum posts as a deleted member", async () => {
  const kim = await member("Kim");
  const t = ok(await kim.from("topics").insert({ forum_id: board, title: "Kalır", body: "b", kind: "soru" }).select().single());
  ok(await can.from("replies").insert({ topic_id: t.id, body: "yanıt" }));
  const c = ok(await kim.from("comments").insert({ startup_id: startup.id, body: "yorum" }).select().single());
  const s = ok(await kim.from("startups").insert(startupRow).select().single());
  assert.equal(ok(await kim.rpc("delete_account", { p_password: "yanlis" })), "wrong");
  assert.equal(ok(await kim.rpc("delete_account", { p_password: "parola-1234" })), "ok");
  const kept = ok(await anon.from("topics").select("author_id, reply_count").eq("id", t.id).single());
  assert.deepEqual(kept, { author_id: null, reply_count: 1 });
  assert.equal(ok(await anon.from("comments").select().eq("id", c.id).single()).author_id, null);
  assert.equal(ok(await anon.from("startups").select().eq("id", s.id)).length, 0);
  assert.equal(ok(await anon.from("profiles").select().eq("id", kim.uid)).length, 0);
});

test("sign-in methods: the last one stays", async () => {
  const lin = await member("Lin");
  assert.equal(ok(await lin.rpc("remove_login", { p_method: "password" })), "last");
  sql(`insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at) values ('g-${run}', '${lin.uid}', '{"sub":"g"}', 'google', now(), now())`);
  assert.equal(ok(await lin.rpc("remove_login", { p_method: "password" })), "ok");
  assert.equal(ok(await lin.rpc("has_password")), false);
  assert.equal(ok(await lin.rpc("remove_login", { p_method: "google" })), "last");
  assert.ok((await createClient(env.API_URL, env.PUBLISHABLE_KEY, opts).auth.signInWithPassword({ email: lin.email, password: "parola-1234" })).error);
});

test("storage: own folder, images only", async () => {
  const png = new Blob([Uint8Array.from([137, 80, 78, 71])], { type: "image/png" });
  assert.equal((await ada.storage.from("images").upload(`${ada.uid}/a.png`, png)).error, null);
  assert.ok((await ada.storage.from("images").upload(`${can.uid}/a.png`, png)).error);
  assert.ok((await ada.storage.from("images").upload(`${ada.uid}/a.svg`, new Blob(["<svg/>"], { type: "image/svg+xml" }))).error);
  await can.storage.from("images").remove([`${ada.uid}/a.png`]);
  assert.equal(ok(await ada.storage.from("images").list(ada.uid)).length, 1);
});

test("admin panel functions and export", async () => {
  for (const f of ["admin_stats", "admin_members", "admin_applications"]) {
    assert.ok((await ada.rpc(f)).error, f);
    assert.ok((await anon.rpc(f)).error, f);
    ok(await admin.rpc(f));
  }
  assert.ok(ok(await admin.rpc("admin_members", { p_q: ada.email })).some((m) => m.email === ada.email));
  const mine = ok(await ada.rpc("export_my_data"));
  assert.equal(mine.profile.id, ada.uid);
  assert.ok((await anon.rpc("remind_deadlines")).error);
});

test("limits: applications, toggles, reserved and changing names", async () => {
  const eve = await member("Eve");
  const row = { role_id: role.id, message: "m" };
  for (let i = 0; i < 20; i++) {
    const a = ok(await eve.from("applications").insert(row).select("id").single());
    ok(await eve.from("applications").delete().eq("id", a.id).select());
  }
  assert.match((await eve.from("applications").insert(row)).error.message, /rate_limit/);
  assert.equal(sql(`select count(*) from public.notifications n where kind = 'application' and data ->> 'actor' = 'Eve' and not exists (select 1 from public.applications where id::text = n.subject)`), "0");
  for (const username of ["infellas-ekip", "admin", "yonetim-2", "destek"])
    assert.match((await eve.from("profiles").update({ username }).eq("id", eve.uid)).error.message, /reserved_name/, username);
  assert.match((await eve.from("profiles").update({ full_name: "İnfellas Yönetim" }).eq("id", eve.uid)).error.message, /reserved_name/);
  ok(await eve.from("profiles").update({ full_name: "Modernist Admiral" }).eq("id", eve.uid).select().single());
  for (let i = 0; i < 5; i++) ok(await eve.from("profiles").update({ username: `eve-${run}-${i}` }).eq("id", eve.uid).select().single());
  assert.match((await eve.from("profiles").update({ username: `eve-${run}-x` }).eq("id", eve.uid)).error.message, /daily_limit/);
  const fake = await member("infellas destek");
  assert.equal(ok(await anon.from("profiles").select("full_name").eq("id", fake.uid).single()).full_name, "Üye");
});

test("a locked topic stays as it is, and links cannot be added afterwards", async () => {
  const tan = await member("Tan");
  const t = ok(await tan.from("topics").insert({ forum_id: board, title: "Kilit", body: "b", kind: "soru" }).select().single());
  const r = ok(await can.from("replies").insert({ topic_id: t.id, body: "y" }).select().single());
  ok(await admin.rpc("moderate_topic", { p_topic: t.id, p_action: "lock" }));
  denied(await tan.from("topics").update({ body: "yeni" }).eq("id", t.id).select());
  assert.ok((await tan.rpc("choose_solution", { p_topic: t.id, p_reply: r.id })).error);
  ok(await admin.rpc("moderate_topic", { p_topic: t.id, p_action: "unlock" }));
  ok(await tan.from("topics").update({ body: "yeni" }).eq("id", t.id).select().single());
  sql(`update public.profiles set created_at = now() where id = '${tan.uid}'`);
  assert.match((await tan.from("topics").update({ body: "https://a.b https://c.d https://e.f" }).eq("id", t.id)).error.message, /new_member_links/);
  assert.match((await tan.from("topics").update({ body: "https://a.b" }).eq("id", t.id).select().single()).data.body, /a\.b/);
  ok(await tan.from("topics").delete().eq("id", t.id).select());
  assert.equal(sql(`select count(*) from public.notifications where subject = '${t.id}'`), "0");
});

test("a board moderator cannot move a topic into a staff board", async () => {
  const mod = await member("Mod Eda");
  ok(await admin.rpc("set_moderator", { p_user: mod.uid, p_forum: board, p_on: true }));
  const t = ok(await can.from("topics").insert({ forum_id: board, title: "Taşı", body: "b", kind: "soru" }).select().single());
  assert.ok((await mod.rpc("moderate_topic", { p_topic: t.id, p_action: "move", p_forum: staffBoard })).error);
  ok(await admin.rpc("moderate_topic", { p_topic: t.id, p_action: "move", p_forum: staffBoard }));
});

test("topic search: words anywhere, near spelling in titles, safe with odd characters", async () => {
  const t = ok(await can.from("topics").insert({ forum_id: board, title: "Yatırımcı " + run, body: "Zeytinyağı pazarı %50_büyüdü", kind: "soru" }).select().single());
  const finds = async (q) => ok(await anon.rpc("search_topics", { q })).some((x) => x.id === t.id);
  assert.ok(await finds("zeytinyagi PAZARI"));
  assert.ok(await finds("yatirmci " + run));
  assert.ok(await finds("%50"));
  assert.ok(await finds(""));
  for (const q of ["%", "'; select 1; --", "\\", "a ".repeat(60)]) ok(await anon.rpc("search_topics", { q }));
  assert.ok(!(await finds("%zeytin")));
});

test("storage: capped, tidied, and an admin can remove a member's picture", async () => {
  const sel = await member("Sel");
  const png = () => new Blob([Uint8Array.from([137, 80, 78, 71])], { type: "image/png" });
  const up = (name) => sel.storage.from("images").upload(`${sel.uid}/${name}`, png());
  for (const n of ["avatar", "topic", "reply", "stray", "new"]) assert.equal((await up(`${n}.png`)).error, null);
  assert.ok((await ada.storage.from("images").upload(`${ada.uid}/alt/a.png`, png())).error);
  ok(await sel.from("profiles").update({ avatar_path: `${sel.uid}/avatar.png` }).eq("id", sel.uid).select().single());
  const shows = (n) => `![x](http://x/storage/v1/object/public/images/${sel.uid}/${n}.png)`;
  const t = ok(await sel.from("topics").insert({ forum_id: board, title: "Görsel", body: shows("topic"), kind: "soru" }).select().single());
  ok(await sel.from("replies").insert({ topic_id: t.id, body: shows("reply") }));
  assert.equal(ok(await sel.rpc("my_unused_images")).length, 0);
  sql(`update storage.objects set created_at = now() - interval '8 days' where name like '${sel.uid}/%' and name not like '%/new.png'`);
  assert.deepEqual(ok(await sel.rpc("my_unused_images")), [`${sel.uid}/stray.png`]);
  const files = async () => ok(await sel.storage.from("images").list(sel.uid)).length;
  await ada.storage.from("images").remove([`${sel.uid}/avatar.png`]);
  assert.equal(await files(), 5);
  ok(await admin.storage.from("images").remove([`${sel.uid}/avatar.png`]));
  assert.equal(await files(), 4);
  sql(`insert into storage.objects (bucket_id, name, metadata) select 'images', '${sel.uid}/big' || g, '{"size": 3000000}' from generate_series(1, 21) g`);
  assert.ok((await up("over.png")).error);
  assert.ok((await anon.rpc("my_unused_images")).error);
});
