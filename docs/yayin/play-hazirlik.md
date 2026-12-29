# Google Play hazırlık kontrol listesi (16 Aralık 2026)

> 29 Aralık: oyun iki ayrı uygulamaya ayrıldı; "Yol A/Yol B" ayrımı ve `EXPO_PUBLIC_ONLINE_GELISTIRME` artık geçerli değil. Güncel bilgi: `mobile/MAGAZA.md`, `mobile/YAYIN.md`.

Kapsam: `com.kronikler.app` için Play'e **ilk kapalı test** yüklemesine giden yol. Salt okuma denetimi; kod değişmedi.
Durum etiketleri: **HAZIR** · **EKSİK** (kod/belge işi, ajan yapabilir) · **BERKAY** (hesap, konsol, sır, para) · **ENGEL** = çözülmeden yükleme/inceleme geçmez.

## 0. Kısa tablo

| # | Şart | Durum |
|---|---|---|
| 1 | Hedef API 36 | HAZIR |
| 2 | 16 KB sayfa boyutu | DOĞRULANMALI (büyük olasılıkla hazır) |
| 3 | AAB + imza | Hattı HAZIR, sırlar BERKAY |
| 4 | Sürüm numarası | HAZIR (versionCode 101) |
| 5 | İzinler | EKSİK (fazladan depolama izinleri) |
| 6 | Boyut | RİSK (~170 MB APK) |
| 7 | AAB'de çevrimiçi ayar yok | KARAR |
| 8 | Gizlilik politikası | **ENGEL** (metin eski + herkese açık URL yok) |
| 9 | Hesap silme (uygulama içi + web) | **ENGEL** (çevrimiçi açıksa) |
| 10 | UGC: koşullar, şikâyet, engelleme | Kısmen HAZIR; kullanım koşulları EKSİK |
| 11 | Veri Güvenliği formu | BERKAY (cevaplar aşağıda) |
| 12 | İçerik derecelendirme (IARC) / hedef kitle | BERKAY (öneri aşağıda) |
| 13 | Play Billing | Şimdilik gerekmez (satın alma kapalı) |
| 14 | Mağaza listesi (6 dil) | Kısmen HAZIR; metin "tamamen çevrimdışı" diyor |
| 15 | Ekran görüntüleri | EKSİK (BERKAY, cihazdan) |
| 16 | Kapalı test 12 kişi × 14 gün | BERKAY (hesap tipine bağlı) |
| 17 | Çökme raporlama, R8 | İsteğe bağlı EKSİK |

## 1. Kontrol listesi

### 1.1 Hedef API seviyesi — HAZIR
- Kural: 31 Ağustos 2026'dan beri yeni uygulamalar ve güncellemeler **API 36'yı (Android 16)** hedeflemeli (uzatma 1 Kasım 2026'da bitti).
- Kanıt: Expo SDK 56 (`mobile/package.json:11`), React Native 0.85.3 (`:28`); RN'nin verdiği değerler `mobile/node_modules/react-native/gradle/libs.versions.toml:3-5` → `minSdk 24`, `targetSdk 36`, `compileSdk 36`. `app.json`'da ezen ayar yok.
- Yapılacak: yok. Bir SDK geri gidilirse yeniden bakılmalı.

### 1.2 16 KB bellek sayfası — DOĞRULANMALI
- Kural: Android 15+ hedefleyen uygulamalar 64 bit cihazlarda 16 KB sayfayı desteklemeli. Geliştirici sayfasına göre **1 Şubat 2027'den sonra** desteklemeyen güncellemeler yayımlanamıyor; Play Console şimdiden uyarı gösteriyor.
- Kanıt: RN 0.85 ve Expo 56 16 KB uyumlu derler. NDK `27.1.12297006` (`libs.versions.toml:7`), yani varsayılan hizalama r28'deki gibi kendiliğinden değil; RN kendi bayraklarını veriyor. Asıl risk **hazır gelen yerel kütüphaneler**: `react-native-webrtc ~124.0.8` (libjingle), `@shopify/react-native-skia 2.6.2`, `react-native-reanimated/worklets`.
- Yapılacak (ajan): AAB iş akışından çıkan APK'da `zipalign -c -P 16 -v 4 Kronikler.apk` ve `check_elf_alignment.sh` çalıştırmak; ya da `bundletool dump config --bundle=Kronikler.aab | grep alignment` → `PAGE_ALIGNMENT_16K` görülmeli. Bu adım AAB iş akışına bir doğrulama adımı olarak eklenebilir. UNALIGNED çıkan `.so` olursa o kütüphane güncellenir.

### 1.3 AAB ve imza — hattı HAZIR, sırlar BERKAY
- Kanıt: `.github/workflows/android-aab-release.yml` → kalite kapısı (`npm ci`, tsc, 300 hayat smoke, kayıt göçü) → `expo prebuild` (`:79-81`) → versionCode denetimi (`:83-88`) → keystore geri yükleme, sır yoksa durur (`:90-100`) → `./gradlew bundleRelease` (`:102-117`) → `aab-latest` Release'i ve `kronikler-aab` artefaktı.
- Sır adları: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (boşsa `kronikler`), `KEY_PASSWORD` (boşsa `KEYSTORE_PASSWORD`). Bu adlar APK iş akışında da aynı (`android-apk-local.yml:145-152`). Sırların tanımlı olup olmadığı bu oturumdan görülemedi (Actions API vekil tarafından kapalı).
- Play App Signing: Play uygulama imza anahtarını kendisi tutar; bizim keystore **yükleme anahtarı** olur. Kaybolursa Play Console'dan sıfırlanabilir. `mobile/YAYIN.md:93-110` keytool yordamını anlatıyor.
- Not: APK kalıcı imzayla dağıtılıyorsa ve aynı keystore Play'e yükleme anahtarı yapılırsa sorun yok. Play'den gelen kurulumlar Play'in imzasını taşır. Bu yüzden arkadaşların elindeki APK'nın üzerine Play sürümü kurulamaz, önce kaldırmaları gerekir. Bunu test grubuna söylemek lazım.
- `eas.json` production profili de AAB üretebilir (`eas.json:16-18`), ama EAS hesabı/kotası gerektirir. GitHub hattı yeterli.

### 1.4 Sürüm — HAZIR
- `app.json:5` `version 1.0.0`, `app.json:22` `versionCode 101`; tek kaynak, iş akışı ezmiyor. Play aynı versionCode'u ikinci kez kabul etmediği için her yüklemeden önce `node scripts/surum-artir.cjs` çalıştırılır (`YAYIN.md:70-76`).

### 1.5 İzinler — EKSİK (küçük kod işi)
`npx expo config --type introspect` çalıştırıldı. Manifestteki izinler: `INTERNET, VIBRATE, MODIFY_AUDIO_SETTINGS, ACCESS_NETWORK_STATE, RECORD_AUDIO, WAKE_LOCK, BLUETOOTH, READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE`. Kütüphane manifestlerinden birleşimde ayrıca `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` (expo-notifications) gelir. `CAMERA` `blockedPermissions`te (`app.json:23-25`).
- **Sorun:** `READ/WRITE_EXTERNAL_STORAGE` hâlâ duruyor. Bunları `expo-file-system`in kendi eklentisi ve manifesti ekliyor. `plugins/withoutRecordAudio.js:106-111` bunları silmeye çalışıyor ama eklenti sırası (`app.json:64`) yüzünden yetişemiyor; kütüphane manifestinden gelenleri de göremiyor. `YAYIN.md:40-44` "temizlendi" diyor, bu yanlış.
- Yapılacak (ajan): `android.blockedPermissions`e `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW` eklemek. Bu yol `tools:node="remove"` yazar ve birleşik manifestte de etkilidir. `BLUETOOTH` (API 31+ için eski izin, webrtc kulaklık yönlendirmesi) kalabilir. Sonra derlenen APK'da `aapt dump permissions` ile doğrulamak. `YAYIN.md:39-45` ve gizlilik metnindeki izin listesi bununla eşitlenmeli.
- `RECORD_AUDIO`: Play'in "kısıtlı izinler" listesinde değil, beyan formu istemez. Ama çalışma anında sorulur ve gizlilik politikasında ile Veri Güvenliği'nde anılmalıdır. İstemci yalnız handa mikrofon açılınca soruyor (`plugins/withoutRecordAudio.js:3-4`; sunucuda `online-server/src/han/ses.ts:1-4` "ses kaydedilmez, saklanmaz"). Mağaza açıklamasında ve izin isteminden önce "masada sesli sohbet için" gerekçesi gösterilmeli. `app.json:59`daki metin yalnız iOS içindir.

### 1.6 Uygulama boyutu — RİSK
- Play sınırları sıkıştırılmış indirme boyutu üzerinden hesaplanır. Kaynaklar temel modül için 200 MB mı 500 MB mı olduğunda çelişiyor. 200 MB üstünde mobil veriyle indirenlere uyarı da çıkar. Hedefimiz **<150 MB**.
- Mevcut: arm64 APK ~170 MB (`OTURUM_HAFIZASI.md` "Sıradaki işler 3"). `mobile/assets` = **117 MB**: PNG 39,1 · M4A 39,0 (381 dosya) · JPG 24,5 · MP4 7,7 · WAV 3,9 MB.
- En büyükler: `sinematik/giris.mp4` 7,7 · `tasarim/v3/town-seasons.png` 3,4 · `tasarim/diyar-panoramalari-v1.png` 3,2 · `npc/meslek/hizmet-v1.png` 3,1 · `tasarim/claude-paket/mockup_full.png` 3,1 · `npc/meslek/kir-v1.png` 3,0 · `sfx/muzik.wav` 3,0 · `npc/meslek/kasaba-v1.png` 3,0 · `npc/meslek/uretim-hukumdar-v1.png` 2,8 · `npc/*_yas-atlas-v1.png` (4 adet, 2,4-2,5) · `tasarim/v3/hero-town-clean.png` 2,5 · `tasarim/v3/panel-texture.png` 2,4 · `ses/giris/giris_{tr,en,es,pt,ar}.m4a` ~0,9'ar.
- Metro yalnız `require` edilen dosyaları pakete koyar. `mockup_full`, `town-seasons`, `hero-town-clean`, `panel-texture` ve `sfx/muzik.wav` için kodda başvuru bulunamadı, bunlar pakete girmiyor olmalı. Asıl şişkinlik yerel kütüphaneler (webrtc, skia, hermes) ile kullanılan görsel ve sestir.
- Tahmini kazanç: kullanılan PNG'leri kayıplı WebP'ye (q≈85) çevirmek bunlarda %60-75 kazandırır; JPG→WebP %25-35; varsa WAV→M4A %90. Konuşma M4A'larını 64 kbps mono'ya indirmek %30-40 kazandırabilir. Kaba toplam: kullanılan varlıklarda 20-35 MB. `android.enableMinifyInReleaseBuilds` ve `enableShrinkResourcesInReleaseBuilds` (expo-build-properties) birkaç MB daha kazandırır.
- Yapılacak (ajan): AAB'yi `bundletool get-size total` ile ölçmek; kullanılan varlık listesini çıkarıp WebP/ses dönüşümü yapmak (görsel kalite denetimiyle).

### 1.7 AAB'de çevrimiçi ayar yok — KARAR
- `lib/online/ayar.ts:22` `ONLINE_SUNUCU_URL = process.env.EXPO_PUBLIC_ONLINE_SUNUCU_URL ?? ""`. AAB iş akışının `build` işinde hiçbir `EXPO_PUBLIC_ONLINE_*` değişkeni yok (`android-aab-release.yml:56-59`). APK'da bunlar yalnız `kanal=test` iken doluyor (`android-apk-local.yml:101-104`).
- Google girişi bağlı değil: `app/online/index.tsx:1,101` düğme `disabled`, "yakında". Herkese açık tek giriş yolu davet kodlu test girişi.
- Sonuç: bugünkü AAB **çevrimdışı tek oyunculu** bir sürüm üretir; çevrimiçi rotalar "Yakında" gösterir. Bu ilk kapalı test için bir fırsat da olabilir (bkz. §2 Yol A).

### 1.8 Gizlilik politikası — ENGEL
- Kural: herkese açık, girişsiz açılan bir URL şart. Metin uygulamanın gerçek veri işleyişini anlatmalı.
- Kanıt: `mobile/store/GIZLILIK.md:6` "hiçbir kişisel veri toplamaz", `:10` "hesap yok", `:19` "mikrofon istenmez", `:15` kaldırılmış eski Diyar MP'yi anlatıyor, `:26` iletişim özel depoda issue. `YAYIN.md:52-57` URL eksikliğini zaten not etmiş.
- Sunucu kodundan çıkan gerçek veri işleme:
  - **Hesap:** Google `sub` kimliği; e-posta yalnız yönetici rolü için ve yalnız doğrulanmışsa (`online-server/src/google.ts:2-3,38-41`). Davet koduyla test girişi var. Oyuncu adı, oyuncu numarası ve künye herkese görünür (`src/kunye/`).
  - **Oyun verisi:** karakter, mülk, envanter, akçe, siyaset, han ve lonca durumu Durable Object depolarında (`hesap-do.ts`, `yerlesim-do.ts` vb.).
  - **Sohbet:** han masası sohbeti filtrelenir (`han/filtre.ts:1-6`) ve saklanmaz. **İlan panosu saklanır** (`han/pano.ts:1-4`, süreli, sahibi silebilir).
  - **Şikâyetler** yönetim panelinde listelenir (`masa-do.ts:417`, `yonetim/panel.ts:397`); hangi içerik parçasının tutulduğu yazılmalı.
  - **Engel listeleri** depoda tutulur (`masa-do.ts:144-148`, `eg:<hesap>`).
  - **Ses:** Cloudflare Realtime SFU üzerinden canlı aktarılır, kaydedilmez (`han/realtime.ts:1-3`, `han/ses.ts:1-4`). Üçüncü taraf işleyici olarak Cloudflare anılmalı.
  - **Bildirim:** yalnız yerel, push sunucusu yok (`lib/online/hatirlatma.ts:1-4`).
  - **Satın alma:** Debdebe makbuz doğrulama sözleşmesi hazır, kapalı (`debdebe/makbuz.ts:1-12`).
- Yapılacak (ajan): GIZLILIK.md'yi 6 dilde yeniden yazmak. İçerik: veri sorumlusu ve iletişim e-postası, toplanan veriler, amaç, saklama süreleri, Cloudflare (barındırma, ses aktarımı) ve Google (giriş), hesap silme yolu, çocuklar, değişiklikler. (BERKAY) herkese açık URL: ücretsiz seçenekler public bir depoda GitHub Pages ya da mevcut `kronikler-indir` Worker'ında `/gizlilik` ve `/hesap-sil` sayfaları.

### 1.9 Hesap silme — ENGEL (çevrimiçi açık sürümde)
- Kural: uygulama içinde hesap açılabiliyorsa (1) uygulama içinden silme yolu, (2) uygulamayı yeniden kurmayı gerektirmeyen bir **web bağlantısı** (Veri Güvenliği formuna girilir) şart. Silinen hesabın verileri de silinir; güvenlik/yasal gerekçeyle tutulan veri açıklanmalı.
- Kanıt: `online-server/src`, `mobile/app/online`, `mobile/lib/online` içinde hesap silme işlemi **yok**. Tek "sil" geçişleri ilan panosu (`hesap-do.ts:415`, `tipler.ts:771`) ve yönetici sıfırlaması.
- Yapılacak (ajan, `coder`): sunucuda `POST /v1/hesap/sil` uç noktası. HesapDO `deleteAll`, yerleşim/mülk/künye/engel/pano kayıtlarından temizlik ya da anonimleştirme, oturumların düşürülmesi, gerekiyorsa 7-30 günlük geri alma süresi ve yönetim günlüğünde iz yalnız hesap kimliği karmasıyla tutulur. İstemcide Profil'de "Hesabımı sil" ve onay ekranı (6 dil). Web sayfasında Google ile giriş + onay, ya da e-posta talep formu.

### 1.10 UGC (sohbet, ilan, ad) — kısmen HAZIR
- Kural: UGC yüklemeden önce kullanım koşulları/kullanıcı politikası kabul ettirilmeli; uygulama içinde **şikâyet** ve **engelleme** ayrı ve açık etiketli olmalı; içerik denetlenmeli. Oyun içi sohbet de bu kapsamda.
- Var: küfür maskesi 6 dilde (`han/filtre.ts`), ad filtresi (`src/ad.ts`), şikâyet (`/v1/sikayet`, `masa-do.ts:417`), iki yönlü engelleme (`masa-do.ts:144`), susturma/yaptırım (`masa-do.ts:24`), yönetim panelinde şikâyet kuyruğu. İstemcide şikâyet/engelleme geçen ekranlar: `app/online/han/[masa].tsx`, `oyuncu/[id].tsx`, `kunye/[no].tsx`, `gelen.tsx`.
- Eksik: **kullanım koşulları metni ve ilk girişte kabul** bulunamadı. Bunlar ve topluluk kuralları yazılmalı, girişte onay kutusu konmalı (ajan + Berkay metin onayı). Sesli sohbette şikâyet ve engelin de görünür olduğu cihazda doğrulanmalı. Şikâyetlere yanıt süresi Berkay'ın operasyonel sözü olur.
- Families politikası 26 Ağustos 2026'dan beri anonim sohbet uygulamalarının çocukları hedeflemesini yasaklıyor. Biz zaten çocukları hedeflemeyeceğiz (§1.12).

### 1.11 Veri Güvenliği formu — önerilen cevaplar (BERKAY doldurur)
**Yol A (çevrimdışı AAB):** "Veri toplanmıyor / paylaşılmıyor". INTERNET izni olduğu için uygulama ağa gidiyor görünse bile çevrimiçi kapalıyken istek atılmıyor (`ayar.ts:19-21` "boşken istemci hiçbir isteği göndermez").

**Yol B (çevrimiçi açık):**
- Veri toplanıyor: **evet**. Aktarımda şifreli: **evet** (HTTPS/WSS, SRTP). Silme talebi: **evet** (§1.9 URL'si).
- Kişisel bilgiler → *Kullanıcı kimlikleri* (Google hesap kimliği, oyuncu numarası): toplanır, zorunlu, amaç "uygulama işlevi, hesap yönetimi, dolandırıcılık önleme". *Ad* (oyun içi takma ad): toplanır, uygulama işlevi. *E-posta*: yalnız yönetici; oyuncular için "toplanmaz" ama metinde açıklanır.
- Mesajlar → *Diğer uygulama içi mesajlar* (sohbet, ilan, şikâyet): toplanır, uygulama işlevi + güvenlik. Sohbet anlık işlenir, ilan ve şikâyet saklanır.
- Ses → *Ses veya ses kayıtları*: geçici işlenir ("processed ephemerally"; formda beyan edilir, listede gösterilmez), isteğe bağlı.
- Uygulama etkinliği → *Uygulama içi etkileşimler / diğer işlemler* (oyun durumu): toplanır, uygulama işlevi.
- Satın alma geçmişi: Debdebe açılınca eklenir.
- Paylaşım: yok. Hizmet sağlayıcıya (Cloudflare) aktarım "paylaşım" sayılmaz.
- Analitik, reklam kimliği, konum, rehber: yok.

### 1.12 İçerik derecelendirme ve hedef kitle — öneri
- IARC anketinde: şiddet (metinsel savaş/ölüm), suç, kumar benzetimi (gerçek para yok; han zar oyunlarında ödül yok), cinsel/yasak ilişki temaları metinde var (`MAGAZA.md:3` "PEGI 16 / Teen" diyor). **Kullanıcı etkileşimi: evet** (sohbet, ses), **kullanıcılar arası paylaşım: evet**. Uygulama içi satın alma Debdebe açılınca "evet" yapılır.
- Beklenen sonuç PEGI 16 / ESRB Teen-Mature civarı.
- Hedef kitle: **18+** (en az 16+). Çocuk yaş grupları işaretlenmez, Families politikası dışında kalınır. "Çocuklara yönelik değil" seçilir.
- Uygulamada yaş kapısı yok. 13 yaş altının girişini engelleyen basit bir yaş beyanı (çevrimiçi giriş ekranında) önerilir.

### 1.13 Play Billing — şimdilik gerekmez
- Debdebe yalnız görünüş satıyor; dijital mal olduğu için **mutlaka Play Billing** kullanılmalı (`debdebe/katalog.ts:1-15`, fiyat kademeleri). İstemcide satın alma kapalı (`app/online/debdebe.tsx:1`), faturalama kütüphanesi `package.json`da yok, sunucuda doğrulayıcı yalnız sözleşme halinde (`debdebe/makbuz.ts`).
- Açılınca: Play Billing Library **8+** (31 Ağustos 2026 şartı; 9.x güncel), örneğin `react-native-iap`/`expo-iap`. Sunucuda hizmet hesabıyla `purchases.products.get` + acknowledge/consume, RTDN ile iadeler. BERKAY: ödeme profili (vergi ve banka), ürün kimlikleri, hizmet hesabı JSON'u sır olarak.
- "Süre kısaltma" satışı Berkay'ın açık kararı. TASARIM_PUSULASI'ndaki "parayla atlatma yok" süzgecine takılır mı, yayın öncesi yeniden bakılmalı.

### 1.14 Mağaza listesi — kısmen HAZIR
- `mobile/MAGAZA.md`: kısa açıklama 6 dilde var (`:6-13`). Uzun açıklama yalnız TR iskelet (`:15`). Özellik rozetleri, 8 karelik çekim planı ve sürüm notu şablonu var. Görseller `mobile/store/icon-512.png`, `feature-graphic.png`.
- Sorun: kısa açıklamalar "Tamamen çevrimdışı" diyor, `:3` "satın alım yok, internet yalnız isteğe bağlı MP". Yol B'de bunlar yanlış olur.
- Yapılacak (ajan, çeviri `tester`): uzun açıklamayı 6 dile çevirmek, çevrimiçi ve ses cümlesi eklemek, 80/4000 karakter sınırını denetlemek.

### 1.15 Ekran görüntüleri — EKSİK (BERKAY)
- En az 2 telefon görüntüsü (oyun kategorisinde önerilen 4+; 9:16, en az 1080 px). Plan `MAGAZA.md:40`. Cihazdan TR + EN çekilir. İstenirse `design:preview` çıktıları taslak olarak kullanılabilir ama gerçek ekran şart.

### 1.16 Kapalı test şartı — BERKAY
- Kural (2026'da değişmedi): **13 Kasım 2023'ten sonra açılmış kişisel geliştirici hesapları**, üretime başvurmadan önce en az **12 test kullanıcısının 14 gün kesintisiz** katıldığı bir kapalı test koşturmalı. Sayı 12'nin altına düşerse saat durabiliyor; başvuru reddedilirse test yeniden başlıyor (gayriresmî raporlar). Kuruluş hesapları (D-U-N-S ister) bu şarttan muaf.
- Plan: Google Grubu ya da e-posta listesiyle ~20 kişi davet edilir (yedek pay). Mevcut 5-10 kişilik arkadaş denemesi grubu çekirdek olur. 14 günde en az 2 güncelleme yüklenir ve geri bildirim toplanır (üretim başvurusu formu bunu soruyor).

### 1.17 Çökme raporlama, Hermes, R8 — isteğe bağlı
- Hermes: RN 0.85'te varsayılan ve tek motor, HAZIR.
- R8/ProGuard: Expo varsayılanı kapalı. Açmak boyutu küçültür ama yansıma kullanan kütüphanelerde (webrtc) kural ister, cihazda denenmeli.
- Çökme raporlama: Sentry/Crashlytics yok. Ücretsizlik kuralı gereği Play Console'un **Android vitals** (ANR/çökme) yeterli başlangıç. Sembolleri yüklemek için AAB'ye `debugSymbolLevel` ve R8 açılırsa `mapping.txt` eklenmeli.

## 2. Yol haritası: ilk kapalı test

**Önerilen sıra: Yol A ile 14 günlük saati hemen başlatmak, Yol B uyumunu paralelde bitirmek.** Yol A çevrimdışı AAB'dir; bugünkü AAB zaten öyle (§1.7) ve gizlilik/Veri Güvenliği bu durumda en basit halindedir. Kapalı testte çevrimiçiyi açan bir güncelleme, Veri Güvenliği ve gizlilik güncellenerek yüklenir. Üretim başvurusu ancak Yol B uyumu tamamlanınca yapılır.

### 2.1 Kod tarafı (ajanlar)
1. **İzin temizliği:** `blockedPermissions`e depolama izinleri ve `SYSTEM_ALERT_WINDOW`; `YAYIN.md` izin bölümünü düzeltmek (§1.5).
2. **16 KB + boyut doğrulaması:** AAB iş akışına `bundletool dump config` / `zipalign -P 16` adımı ve `bundletool get-size total` raporu (§1.2, §1.6).
3. **Gizlilik politikası v2** (6 dil) + `/gizlilik` ve `/hesap-sil` statik sayfaları (`kronikler-indir` Worker'ına ya da Pages'a hazır HTML). Yol A için kısa sürüm yeter, Yol B'de tam sürüm (§1.8).
4. **Mağaza metinleri:** uzun açıklama 6 dil; Yol A/B için iki kısa açıklama seti (§1.14).
5. **Boyut azaltma:** kullanılan PNG/JPG→WebP, WAV→M4A, ses bit hızı; görsel denetim (§1.6).
6. *(Yol B)* **Hesap silme** sunucu + istemci + web akışı, testleriyle (§1.9). `coder`.
7. *(Yol B)* **Kullanım koşulları + ilk girişte kabul + yaş beyanı** (§1.10, §1.12).
8. *(Yol B)* **AAB'ye çevrimiçi ayar:** iş akışına `online_sunucu_url` girdisi ve üretim Worker adresi; `EXPO_PUBLIC_ONLINE_GELISTIRME`/`TEST_GIRIS` üretimde açık kalmamalı. Google girişi (`GOOGLE_CLIENT_ID`) bağlanmadan herkese açık giriş yok (§1.7).
9. *(Yol B)* Mikrofon isteminden önce gerekçe ekranı; sesli sohbette şikâyet ve engelin cihazda denetimi.
10. *(İsteğe bağlı)* R8 + sembol yükleme; Debdebe için Billing 8+ entegrasyonu ancak Berkay ödeme profilini açınca.
11. Her yükleme öncesi `node scripts/surum-artir.cjs` + tek commit.

### 2.2 Berkay'ın yapacakları
1. **Play Console geliştirici hesabı** (tek sefer 25 $; kimlik ve adres doğrulaması, D-U-N-S yoksa kişisel hesap). Bu, "her şey ücretsiz" kuralının istisnası olur ve gerçek para kararı Berkay'ındır. Kişisel hesapsa 12×14 kuralı geçerli.
2. **Yükleme anahtarı:** keytool ile üretip `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD` (isteğe bağlı `KEY_ALIAS`, `KEY_PASSWORD`) GitHub sırlarına girmek; depo dışında yedeklemek. Play App Signing'e kaydolmak.
3. **Herkese açık iletişim e-postası** ve gizlilik/hesap silme sayfalarının yayını (Worker dağıtımı ya da public Pages deposu). Alan adı gerekmez, ama istenirse alınabilir.
4. **Konsolda:** uygulama oluşturma (`com.kronikler.app`, oyun, ücretsiz), Mağaza girişi (metinler, ikon, öne çıkan görsel, ekran görüntüleri), Uygulama içeriği (gizlilik URL'si, reklam yok, uygulama erişimi; Yol B'de inceleyici için davet kodu ya da test hesabı), hedef kitle 18+, IARC anketi, Veri Güvenliği (§1.11), hesap silme URL'si, hükümet/finans/sağlık beyanları "hayır".
5. **Ekran görüntüleri** cihazdan (en az 4, TR + EN).
6. **Test grubu:** en az 12, ideal 20 kişi; Google Grubu kurmak, katılım bağlantısını paylaşmak, 14 gün boyunca kişileri tutmak.
7. AAB iş akışını tetiklemek, `aab-latest`teki dosyayı kapalı test kanalına yüklemek.
8. *(Yol B)* `GOOGLE_CLIENT_ID` (OAuth onay ekranı da gizlilik URL'si ister), üretim Worker verisinin sıfırlanması ve `TEST_GIRIS_ACIK=0` (`OTURUM_HAFIZASI.md`), `ZAR_SIRRI`.
9. *(Sonra)* Ödeme profili, Debdebe ürünleri, hizmet hesabı; "süre kısaltma" kararı.

## Kaynaklar
- Hedef API: https://developer.android.com/google/play/requirements/target-sdk
- 16 KB sayfa boyutu: https://developer.android.com/guide/practices/page-sizes
- Boyut sınırları: https://support.google.com/googleplay/android-developer/answer/9859372 · https://developer.android.com/guide/app-bundle/faq
- Hesap silme: https://support.google.com/googleplay/android-developer/answer/13327111 · https://android-developers.googleblog.com/2023/04/giving-people-more-control-over-their-data.html
- Veri Güvenliği: https://support.google.com/googleplay/android-developer/answer/10787469 · https://developer.android.com/privacy-and-security/declare-data-use
- UGC: https://support.google.com/googleplay/android-developer/answer/9876937
- Hedef kitle / Families: https://support.google.com/googleplay/android-developer/answer/9867159 · https://support.google.com/googleplay/android-developer/answer/9893335
- İçerik derecelendirme: https://support.google.com/googleplay/android-developer/answer/188189
- Ödemeler: https://support.google.com/googleplay/android-developer/answer/10281818 · https://developer.android.com/google/play/billing/deprecation-faq
- Kapalı test (12×14): https://support.google.com/googleplay/android-developer/answer/14151465

Not: `support.google.com` bu oturumun ağından açılamadı. O sayfalardaki bilgiler arama özetlerinden alındı; konsolda son haline bakılmalı.
