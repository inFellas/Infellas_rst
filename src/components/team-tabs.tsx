import Link from "next/link";
import { getT } from "@/lib/i18n";
import { getViewer } from "@/lib/viewer";
import { PageHead } from "./ui";

export async function TeamTabs({ at }: { at: "roles" | "people" | "mine" | "incoming" }) {
  const [{ t }, viewer] = await Promise.all([getT(), getViewer()]);
  const tabs = [
    ["roles", "/ekip/", t("Açık roller", "Open roles")],
    ["people", "/ekip/kisiler/", t("Kişiler", "People")],
    ...(viewer ? [["mine", "/ekip/basvurularim/", t("Başvurularım", "My applications")], ["incoming", "/ekip/gelen-basvurular/", t("Gelen başvurular", "Received applications")]] : []),
  ];
  return (
    <>
      <PageHead title={t("Ekip bul", "Find a team")} about={t("Bir role başvur veya ekip arayanlara bak.", "Apply for a role or browse people looking for a team.")} />
      <nav className="tabs mb-6" aria-label={t("Ekip bul bölümleri", "Team sections")}>
        {tabs.map(([id, href, label]) => <Link key={id} href={href} aria-current={id === at ? "page" : undefined}>{label}</Link>)}
      </nav>
    </>
  );
}
