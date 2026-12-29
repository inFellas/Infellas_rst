"use client";
import { changeLanguage } from "./language-wave";
import { useT } from "./i18n";

export function LangPicker() {
  const { lang, t } = useT();
  return (
    <div>
      <label className="label" htmlFor="lang">{t("Dil", "Language")}</label>
      <select id="lang" className="field max-w-60" value={lang} onChange={e => void changeLanguage(e.target.value as "tr" | "en", e.currentTarget)}><option value="tr">Türkçe</option><option value="en">English</option></select>
    </div>
  );
}
