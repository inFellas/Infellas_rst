import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <div className="wrap pt-20">
      <h1>{t("Bu sayfa yok", "This page does not exist")}</h1>
      <p className="mt-2 max-w-[60ch] text-ink-2">{t("Adres yanlış yazılmış veya içerik silinmiş olabilir.", "The address may be mistyped or the content may have been deleted.")}</p>
      <Link className="btn btn-primary mt-6" href="/">{t("Ana sayfaya dön", "Back to the home page")}</Link>
    </div>
  );
}
