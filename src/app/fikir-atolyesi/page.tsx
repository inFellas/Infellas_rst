import { IdeaStudio } from "@/components/idea-studio";
import { getT } from "@/lib/i18n";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("Fikir Atölyesi", "Idea Studio") };
}

export default function Page() {
  return <IdeaStudio />;
}
