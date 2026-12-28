import { savePreferences } from "@/app/actions/account";
import { Check } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { LangPicker } from "@/components/lang-picker";
import { getT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { NOTIFICATION_KINDS } from "@/lib/options";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Tercihler", "Preferences") }; }

export default async function Page() {
  const viewer = await requireViewer("/ayarlar/tercihler/");
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data: d } = await s.from("profile_details").select("members_only").eq("user_id", viewer.id).maybeSingle();
  return (
    <>
      <LangPicker />
      <ActionForm action={savePreferences} className="mt-9 space-y-9">
        <section className="space-y-3"><h2>{t("Görünürlük", "Visibility")}</h2>
          <Check name="seeking_team" on={viewer.seeking_team} label={t("Ekip arıyorum", "I am looking for a team")} hint={t("Ekip bul sayfasındaki Kişiler listesinde görünürsün.", "You are listed under People in Find a team.")} />
          <Check name="members_only" on={d?.members_only} label={t("Profilimi yalnızca üyelere göster", "Show my profile to members only")} hint={t("Ziyaretçi yalnızca adını, kullanıcı adını ve fotoğrafını görür.", "Visitors see only your name, username and photo.")} />
        </section>
        <section className="space-y-3"><h2>{t("Bildirimler", "Notifications")}</h2>
          {Object.entries(NOTIFICATION_KINDS).map(([k, label]) => <Check key={k} name="notify" value={k} on={!viewer.muted.includes(k)} label={pick(label, lang)} />)}
        </section>
        <button className="btn btn-primary">{t("Tercihleri kaydet", "Save preferences")}</button>
      </ActionForm>
    </>
  );
}
