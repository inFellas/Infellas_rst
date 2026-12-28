import type { Json } from "./database.types";
import { fmtDate } from "./format";
import { makeT, type Lang } from "./lang";

export type Note = { id: string; kind: string; url: string; data: Json; created_at: string; read_at: string | null };

export function noteText(n: Note, lang: Lang) {
  const t = makeT(lang);
  const d = (n.data ?? {}) as Record<string, string>;
  const actor = d.actor || t("Bir üye", "A member");
  switch (n.kind) {
    case "application": return t(`${actor}, ${d.startup} için "${d.role}" rolüne başvurdu`, `${actor} applied for "${d.role}" at ${d.startup}`);
    case "decision": return d.status === "accepted"
      ? t(`${d.startup} başvurunu kabul etti`, `${d.startup} accepted your application`)
      : t(`${d.startup} başvurunu reddetti`, `${d.startup} declined your application`);
    case "application_message": return t(`${actor}, ${d.startup} başvurusu hakkında yazdı`, `${actor} wrote about the ${d.startup} application`);
    case "team_message": return t(`${d.startup} ekibinde yeni mesaj var`, `New message in the ${d.startup} team`);
    case "comment": return t(`${actor}, ${d.startup} için yorum yazdı`, `${actor} commented on ${d.startup}`);
    case "update": return t(`${d.startup} yeni bir güncelleme paylaştı`, `${d.startup} posted an update`);
    case "reply": return t(`${actor}, "${d.topic}" konusunu yanıtladı`, `${actor} replied to "${d.topic}"`);
    case "mention": return t(`${actor}, "${d.topic}" konusunda senden bahsetti`, `${actor} mentioned you in "${d.topic}"`);
    case "deadline": return t(`${d.opportunity} için son tarih yaklaşıyor: ${fmtDate(d.deadline, "tr")}${d.checked ? "" : " (doğrulanmalı)"}`, `${d.opportunity} closes on ${fmtDate(d.deadline, "en")}${d.checked ? "" : " (to be verified)"}`);
    default: return t("Yeni bildirim", "New notification");
  }
}
