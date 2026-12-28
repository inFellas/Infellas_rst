import { StartupForm } from "@/components/startup-form";
import { PageHead } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Startup ekle", "Add a startup") }; }

export default async function Page() {
  const viewer = await requireViewer("/startuplar/yeni/");
  const { t } = await getT();
  return (
    <div className="wrap pt-10">
      <PageHead title={t("Startup ekle", "Add a startup")} about={t("Hemen yayımlanır ve herkese görünür. Rolleri yayımladıktan sonra eklersin.", "It is published at once and visible to everyone. You add roles afterwards.")} />
      <StartupForm userId={viewer.id} />
    </div>
  );
}
