# Yayın için Berkay'ın yapacakları (23 Aralık 2026)

Kodla yapılabilen her şey ajanlarca yapıldı. Aşağıdakiler hesap, ödeme, imza, konsol ya da canlı sunucu gerektirdiği için sende. Ayrıntılar: `play-hazirlik.md`, `play-konsol-cevaplari.md`, `denetim-online.md`.

> 29 Aralık: oyun **iki ayrı uygulamaya** ayrıldı. Güncel sıra: Kronikler (ücretli) için A, Kronikler Online (ücretsiz) için A + B. Fiyat, iki sayfa ve form farkları `mobile/MAGAZA.md`'de.

## A. Önce (kapalı teste girmek için — çevrimdışı AAB yeter)
1. **Google Play geliştirici hesabı** (tek seferlik 25 $).
2. **Yükleme anahtarı:** bir kez üret ve yedeğini depo dışında sakla:
   `keytool -genkeypair -v -keystore kronikler.keystore -alias kronikler -keyalg RSA -keysize 2048 -validity 10000`
   GitHub → Settings → Secrets: `KEYSTORE_BASE64` (`base64 -w0 kronikler.keystore`), `KEYSTORE_PASSWORD` (gerekirse `KEY_ALIAS`, `KEY_PASSWORD`). Play Console'da **Play App Signing**'e kaydol.
3. **Sürüm:** `cd mobile && node scripts/surum-artir.cjs 1.0.0` → commit → GitHub Actions "AAB (Play Store - imzali derleme)" iş akışını `apk` dalından, `oyun` = `tek` ya da `cevrimici` seçerek çalıştır.
4. **Mağaza girişi:** iki uygulama, iki sayfa: metin, simge ve fiyat `mobile/MAGAZA.md`'de. **Tek oyunculuyu ilk yayından önce ücretli işaretle** (ücretsiz yayımlanan sonradan ücretliye çevrilemez). **Ekran görüntüleri** (en az 4, telefondan) senin.
5. **Formlar:** Veri Güvenliği, IARC anketi, hedef kitle (13+), reklam yok — cevaplar `play-konsol-cevaplari.md`'de (çevrimdışı yükleme farkları §0'da).
6. **Gizlilik politikası URL'si:** sunucu dağıtılınca `https://<worker>/gizlilik` (aşağıda C). Çevrimdışı ilk yüklemede de bu adres gerekir; GitHub değişkeni `EXPO_PUBLIC_TEK_GIZLILIK_URL` olarak yazılırsa Ayarlar'daki "Gizlilik politikası" satırı da bu sayfayı açar (boşsa kısa metin uygulamanın içinde görünür).
7. **Kapalı test:** en az 12 (ideal 20) test kullanıcısı, 14 gün kesintisiz (yeni kişisel hesaplar için şart; Play Console'da güncel durumu teyit et).

## B. Çevrimiçiyi açmadan önce
1. **Google Cloud:** OAuth istemcileri — Android (paket `com.kronikler.online` + Play App Signing SHA-1) ve Web application. Web istemci kimliğini:
   - derleme ortamına `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (GitHub Actions **değişkeni**, aşağıda madde 4),
   - sunucuda `GOOGLE_CLIENT_ID` listesine ve `HESAP_SIL_GOOGLE_CLIENT_ID`ye (Worker adresi "Authorized JavaScript origins"te olmalı),
   - yönetim paneli için `YONETIM_GOOGLE_CLIENT_ID`.
2. **Cloudflare sırları** (`npx wrangler secret put AD`; üretim ve test Worker'ı için ayrı ayrı, değerleri sohbete yazma):
   - **`ZAR_SIRRI` (en az 16 rastgele karakter) — dağıtımdan ÖNCE şart.** Yoksa zar atılan bütün oyuncu eylemleri (iş, düello, casusluk, atölye) "yapılandırma eksik" der. Kendi ürettiğin rastgele bir metin yeter; sonradan değiştirme.
   - `OTURUM_ANAHTARI`, `REALTIME_APP_TOKEN` (sesli sohbet; isteğe bağlı `REALTIME_TURN_ID`/`REALTIME_TURN_TOKEN`), `YONETICI_EPOSTALAR`.
   - İsteğe bağlı `YONETIM_KURUCU_ANAHTARI` (en az 32 karakter): Google girişi kurulana dek yönetim paneline girmeni sağlar; Google kurulunca sil.
   - Üretimde `ZAR_YEDEK_IZINLI`, `DEBDEBE_TEST_MAKBUZ` ve `TEST_GIRIS_KODU` tanımsız kalsın.
3. **wrangler vars (üretim):** `TEST_GIRIS_ACIK="0"`, `ILETISIM_EPOSTA` (herkese açık adres; **boşken üretim dağıtımı denetimde durur**), yeni APK yayına girince `ISTEMCI_EN_AZ` = o versionCode ve `ONAY_ZORUNLU="1"`; yayın öncesi `DUNYA_SURUMU`nu bir artır (veri sıfırlama).
4. **Kronikler Online AAB'sinin değişkenleri:** GitHub → Settings → Secrets and variables → Actions → **Variables** sekmesi (gizli değil):
   - `EXPO_PUBLIC_ONLINE_SUNUCU_URL` = üretim Worker adresi (`https://…`)
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = Web istemci kimliği
   Biri eksikse çevrimiçi derleme baştan durur ve nedenini yazar. Tek oyunculu derlemeye bu değişkenler girmez.
5. **Dağıtım:** GitHub Actions `deploy-online-server.yml` (önce test, sonra üretim).
6. **Cihaz denemesi (yeni APK ile):** ekranların hiçbiri gerçek telefonda görülmedi, yalnız tarayıcı önizlemesinde bakıldı. Özellikle: savaş ekranı, mülk satma, çarşı/dükkân rafı, evlilik ve ayrılma, üst/alt çentik payı, Arapça görünüm. uygulama açılıyor mu, davet bağlantısı çalışıyor mu, Google girişi, iki gerçek telefonla handa sesli sohbet, hesap silme (uygulama içi + web). Yeni eklenen yerel paketler (`expo-crypto`, Google girişi) henüz gerçek cihazda denenmedi.
7. Play Console'a **hesap silme URL'si**: `https://<worker>/hesap-sil`; koşullar `https://<worker>/kosullar`.

## C. Mağaza (Debdebe) açılacaksa
Play ödeme profili, ürün kimlikleri, Play Developer API servis hesabı (makbuz doğrulaması); Veri Güvenliği ve IARC "dijital satın alma" güncellemesi.

## D. Dinleyip onayla
Yeni sesler: `fisilti`, `tehlike`, han ortamı, yeniden kodlanan müzik döngüleri (efektler varsayılan kapalı; Ayarlar'dan aç).
