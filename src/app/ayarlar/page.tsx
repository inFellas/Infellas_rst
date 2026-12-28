import { saveProfile } from "@/app/actions/account";
import { CityList, TextArea, TextField } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { ImageInput } from "@/components/image-input";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { FIELDS } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Profil ayarları", "Profile settings") }; }

export default async function Page() {
  const viewer = await requireViewer("/ayarlar/");
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data: p } = await s.from("profiles").select("*, profile_details(*), profile_member_details(*), profile_links(*)").eq("id", viewer.id).single();
  const d = p?.profile_details, m = p?.profile_member_details, l = p?.profile_links;
  const members = t("Yalnızca üyeler görür", "Visible to members only");
  return (
    <ActionForm action={saveProfile} className="space-y-5">
      <CityList />
      <ImageInput name="avatar_path" label={t("Fotoğraf", "Photo")} userId={viewer.id} value={p?.avatar_path ?? null} shape="round" />
      <TextField name="full_name" label={t("Ad soyad", "Full name")} value={p?.full_name} required />
      <TextField name="username" label={t("Kullanıcı adı", "Username")} value={p?.username} required max={30} hint={t(`Profil adresin: /uye/${p?.username}/`, `Your profile address: /uye/${p?.username}/`)} />
      <TextField name="title" label={t("Unvan", "Title")} value={d?.title} placeholder={t("Örnek: Makine mühendisliği öğrencisi", "Example: Mechanical engineering student")} />
      <TextArea name="bio" label={t("Kısa tanıtım", "Short introduction")} value={d?.bio} />
      <TextField name="city" label={t("Şehir", "City")} value={d?.city} list="cities" />
      <TextField name="skills" label={t("Beceriler", "Skills")} value={d?.skills.join(", ")} max={600} hint={t("Virgülle ayır. Sana uygun roller buna göre bulunur.", "Separate with commas. Matching roles are found from these.")} />
      <TextField name="website" type="url" label={t("Web sitesi", "Website")} value={d?.website} placeholder="https://" />
      <fieldset><legend className="label">{t("Çalışma alanları", "Fields of work")}</legend><p className="hint mb-2">{members}</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">{Object.entries(FIELDS).map(([k, label]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name="fields" value={k} defaultChecked={m?.fields.includes(k)} className="size-4.5 accent-accent" />{pick(label, lang)}</label>)}</div></fieldset>
      <TextArea name="experience" label={t("Deneyim", "Experience")} value={m?.experience} hint={members} />
      <div><label className="label" htmlFor="weekly_hours">{t("Haftalık uygunluk (saat)", "Weekly availability (hours)")}</label><input id="weekly_hours" name="weekly_hours" type="number" min={1} max={80} defaultValue={m?.weekly_hours ?? ""} className="field max-w-32" /><p className="hint">{members}</p></div>
      <TextField name="github" type="url" label="GitHub" value={l?.github} placeholder="https://github.com/" hint={t("Yalnızca kabul edilen başvurunun karşı tarafı görür. Başvururken istersen daha önce gösterebilirsin.", "Visible only to the other side of an accepted application, unless you choose to show it when applying.")} />
      <TextField name="linkedin" type="url" label="LinkedIn" value={l?.linkedin} placeholder="https://www.linkedin.com/in/" hint={t("GitHub ile aynı kural geçerlidir.", "The same rule applies.")} />
      <button className="btn btn-primary">{t("Profili kaydet", "Save profile")}</button>
    </ActionForm>
  );
}
