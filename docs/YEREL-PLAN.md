# Infellas • Ana sayfadan ilk adıma

Amaç, ilk ziyaretçinin fırsat, ekip, startup veya forum içinde kendine uygun bir başlangıç bulması. Mevcut İznik renkleri, Mona Sans, 3B borular, kayıtlı aramalar, dil seçimi ve hesap akışları korunacak.

## Araştırmadan uygulamaya

- [Devpost](https://devpost.com/hackathons/) tarih ve konu üzerinden keşif sunuyor. Infellas'ta aynı soruyu ilk ekrandan ulaşılabilen tür ve süre seçimlerine bağla.
- [YC Co-Founder Matching](https://www.ycombinator.com/cofounder-matching) tercihleri eşleşmenin başlangıcı olarak kullanıyor. Bizde ziyaretçi rol ve çalışma biçimini seçsin. Sonuçlar mevcut ilan filtrelerinden gelsin. Uyum puanı üretme.
- [web.dev](https://web.dev/articles/animations-guide) hareketlerde çizim yükünü sınırlamayı öneriyor. Geçişlerde konum, ölçek ve saydamlık kullan. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) doğrultusunda hareket tercihini gözet.

## Uygulama sırası ve kabul ölçütleri

1. Açılışta mevcut görsel kimliği koru. Keşif bölümünü ilk ekranın altında göster. Karolar arada bir uyumlu bir dalga oluştursun. Kullanıcının kontrolü öncelikli olsun. Hareket azaltma açıkken sabit resim kalsın.
2. Dört hedefli keşif alanı kur. Fırsat türü ve süre, rol ve çalışma biçimi, startup alanı ve aşama, forum konusu ve çözüm durumu için mevcut parametreleri kullan. Kullanıcı seçimleri arasında geçiş yapabilsin ve filtreleri temizleyebilsin. Boş kriterleri URL'ye ekleme.
3. Beş adımlı hikâyede her adımı ilgili sayfaya bağla. İlerlemeyi göster. Klavye ve mobil ekranları gözet. İçerik bağlantılarını oturum denetimi olan mevcut rotalara yönlendir.
4. Tarihi belli fırsat ve etkinliklere yerel takvim indirmesi ekle. Son tarihleri tam gün, etkinlikleri saat dilimi korunarak kaydet. Geçmiş içerikleri ve sürekli açık fırsatları hariç tut.
5. Veritabanı olmadan boş kalan alanlarda ziyaretçinin kullanabileceği bir sonraki adımı göster. Üye, ilan veya etkinlik sayısı uydurma.
6. Türkçe ve İngilizce arayüzlerde 320–1440 px, klavye, hareket azaltma, filtre bağlantıları, mevcut arama ve kaydetme davranışı, takvim çıktısı ve derleme kontrollerini çalıştır.

## Yayından önce

Yerel Supabase verileriyle sonuç doğruluğu, oturumlar, mesajlaşma ve takvim bağlantılarını gerçek kayıtlarla tekrar kontrol et. Bu çalışmada üretim verisine, veritabanı şemasına ve GitHub'a yazma.

## İncelemede eklenen adım

İlk fikrini yazmak isteyen ziyaretçi, yeni startup formuna erişmeden önce giriş yapmak zorunda. Fikir Atölyesi sayfasında hesabı olmadan beş alanı doldurabilsin, taslağı sekmesinde saklasın, metin dosyasını indirebilsin. Yeni startup formuna aktarımı kullanıcı seçsin, yalnızca boş alanlar dolsun. Mevcut bir startup düzenlenirken taslağı gösterme. Giriş ve yayın kurallarına dokunma.

## Yerel kontrol notları

- Mavi açılış bölümü ekran yüksekliğini kaplıyor. Keşif bölümüne kaydırarak ulaşılabiliyor. İlk iki ekran topluluk verilerinin tamamını beklemiyor.
- Hareket azaltma açıkken sabit görsel, WebGL çalışmadığında hafif hareketli görsel gösteriliyor. TR/EN seçimi düğmeden başlayan dalgayla geçiş yapıyor.
- Son tarih kadranında bugün, 7, 30 ve 90 gün seçimleri bulunuyor. Kaydırıcıdaki ara değer de sonuç listesine aktarılıyor. 200 kaydı aşan görünümde sınır belirtiliyor.
- [Takvim dosyası biçimi](https://www.rfc-editor.org/rfc/rfc5545) için gün, saat dilimi, metin kaçışları ve UTF-8 satır uzunluğu denetlendi. Tarayıcı indirmeleri ayrı bir test sunucusundaki geçici kayıtlarla denendi.
- Fikir Atölyesi sekme depolamasını kullanıyor. Beş yanıt tamamlandığında dört kartlı sessiz prova açılıyor. Kullanıcı metni indirebilir, kopyalayabilir veya taslağı silebilir. Prova zamanlayıcısı 60 saniye, mikrofon kullanılmıyor.
- Yerel tarayıcı testleri geliştirme sunucusunu 3000 numaralı bağlantı noktasında bekliyor. Node 22 ile çalıştır. Playwright'ın varsayılan Chromium kurulumu yoksa CHROMIUM_PATH ile yürütülebilir dosyayı belirt.

```sh
node tests/landing.mjs
node tests/language-wave.mjs
node tests/discovery.mjs
node tests/studio.mjs
node --experimental-strip-types --test tests/calendar.mjs
npm run lint
npm run typecheck
npm run build
```

### Sonraki doğrulama

Gerçek oturumla yeni startup formunda boş alanlara aktarım, önceden doldurulan alanların korunması ve formun kullanıcı onayı olmadan gönderilmemesi kontrol edilmeli. Gerçek Supabase verileriyle filtre sayıları, üyelik ve yetki testleri henüz çalıştırılmadı.
