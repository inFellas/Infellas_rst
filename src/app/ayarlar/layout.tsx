import { SettingsTabs } from "@/components/settings-tabs";
import { getT } from "@/lib/i18n";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return <div className="wrap pt-10"><h1 className="mb-5">{t("Ayarlar", "Settings")}</h1><SettingsTabs /><div className="narrow">{children}</div></div>;
}
