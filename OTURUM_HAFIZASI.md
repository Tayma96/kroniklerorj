# Kronikler — güncel çalışma özeti (23 Aralık 2026)

## Kurallar (Berkay, bağlayıcı)
- Ana dal `apk`. Commit Türkçe tek satır, ek satır yok. Her push'tan önce fetch; öbür hesabın commit'leri korunur. `git stash` yasak.
- Hedef 1 milyon indirme, her alanda en üst kalite. ElevenLabs görsel/video/ses üretimi onaylı, sorulmaz (yalnız paket içi kredi; aşım, abonelik, kredi alımı yok); kalan her şey ücretsiz. Sır okunmaz/yazdırılmaz; Cloudflare'e kart eklenmez. "Onay bekleme, en iyisini yap"; istisna: üretim dağıtımı, silme, gerçek para.
- Büyük iş yeni oturumda; aynı anda tek Opus ajanı (+bir Sonnet); ajan ara kaydı oturum dalına iter.
- Debdebe ile süre satın alma ve uzun yoklukta kayıp BİLİNÇLİ gelir tasarımıdır; TASARIM_PUSULASI ilke 6 ile itiraz etme.
- Yaş/doğum yılı beyanı yok; sesli sohbet herkese serbest; metinlerde "13 yaş ve üstü içindir".
- Kurucuya hiçbir sınır uygulanmaz. Yeni hikâye yayı yok. Sesler kısa ve yumuşak.
- Hata/saçmalık yok: her kod turundan sonra BAĞIMSIZ "oyuncu gözüyle" oyun testi, bulgular düzeltilir.
- Ana sayfalar kompakt kalır: yeni kart, rozet, düğme eklenmez; ekran göz yormaz. Görsel amatör olmaz.
- Hareket yalnız `lib/online/ui.tsx` sabitleriyle. Hiçbir meslek/beceri kancası boşta kalmaz.

## Durum
- Tek depo, iki uygulama: `KRONIKLER_OYUN=tek|cevrimici` (`mobile/YAYIN.md`, `MAGAZA.md`).
- Yayın hazırlığının kod kısmı bitti. 23 Aralık ikinci tur: yeni simge ve açılış (`lib/acilis.tsx`, közden yanan taş mühür; `scripts/gorsel/muhur.py`), 12 hareketli çekimlik sinematik (`assets/sinematik/KAYNAK.md`), yaşayan sahneler (`lib/yasayan-sahne.tsx`), tek oyunculu yeraltı ağacı ve çevrimiçi Arka Sokak (suç, iz sürme, kadı).
- Bağımsız oyun testleri: tek oyunculu 4, çevrimiçi 4 tur; bulgular kapatıldı. Sayfa resimleri `lib/screen-design.ts` ve `lib/online/sayfa-gorsel.ts`te (27 sahne, `assets/arka/KAYNAK.json`).
- Son kurallar: oyuncu evliliği; kişi çifti ayda 60, kişi başı toplam 300 akçe serbest aktarma; eş payı ve ortak çocuk emaneti aynı sınırda; mülk yarı değerine satılır; darbeci vali 12 ay dönemez; teveccüh yalnız uygulanan etkiyi gösterir.
- Raporlar `docs/yayin/`. Çevrimiçi: `docs/online/ONLINE_DURUM.md`, `ETKINLIKLER.md`; tek oyunculu: `docs/tek-oyunculu/TASARIM.md`.
- Gerçek cihazda henüz hiçbir yeni ekran görülmedi (yalnız tarayıcı önizlemesi).
- Üretim Worker'ı `kronikler-online` açık (yayından önce veri sıfırlanır, `TEST_GIRIS_ACIK="0"`). E-posta girişi taslağı `eposta-giris-taslak` dalında.

## Yayın sonrası
F7 Ocak, 5 sekmeli gezinme, pazarlık, meslek kimlikleri (savas-dovus/meslekler §6b), 30 yaş sonrası meslek basamağı, çevrimiçi 24. ay sonrası içerik, gerçek oyuncu verisiyle gelir dengesi.

## Berkay'da
`docs/yayin/BERKAY-YAPACAKLAR.md` (Play hesabı, imza anahtarı, `ZAR_SIRRI`, Google girişi, dağıtım, cihaz denemesi).
