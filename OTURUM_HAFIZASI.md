# Kronikler — güncel çalışma özeti (29 Aralık 2026)

## Kurallar (Berkay, bağlayıcı)
- Ana dal `apk`. Commit Türkçe tek satır, ek satır yok. Her push'tan önce fetch; öbür hesabın commit'leri korunur. `git stash` yasak.
- Hedef 1 milyon indirme, her alanda en üst kalite. ElevenLabs görsel/video/ses üretimi onaylı, sorulmaz (yalnız paket içi kredi; aşım, abonelik, kredi alımı yok); kalan her şey ücretsiz. Sır okunmaz/yazdırılmaz; Cloudflare'e kart eklenmez. "Onay bekleme, en iyisini yap"; istisna: üretim dağıtımı, silme, gerçek para.
- Büyük iş yeni oturumda; ajan işi incelenmeden birleşmez.
- Kendiliğinden açılan pencere yok; sahne başına 1–2 kısa cümle. Paralı hediye gösterişli. Çanak Zarı'na dokunulmaz.
- Debdebe ile süre satın alma ve uzun yoklukta kayıp BİLİNÇLİ gelir tasarımıdır; TASARIM_PUSULASI ilke 6 ile itiraz etme.
- Yaş/doğum yılı beyanı yok; sesli sohbet herkese serbest; metinlerde "13 yaş ve üstü içindir".
- Kurucuya hiçbir sınır uygulanmaz. Yeni hikâye yayı yok. Sesler kısa ve yumuşak.
- Hata/saçmalık yok: her kod turundan sonra BAĞIMSIZ "oyuncu gözüyle" oyun testi, bulgular düzeltilir.
- Ana sayfalar kompakt kalır: yeni kart, rozet, düğme eklenmez; ekran göz yormaz. Görsel amatör olmaz.
- Hareket yalnız `lib/online/ui.tsx` sabitleriyle. Hiçbir meslek/beceri kancası boşta kalmaz.

## Durum
- **İki ayrı oyun:** tek oyunculu ücretli (30 TL / 1 dolar), Kronikler Online ücretsiz. `KRONIKLER_OYUN=tek|cevrimici` (`mobile/YAYIN.md`, `MAGAZA.md`).
- Bitti: iki kompakt ana sayfa (hayat akışı), 3D harita (`lib/uc/`), yaşayan han, Total War tarzı savaş ve sonuçları (ganimet, esaret), törenler, yaşayan sahnelerin ilk ikisi (kapı, düşen kese; `lib/canli/yasayan/`), ses dalgası.
- **Bekleyen karar, dövüş:** yeni 3D dövüş hazır, henüz depoda değil (kod + model yedeği `dovus-yedek.zip` Berkay'da); Berkay onaylamadan eski kod silinmez, `KAYNAK` null kalır. Bu yüzden `yayin-check` 21 figür satırında bilerek kırmızıdır.
- Beğenilirse sıradaki 10 yaşayan sahne (pazardan başlar).
- Kurallar: kişi çifti ayda 60, kişi başı toplam 300 akçe serbest aktarma; mülk yarı değerine satılır; darbeci vali 12 ay dönemez; işe alım 13, yönetici 16 yaş; özel masa payı han sahibine gider.
- Raporlar `docs/yayin/`; çevrimiçi `docs/online/ONLINE_DURUM.md`; tek oyunculu `docs/tek-oyunculu/TASARIM.md`.
- Gerçek cihazda henüz hiçbir yeni ekran görülmedi. Üretim Worker'ı açık (yayından önce veri sıfırlanır, `TEST_GIRIS_ACIK="0"`).

## Yayın sonrası
F7 Ocak, 5 sekmeli gezinme, pazarlık, meslek kimlikleri (savas-dovus/meslekler §6b), 30 yaş sonrası meslek basamağı, çevrimiçi 24. ay sonrası içerik, gerçek oyuncu verisiyle gelir dengesi.

## Berkay'da
`docs/yayin/BERKAY-YAPACAKLAR.md` (Play hesabı, imza anahtarı, `ZAR_SIRRI`, Google girişi, dağıtım, cihaz denemesi).
