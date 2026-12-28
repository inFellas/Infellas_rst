import { getT } from "@/lib/i18n";

export default async function Loading() {
  const { t } = await getT();
  return (
    <div className="wrap pt-10" role="status">
      <span className="sr-only">{t("Sayfa yükleniyor", "Loading the page")}</span>
      <div className="skeleton h-9 w-64" />
      <div className="mt-8 space-y-5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-14" />)}</div>
    </div>
  );
}
