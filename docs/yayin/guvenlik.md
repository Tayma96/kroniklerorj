# Çevrimiçi güvenlik taraması (yayın öncesi, 17 Aralık 2026)

Kapsam: `online-server/src/` (yönlendirici, 8 DO, WebSocket masa, Realtime vekilliği, yönetim paneli, Debdebe, zar) ve
`mobile/lib/online/`. Salt inceleme; kod değiştirilmedi, sır değeri okunmadı. Test koşturulmadı. `npm audit --omit=dev` çalıştırıldı.

## KRİTİK

Yok. Dışarıdan DO iç iletisi tetikleme, kimlik atlatma, yönetici rolü yükseltme ya da sahte makbuzla varlık alma yolu bulunmadı.

## YÜKSEK

**Y1. Davet kodlu test girişi üretimde açık** — `online-server/wrangler.toml:80` (`TEST_GIRIS_ACIK = "1"`), `src/index.ts:359-397`.
Kodu bilen herkes Google'sız hesap açar. Hız kovası (`index.ts:337`, IP başına saatte 5) isolate belleğindedir; Cloudflare
çok isolate çalıştırdığı için gerçek sınır bunun birkaç katıdır. Kod arkadaşlar arasında dolaştığından sızma olasılığı
yüksek; sonuç: çoklu hesap çiftliği (ekonomi aktarımı, oy, şikâyet kuyruğunu doldurma: `yonetim/sikayet.ts:15` 2000 tavan).
Düzeltme: yayından önce `TEST_GIRIS_ACIK = "0"` ve `TEST_GIRIS_KODU` sırrını sil (`wrangler secret delete`). Deneme sürerken
kodu döndür (değiştir) ve hesap açma sınırını YonetimDO/DunyaDO'da kalıcı sayaçla tut.

**Y2. Mağaza makbuz doğrulayıcısı yok** — `src/debdebe/makbuz.ts` `yapilandirilmamisDogrulayici`, `hesap-do.ts:77`.
Bugün güvenli (her satın alma `magaza_yapilandirilmamis`), ama `DEBDEBE_ACIK=1` yapılıp gerçek doğrulayıcı yazılırken akış
şu sırayı korumalı: (1) Play Developer API ile `purchaseToken` doğrula, `packageName` + `productId` + `purchaseState=0` +
`acknowledgementState` denetle; (2) `orderId` (GPA.xxxx) defter anahtarı olsun, `purchaseToken` değil (aynı token tekrarı);
(3) `obfuscatedExternalAccountId` = hesap karması istemcide set edilip sunucuda karşılaştırılsın (başka hesabın makbuzu);
(4) RTDN/Voided Purchases ile iade → `debdebeIade`. Defter tekrar koruması (`yonetim/y3.ts:36-63`) ve silmede
kimliksizleştirme doğru çalışıyor; eksik olan yalnız doğrulayıcının kendisi. Yayından önce `DEBDEBE_TEST_MAKBUZ` üretimde
tanımlanmamalı.

## ORTA

**O1. Oyuncu zarları tahmin edilebilir (sırsız tohum)** — `src/yerlesim/rastgele.ts:27` `tohumlu()` herkesçe bilinen
FNV karmasıdır. Oyuncunun tetiklediği zarlar bununla tohumlanıyor:
`yerlesim/motor.ts:1015` eylem (`yerleşim, ay, kar.o, kar.en` — eylem sayacı istemcide izlenebilir),
`yerlesim/ucgen.ts:209/211/219` kışkırt/katıl/arabulucu (sayaç yok: aynı ay + aynı NPC/hedef = aynı sonuç; istemci bütün
hedefleri önceden hesaplayıp yalnız kazananı dener), `yerlesim/teklif.ts:547,558`, `mulk/uretim-emri.ts:201` atölye emri
kalitesi, `yerlesim/duello.ts:99`. Değiştirilmiş istemci başarıyı önceden bilir. `ZAR_SIRRI` yalnız kalite/efsanevi zarında.
Düzeltme: oyuncu eylemine bağlı her zarı `sirliZar(...)` (`yerlesim/zar-sirri.ts`) ile üret; NPC/dünya dönümü zarları kalabilir.

**O2. Moderatörün eşya telafisinde günlük tavan yok** — `src/yonetim/y2.ts:146`: günlük pay yalnız akçede sayılır
(`pay = !kurucu && t.tutar !== undefined ? ...`). `telafi` yetkisi verilen moderatör işlem başı 50 adet, sınırsız sayıda
işlemle mal basabilir. Kendine-fayda denetimi (`y2.ts:122-134`) yalnız kendi hesabı ve son 3 IP özetini yakalar; farklı
ağdan açılmış ikinci hesap geçer. Kurucu sınırsızlığı moderatöre sızmıyor (`yonetim/yetki.ts:118`, `islem.ts:274`), ama bu
boşluk moderatör sınırını fiilen kaldırıyor. Düzeltme: eşya için de günlük adet (ya da NPC taban değerine çevrilmiş akçe)
payı; `telafiGeri`de de aynı pay.

**O3. Masa sohbet hız sınırı yeniden bağlanınca sıfırlanıyor** — `src/han/masa.ts:361`: yeni `SoketEki` eski
bağlantıdan `k/o/s/sus`u devralıyor, `hz`/`kz` (ileti ve komut pencereleri) devralınmıyor. Kopup bağlanarak 5 ileti/10 sn
sınırı aşılır (bağlantı başına HesapDO'nun 30/dk sınırı kalır → ~150 ileti/dk). Düzeltme: `baglan` içinde
`ek.hz = once.ek.hz; ek.kz = once.ek.kz;` ve kapanan bağlantının penceresini masa DO belleğinde hesap başına 1 dk tut.

**O4. Karakter kaydının büyümesi** — `src/yerlesim/istek-defteri.ts:9-13`: karakter başına 10 tam yanıt + 1000 istekNo
izi (≤64 karakter) aynı `KAR+o` değerinde; her yazmada bütün değer yeniden yazılır. Oyuncu bunu 30 istek/dk ile birkaç
saatte doldurur (~80 KB iz + yanıtlar + envanter/defter). DO KV değer sınırına yaklaşma ve yazım maliyeti riski.
Düzeltme: izi ayrı anahtara taşı (`isk:<o>`) ya da 24 saatlik pencerede sayıyı 200'e indir; sınır aşımında en eskiyi değil
pencere dışını at (bugünkü gibi) ve değer boyutunu yazmadan önce ölç.

**O5. Yayın bayrakları üretim için tehlikeli varsayılanda** — `wrangler.toml:95` `ISTEMCI_EN_AZ = "0"`, `:98`
`ONAY_ZORUNLU = "0"`, `:100` `ILETISIM_EPOSTA = ""`, `:104` `HESAP_SIL_GOOGLE_CLIENT_ID = ""`. Onay kapalıyken koşul
kabulü olmadan profil kurulur (Play/GDPR); boş web silme istemcisiyle silme istekleri sahiplik doğrulamasız kalır.
Düzeltme: yayın APK'sıyla birlikte `ISTEMCI_EN_AZ=<versionCode>`, `ONAY_ZORUNLU="1"`, iletişim e-postası ve web istemci
kimliği doldurulsun (README'deki yayın listesine eklenmeli).

**O6. İstemci: `expo-router` → `query-string` → `decode-uri-component` (yüksek, çalışma zamanında)** — derin bağlantı
(`kronikler://…`, `app.json:69`) sorgu dizesi bu kütüphaneyle çözülür; bozuk yüzde kodlu uzun bağlantı uygulamayı
kilitleyebilir (istemci DoS, veri sızıntısı yok). Düzeltme: `npm audit fix` ya da `overrides` ile `decode-uri-component`
≥ yamalı sürüm; Expo SDK yamasını izle.

## DÜŞÜK

**D1. "Her yerden çık" açık masa bağlantısını düşürmüyor** — `src/hesap-do.ts:227-233` sürümü artırır, ama açık
WebSocket (`masa-do.ts` `hesapSilindi`/`yaptirim` iletileri var, oturum kapatma için yok) bağlı kalır; çalınmış belirteçle
bağlanan kişi kopana dek konuşur. Düzeltme: `#oturumlariKapat` sonunda `yaptirimiMasayaBildir` benzeri `cikar` iletisi.

**D2. Sohbet filtresi kolay atlatılır** — `src/han/filtre.ts`: görünmez karakterler temizleniyor (iyi), ama boşluk/nokta ile
bölme (`f u c k`, `s.i.k`), Kiril/Yunan homoglifler (`fuсk`), `@`/`$` kaçamakları yakalanmaz. Kabul edilebilir (maske
ilk savunma, şikâyet ikinci). İsteğe bağlı: tek harfli sözcük dizilerini birleştirip yeniden denetle; Latin sözcükte
Kiril harf karışımını Latin'e katla (Unicode confusables kısa tablosu).

**D3. Devlet adı küfür süzgecinden geçmiyor** — `src/siyaset/devlet.ts:32-35` yalnız harf/rakam deseni; `adDogrula`
(`ad.ts:71`) kullanılmıyor. Bey, bölgeye görünen adı küfürle koyabilir. Düzeltme: `adDogrula` ya da `yasakSozcukMu` ekle.

**D4. Kurucu anahtarı girişinin genel kilidi** — `src/yonetim-do.ts:53` (saatte 30 başarısız deneme, herkes için):
saldırgan bu kovayı doldurarak kurucunun anahtarla girişini sürekli kilitleyebilir. Google yönetici girişi
(`YONETIM_GOOGLE_CLIENT_ID`) tanımlıysa etkisiz. Ayrıca her başarısız deneme ham IP'yi işlem kaydına yazıyor
(`yonetim/oturum-yonetim.ts:47`); başka yerde ham IP saklanmıyor (`kume-izi.ts`). Düzeltme: genel kilidi yalnız kayıt
yazımını durdursun (karşılaştırmayı değil) ya da Google girişini açıp anahtarı kaldır; IP'yi `izOzeti` ile tuzla.

**D5. Test cihaz kimliği zayıf rastgelelik yedeği** — `mobile/lib/online/depo.ts:178-182`: `crypto.getRandomValues`
yoksa (Hermes'te polyfill paketi yok: `react-native-get-random-values`/`expo-crypto` bağımlılıkta değil) `Math.random`
karışımına düşer; test girişinde bu kimlik hesabın tek sırrıdır. Ayrıca AsyncStorage'dadır (Android otomatik yedeğe girer).
Y1 kapanınca önemsizleşir. Düzeltme: `expo-crypto` `getRandomBytes` kullan; kimliği SecureStore'a taşı.

**D6. Şikâyet kuyruğu doldurulabilir** — `yonetim/sikayet.ts:10,15`: hesap başına günde 5, kuyruk 2000. Çoklu hesapla
(Y1) kuyruk dolar, gerçek şikâyetler düşer. Düzeltme: küme izi başına günlük sınır ve dolunca en eski "spam" gerekçelileri
budama.

**D7. Koşul onayı belgeyi açmadan verilebilir** — `mobile/lib/online/play-ui.tsx:68-76`: kutu, belge açılamasa da
işaretlenir (yalnız adres yoksa kilitli). Uygulama içi WebView yok; tarayıcı açılmazsa oyuncu okumadan kabul eder. Play
için yeterli; isteğe bağlı olarak açılamazsa metni uygulama içinde göster.

**D8. Sürüm kapısı güvenlik denetimi değildir** — `index.ts:1074-1081` `x-istemci-surum` başlığı istemcinin beyanıdır;
yalnız uyumluluk içindir, yetki kararı buna bağlanmamalı (bugün bağlı değil).

## Bağımlılıklar

- `online-server`: `npm audit --omit=dev` → 0 açık.
- `mobile`: 2 kritik, 17 yüksek, 12 orta. Kritikler (`cross-spawn` yalnız Windows, `shell-quote`) ve yüksek olanların
  çoğu (`@expo/cli`, `xmldom`, `node-forge`, `compression`, `ws`, `postcss`, `image-size`, `js-yaml`, `brace-expansion`,
  `browserslist`, `source-map-js`, `zod`) derleme/geliştirme sunucusu araçlarıdır, APK'ya girmez. Çalışma zamanında etkili
  olan yalnız `query-string`/`decode-uri-component` (O6). `nanoid` açığı yalnız negatif/sıfır boyutla tetiklenir.

## Temiz bulunanlar

- Yönlendirici: her `/v1` uç `hesaba()` ile Bearer doğrular; HesapDO'ya giden `islem` adları sabit (`DEBDEBE_YAZMA`,
  `YONETIM_UCLARI` `Object.hasOwn`, `ISLETME_POST` kümesi); kullanıcı gövdesi hep `govde` altında, üst alanları (masa,
  kanit, hesapId, oturumSurumu) ezemez. Gövde 16 KB akış sınırı, Content-Length'e güvenmez; JSON yalnız nesne.
- DO'lar dışarıdan erişilemez; iç iletiler (`yaptirimYaz`, `hesapSilYonetim`, `debdebeIade`, `sikayetEkle` masa alanı)
  yalnız sunucu kodundan. Masa bileti başlığı Worker'da sıfırdan kurulan istekte; istemci koyamaz.
- Oturum belirteci HMAC-SHA256, sabit süreli karşılaştırma, oturum sürümü (her yerden çık), yönetici belirteci türetilmiş
  ayrı anahtar + `y1:` öneki; web silme bileti `websil:` öneki ve 10 dk.
- Google doğrulama: RS256, `kid`, `iss`, `aud`, `exp`; e-posta yalnız `email_verified`.
- Yönetim: rol her istekte YonetimDO'da çözülür; kurucu yalnız `YONETICI_EPOSTALAR`/anahtar; `rolVer` kurucuya özel,
  kurucuya moderatör rolü yazılamaz; anahtar kaldırılınca anahtar oturumu hemen düşer. Panel: sıkı CSP (özetli betik),
  `frame-ancestors 'none'`, textContent, belirteç sessionStorage'da ve başlıkta (çerez yok → CSRF yok).
- Debdebe: işlem kimliği bütün hesaplarda bir kez (YonetimDO defteri), iade reddi, hesap silmede defter kimliksizleşir
  (aynı Google hesabıyla yeniden açılınca tekrar alınamaz); test makbuzu bayrakla kapalı.
- `ZAR_SIRRI` yoksa sabit yedeğe düşmüyor, `yapilandirma_eksik` (fail-closed); yedek yalnız `ZAR_YEDEK_IZINLI=1`.
- WebSocket: 2 KB çerçeve, ikili ileti reddi, komut ve ileti pencereleri, masa başına 30 bağlantı tavanı (6 koltuk + 24 ayakta), aynı hesabın
  eski bağlantısı kapanır, görünmez karakter temizliği.
- Realtime: uygulama anahtarı istemciye gitmez; SDP 12 KB ve `v=0` denetimi, oturum kimliği URL kodlu; yayın yalnız oturan
  ve susturulmamışa; engelli çiftler birbirini dinlemez.
- Prototip kirliliği: mal/ürün kimlikleri `Object.hasOwn` ile çözülüyor; `__proto__` anahtarı yolu bulunmadı.
- İstemci: belirteç SecureStore'da (düz depoya yalnız web önizlemesi), WebSocket'te başlıkla; derin bağlantılar yalnız
  ekran açar, eylem yapmaz.
- `wrangler.test.toml`: üretim verisine bağlanmıyor; test girişi orada açık olması beklenen durum.
