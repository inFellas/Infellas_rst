import type { Metadata } from "next";
import { ForumNav } from "@/components/forum-nav";
import { TopicList } from "@/components/topic-list";
import { Empty, one, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }): Promise<Metadata> {
  const [{ t }, q] = [await getT(), await searchParams];
  return { title: one(q, "etiket") ? `#${one(q, "etiket")}` : t("Forum konuları", "Forum topics") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const { t } = await getT();
  const at = one(q, "takip") ? "followed" : one(q, "okunmamis") ? "unread" : one(q, "yanitsiz") ? "unanswered" : "topics";
  return (
    <>
      <ForumNav at={at} />
      <div className="wrap">
      <TopicList query={q} empty={at === "unread" ? <Empty title={t("Hepsini okudun", "You are all caught up")} /> : at === "followed" ? <Empty title={t("Takip ettiğin konu yok", "You follow no topics")}>{t("Bir konuda \"Takip et\" dersen burada görünür ve yeni yanıtta bildirim alırsın.", "Follow a topic to list it here and be notified of new replies.")}</Empty> : undefined} />
      </div>
    </>
  );
}
