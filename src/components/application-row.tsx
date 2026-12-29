import Link from "@/components/link";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { APPLICATION_STATUS } from "@/lib/options";
import { Ago, Avatar, StartupLogo, type Person } from "./ui";

export async function StatusTag({ status, ended }: { status: string; ended?: string | null }) {
  const { lang, t } = await getT();
  if (ended) return <span className="tag">{t("Ekipten ayrıldı", "Left the team")}</span>;
  return <span className={`tag ${status === "accepted" ? "tag-ok" : status === "rejected" ? "tag-nar" : "tag-warn"}`}>{pick(APPLICATION_STATUS[status as keyof typeof APPLICATION_STATUS], lang)}</span>;
}

export type ApplicationItem = { id: string; status: string; created_at: string; ended_at: string | null; roles: { title: string } | null; startups: { name: string; logo_path: string | null } | null; applicant?: Person };
export async function ApplicationRow({ a }: { a: ApplicationItem }) {
  return (
    <li className="flex items-center gap-4 py-4">
      {a.applicant ? <Avatar person={a.applicant} size={44} /> : <StartupLogo name={a.startups?.name ?? "?"} path={a.startups?.logo_path ?? null} size={44} />}
      <div className="min-w-0 flex-1">
        <Link className="title-link" href={`/ekip/basvuru/${a.id}/`}>{a.applicant ? a.applicant.full_name : a.roles?.title}</Link>
        <p className="text-[0.92rem] text-ink-2">{a.applicant ? `${a.roles?.title}, ${a.startups?.name}` : a.startups?.name}</p>
      </div>
      <div className="flex flex-col items-end gap-1"><StatusTag status={a.status} ended={a.ended_at} /><Ago at={a.created_at} /></div>
    </li>
  );
}
