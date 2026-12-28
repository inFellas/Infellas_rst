import { saveRole } from "@/app/actions/content";
import { getT } from "@/lib/i18n";
import { ROLE_KINDS, WORK_MODES } from "@/lib/options";
import { SelectField, TextArea, TextField } from "./fields";
import { ActionForm } from "./form";
import { Options } from "./ui";

export async function RoleForm({ startupId, r }: { startupId: string; r?: { id: string; title: string; kind: string; skills: string[]; work_mode: string; description: string } }) {
  const { t, lang } = await getT();
  return (
    <ActionForm action={saveRole.bind(null, startupId, r?.id ?? null)} reset={!r} className="panel my-4 space-y-4">
      <TextField name="title" label={t("Rol adı", "Role title")} value={r?.title} required placeholder={t("Örnek: Mobil geliştirici", "Example: Mobile developer")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="kind" label={t("Türü", "Type")} value={r?.kind} required empty={t("Seç", "Choose")}><Options from={ROLE_KINDS} lang={lang} /></SelectField>
        <SelectField name="work_mode" label={t("Çalışma biçimi", "Work style")} value={r?.work_mode} required empty={t("Seç", "Choose")}><Options from={WORK_MODES} lang={lang} /></SelectField>
      </div>
      <TextField name="skills" label={t("Aranan beceriler", "Skills")} value={r?.skills.join(", ")} max={600} hint={t("Virgülle ayır: React, Figma, satış", "Separate with commas: React, Figma, sales")} />
      <TextArea name="description" label={t("Açıklama", "Description")} value={r?.description} required />
      <button className="btn btn-primary">{r ? t("Rolü kaydet", "Save role") : t("Rolü yayımla", "Publish role")}</button>
    </ActionForm>
  );
}
