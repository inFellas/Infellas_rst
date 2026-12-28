import { OpportunityForm } from "@/components/opportunity-form";
import { getT } from "@/lib/i18n";

export default async function Page() {
  const { t } = await getT();
  return <><h2 className="mb-5">{t("Fırsat ekle", "Add an opportunity")}</h2><OpportunityForm /></>;
}
