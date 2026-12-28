import { notFound } from "next/navigation";
import { Band } from "@/components/art/art";
import { AdminTabs } from "@/components/admin-tabs";
import { getT } from "@/lib/i18n";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Yönetim paneli", "Admin panel"), robots: { index: false } }; }

export default async function Layout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer("/yonetim/");
  if (!viewer.isAdmin) notFound();
  const { t } = await getT();
  return <><Band compact art={{ wall: "navy", icon: "shield-check" }} title={t("Yönetim paneli", "Admin panel")} /><div className="wrap pt-7"><AdminTabs />{children}</div></>;
}
