# Infellas

Öğrenci kurucuların yarışma ve destekleri takip ettiği, startup'ını tanıttığı, ekip arkadaşı bulduğu, forumda soru sorduğu ve ekibiyle çalıştığı site. Türkçe ve İngilizce çalışır.

Next.js, Supabase (hesaplar, veritabanı, görseller, canlı mesaj) ve Tailwind CSS ile yazıldı. Alınan kararlar: [docs/KARARLAR.md](docs/KARARLAR.md)

## Bilgisayarında çalıştırma

Node.js 22 ve Docker gerekir.

```bash
npm install
npm run db:start        # yerel veritabanı; adresleri ve anahtarları ekrana yazar
cp .env.example .env.local   # ekrandaki API URL ve Publishable key değerlerini yaz
npm run dev             # http://localhost:3000
```

Yerelde gönderilen e-postalar http://127.0.0.1:54324 adresinde görünür.

| Komut | Ne yapar |
| --- | --- |
| `npm run lint`, `npm run typecheck` | Kod denetimi |
| `npm test` | Yetki kurallarını yerel veritabanında dener |
| `npm run build`, `npm start` | Siteyi yayındaki gibi derler ve çalıştırır |
| `npm run test:site` | Üyelikten hesap silmeye kadar bütün akışları gerçek tarayıcıda dener (`npm start` açıkken, Chrome gerekir) |
| `npm run db:reset` | Yerel veritabanını sıfırdan kurar |

Aynı denetimler her gönderimde GitHub'da da kendiliğinden çalışır (`.github/workflows/kontrol.yml`).

## Yayına alma

Site sıradan bir Next.js uygulamasıdır, belli bir barındırma hizmetine bağlı değildir. Node.js 22 çalıştıran her yerde açılır: `npm ci`, `npm run build`, `npm start`.

1. **Veritabanı:** `supabase/migrations` içindeki dosyalar sırayla Supabase projesine uygulanır (`npx supabase link`, sonra `npx supabase db push`).
2. **Üç ortam değişkeni**, derlemeden önce barındırma hizmetinin ayarlarına girilir. Biri eksikse derleme durur ve hangisi olduğunu yazar. Değişince site yeniden derlenmelidir. Hiçbir anahtar depoya yazılmaz.

   | Ad | Değer |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > Data API > Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API Keys > Publishable key |
   | `NEXT_PUBLIC_SITE_URL` | Sitenin adresi, sonunda `/` olmadan |

   **Vercel'de:** Add New > Project ile bu depo seçilir, başka ayar değişmez. Değişkenler Settings > Environment Variables bölümündedir. Veritabanı İrlanda'da olduğu için Settings > Functions > *Function Region* da Dublin (`dub1`) olmalı; uzak bir bölge her sayfayı belirgin yavaşlatır. Vercel'in ücretsiz planı ticari kullanıma kapalıdır.
3. **Supabase, Authentication > URL Configuration:** *Site URL* sitenin adresi olur. *Redirect URLs* listesine `https://SITE-ADRESI/**` eklenir.
4. **Supabase, Authentication > Sign In / Providers:** *Confirm email* açık, en kısa şifre 8, *Allow manual linking* açık olmalı.
5. **Supabase, Authentication > Emails:** `supabase/templates` içindeki üç şablon ilgili kutulara yapıştırılır (Confirm signup, Reset password, Change email address). Konu satırı dosyanın ilk satırında yazar. *SMTP Settings* bölümüne bir e-posta hesabı girilir; Supabase'in kendi e-posta hizmeti yalnızca deneme içindir ve üyelere e-posta göndermez.

### Google ve GitHub ile giriş

Düğmeler, yöntem Supabase'de açılınca sitede kendiliğinden görünür. İki hizmette de geri dönüş adresi `https://PROJE.supabase.co/auth/v1/callback` olur.

- **GitHub:** Settings > Developer settings > OAuth Apps > New OAuth App. Oluşan *Client ID* ve *Client secret*, Supabase'de Authentication > Sign In / Providers > GitHub alanına girilir.
- **Google:** console.cloud.google.com > APIs & Services > Credentials > Create OAuth client ID > Web application. Oluşan değerler Supabase'de Google alanına girilir.

### Yönetici yetkisi

Yetki yalnızca veritabanından verilir. Önce sitede hesap aç, sonra Supabase > SQL Editor'da çalıştır:

```sql
insert into public.admins (user_id) select id from auth.users where email = 'ADRESIN';
```

## Yapı

- `src/app`: sayfalar ve `actions` altında form işlemleri
- `src/components`, `src/lib`: ortak parçalar
- `src/proxy.ts`, `next.config.ts`: oturum yenileme ve güvenlik başlıkları
- `supabase/migrations`: tablolar, kurallar, yetkiler, forum bölümleri, ilk fırsatlar ve sınırlar
- `tests`: veritabanı kuralları, `tests/site` altında tarayıcı testleri

Sitede ayrıcalıklı anahtar yoktur. Bütün yetkiler veritabanındaki satır kurallarıyla uygulanır.
