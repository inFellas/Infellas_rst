import Link from "@/components/link";
import { ApplicationRow } from "@/components/application-row";
import { TeamTabs } from "@/components/team-tabs";
import { Empty, LoadError, Pager, pageOf, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Gelen başvurular", "Received applications") }; }

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const viewer = await requireViewer("/ekip/gelen-basvurular/");
  const { t } = await getT();
  const page = pageOf(q);
  const { data, count, error } = await (await db()).from("applications")
    .select("id, status, created_at, ended_at, roles(title), startups!inner(name, logo_path, owner_id), applicant:profiles(username, full_name, avatar_path)", { count: "exact" })
    .eq("startups.owner_id", viewer.id).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return (
    <>
      <TeamTabs at="incoming" />
      <div className="wrap">
      {error ? <LoadError /> : data.length ? (
        <><ul className="rows">{data.map((a) => <ApplicationRow key={a.id} a={a} />)}</ul><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></>
      ) : <Empty icon="handshake" title={t("Henüz başvuru gelmedi", "No applications yet")}><Link className="link" href="/calisma-alani/">{t("Startup'ına rol ekle", "Add a role to your startup")}</Link></Empty>}
      </div>
    </>
  );
}
