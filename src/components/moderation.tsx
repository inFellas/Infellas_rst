"use client";
import { useRef, useState } from "react";
import { moderateReply, moderateTopic } from "@/app/actions/forum";
import { ActionForm } from "./form";
import { useT } from "./i18n";

const box = "m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-left text-ink";

export function ModerateTopic({ id, pinned, locked, groups }: { id: string; pinned: boolean; locked: boolean; groups: { name: string; boards: { id: string; name: string }[] }[] }) {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState(pinned ? "unpin" : "pin");
  return (
    <>
      <button type="button" className="btn btn-sm" onClick={() => dialog.current?.showModal()}>{t("Konuyu yönet", "Moderate")}</button>
      <dialog ref={dialog} className={box}>
        <h2>{t("Konuyu yönet", "Moderate topic")}</h2>
        <ActionForm action={moderateTopic.bind(null, id)} className="mt-4 space-y-4" onDone={() => dialog.current?.close()}>
          <div><label className="label" htmlFor="mod-a">{t("İşlem", "Action")}</label>
            <select id="mod-a" name="action" className="field" value={action} onChange={(e) => setAction(e.target.value)}>
              {pinned ? <option value="unpin">{t("Sabitlemeyi kaldır", "Unpin")}</option> : <option value="pin">{t("Sabitle", "Pin")}</option>}
              {locked ? <option value="unlock">{t("Kilidi aç", "Unlock")}</option> : <option value="lock">{t("Kilitle", "Lock")}</option>}
              <option value="move">{t("Başka bölüme taşı", "Move to another board")}</option>
              <option value="delete">{t("Konuyu ve yanıtlarını sil", "Delete the topic and its replies")}</option>
            </select></div>
          {action === "move" && <div><label className="label" htmlFor="mod-f">{t("Yeni bölüm", "New board")}</label><select id="mod-f" name="forum_id" className="field" required defaultValue=""><option value="">{t("Seç", "Choose")}</option>{groups.map((g) => <optgroup key={g.name} label={g.name}>{g.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>)}</select></div>}
          <div><label className="label" htmlFor="mod-r">{t("Neden (kayda geçer)", "Reason (kept in the log)")}</label><input id="mod-r" name="reason" className="field" maxLength={200} required={action === "delete"} /></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={() => dialog.current?.close()}>{t("Vazgeç", "Cancel")}</button><button className={`btn ${action === "delete" ? "btn-danger" : "btn-primary"}`}>{t("Uygula", "Apply")}</button></div>
        </ActionForm>
      </dialog>
    </>
  );
}

export function ModerateReply({ id }: { id: string }) {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn-text text-nar" onClick={() => dialog.current?.showModal()}>{t("Moderatör olarak sil", "Delete as moderator")}</button>
      <dialog ref={dialog} className={box}>
        <h2>{t("Yanıt silinsin mi?", "Delete this reply?")}</h2>
        <ActionForm action={moderateReply.bind(null, id)} className="mt-4 space-y-4" onDone={() => dialog.current?.close()}>
          <div><label className="label" htmlFor={`mr-${id}`}>{t("Neden (kayda geçer)", "Reason (kept in the log)")}</label><input id={`mr-${id}`} name="reason" className="field" maxLength={200} required /></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={() => dialog.current?.close()}>{t("Vazgeç", "Cancel")}</button><button className="btn btn-danger">{t("Sil", "Delete")}</button></div>
        </ActionForm>
      </dialog>
    </>
  );
}
