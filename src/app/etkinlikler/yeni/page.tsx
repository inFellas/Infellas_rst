import { EventForm } from "@/components/event-form";
import { Desk } from "@/components/art/art";
import { getT } from "@/lib/i18n";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Etkinlik ekle", "Add an event") }; }

export default async function Page() {
  const viewer = await requireViewer("/etkinlikler/yeni/");
  const { t } = await getT();
  return <Desk art={{ wall: "mercan", icon: "calendar-days" }} title={t("Etkinlik ekle", "Add an event")}>{!viewer.isBlocked && <EventForm />}</Desk>;
}
