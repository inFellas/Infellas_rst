# Kararlar

Dokümanda açık bırakılan veya uygulanırken seçilmesi gereken noktalar.

## Reşit'in kararları

- Site sıfırdan kuruldu. Eski Infellas veritabanı silinip yerine yenisi kurulur.
- Yayın Cloudflare'ın ücretsiz planında ve ücretsiz `workers.dev` adresinde. Alan adı ve satın alma yok. Ücretsiz planın işlemci sınırı bilinerek seçildi (aşağıda, Barındırma).
- Aday isterse başvururken GitHub ve LinkedIn bağlantılarını kurucuya gösterebilir.
- Üye özel bir mesajı şikâyet edebilir. Yönetici yalnızca o mesajı görür.
- Forum ana daldır. 16. bölümdeki forum ve forum yönetimi maddeleri bu sürümdedir. E-posta bildirimleri sonraya kaldı.

## Reşit adına verilen kararlar

**Tasarım**
- İlk sade tasarımı Reşit beğenmedi: görsel, hareket ve etkileşim yoktu, yazı tipi sıradandı. Site baştan tasarlandı.
- Görsel dünya logodan geliyor: "if" harflerinin yuvarlak çizgisi 3B sırlı borulara dönüştü. Renkler İznik çinisinden: kobalt, turkuaz, mercan, safran.
- Ana sayfanın başlığı "Ya tutarsa?" (Reşit'in isteği). Logodaki top turuncu (Reşit'in seçimi); tarih çubuğunun topu, giriş sayfası ve sekme simgesi de aynı renkte.
- Ana sayfada canlı 3B sahne var. Karolar farenin altında döner, tıklayınca dalga yayılır. Cihaz yetişemezse, veri tasarrufu açıksa veya hareket azaltma seçiliyse aynı sahnenin resmi görünür.
- Ana sayfadaki "if" tutulup her yöne 360 derece döndürülür, bırakınca yerine döner (Reşit'in isteği). Telefonda yana kaydırma veya kısa süre basılı tutma harfi alır; hızlı dikey kaydırma sayfayı kaydırır.
- Son tarih çubuğu sürüklenir ve o süre içinde kapanan fırsatlar yanar. Fikirden ekibe giden yol kaydırdıkça ilerler. Karttan ayrıntıya geçerken görsel büyüyerek açılır.
- Kendi görseli olmayan her fırsat, startup, etkinlik ve profil kendine özgü bir duvar kesiti alır. Fotoğrafsız üye, logodaki nokta gibi sırlı bir top olur.
- Yusuf Mete Aloğlu'nun `inFellas/infellas-next` deposunda geliştirdikleri 29 Aralık'ta birleştirildi: ana sayfada "Bugün ne arıyorsun?" keşif alanı, Fikir Atölyesi ve 60 saniyelik sunum provası, hızlı arama (Ctrl/⌘ K), kayıtlı aramalar, takvime ekleme, dil dalgası, sürüklenebilen top. Reşit'in kararıyla "Ya tutarsa?" başlığı bizden kaldı, geri kalanında onun sürümü esas alındı. `inFellas/infellas-web` örnek verili eski bir tanıtım olduğu için alınmadı.
- Yazı tipi Mona Sans (ücretsiz, siteyle birlikte sunulur). Yuvarlak uçlu biçim yalnızca basılan şeylerde kullanılır.
- Görseller bu iş için üretildi. Stok görsel veya ücretli hizmet kullanılmadı.

**Barındırma**
- Cloudflare'ın ücretsiz planında bir istek en çok 10 ms işlemci süresi kullanabilir. Yerel ölçümde ana sayfa, fırsatlar ve forumun hazırlanması ziyaretçide 11-16 ms, üyede 14-23 ms sürdü. Cloudflare kısa taşmalara çoğunlukla izin verir, ama kalabalık anda bir sayfa 1102 hatası verebilir.
- Bu yüzden giriş yapmamış ziyaretçinin sayfası hazırlandıktan sonra 1 dakika önbellekte durur ve oradan sunulur (`worker/index.js`). Üyelerin sayfası hiçbir zaman önbelleğe alınmaz.
- Bağlantılar önceden yüklenmez. Next.js kendi hâlinde bir forum sayfasında 30 kadar ek istek yapıyordu; ücretsiz planda günde 100.000 istek hakkı var.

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
