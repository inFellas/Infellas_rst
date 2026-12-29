"use client";
import Link from "@/components/link";
import { Band } from "@/components/art/art";
import { useT } from "@/components/i18n";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useT();
  return (
    <Band art={{ wall: "navy", icon: "unplug" }} title={t("Bu sayfa yüklenemedi", "This page could not be loaded")}
      about={t("Sunucuya ulaşılamadı veya beklenmeyen bir hata oldu. Yeniden denemek çoğu zaman yeterlidir.", "The server could not be reached or something unexpected happened. Trying again usually helps.")}
      action={<><button className="btn btn-light" onClick={reset}>{t("Yeniden dene", "Try again")}</button><Link className="btn btn-ghost" href="/">{t("Ana sayfa", "Home")}</Link></>} />
  );
}
