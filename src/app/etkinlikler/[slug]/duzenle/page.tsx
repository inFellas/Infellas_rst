import { notFound } from "next/navigation";
import { EventForm } from "@/components/event-form";
import { Desk } from "@/components/art/art";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Etkinliği düzenle", "Edit event") }; }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await requireViewer(`/etkinlikler/${slug}/duzenle/`);
  const { data } = await (await db()).from("events").select("*").eq("slug", slug).eq("owner_id", viewer.id).maybeSingle();
  if (!data) notFound();
  const { t } = await getT();
  return <Desk art={{ wall: "mercan", icon: "calendar-days" }} title={t("Etkinliği düzenle", "Edit event")}><EventForm e={data} /></Desk>;
}
