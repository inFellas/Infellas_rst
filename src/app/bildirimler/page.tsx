import Link from "@/components/link";
import { readAll } from "@/app/actions/account";
import { Desk } from "@/components/art/art";
import { ActionButton } from "@/components/form";
import { NoteList } from "@/components/note-list";
import { Empty, LoadError, Pager, pageOf, type Query } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { PAGE_SIZE } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Bildirimler", "Notifications") }; }

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  await requireViewer("/bildirimler/");
  const { t } = await getT();
  const page = pageOf(q);
  const { data, count, error } = await (await db()).from("notifications").select("id, kind, url, data, created_at, read_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return (
    <Desk art={{ wall: "turq", icon: "bell" }} title={t("Bildirimler", "Notifications")} action={<>{data?.some((n) => !n.read_at) && <ActionButton action={readAll}>{t("Hepsini okundu say", "Mark all as read")}</ActionButton>}<Link className="btn" href="/ayarlar/tercihler/">{t("Tercihler", "Preferences")}</Link></>}>
      {error ? <LoadError /> : data.length ? <><NoteList notes={data} /><Pager query={q} total={count ?? 0} size={PAGE_SIZE} /></> : <Empty icon="bell" title={t("Henüz bildirimin yok", "No notifications yet")}>{t("Başvuru, mesaj, yanıt ve yaklaşan son tarihler burada görünür.", "Applications, messages, replies and upcoming deadlines appear here.")}</Empty>}
    </Desk>
  );
}
