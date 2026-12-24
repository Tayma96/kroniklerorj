# Yayın Rehberi — Kronikler: Küllerin Mirası

## GÜNCEL BORU HATTI: Doğrudan APK (GitHub Actions — EAS/hesap gerekmez)
- **Tetikleme:** GitHub → Actions → "APK (yerel derleme - hesapsiz)" → Run workflow → branch `apk`.
- **Kalite kapısı:** Derlemeden önce `tsc --noEmit` + 300-hayat smoke koşar; geçmeyen kod APK'ya binemez.
- **Sürüm:** tek kaynak `mobile/app.json` (`expo.version` + `expo.android.versionCode`); workflow ezmez. Aynı versionCode'lu
  APK önceki APK'nın üstüne kurulabilir (Android yalnız düşüğe izin vermez). Ayrıntı: aşağıdaki "Sürüm numarası".
- **Kalıcı indirme linki:** https://github.com/Tayma96/kroniklerorj/releases/download/apk-latest/Kronikler.apk
  (**dikkat:** depo özel olduğu için bu link yalnız depoya erişimi olan GitHub hesaplarıyla açılır; herkese dağıtım için
  APK'yı public bir depoya/itch.io'ya da koymak gerekir)
- **İmza:** debug anahtarı — doğrudan cihaza kurulum için yeterli; **Play Store için değil** (aşağıya bak).
- Yerel hızlı doğrulama: `cd mobile && npm run typecheck && npm run smoke`.

## Derlemeler nerede durur (git'te değil)
- APK/AAB dosyaları **depoya commit'lenmez**: `dist/`, `*.apk`, `*.aab` `.gitignore`'da. `dist/` klasörü yerelde
  kopya tutmak için kullanılabilir, git onu görmez.
- Dağıtım yalnız **GitHub Releases** üzerinden: APK workflow'u (`android-apk-local.yml`) çıktıyı kanalına göre
  `apk-latest` (kalıcı link) ya da `apk-test` (deneme) Release'ine yükler; AAB workflow'u `aab-latest`'e.
  Elle Release açmaya ya da dosya yüklemeye gerek yoktur.
- **Not — geçmiş:** `dist/Kronikler.apk` eskiden 84 kez commit'lendi; bu blob'lar git geçmişinde durmaya devam eder
  (`.git` ~309 MB). Geçmişi temizlemek (`git filter-repo --path dist/Kronikler.apk --invert-paths` + force push +
  herkesin yeniden clone alması) ayrı ve ekipçe eşgüdümlü bir karardır; bu depo düzenlemesinde YAPILMADI.

## Play için AAB (GitHub Actions)
- **Tetikleme:** GitHub → Actions → "AAB (Play Store - imzali derleme)" → Run workflow → dal seç (varsayılan `apk`).
  Kod tetiklenen daldan alınır (eskiden `apk`'ya sabitti).
- **Kalite kapısı:** APK workflow'undakiyle aynı (`npm ci`, `tsc`, esbuild paketi + 300-hayat smoke, eski kayıt göçü);
  geçmeden `bundleRelease` başlamaz.
- Çıktı `aab-latest` Release'ine ve `kronikler-aab` artefaktına düşer. İmza secret'ları zorunludur (aşağıda).
- **Çevrimiçi ayarları** GitHub Actions **Variables** sekmesinden gelir (gizli değil). Hiçbiri yoksa çevrimdışı AAB çıkar
  (menüde Yakında, mikrofon izni yok); biri eksik ya da hatalıysa `scripts/online-env-kontrol.cjs --magaza` derlemeyi başta durdurur:

  | Değişken | Değer |
  |---|---|
  | `EXPO_PUBLIC_ONLINE_GELISTIRME` | `1` = çevrimiçi açık |
  | `EXPO_PUBLIC_ONLINE_SUNUCU_URL` | üretim Worker adresi (`https://`) |
  | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google Web istemci kimliği (mağazada tek giriş yolu) |
  | `EXPO_PUBLIC_GIZLILIK_URL` | isteğe bağlı; çevrimdışı sürümde de Ayarlar'daki gizlilik satırı bu adresi açar |

- **AAB denetimi** (`scripts/aab-kontrol.cjs`): derlemeden sonra 64 bit kitaplıkların 16 KB bellek sayfası hizasını, istenmeyen
  izinleri ve yaklaşık indirme boyutunu (sınır 200 MB) ölçer; Play'in geri çevireceği paket yüklenmeden durur.

## GELECEK: Google Play (EAS ile)

## Yapı (build)
- **AAB üret:** `eas build --platform android --profile production`
  - `production` profili App Bundle (.aab) üretir; versionCode `app.json`'dan okunur (`appVersionSource: local`, `autoIncrement` yok).
- **Test APK:** `eas build --platform android --profile preview` (cihaza doğrudan kurulur).
- Token: EAS hesabına bağlı `EXPO_TOKEN` ya da `eas login`.

## İzinler
`plugins/withoutRecordAudio.js` şu izinleri kaldırır: `CAMERA`, `SYSTEM_ALERT_WINDOW`, `READ/WRITE_EXTERNAL_STORAGE`;
çevrimdışı derlemede ayrıca `RECORD_AUDIO`. Uygulamayı `appCategory="game"` olarak işaretler.
Kalanlar: `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, `MODIFY_AUDIO_SETTINGS`, `WAKE_LOCK`, `BLUETOOTH`; çevrimiçi derlemede
`RECORD_AUDIO` (handa sesli sohbet; yalnız mikrofon açılınca sorulur, ses kaydedilmez). `expo-notifications` derlemede
`POST_NOTIFICATIONS` ve `RECEIVE_BOOT_COMPLETED` ekler (yerel hatırlatma). `FOREGROUND_SERVICE*` izni istenmez.
- Doğrulama: `npx expo config --type introspect` (bir kez de `EXPO_PUBLIC_ONLINE_GELISTIRME=1` ile); kütüphanelerin
  birleştirme sırasında eklediği izinler yalnız derlenmiş pakette görünür, onu AAB denetimi yakalar.

## Play Console'a yüklemeden önce gerekenler (repo dışı, senin hazırlaman gereken)
- [ ] **Google Play Developer hesabı** (tek seferlik 25$).
- [ ] **Uygulama imzalama:** EAS "Google Play App Signing" ile uyumlu; ilk yüklemede yönergeleri izle.
- [ ] **Mağaza listesi:** metinler `mobile/store/listing/` (çevrimdışı ilk yükleme: `cevrimdisi/`), form cevapları `docs/yayin/play-konsol-cevaplari.md`.
- [x] **Görseller:** 512×512 simge → `mobile/store/icon-512.png` (`assets/icon.png`den üretildi) · 1024×500 öne çıkan görsel → `mobile/store/feature-graphic.png` · telefon ekran görüntüleri sende.
- [ ] **Gizlilik politikası adresi:** metin `mobile/store/GIZLILIK.md`; Worker dağıtılınca `https://<worker>/gizlilik` herkese açıktır.
  Bu depo özel olduğu için GitHub bağlantısı Play'e verilemez. İletişim adresi `online-server/wrangler.toml` → `ILETISIM_EPOSTA`;
  boşken üretim dağıtımı `online-server/scripts/yayin-kontrol.mjs` denetiminde durur.
- [ ] **Veri Güvenliği formu:** çevrimdışı sürümde "veri toplanmıyor"; çevrimiçi sürümde `play-konsol-cevaplari.md` §1.
- [ ] **Hedef API seviyesi:** Expo sürümünün varsayılanı; yüklemede Play Console uyarısına bak.

## Sürüm numarası (tek kaynak)
- **Kaynak:** `mobile/app.json` → `expo.version` (görünen, ör. `1.0.0`) ve `expo.android.versionCode` (tam sayı).
- **Okuyanlar:** APK workflow'u, AAB workflow'u (`expo prebuild` değeri `build.gradle`'a yazar; workflow uyuşmazlıkta
  durur) ve EAS (`eas.json` → `cli.appVersionSource: "local"`; `autoIncrement` kaldırıldı). Eskiden üç ayrı sayaç vardı
  (APK `run_number`, AAB `run_number`, EAS uzak sayaç) — Play aynı numarayı iki kez kabul etmediği için tekleştirildi.
- **Başlangıç değeri 100:** dağıtılmış eski APK'ların bir kısmı `run_number` ile numaralandığı için, yeni derlemenin
  onların üstüne kurulabilmesi (düşüğe izin yok) amacıyla 2'den 100'e çekildi. Eski APK workflow'u 100'den çok
  koşmuşsa (Actions sayfasındaki koşu numarasına bak) bir kez o sayının üstüne çıkar.
- **Artırma yordamı:** Play'e (ya da geniş dağıtıma) giden her derlemeden önce:
  ```bash
  cd mobile && node scripts/surum-artir.cjs          # versionCode +1
  node scripts/surum-artir.cjs 1.1.0                 # +1 ve görünen sürüm 1.1.0
  git commit -am "Sürüm 1.1.0 (versionCode N)"
  ```
  Sonra APK/AAB workflow'u o commit'ten tetiklenir. Test APK'ları için artırmak gerekmez.

## Notlar
- Tek oyunculu hayat **çevrimdışı**; sunucu/hesap gerektirmez, kayıt AsyncStorage'da (`kronikler_save_v1`). Çevrimiçi dünya ayrı ve isteğe bağlıdır. Android otomatik yedekleme açıktır (`allowBackup`): kayıt oyuncunun kendi Google yedeğine girebilir.
- Ses efektleri varsayılan **kapalı** (Ayarlar'dan açılır); arka plan müziği varsayılan **açık**, arka planda susar.
- Sade mod: oyuncu seçmediyse telefonda animasyonlar kapalıysa ya da Android 8.1 ve öncesiyse açık başlar (`lib/perf.ts`); eski telefonda müzik de kapalı başlar. Bellek ölçümü yoktur.
- Yazı ölçeği tavanı %125 derlemede eklenir (`scripts/babel/yazi-tavani.cjs`). Bu dosya ya da `babel.config.js` değişince yerelde `npx expo start -c`.

## Yayın Günü Kontrol Listesi (son 24 saat)

1. **Değişiklik dondurma:** Yayından 12 saat önce yeni özellik girmez; yalnız kritik düzeltme (tam doğrulama hattıyla).
2. **Son build:** En son commit'i kapsayan APK'yı tetikle, `apk-latest` linkinin o build'i verdiğini indirerek doğrula.
3. **Temiz cihaz duman testi:** APK'yı hiç kurulmamış bir telefona kur → yeni oyun → isim/cinsiyet (kadınla da dene) → ilk 12 ay → kayıt/çık/gir → "Devam Et".
4. **Eski kayıt testi:** Önceki sürüm yüklü cihazda üzerine kur; kayıt açılmalı (göç bekçisi CI'da da koşuyor).
5. **Paylaşım linki:** `https://github.com/Tayma96/kroniklerorj/releases/download/apk-latest/Kronikler.apk` — kalıcıdır, her build'de en günceli verir.
6. **Çevrimiçi (açıksa):** sunucu GitHub Actions "Deploy Online Server" ile dağıtılır (önce test, sonra üretim).
7. **Kalıcı imza (opsiyonel, Play Store öncesi şart):** bkz. aşağıdaki "İmza ve secret'lar". İmza değişimi mevcut
   kurulumlara "kaldır-yeniden kur" gerektirir; geniş dağıtımdan ÖNCE yapılmalı.

## İmza ve secret'lar (APK ve AAB workflow'ları AYNI adları kullanır)

Tek bir kalıcı keystore üretilir ve iki workflow da onu kullanır:

```bash
keytool -genkeypair -v -keystore kronikler.keystore -alias kronikler -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 kronikler.keystore   # çıktı KEYSTORE_BASE64 secret'ına
```

| Secret | Zorunlu mu | Boşsa |
|---|---|---|
| `KEYSTORE_BASE64` | AAB için evet; APK için hayır | APK debug imzayla derlenir (doğrudan dağıtıma yeter, Play'e değil); AAB durur |
| `KEYSTORE_PASSWORD` | `KEYSTORE_BASE64` varsa evet | — |
| `KEY_ALIAS` | hayır | `kronikler` |
| `KEY_PASSWORD` | hayır | `KEYSTORE_PASSWORD` ile aynı kabul edilir |

Keystore dosyası ve şifreleri asla depoya girmez; kaybedilirse aynı uygulamaya güncelleme imzalanamaz (Play App
Signing kullanılıyorsa yükleme anahtarı sıfırlanabilir). Yedeğini depo dışında sakla.

## Mağaza görselleri

- **Öne çıkan görsel (feature graphic, 1024×500):** `mobile/store/feature-graphic.png` — hazır, doğrudan Play Console > Mağaza girişi > Grafikler alanına yüklenir. Kaynağı repo içi fresk + Cinzel; istenirse `store/` altında yeniden üretilebilir.
- Ekran görüntüleri: cihazdan alınmalı (min 2 adet, 16:9 veya 9:16). Önerilen sahneler: pano (hero + şerit), savaş meydanı, harita, nesil ekranı, pazar.
