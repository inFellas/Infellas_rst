import { notFound } from "next/navigation";
import { deleteStartup } from "@/app/actions/content";
import { ActionButton } from "@/components/form";
import { StartupForm } from "@/components/startup-form";
import { PageHead } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Startup'ı düzenle", "Edit startup") }; }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await requireViewer(`/startuplar/${slug}/duzenle/`);
  const { data } = await (await db()).from("startups").select("*").eq("slug", slug).eq("owner_id", viewer.id).maybeSingle();
  if (!data) notFound();
  const { t } = await getT();
  return (
    <div className="wrap pt-10">
      <PageHead title={t("Startup'ı düzenle", "Edit startup")} />
      {!viewer.isBlocked && <StartupForm s={data} userId={viewer.id} />}
      <section className="narrow mt-14 border-t border-line pt-6">
        <h2>{t("Startup'ı sil", "Delete the startup")}</h2>
        <p className="mt-1.5 mb-4 text-ink-2">{t("Rolleri, başvuruları, mesajları, yorumları, güncellemeleri ve çalışma alanı da silinir. Geri alınamaz.", "Its roles, applications, messages, comments, updates and workspace are deleted too. This cannot be undone.")}</p>
        <ActionButton action={deleteStartup.bind(null, data.id)} className="btn btn-danger" confirm={{ title: t(`${data.name} silinsin mi?`, `Delete ${data.name}?`), body: t("Bütün içeriği ve çalışma alanı kalıcı olarak silinir.", "All its content and workspace are deleted for good."), yes: t("Kalıcı olarak sil", "Delete for good") }}>{t("Startup'ı sil", "Delete the startup")}</ActionButton>
      </section>
    </div>
  );
}
