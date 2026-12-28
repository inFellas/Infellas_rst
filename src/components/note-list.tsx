"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { openNote } from "@/app/actions/account";
import { fmtDateTime } from "@/lib/format";
import { noteText, type Note } from "@/lib/notifications";
import { useT } from "./i18n";

export function NoteList({ notes }: { notes: Note[] }) {
  const { lang, t } = useT();
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <ul className="rows">
      {notes.map((n) => (
        <li key={n.id}>
          <button type="button" className="flex w-full gap-3 px-2 py-3.5 text-left hover:bg-wash" onClick={() => start(async () => { await openNote(n.id); router.push(n.url); router.refresh(); })}>
            <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${n.read_at ? "" : "bg-accent"}`} />
            <span className={n.read_at ? "text-ink-2" : "font-medium"}>{noteText(n, lang)}{!n.read_at && <span className="sr-only"> ({t("okunmadı", "unread")})</span>}<span className="meta block font-normal">{fmtDateTime(n.created_at, lang)}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}
