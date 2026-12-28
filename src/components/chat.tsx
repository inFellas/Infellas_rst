"use client";
import { useEffect, useRef } from "react";
import { deleteTeamMessage } from "@/app/actions/content";
import { fmtDateTime } from "@/lib/format";
import type { Result } from "@/lib/result";
import { ActionButton, ActionForm } from "./form";
import { useT } from "./i18n";
import { ReportButton } from "./report";

export type Message = { id: string; body: string; created_at: string; author_id: string | null; author: { full_name: string } | null };

export function Chat({ messages, viewerId, send, kind, closed }: {
  messages: Message[]; viewerId: string; send?: (fd: FormData) => Promise<Result>; kind: "application_message" | "team_message"; closed?: string;
}) {
  const { t, lang } = useT();
  const end = useRef<HTMLDivElement>(null);
  const last = messages.at(-1)?.id;
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight }); }, [last]);
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div ref={end} role="log" aria-label={t("Mesajlar", "Messages")} tabIndex={0} className="max-h-[32rem] min-h-40 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.length === 0 && <p className="text-ink-2">{t("Henüz mesaj yok.", "No messages yet.")}</p>}
        {messages.map((m) => {
          const mine = m.author_id === viewerId;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <p className="meta mb-1"><span className="font-medium text-ink-2">{mine ? t("Sen", "You") : (m.author?.full_name ?? t("Silinmiş üye", "Deleted member"))}</span> {fmtDateTime(m.created_at, lang)}</p>
              <p className={`max-w-[min(34rem,88%)] rounded-2xl px-4 py-2.5 break-words whitespace-pre-line ${mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-wash"}`}>{m.body}</p>
              {mine && kind === "team_message" && <ActionButton className="btn-text" action={deleteTeamMessage.bind(null, m.id)} confirm={{ title: t("Mesaj silinsin mi?", "Delete this message?"), body: t("Ekipteki herkes için silinir.", "It is deleted for the whole team."), yes: t("Sil", "Delete") }}>{t("Sil", "Delete")}</ActionButton>}
              {!mine && <ReportButton type={kind} id={m.id} signedIn />}
            </div>
          );
        })}
      </div>
      {send ? (
        <ActionForm action={send} reset className="border-t border-line p-3">
          <div className="flex items-end gap-2">
            <label className="sr-only" htmlFor="m-body">{t("Mesajın", "Your message")}</label>
            <textarea id="m-body" name="body" className="field" style={{ minHeight: "2.6rem" }} rows={2} required maxLength={700} placeholder={t("Mesaj yaz", "Write a message")}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit(); }} />
            <button className="btn btn-primary">{t("Gönder", "Send")}</button>
          </div>
        </ActionForm>
      ) : closed && <p className="border-t border-line bg-wash px-5 py-3 text-ink-2">{closed}</p>}
    </div>
  );
}
