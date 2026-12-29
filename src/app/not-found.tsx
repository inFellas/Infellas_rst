import Link from "@/components/link";
import { Band } from "@/components/art/art";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <Band art={{ wall: "navy", icon: "unplug" }} title={t("Bu sayfa yok", "This page does not exist")}
      about={t("Adres yanlış yazılmış veya içerik silinmiş olabilir.", "The address may be mistyped or the content may have been deleted.")}
      action={<Link className="btn btn-light" href="/">{t("Ana sayfaya dön", "Back to the home page")}</Link>} />
  );
}
