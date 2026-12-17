# Yayın için Berkay'ın yapacakları (17 Aralık 2026)

Kodla yapılabilen her şey ajanlarca yapıldı. Aşağıdakiler hesap, ödeme, imza, konsol ya da canlı sunucu gerektirdiği için sende. Ayrıntılar: `play-hazirlik.md`, `play-konsol-cevaplari.md`, `denetim-online.md`.

## A. Önce (kapalı teste girmek için — çevrimdışı AAB yeter)
1. **Google Play geliştirici hesabı** (tek seferlik 25 $).
2. **Yükleme anahtarı:** bir kez üret ve yedeğini depo dışında sakla:
   `keytool -genkeypair -v -keystore kronikler.keystore -alias kronikler -keyalg RSA -keysize 2048 -validity 10000`
   GitHub → Settings → Secrets: `KEYSTORE_BASE64` (`base64 -w0 kronikler.keystore`), `KEYSTORE_PASSWORD` (gerekirse `KEY_ALIAS`, `KEY_PASSWORD`). Play Console'da **Play App Signing**'e kaydol.
3. **Sürüm:** `cd mobile && node scripts/surum-artir.cjs 1.0.0` → commit → GitHub Actions "AAB (Play Store - imzali derleme)" iş akışını `apk` dalından çalıştır.
4. **Mağaza girişi:** metinler hazır (`mobile/store/listing/{tr,en,es,pt,ar,ru}.md`), görseller `mobile/store/icon-512.png`, `feature-graphic.png`. **Ekran görüntüleri** (en az 4, telefondan) senin.
5. **Formlar:** Veri Güvenliği, IARC anketi, hedef kitle (13+), reklam yok — cevaplar `play-konsol-cevaplari.md`'de.
6. **Gizlilik politikası URL'si:** sunucu dağıtılınca `https://<worker>/gizlilik` (aşağıda C). Çevrimdışı ilk yüklemede de bu adres gerekir.
7. **Kapalı test:** en az 12 (ideal 20) test kullanıcısı, 14 gün kesintisiz (yeni kişisel hesaplar için şart; Play Console'da güncel durumu teyit et).

## B. Çevrimiçiyi açmadan önce
1. **Google Cloud:** OAuth istemcileri — Android (Play App Signing SHA-1 + paket adı) ve Web application. Web istemci kimliğini:
   - derleme ortamına `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (GitHub Actions değişkeni/sırrı),
   - sunucuda `GOOGLE_CLIENT_ID` listesine ve `HESAP_SIL_GOOGLE_CLIENT_ID`ye (Worker adresi "Authorized JavaScript origins"te olmalı),
   - yönetim paneli için `YONETIM_GOOGLE_CLIENT_ID`.
2. **Cloudflare sırları (üretim ve test Worker'ı):** `OTURUM_ANAHTARI`, `ZAR_SIRRI` (≥16 karakter), `REALTIME_APP_TOKEN` (+ isteğe bağlı `REALTIME_TURN_ID`/`REALTIME_TURN_TOKEN`), `YONETICI_EPOSTALAR`. Üretimde `ZAR_YEDEK_IZINLI` ve `DEBDEBE_TEST_MAKBUZ` tanımsız kalsın.
3. **wrangler vars (üretim):** `TEST_GIRIS_ACIK="0"`, `ILETISIM_EPOSTA` (herkese açık adres), yeni APK yayına girince `ISTEMCI_EN_AZ` = o versionCode ve `ONAY_ZORUNLU="1"`; yayın öncesi `DUNYA_SURUMU`nu bir artır (veri sıfırlama).
4. **Prod APK/AAB kanalına** `EXPO_PUBLIC_ONLINE_SUNUCU_URL` ve çevrimiçi kapısı (iş akışı şu an yalnız test kanalında veriyor).
5. **Dağıtım:** GitHub Actions `deploy-online-server.yml` (önce test, sonra üretim).
6. **Cihaz denemesi:** iki gerçek telefonla handa sesli sohbet, Google girişi, hesap silme (uygulama içi + web).
7. Play Console'a **hesap silme URL'si**: `https://<worker>/hesap-sil`; koşullar `https://<worker>/kosullar`.

## C. Mağaza (Debdebe) açılacaksa
Play ödeme profili, ürün kimlikleri, Play Developer API servis hesabı (makbuz doğrulaması); Veri Güvenliği ve IARC "dijital satın alma" güncellemesi.

## D. Dinleyip onayla
Yeni sesler: `fisilti`, `tehlike`, han ortamı, yeniden kodlanan müzik döngüleri (efektler varsayılan kapalı; Ayarlar'dan aç).
