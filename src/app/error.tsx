"use client";
import Link from "next/link";
import { useT } from "@/components/i18n";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useT();
  return (
    <div className="wrap pt-20">
      <h1>{t("Bu sayfa yüklenemedi", "This page could not be loaded")}</h1>
      <p className="mt-2 text-ink-2">{t("Sunucuya ulaşılamadı veya beklenmeyen bir hata oldu. Yeniden denemek çoğu zaman yeterlidir.", "The server could not be reached or something unexpected happened. Trying again usually helps.")}</p>
      <div className="mt-6 flex gap-3"><button className="btn btn-primary" onClick={reset}>{t("Yeniden dene", "Try again")}</button><Link className="btn" href="/">{t("Ana sayfa", "Home")}</Link></div>
    </div>
  );
}
