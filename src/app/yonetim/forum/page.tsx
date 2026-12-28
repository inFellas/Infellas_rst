import { addModerator, removeModerator } from "@/app/actions/admin";
import { SelectField, TextField } from "@/components/fields";
import { ActionButton, ActionForm } from "@/components/form";
import { Ago, Pager, pageOf, PersonLink, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { pick, type Label } from "@/lib/lang";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

const ACTIONS: Record<string, Label> = {
  pin: ["Sabitledi", "Pinned"], unpin: ["Sabitlemeyi kaldırdı", "Unpinned"], lock: ["Kilitledi", "Locked"], unlock: ["Kilidi açtı", "Unlocked"],
  move: ["Taşıdı", "Moved"], delete: ["Konuyu sildi", "Deleted the topic"], delete_reply: ["Yanıt sildi", "Deleted a reply"],
};

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, { t, lang }, s] = await Promise.all([searchParams, getT(), db()]);
  const page = pageOf(q);
  const [forums, mods, log] = await Promise.all([
    s.from("forums").select("id, parent_id, name_tr, name_en").order("sort"),
    s.from("forum_moderators").select("id, user_id, forum_id, member:profiles(username, full_name, avatar_path)").order("created_at"),
    s.from("moderation_log").select("id, action, topic_title, reason, created_at, moderator:profiles(username, full_name, avatar_path)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
  ]);
  const all = forums.data ?? [];
  const name = (id: string | null) => { const f = all.find((x) => x.id === id); return f ? pick([f.name_tr, f.name_en], lang) : t("Bütün forum", "Whole forum"); };
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section>
        <h2>{t("Moderatörler", "Moderators")}</h2>
        <p className="mt-1 mb-4 text-ink-2">{t("Moderatör, bölümündeki konuları sabitler, kilitler, taşır ve siler.", "A moderator pins, locks, moves and deletes topics in their section.")}</p>
        {!!mods.data?.length && <ul className="rows mb-6">{mods.data.map((m) => <li key={m.id} className="flex items-center gap-4 py-3"><p className="flex-1"><PersonLink person={m.member} /><span className="meta block">{name(m.forum_id)}</span></p><ActionButton className="btn btn-sm" action={removeModerator.bind(null, m.user_id, m.forum_id)}>{t("Kaldır", "Remove")}</ActionButton></li>)}</ul>}
        <ActionForm action={addModerator} reset className="panel space-y-4">
          <TextField name="username" label={t("Kullanıcı adı", "Username")} required max={31} />
          <SelectField name="forum_id" label={t("Yetkili olduğu yer", "Where they moderate")} empty={t("Bütün forum", "Whole forum")}>
            {all.filter((f) => !f.parent_id).map((g) => <optgroup key={g.id} label={pick([g.name_tr, g.name_en], lang)}><option value={g.id}>{t("Bütün bölüm:", "Whole section:")} {pick([g.name_tr, g.name_en], lang)}</option>{all.filter((f) => f.parent_id === g.id).map((f) => <option key={f.id} value={f.id}>{pick([f.name_tr, f.name_en], lang)}</option>)}</optgroup>)}
          </SelectField>
          <button className="btn btn-primary">{t("Moderatör ekle", "Add moderator")}</button>
        </ActionForm>
      </section>
      <section>
        <h2 className="mb-4">{t("Moderasyon kaydı", "Moderation log")}</h2>
        {log.data?.length ? <><ul className="rows">{log.data.map((r) => <li key={r.id} className="py-3"><p><PersonLink person={r.moderator} /> {pick(ACTIONS[r.action] ?? [r.action, r.action], lang).toLocaleLowerCase(lang)}: <span className="break-words">{r.topic_title}</span></p>{r.reason && <p className="text-ink-2">{t("Neden:", "Reason:")} {r.reason}</p>}<Ago at={r.created_at} /></li>)}</ul><Pager query={q} total={log.count ?? 0} size={PAGE_SIZE} /></> : <p className="text-ink-2">{t("Henüz moderasyon işlemi yok.", "No moderation actions yet.")}</p>}
      </section>
    </div>
  );
}
