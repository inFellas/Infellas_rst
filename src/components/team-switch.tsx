"use client";
import { useRouter } from "next/navigation";
import { useT } from "./i18n";

export function TeamSwitch({ teams, at }: { teams: { slug: string; name: string }[]; at: string }) {
  const router = useRouter();
  const { t } = useT();
  return (
    <select className="field w-auto max-w-60" aria-label={t("Ekip değiştir", "Switch team")} value={at} onChange={(e) => router.push(`/calisma-alani/${e.target.value}/`)}>
      {teams.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
    </select>
  );
}
