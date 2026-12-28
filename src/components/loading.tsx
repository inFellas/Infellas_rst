import { getT } from "@/lib/i18n";

export default async function Loading() {
  const { t } = await getT();
  return (
    <div role="status">
      <span className="sr-only">{t("Sayfa yükleniyor", "Loading the page")}</span>
      <div className="h-[17rem] bg-navy sm:h-[20rem]" />
      <div className="wrap cards pt-12">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i}><div className="skeleton aspect-[16/10] rounded-2xl" /><div className="skeleton mt-4 h-6 w-2/3" /></div>)}</div>
    </div>
  );
}
