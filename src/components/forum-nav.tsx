import Link from "next/link";
import { getT } from "@/lib/i18n";
import { getViewer } from "@/lib/viewer";
import { PageHead } from "./ui";

export async function ForumNav({ at }: { at: "boards" | "topics" | "unanswered" | "unread" | "followed" }) {
  const [{ t }, viewer] = await Promise.all([getT(), getViewer()]);
  const tabs = [
    ["boards", "/forum/", t("Bölümler", "Boards")],
    ["topics", "/forum/konular/", t("Son konular", "Latest topics")],
    ["unanswered", "/forum/konular/?yanitsiz=1", t("Yanıtsızlar", "Unanswered")],
    ...(viewer ? [["unread", "/forum/konular/?okunmamis=1", t("Okunmamışlar", "Unread")], ["followed", "/forum/konular/?takip=1", t("Takip ettiklerim", "Followed")]] : []),
  ];
  return (
    <>
      <PageHead title="Forum" action={<Link className="btn btn-primary" href="/forum/yeni/">{t("Konu aç", "New topic")}</Link>} />
      <nav className="tabs mb-6" aria-label={t("Forum bölümleri", "Forum views")}>{tabs.map(([id, href, label]) => <Link key={id} href={href} aria-current={id === at ? "page" : undefined}>{label}</Link>)}</nav>
    </>
  );
}
