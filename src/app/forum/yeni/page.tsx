import { TopicForm } from "@/components/topic-form";
import { Desk } from "@/components/art/art";
import { one, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Konu aç", "New topic") }; }

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const board = one(await searchParams, "bolum");
  const viewer = await requireViewer(`/forum/yeni/${board ? `?bolum=${board}` : ""}`);
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data } = await s.from("forums").select("id, parent_id, slug, name_tr, name_en, staff_only").order("sort");
  const all = data ?? [];
  const staff = all.find((f) => f.staff_only);
  const isStaff = staff ? !!(await s.rpc("can_moderate_forum", { p_forum: staff.id })).data : false;
  const name = (f: { name_tr: string; name_en: string }) => (lang === "tr" ? f.name_tr : f.name_en);
  const groups = all.filter((f) => !f.parent_id).map((g) => ({ name: name(g), boards: all.filter((f) => f.parent_id === g.id && (!f.staff_only || isStaff)).map((f) => ({ id: f.id, name: name(f) })) }));
  return (
    <Desk art={{ wall: "cobalt", icon: "messages-square" }} title={t("Konu aç", "New topic")}>{!viewer.isBlocked && <TopicForm userId={viewer.id} groups={groups} forumId={all.find((f) => f.slug === board && f.parent_id)?.id} />}
    </Desk>
  );
}
