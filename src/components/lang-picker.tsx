"use client";
import { useRouter } from "next/navigation";
import { setLang } from "@/app/actions/account";
import { useT } from "./i18n";

export function LangPicker() {
  const { lang, t } = useT();
  const router = useRouter();
  return (
    <div>
      <label className="label" htmlFor="lang">{t("Dil", "Language")}</label>
      <select id="lang" className="field max-w-60" value={lang} onChange={async (e) => { await setLang(e.target.value as "tr" | "en"); router.refresh(); }}><option value="tr">Türkçe</option><option value="en">English</option></select>
    </div>
  );
}
