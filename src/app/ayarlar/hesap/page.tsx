import { deleteAccount, removeLogin } from "@/app/actions/account";
import { CloseOtherSessions, EmailChange, LinkProvider, PasswordChange, PasswordField, ProviderIcon } from "@/components/auth";
import { Check } from "@/components/fields";
import { ActionButton, ActionForm, Reveal } from "@/components/form";
import { getT } from "@/lib/i18n";
import { enabledProviders } from "@/lib/providers";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Hesap ve güvenlik", "Account and security") }; }

export default async function Page() {
  const viewer = await requireViewer("/ayarlar/hesap/");
  const [{ t }, s, on] = await Promise.all([getT(), db(), enabledProviders()]);
  const [{ data: user }, { data: hasPassword }] = await Promise.all([s.auth.getUser(), s.rpc("has_password")]);
  const linked = new Set(user.user?.identities?.map((i) => i.provider));
  const count = ["google", "github"].filter((p) => linked.has(p)).length + (hasPassword ? 1 : 0);
  const remove = (method: string, name: string) => count > 1 && <ActionButton className="btn btn-sm" action={removeLogin.bind(null, method)} confirm={{ title: t(`${name} kaldırılsın mı?`, `Remove ${name}?`), body: t("Bu yöntemle artık giriş yapamazsın. Sonradan yeniden ekleyebilirsin.", "You can no longer sign in this way. You can add it again later."), yes: t("Kaldır", "Remove") }}>{t("Kaldır", "Remove")}</ActionButton>;
  const providers = (["google", "github"] as const).filter((p) => on.includes(p) || linked.has(p));
  return (
    <div className="space-y-12">
      <section><h2>{t("E-posta", "E-mail")}</h2><p className="mt-1 mb-3">{viewer.email} <span className="text-ink-3">({t("yalnızca sen ve yönetici görür", "only you and the admin see it")})</span></p>
        <Reveal className="btn" label={t("E-postayı değiştir", "Change e-mail")}><EmailChange ask={!!hasPassword} /></Reveal></section>
      <section><h2>{t("Şifre", "Password")}</h2><p className="mt-1 mb-3 text-ink-2">{hasPassword ? t("Şifreni değiştirince diğer cihazlardaki oturumların kapanır.", "Changing it closes your sessions on other devices.") : t("Hesabının şifresi yok. Eklersen e-posta ile de girebilirsin.", "Your account has no password. Add one to sign in with e-mail too.")}</p>
        <Reveal className="btn" label={hasPassword ? t("Şifreyi değiştir", "Change password") : t("Şifre ekle", "Add a password")}><PasswordChange ask={!!hasPassword} /></Reveal></section>
      <section><h2>{t("Giriş yöntemleri", "Sign-in methods")}</h2>
        <ul className="rows mt-3">
          <li className="flex items-center gap-3 py-3"><span className="flex-1">{t("E-posta ve şifre", "E-mail and password")}</span>{hasPassword ? <><span className="tag tag-ok">{t("Açık", "On")}</span>{remove("password", t("Şifreyle giriş", "Password sign-in"))}</> : <span className="tag">{t("Kapalı", "Off")}</span>}</li>
          {providers.map((p) => { const name = p === "google" ? "Google" : "GitHub"; return <li key={p} className="flex items-center gap-3 py-3"><ProviderIcon provider={p} /><span className="flex-1">{name}</span>{linked.has(p) ? <><span className="tag tag-ok">{t("Bağlı", "Connected")}</span>{remove(p, name)}</> : <LinkProvider provider={p} />}</li>; })}
        </ul>
        {count <= 1 && <p className="hint">{t("Son giriş yöntemi kaldırılamaz.", "The last method cannot be removed.")}</p>}
      </section>
      <section><h2 className="mb-3">{t("Oturumlar", "Sessions")}</h2><CloseOtherSessions /></section>
      <section><h2>{t("Verilerin", "Your data")}</h2><p className="mt-1 mb-3 text-ink-2">{t("Profilin, içeriklerin, başvuruların ve mesajların tek dosyada iner.", "Your profile, content, applications and messages in one file.")}</p><a className="btn" href="/ayarlar/veri/" download>{t("Verilerimi indir", "Download my data")}</a></section>
      <section className="border-t border-line pt-7"><h2>{t("Hesabı sil", "Delete account")}</h2>
        <div className="mt-2 mb-4 space-y-2 text-ink-2">
          <p>{t("Kalıcı olarak silinir: profilin, startup'ların ve onların bütün içeriği (roller, başvurular, mesajlar, çalışma alanı), başvuruların ve yüklediğin görseller.", "Deleted for good: your profile, your startups with everything in them (roles, applications, messages, workspace), your applications and the images you uploaded.")}</p>
          <p>{t("\"Silinmiş üye\" adıyla kalır: forum yazıların, yorumların, güncellemelerin, eklediğin etkinlikler ve başka ekiplerde yazdıkların. Bunları silmek istiyorsan önce kendin sil.", "Kept under \"Deleted member\": your forum posts, comments, updates, events you added and what you wrote in other teams. Delete those first if you want them gone.")}</p>
        </div>
        <Reveal className="btn text-nar" label={t("Hesabımı silmek istiyorum", "I want to delete my account")}>
          <ActionForm action={deleteAccount} className="panel space-y-4">
            {hasPassword && <PasswordField label={t("Şifren", "Your password")} />}
            <Check name="sure" label={t("Sonucu anladım. Bunun geri alınamayacağını biliyorum.", "I understand the result and that it cannot be undone.")} />
            <button className="btn btn-danger">{t("Hesabı kalıcı olarak sil", "Delete account for good")}</button>
          </ActionForm>
        </Reveal>
      </section>
    </div>
  );
}
