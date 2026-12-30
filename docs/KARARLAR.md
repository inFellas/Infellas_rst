# Kararlar

Dokümanda açık bırakılan veya uygulanırken seçilmesi gereken noktalar.

## Reşit'in kararları

- Site sıfırdan kuruldu. Eski Infellas veritabanı silinip yerine yenisi kurulur.
- Site belli bir barındırma hizmetine bağlı değildir; nereye bağlanacağını Reşit seçer. Alan adı ve satın alma yok.
- Aday isterse başvururken GitHub ve LinkedIn bağlantılarını kurucuya gösterebilir.
- Üye özel bir mesajı şikâyet edebilir. Yönetici yalnızca o mesajı görür.
- Forum ana daldır. 16. bölümdeki forum ve forum yönetimi maddeleri bu sürümdedir. E-posta bildirimleri sonraya kaldı.

## Reşit adına verilen kararlar

**Tasarım**
- İlk sade tasarımı Reşit beğenmedi: görsel, hareket ve etkileşim yoktu, yazı tipi sıradandı. Site baştan tasarlandı.
- Görsel dünya logodan geliyor: "if" harflerinin yuvarlak çizgisi 3B sırlı borulara dönüştü. Renkler İznik çinisinden: kobalt, turkuaz, mercan, safran.
- Ana sayfanın başlığı "Ya tutarsa?" (Reşit'in isteği). Logodaki top turuncu (Reşit'in seçimi); tarih çubuğunun topu, giriş sayfası ve sekme simgesi de aynı renkte.
- Ana sayfada canlı 3B sahne var. Karolar farenin altında döner, tıklayınca dalga yayılır. Cihaz yetişemezse, veri tasarrufu açıksa veya hareket azaltma seçiliyse aynı sahnenin resmi görünür.
- Ana sayfadaki "if" tutulup her yöne en çok 35 derece döndürülür, bırakınca yerine döner (Reşit'in isteği). Telefonda yana kaydırma veya kısa süre basılı tutma harfi alır; hızlı dikey kaydırma sayfayı kaydırır.
- Ana sayfa her açıldığında 3 saniyelik bir açılış oynar; aşağı kaydırılmışken yenilenirse oynamaz (Reşit'in seçimi): top düşüp seker, çarptığı yerden "if" çizilir ve topu yakalar, "Ya tutarsa?" belirirken logo sahnedeki yerine geçer. Dokununca veya bir tuşa basınca biter, sayfayı bekletmez, hareket azaltma seçiliyse hiç oynamaz. `/?acilis=1` adresi yeniden oynatır. Logonun yeri veya biçimi değişirse `opening.css`, `opening.tsx` ve `public/art/v3/open` da değişmelidir.
- Son tarih çubuğu sürüklenir ve o süre içinde kapanan fırsatlar yanar. Fikirden ekibe giden yol kaydırdıkça ilerler. Karttan ayrıntıya geçerken görsel büyüyerek açılır.
- Kendi görseli olmayan her fırsat, startup, etkinlik ve profil kendine özgü bir duvar kesiti alır. Fotoğrafsız üye, logodaki nokta gibi sırlı bir top olur.
- Yusuf Mete Aloğlu'nun `inFellas/infellas-next` deposunda geliştirdikleri 29 Aralık'ta birleştirildi: ana sayfada "Bugün ne arıyorsun?" keşif alanı, Fikir Atölyesi ve 60 saniyelik sunum provası, hızlı arama (Ctrl/⌘ K), kayıtlı aramalar, takvime ekleme, dil dalgası, sürüklenebilen top. Reşit'in kararıyla "Ya tutarsa?" başlığı bizden kaldı, geri kalanında onun sürümü esas alındı. `inFellas/infellas-web` örnek verili eski bir tanıtım olduğu için alınmadı.
- Yazı tipi Mona Sans (ücretsiz, siteyle birlikte sunulur). Yuvarlak uçlu biçim yalnızca basılan şeylerde kullanılır.
- Görseller bu iş için üretildi. Stok görsel veya ücretli hizmet kullanılmadı.

**Teknik**
- Bağlantının üzerine gelince veya dokununca sayfa önceden istenir, ekrana girince değil. Next.js kendi hâlinde bir forum sayfasında 30 kadar ek istek yapıyordu.
- Üye bilgisi içerdiği için sayfalar önbelleğe alınmaz. Görsellerin adresi değişmedikçe tarayıcıda 1 yıl kalır; yeni görsel yeni klasöre konur (`src/lib/art.ts`).
- Her sayfa kendi güvenlik anahtarıyla gelir ve yalnızca o anahtarı taşıyan betikler çalışır (`src/proxy.ts`).
- Veritabanına tarayıcıdan doğrudan da ulaşılabilir. Bu yüzden bütün kurallar arayüzde değil, `supabase/migrations` içindedir.

**Sınırlar**
- Bir üye saatte en çok 20 başvuru ve 20 rol, 300 oy, takip, tepki ve benzeri işlem yapabilir. Kullanıcı adı günde 5 kez değişir.
- Bir üye en çok 300 görsel ve 60 MB yükleyebilir. Bir haftadır hiçbir yerde kullanılmayan görseller kendiliğinden silinir.
- "infellas", "admin", "moderator" gibi adlar kullanıcı adı olarak alınamaz.
- Kilitli konuyu yazarı da değiştiremez.

**Forum**
- 10 ana bölüm ve 46 alt bölüm. Dokümandaki altı kategori bunların içinde.
- Duyurular bölümüne yalnızca yönetici ve moderatör konu açar.
- İtibar: konuya gelen "Yararlı" oyu 2, yanıta gelen tepki 1, yanıtın çözüm seçilmesi 10 puan.
- Rütbeler: Yeni üye, Üye (10), Katkıcı (50), Deneyimli (200), Uzman (600), Duayen (2000). Beş rozet var.
- Yeni üyelere ilk 3 gün ek sınır: günde 5 konu ve 25 yanıt, bir iletide en fazla 2 bağlantı.
- Moderatör bir alt bölüme, bir ana bölüme veya bütün foruma atanabilir. Yaptıkları kayda geçer.

**Üyelik ve gizlilik**
- E-posta değişikliğinde hem eski hem yeni adres onaylanır.
- Silinen hesabın eklediği etkinlikler ve başka ekiplerde yazdıkları "Silinmiş üye" adıyla kalır.
- Şikâyet edilen özel mesajın metni, şikâyet sonuçlanınca silinir.
- Forum yazılarına yalnızca siteye yüklenen görseller konabilir. Başka siteden görsel, okuyanın IP adresini o siteye açardı.

**Fırsatlar**
- Kayıtlı fırsat için son tarihe 7 gün kala bildirim gider.
- İlk 12 fırsat kurumların kendi sitelerindeki arama sonuçlarından derlendi. Resmî sayfalar açılamadığı için kontrol edilene kadar bütün alanlarda (bulunanlar dâhil), listelerde ve hatırlatmalarda "Doğrulanmalı" yazar. "Son kontrol" tarihi de boştur: yönetici resmî sayfayı açıp bakınca panelden "Bugün kontrol ettim" der; dolu alanlardaki işaret o zaman kalkar, boş alanlardaki kalır.
