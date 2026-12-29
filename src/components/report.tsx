"use client";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Flag } from "lucide-react";
import { report } from "@/app/actions/content";
import type { ReportTarget } from "@/lib/options";
import { ActionForm } from "./form";
import { useT } from "./i18n";

export function ReportButton({ type, id, signedIn, icon }: { type: ReportTarget; id: string; signedIn: boolean; icon?: boolean }) {
  const { t } = useT();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const inner = <><Flag size={14} aria-hidden="true" />{icon ? <span className="sr-only">{t("Şikâyet et", "Report")}</span> : t("Şikâyet et", "Report")}</>;
  if (!signedIn) return <Link className="btn-text" href={`/giris/?sonra=${encodeURIComponent(path)}`}>{inner}</Link>;
  const secret = type.endsWith("_message");
  return (
    <>
      <button type="button" className="btn-text" onClick={() => dialog.current?.showModal()}>{inner}</button>
      <dialog ref={dialog} className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-left whitespace-normal text-ink">
        <h2>{t("Neden şikâyet ediyorsun?", "Why are you reporting this?")}</h2>
        <p className="mt-1.5 text-ink-2">{secret
          ? t("Yönetici yalnızca bu mesajı görür, yazışmanın kalanını görmez.", "The admin sees only this message, not the rest of the conversation.")
          : t("Yönetici içeriği ve nedenini görür. Kimin şikâyet ettiği yazana söylenmez.", "The admin sees the content and your reason. The author is not told who reported it.")}</p>
        <ActionForm action={report.bind(null, type, id)} reset className="mt-4">
          <label className="sr-only" htmlFor={`r-${id}`}>{t("Neden", "Reason")}</label>
          <textarea id={`r-${id}`} name="reason" className="field" required maxLength={700} />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>{t("Kapat", "Close")}</button>
            <button className="btn btn-primary">{t("Şikâyet et", "Report")}</button>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
