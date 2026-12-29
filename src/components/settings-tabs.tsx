"use client";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useT } from "./i18n";

export function SettingsTabs() {
  const { t } = useT();
  const path = usePathname();
  const tabs = [["/ayarlar/", t("Profil", "Profile")], ["/ayarlar/tercihler/", t("Tercihler", "Preferences")], ["/ayarlar/hesap/", t("Hesap ve güvenlik", "Account and security")]];
  return <nav className="tabs mb-8" aria-label={t("Ayar bölümleri", "Settings sections")}>{tabs.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}</nav>;
}
