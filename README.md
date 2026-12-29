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
| `npm run test:db` | Yetki kurallarını yerel veritabanında dener |
| `npm run db:reset` | Yerel veritabanını sıfırdan kurar |
| `npm run cf:build`, `npm run cf:preview` | Siteyi Cloudflare için derler ve yerelde öyle çalıştırır |

## Yayına alma

1. **Veritabanı:** `supabase/migrations` içindeki dosyalar sırayla Supabase projesine uygulanır (`npx supabase link`, sonra `npx supabase db push`).
2. **Cloudflare:** Workers & Pages > Create > *Import a repository* ile bu depo seçilir.

   | Alan | Değer |
   | --- | --- |
   | Project name | `infellas` (`wrangler.jsonc` içindeki adla aynı olmalı) |
   | Production branch | `main` |
   | Build command | `npm run cf:build` |
   | Deploy command | `npx wrangler deploy` |
   | Build variables | `.env.example` içindeki üç değişken |

   Değişkenler **derleme** değişkenidir (Settings > Build > Build variables and secrets) ve değişince site yeniden derlenmelidir. Hiçbir anahtar depoya yazılmaz. Node sürümü `.node-version` dosyasından okunur.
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
- `worker`, `wrangler.jsonc`, `open-next.config.ts`: Cloudflare kurulumu ve ziyaretçi sayfalarının önbelleği
- `supabase/migrations`: tablolar, kurallar, yetkiler, forum bölümleri ve ilk fırsatlar

Sitede ayrıcalıklı anahtar yoktur. Bütün yetkiler veritabanındaki satır kurallarıyla uygulanır.
