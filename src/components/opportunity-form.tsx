"use client";
import { useState } from "react";
import { saveOpportunity } from "@/app/actions/admin";
import type { Tables } from "@/lib/database.types";
import { pick } from "@/lib/lang";
import { OPPORTUNITY_KINDS, STAGES } from "@/lib/options";
import { Check, SelectField, TextArea, TextField } from "./fields";
import { ActionForm } from "./form";
import { useT } from "./i18n";

export function OpportunityForm({ o }: { o?: Tables<"opportunities"> }) {
  const { t, lang } = useT();
  const [rolling, setRolling] = useState(o?.rolling ?? false);
  const unknown = t("Bilinmiyorsa boş bırak, sayfada \"Doğrulanmalı\" yazar.", "Leave empty if unknown; the page says \"To be verified\".");
  const both = (name: "summary" | "conditions" | "support" | "key_dates", tr: string, en: string) => (
    <div className="grid gap-4 md:grid-cols-2">
      <TextArea name={name} label={`${t(tr, en)} (${t("Türkçe", "Turkish")})`} value={o?.[name]} hint={unknown} />
      <TextArea name={`${name}_en`} label={`${t(tr, en)} (${t("İngilizce", "English")})`} value={o?.[`${name}_en`]} hint={t("Boşsa Türkçesi gösterilir.", "If empty, the Turkish text is shown.")} />
    </div>
  );
  return (
    <ActionForm action={saveOpportunity.bind(null, o?.id ?? null)} className="max-w-[58rem] space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <TextField name="name" label={t("Ad", "Name")} value={o?.name} required />
        <TextField name="organization" label={t("Kurum", "Organisation")} value={o?.organization} required />
        <SelectField name="kind" label={t("Tür", "Type")} value={o?.kind} required empty={t("Seç", "Choose")}>{Object.entries(OPPORTUNITY_KINDS).map(([k, l]) => <option key={k} value={k}>{pick(l, lang)}</option>)}</SelectField>
        <TextField name="city" label={t("Şehir", "City")} value={o?.city} />
      </div>
      <TextField name="url" type="url" label={t("Resmî başvuru bağlantısı", "Official application link")} value={o?.url} required />
      {both("summary", "Kısa açıklama", "Short description")}
      {both("conditions", "Başvuru koşulları", "Conditions")}
      {both("support", "Sağlanan destek", "Support offered")}
      {both("key_dates", "Önemli tarihler", "Key dates")}
      <label className="flex items-center gap-2.5"><input type="checkbox" name="rolling" value="1" checked={rolling} onChange={(e) => setRolling(e.target.checked)} className="size-4.5 accent-accent" />{t("Sürekli başvuru alıyor", "Applications are always open")}</label>
      <div className="grid gap-4 md:grid-cols-2">
        {!rolling && <TextField name="deadline" type="date" label={t("Son başvuru tarihi", "Deadline")} value={o?.deadline} hint={unknown} />}
        <TextField name="checked_on" type="date" label={t("Son kontrol tarihi", "Last checked")} value={o?.checked_on} />
      </div>
      <fieldset><legend className="label">{t("Uygun aşamalar", "Suitable stages")}</legend><div className="flex flex-wrap gap-5">{Object.entries(STAGES).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name="stages" value={k} defaultChecked={o?.stages.includes(k)} className="size-4.5 accent-accent" />{pick(l, lang)}</label>)}</div></fieldset>
      <Check name="published" label={t("Yayında", "Published")} on={o?.published ?? true} />
      <button className="btn btn-primary">{t("Fırsatı kaydet", "Save opportunity")}</button>
    </ActionForm>
  );
}
