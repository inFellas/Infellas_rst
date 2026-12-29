"use client";

import { useEffect, useState } from "react";
import { ideaFields, readIdea } from "@/lib/idea";
import { useT } from "./i18n";

export function IdeaImport() {
  const { t } = useT();
  const [available, setAvailable] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const draft = readIdea();
      setAvailable(ideaFields.some(key => draft[key].trim()));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!available) return null;
  return (
    <div className="rounded-2xl bg-accent-wash p-4">
      <p className="mb-3">{t("Fikir Atölyesi’nde bir taslağın var. Yalnızca boş alanlar doldurulur.", "You have an Idea Studio draft. Only empty fields will be filled.")}</p>
      <button type="button" className="btn btn-sm" onClick={event => {
        const form = event.currentTarget.form;
        if (!form) return;
        const draft = readIdea();
        let count = 0;
        for (const key of ideaFields) {
          const field = form.elements.namedItem(key);
          if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && !field.value && draft[key].trim()) {
            field.value = draft[key];
            count++;
          }
        }
        setMessage(count ? t(`${count} alan dolduruldu. Yayımlamadan önce kontrol et.`, `Filled ${count} fields. Review before publishing.`) : t("Doldurulacak boş alan yok.", "No empty fields to fill."));
      }}>{t("Taslağı aktar", "Import draft")}</button>
      <p className="text-sm" role="status">{message}</p>
    </div>
  );
}
