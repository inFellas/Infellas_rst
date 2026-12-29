import Link from "@/components/link";
import { Band } from "@/components/art/art";
import { getT } from "@/lib/i18n";
import { pick, type Label } from "@/lib/lang";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("Gizlilik politikası", "Privacy policy"), description: t("Infellas hangi veriyi neden tutar, kim görür ve nasıl silinir.", "What Infellas stores and why, who sees it and how it is deleted.") };
}

const DATA: [Label, Label, Label][] = [
  [["E-posta adresi ve şifre", "E-mail address and password"], ["Giriş yapman ve hesabını kurtarman için. Şifre okunamaz biçimde saklanır.", "To sign in and recover your account. The password is stored in unreadable form."], ["E-postayı sen ve yönetici görür. Şifreyi kimse göremez.", "You and the admin see the e-mail. Nobody can see the password."]],
  [["Ad, kullanıcı adı, fotoğraf", "Name, username, photo"], ["Yazdıklarının kime ait olduğu bilinsin diye.", "So people know who wrote what."], ["Herkes", "Everyone"]],
  [["Unvan, tanıtım, şehir, beceriler, web sitesi", "Title, introduction, city, skills, website"], ["Ekip arayanlar seni bulabilsin diye. İsteğe bağlıdır.", "So teams can find you. Optional."], ["Herkes; istersen yalnızca üyeler", "Everyone, or members only if you choose"]],
  [["Çalışma alanları, deneyim, haftalık uygunluk", "Fields of work, experience, weekly availability"], ["Ekip eşleşmesi için. İsteğe bağlıdır.", "For team matching. Optional."], ["Giriş yapmış üyeler", "Signed-in members"]],
  [["GitHub ve LinkedIn bağlantıları", "GitHub and LinkedIn links"], ["Kabulden sonra iletişim kurabilmeniz için. İsteğe bağlıdır.", "So you can reach each other after acceptance. Optional."], ["Kabul edilen başvurunun iki tarafı. Başvururken izin verirsen o kurucu da görür.", "Both sides of an accepted application. If you allow it when applying, that founder sees them too."]],
  [["Startup, rol, güncelleme, yorum, etkinlik, forum yazısı", "Startups, roles, updates, comments, events, forum posts"], ["Yayımlamak istediğin içerik.", "Content you chose to publish."], ["Herkes", "Everyone"]],
  [["Başvurular ve başvuru mesajları", "Applications and their messages"], ["Ekip başvurusunun yürümesi için.", "To run the application."], ["Başvuran ve kurucu. Yönetici yalnızca kimin nereye başvurduğunu ve sonucu görür.", "The applicant and the founder. The admin sees only who applied where and the outcome."]],
  [["Çalışma alanı ve ekip mesajları", "Workspace and team messages"], ["Ekip olarak çalışmanız için.", "So your team can work together."], ["Kurucu ve ekip", "The founder and the team"]],
  [["Takip, kaydedilen fırsat, bildirim, forumda okuduğun konular", "Follows, saved opportunities, notifications, forum topics you have read"], ["Sana ait listeleri ve bildirimleri göstermek için.", "To show your own lists and notifications."], ["Yalnızca sen", "Only you"]],
  [["Forum oyları, tepkiler, etkinlik katılımı", "Forum votes, reactions, event attendance"], ["Toplam sayıları göstermek için.", "To show totals."], ["Kimin yaptığını yalnızca sen, toplamı herkes", "Only you see it is yours; everyone sees the total"]],
  [["Şikâyetler", "Reports"], ["Uygunsuz içeriği incelemek için.", "To review inappropriate content."], ["Yönetici. Özel bir mesaj şikâyet edilirse yönetici yalnızca o mesajı görür; metin, şikâyet sonuçlanınca silinir.", "The admin. If a private message is reported, the admin sees only that message, and its text is deleted once the report is resolved."]],
];

export default async function Page() {
  const { t, lang } = await getT();
  const p = (tr: string, en: string) => <p>{t(tr, en)}</p>;
  return (
    <article><Band art={{ wall: "turq", icon: "shield-check" }} title={t("Gizlilik politikası", "Privacy policy")} about={t("Son güncelleme: 29 Aralık 2026", "Last updated: 29 December 2026")} /><div className="wrap pt-12"><div className="max-w-[52rem] space-y-9 [&_h2]:mb-2 [&_p+p]:mt-3 [&_p]:max-w-[68ch]">
      <header>
        <p className="text-[1.15rem]">{t("Verini satmayız, reklam göstermeyiz ve seni takip etmeyiz. Aşağıda neyi neden tuttuğumuz, kimin gördüğü ve nasıl sileceğin yazar.", "We do not sell your data, show ads or track you. Below is what we store and why, who sees it and how you delete it.")}</p></header>
      <section><h2>{t("Hangi veriyi neden tutuyoruz, kim görüyor?", "What we store, why, and who sees it")}</h2>
        <ul className="rows mt-4">{DATA.map(([what, why, who]) => <li key={what[0]} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[1fr_1.4fr]"><p className="font-semibold">{pick(what, lang)}</p><div><p>{pick(why, lang)}</p><p className="mt-1! text-ink-2"><span className="font-medium">{t("Görenler:", "Seen by:")}</span> {pick(who, lang)}</p></div></li>)}</ul></section>
      <section><h2>{t("Google veya GitHub ile giriş", "Signing in with Google or GitHub")}</h2>{p("Bu hizmetlerden yalnızca adını, doğrulanmış e-posta adresini ve hesap kimliğini alırız. Dosyalarına, kodlarına veya kişilerine erişmeyiz.", "From these services we receive only your name, verified e-mail address and account ID. We do not access your files, code or contacts.")}</section>
      <section><h2>{t("Çerezler", "Cookies")}</h2>{p("Yalnızca oturumunu açık tutan, dil seçimini ve açılış animasyonunu gördüğünü hatırlayan çerezler kullanılır. Reklam veya izleme çerezi yoktur.", "Only cookies that keep you signed in, remember your language and remember that you have seen the opening animation are used. There are no advertising or tracking cookies.")}</section>
      <section><h2>{t("Tarayıcında kalanlar", "What stays in your browser")}</h2>{p("Kaydettiğin aramalar yalnızca bu tarayıcıda, Fikir Atölyesi taslağın ve yarım kalan forum yazıların da kendi cihazında tutulur. Bunlar bize gönderilmez. Taslağı ve aramaları istediğin zaman silebilirsin.", "Your saved searches stay in this browser, and your Idea Studio draft and unfinished forum posts stay on your device. None of it is sent to us. You can delete the draft and the searches at any time.")}</section>
      <section><h2>{t("Veriler nerede duruyor?", "Where is the data kept?")}</h2>{p("Hesaplar, veritabanı ve görseller Supabase'in Avrupa'daki (İrlanda) sunucularında tutulur. Supabase ve sitenin yayımlandığı barındırma hizmeti, hizmeti çalıştırmak ve kötüye kullanımı önlemek için IP adresi gibi teknik kayıtları kısa süre saklayabilir.", "Accounts, the database and images are kept on Supabase servers in Europe (Ireland). Supabase and the service that hosts the site may keep technical records such as IP addresses for a short time, to run the service and prevent abuse.")}</section>
      <section><h2>{t("Verini indirme ve silme", "Downloading and deleting your data")}</h2>
        <p><Link className="link" href="/ayarlar/hesap/">{t("Hesap ve güvenlik", "Account and security")}</Link> {t("sayfasından bütün verini tek dosyada indirebilir ve hesabını silebilirsin.", "lets you download all your data in one file and delete your account.")}</p>
        {p("Hesabını sildiğinde profilin, startup'ların, başvuruların ve yüklediğin görseller hemen ve kalıcı olarak silinir. Forum yazıların, yorumların ve başka ekiplerde yazdıkların, konuşmalar bozulmasın diye \"Silinmiş üye\" adıyla kalır ve seninle ilişkilendirilmez. Bunların da silinmesini istersen hesabını kapatmadan önce tek tek silebilirsin. Yedek kopyalar, barındırma hizmetinin yedekleme süresi dolunca silinir.", "When you delete your account, your profile, startups, applications and uploaded images are deleted at once and for good. Your forum posts, comments and what you wrote in other teams stay under the name \"Deleted member\" so conversations still make sense, and are no longer linked to you. If you want those gone too, delete them before closing your account. Backup copies are removed when the hosting service's backup period ends.")}</section>
      <section><h2>{t("Hakların", "Your rights")}</h2>{p("6698 sayılı KVKK ve GDPR'a göre verini öğrenme, düzeltme, silme ve işlenmesine itiraz etme hakkın vardır. Bunların çoğunu ayarlardan kendin yapabilirsin.", "Under Turkish law no. 6698 (KVKK) and the GDPR you have the right to access, correct, delete and object to the processing of your data. You can do most of this yourself in settings.")}</section>
      <section><h2>{t("Değişiklikler", "Changes")}</h2>{p("Bu politika değişirse yeni hâli ve tarihi bu sayfada yayımlanır.", "If this policy changes, the new version and its date are published on this page.")}</section>
    </div></div></article>
  );
}
