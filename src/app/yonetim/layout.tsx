import { notFound } from "next/navigation";
import { AdminTabs } from "@/components/admin-tabs";
import { getT } from "@/lib/i18n";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Yönetim paneli", "Admin panel"), robots: { index: false } }; }

export default async function Layout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer("/yonetim/");
  if (!viewer.isAdmin) notFound();
  const { t } = await getT();
  return <div className="wrap pt-10"><h1 className="mb-5">{t("Yönetim paneli", "Admin panel")}</h1><AdminTabs />{children}</div>;
}
