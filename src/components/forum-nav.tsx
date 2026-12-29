import Link from "@/components/link";
import { Search } from "lucide-react";
import { getT } from "@/lib/i18n";
import { getViewer } from "@/lib/viewer";
import { Band } from "./art/art";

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
      <Band art={{ wall: "navy", icon: "messages-square" }} title={t("Kurucu forumu", "Founder forum")} about={t("Sor, geri bildirim al, bildiğini paylaş.", "Ask, get feedback, share what you know.")}>
        <div className="mt-6 flex max-w-[36rem] flex-wrap gap-2.5">
          <form action="/forum/konular/" role="search" className="relative min-w-[14rem] flex-1">
            <Search size={19} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
            <input type="search" name="ara" className="h-13 w-full rounded-full bg-white pr-5 pl-11 text-[1rem] text-ink placeholder:text-ink-3" aria-label={t("Forumda ara", "Search the forum")} placeholder={t("Forumda ara", "Search the forum")} />
          </form>
          <Link className="btn btn-ghost btn-lg" href="/forum/yeni/">{t("Konu aç", "New topic")}</Link>
        </div>
      </Band>
      <nav className="tabs wrap pt-7 pb-6" aria-label={t("Forum bölümleri", "Forum views")}>{tabs.map(([id, href, label]) => <Link key={id} href={href} aria-current={id === at ? "page" : undefined}>{label}</Link>)}</nav>
    </>
  );
}
