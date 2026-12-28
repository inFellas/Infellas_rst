import { notFound } from "next/navigation";
import { TopicForm } from "@/components/topic-form";
import { Desk } from "@/components/art/art";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Konuyu düzenle", "Edit topic") }; }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await requireViewer(`/forum/konu/${slug}/duzenle/`);
  const { data } = await (await db()).from("topics").select("id, title, body, kind, tags").eq("slug", slug).eq("author_id", viewer.id).maybeSingle();
  if (!data) notFound();
  const { t } = await getT();
  return <Desk art={{ wall: "cobalt", icon: "pen-line" }} title={t("Konuyu düzenle", "Edit topic")}><TopicForm userId={viewer.id} groups={[]} topic={data} /></Desk>;
}
