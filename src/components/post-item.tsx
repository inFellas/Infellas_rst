import { deletePost, editPost } from "@/app/actions/content";
import { getT } from "@/lib/i18n";
import type { ReportTarget } from "@/lib/options";
import { ActionButton, ActionForm, Reveal } from "./form";
import { ReportButton } from "./report";
import { Ago, Avatar, PersonLink, type Person } from "./ui";

/** One comment or update, with the controls this reader is allowed to use. */
export async function PostItem({ table, post, viewerId, canEdit, canDelete }: {
  table: "comments" | "updates"; viewerId?: string; canEdit: boolean; canDelete: boolean;
  post: { id: string; body: string; author_id: string | null; created_at: string; edited_at: string | null; author: Person };
}) {
  const { t } = await getT();
  const mine = !!viewerId && post.author_id === viewerId;
  const type: ReportTarget = table === "comments" ? "comment" : "update";
  return (
    <li className="flex gap-3 py-4">
      <Avatar person={post.author} size={34} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2"><PersonLink person={post.author} /><Ago at={post.created_at} edited={post.edited_at} /></p>
        <p className="prose-text mt-1">{post.body}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4">
          {mine && canEdit && (
            <Reveal label={t("Düzenle", "Edit")}>
              <ActionForm action={editPost.bind(null, table, post.id)} className="mt-2">
                <label className="sr-only" htmlFor={`e-${post.id}`}>{t("Metin", "Text")}</label>
                <textarea id={`e-${post.id}`} name="body" defaultValue={post.body} className="field" required maxLength={700} />
                <button className="btn btn-sm btn-primary mt-2">{t("Kaydet", "Save")}</button>
              </ActionForm>
            </Reveal>
          )}
          {(mine || canDelete) && <ActionButton action={deletePost.bind(null, table, post.id)} className="btn-text" confirm={{ title: table === "comments" ? t("Yorum silinsin mi?", "Delete this comment?") : t("Güncelleme silinsin mi?", "Delete this update?"), body: t("Bu işlem geri alınamaz.", "This cannot be undone."), yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>}
          {!mine && <ReportButton type={type} id={post.id} signedIn={!!viewerId} />}
        </div>
      </div>
    </li>
  );
}
