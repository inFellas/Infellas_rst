import { IdeaImport } from "./idea-import";
import { saveStartup } from "@/app/actions/content";
import { today } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { FIELDS, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";
import { CityList, SelectField, TextArea, TextField } from "./fields";
import { ActionForm } from "./form";
import { ImageInput } from "./image-input";
import { Options } from "./ui";

export async function StartupForm({ s, userId }: { s?: Tables<"startups">; userId: string }) {
  const { t, lang } = await getT();
  const { data: opportunities } = await (await db()).from("opportunities").select("id, name").eq("published", true).or(`deadline.gte.${today()},deadline.is.null${s?.opportunity_id ? `,id.eq.${s.opportunity_id}` : ""}`).order("name");
  const optional = t("isteğe bağlı", "optional");
  return (
    <ActionForm action={saveStartup.bind(null, s?.id ?? null)} className="narrow space-y-5">
      {!s && <IdeaImport />}
      <CityList />
      <TextField name="name" label={t("Ad", "Name")} value={s?.name} required />
      <TextField name="tagline" label={t("Tek cümlelik tanıtım", "One-sentence description")} value={s?.tagline} required placeholder={t("Örnek: Küçük üreticiler için sulama takvimi", "Example: Irrigation planning for small farms")} />
      <TextArea name="problem" label={t("Çözdüğü sorun", "The problem")} value={s?.problem} required />
      <TextArea name="solution" label={t("Çözümü", "The solution")} value={s?.solution} required />
      <TextArea name="audience" label={t("Hedef kitlesi", "Who it is for")} value={s?.audience} required rows={3} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="field" label={t("Alan", "Field")} value={s?.field} required empty={t("Seç", "Choose")}><Options from={FIELDS} lang={lang} /></SelectField>
        <SelectField name="stage" label={t("Aşama", "Stage")} value={s?.stage} required empty={t("Seç", "Choose")}><Options from={STAGES} lang={lang} /></SelectField>
      </div>
      <TextField name="city" label={t("Şehir", "City")} optional={optional} value={s?.city} list="cities" />
      <ImageInput name="logo_path" label={`Logo (${optional})`} userId={userId} value={s?.logo_path ?? null} shape="square" />
      <ImageInput name="cover_path" label={`${t("Kapak görseli", "Cover image")} (${optional})`} userId={userId} value={s?.cover_path ?? null} shape="wide" />
      <TextField name="demo_url" type="url" label={t("Tanıtım veya demo bağlantısı", "Intro or demo link")} optional={optional} value={s?.demo_url} placeholder="https://" />
      <SelectField name="opportunity_id" label={t("Hedeflediği fırsat", "Target opportunity")} optional={optional} value={s?.opportunity_id} empty={t("Yok", "None")}>
        {opportunities?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </SelectField>
      <button className="btn btn-primary">{s ? t("Kaydet", "Save") : t("Startup'ı yayımla", "Publish startup")}</button>
    </ActionForm>
  );
}
