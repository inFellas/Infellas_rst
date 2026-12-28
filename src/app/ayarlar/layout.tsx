import { Band } from "@/components/art/art";
import { SettingsTabs } from "@/components/settings-tabs";
import { getT } from "@/lib/i18n";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return <><Band compact art={{ wall: "navy", icon: "user-round" }} title={t("Ayarlar", "Settings")} /><div className="wrap pt-7"><SettingsTabs /><div className="narrow">{children}</div></div></>;
}
