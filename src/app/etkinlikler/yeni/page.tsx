import { EventForm } from "@/components/event-form";
import { PageHead } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Etkinlik ekle", "Add an event") }; }

export default async function Page() {
  await requireViewer("/etkinlikler/yeni/");
  const { t } = await getT();
  return <div className="wrap pt-10"><PageHead title={t("Etkinlik ekle", "Add an event")} /><EventForm /></div>;
}
