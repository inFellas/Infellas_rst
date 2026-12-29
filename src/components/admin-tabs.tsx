"use client";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useT } from "./i18n";

export function AdminTabs() {
  const { t } = useT();
  const path = usePathname();
  const tabs = [["/yonetim/", t("Özet", "Summary")], ["/yonetim/firsatlar/", t("Fırsatlar", "Opportunities")], ["/yonetim/sikayetler/", t("Şikâyetler", "Reports")], ["/yonetim/icerik/", t("İçerik", "Content")], ["/yonetim/uyeler/", t("Üyeler", "Members")], ["/yonetim/basvurular/", t("Başvurular", "Applications")], ["/yonetim/forum/", "Forum"]];
  return <nav className="tabs mb-8" aria-label={t("Yönetim bölümleri", "Admin sections")}>{tabs.map(([href, label]) => <Link key={href} href={href} aria-current={(href === "/yonetim/" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>)}</nav>;
}
