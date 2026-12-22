# Görsel QA — ekranlar ilk kez çizildi (18 Aralık 2026)

Kapsam: tek oyunculu ve çevrimiçi ekranlar, 320×700 ve 390×844, diller tr / ar (RTL) / ru (uzun metin).
Toplam ~260 çekim alındı; 39 temsilî görüntü `docs/yayin/gorsel-qa/` altında (deviceScaleFactor 1, 96 renk PNG).
Kod değiştirilmedi; aşağıdaki "düzeltme" satırları öneridir.

## Yöntem

- `npx expo export --platform web` denenmedi: `react-native-web`/`react-dom` bağımlılıkta yok ve webrtc, skia,
  google-signin web'de çalışmıyor. Bunun yerine depodaki **tasarım önizleme hattı** kullanıldı
  (`mobile/scripts/design-preview.cjs` → esbuild + react-native-web, `scripts/onizleme/README.md`).
- Hat güncel kodla derlenmiyordu; scratch kopyasında (repoya girmedi) şunlar eklendi: `expo-router` için `router`,
  `useFocusEffect`, `Stack`; `react-native-webrtc`, `expo-secure-store`, `expo-notifications`,
  `@react-native-google-signin` için hata atan taslak (kod zaten try/catch'li); `PermissionsAndroid` taslağı;
  `sound.ts` dışa aktarımlarının otomatik boş taslağı (ses-plan gerçek); `process` tanımı.
  **Not:** repodaki `design-preview.cjs` bugün kırık (`router`/`useFocusEffect`/`panelSecimEfekti`/`PermissionsAndroid`
  hataları) — önizleme betiği bakımsız kalmış.
- Kayıtlar motorla üretildi: `newGame` → `gunlukDuzen`+`advance`+`duzenYemek` ile 7, 13, 30, 60 yaşa kadar
  ilerletme (mikro/saga/divan ilk seçenekle kapatıldı, 14+ yaşta usta kapısı ilk aday). Ay kartı için
  `prepareMonthScene`, yıl karnesi için bir yıl daha `advance`. Dil `kronikler_lang_v1` (AsyncStorage taklidi, `?lang=`).
- Çevrimiçi ekranlar repo'nun kendi önizleme tohumuyla (`lib/online/onizleme.ts`, sahte istemci) çizildi; sunucu
  (`wrangler dev`) gerekmedi. Mülk/işletme için tohum listesi ve `yerlesimYukle` scratch'te genişletildi; "Güncelleme
  gerekli" `oturum-olay.yanitOlayi(426)` ile, "Hesabı sil" bölümü (yalnız `sunucu` oturumunda görünür) scratch
  bayrağıyla açıldı.
- Ölçüm (her çekimde, DOM): `scrollWidth > innerWidth`, ekrandaki tıklanabilir öğelerin (`role=button/tab/radio…`,
  `tabindex=0`) boyutu, görünür metinlerin `font-size`'ı, `scrollWidth > clientWidth` (kırpılma) ve satır kesimi,
  konsol/sayfa hataları.

### Sınırlar (bulguları okurken)

- react-native-web `adjustsFontSizeToFit` ve `hitSlop` uygulamaz: web'de "…" ile kesilen bazı etiketler cihazda
  küçülerek sığabilir; 44 px ölçümü hitSlop'u saymaz. Bunlar aşağıda KÜÇÜK ve "cihazda doğrula" diye işaretli.
- Reanimated durağan taklit: giriş animasyonları ilk karede; `IconPulse` simgesi 0.4 ölçekte küçük görünür (gerçek değil).
- Arapça yazı tipi fallback'i (Crimson Text Arapça içermez) tarayıcıda farklı çizilebilir; "بِع" gibi harekeli
  harfler "يع" gibi görünebilir — hata sayılmadı.
- Android'de `I18nManager` kullanılmıyor; RTL tamamen bileşenlerin `rtl` bayrağıyla yapılıyor, web bunun iyi bir
  vekili.

## Çizilebilen / çizilemeyen ekranlar

| Ekran | Durum |
|---|---|
| Giriş (`/`), yeni oyun (kimlik, tabiat, ocak) | Çizildi (6 varyant) |
| Ana ekran: çocuk 7, reşit 13, yetişkin 30, yaşlı 60; ipucu şeridi, Sıradaki adım, ay kartı, dönüm noktası, yıl karnesi, tezgâh kararı | Çizildi |
| Karakter/özellikler, beceri ağacı, mektep, meslek (usta kapısı açık 13, çırak ozan 30), mülkler, pazar, savaş (cephe), divan, hanedan, nesil/vâris, menü | Çizildi |
| Usta kapısı kartı, peştamal sınavı, kervan | **Çizilmedi**: usta kapısı ana ekran kartı reşit penceresinin arkasında kaldı; peştamal sınavı ve kervan için belirli durum kurmak bu turda yapılmadı |
| Niyet seçimi (karakter defteri) | Yalnız "Yeni yıl: niyet" şeridi görüldü; seçim ekranı açılmadı |
| Çevrimiçi: giriş, profil (onay kutusu), varış, yaşam, han, masa, işletme vitrini + kendi işletme, mülk, karakter (+Hesabı sil), Güncelleme gerekli | Çizildi |
| Çevrimiçi işletme, varsayılan kimlikle | Önizlemede "İşletme bulunamadı" (sahte veride `*.han.1` yok; ürün hatası değil) |

Hiçbir ekran boş/çökmüş çıkmadı; ek düzeltmelerden sonra sayfa hatası (pageerror) **0**.

## Bulgular

Biçim: **ekran · genişlik · dil · görüntü** — muhtemel kaynak — düzeltme.

### ENGEL

1. **Çevrimiçi para tutarları hiç görünmüyor: "{0} akçe".** İşletme (Kasa, Depozit, Bakım…), mülk, pazar, atölye,
   işler ekranlarında bütün akçe değerleri ham `{0}` olarak çıkıyor; tr/ar/ru hepsinde.
   · on-isletme-kendi · 320/390 · tümü · `on-isletme-kendi-ru-320.png`, `on-mulk-ar-320.png`
   — `lib/i18n-sayfa/online10.ts` (41 anahtar `{0}` kullanıyor, ör. :27 `onl.is.akce`); `applyParams`
   (`lib/i18n.tsx:2842-2846`) yalnız `%1` biçimini değiştiriyor.
   — Düzeltme: online10.ts'deki `{0}/{1}`'leri `%1/%2`ye çevir (ya da applyParams'a `{n}` desteği ekle) ve
   i18n denetleyicisine "`{\d}` yasak" kuralı koy.

### ÖNEMLİ

2. **Ay kartı / Bu Ayın Kararı seçenekleri kesiliyor.** İki sütunlu seçenek düğmesinde metin 2 satırda "…" ile
   bitiyor, etki satırı 1 satırda kesiliyor ("Репутация ↑ · Чест…", "سلّمها للمنادي وابحث عن …"); oyuncu seçimi tam
   okuyamıyor. · ana-aykarti30 · 390 (320'de de) · ar, ru · `ana-aykarti30-ar-390.png`, `ana-aykarti30-ru-390.png`
   — `lib/home-mockup-ui.tsx:77-78` — Seçenek metninde `numberOfLines` kaldır ya da 3–4 yap; uzun dillerde tek sütuna düş.
3. **Ana ekran istatistik etiketleri üst üste biniyor (RU, 390).** 4 sütunlu düzende "Здоровье" ile "Сила"
   birleşiyor ("ЗдоровьеСила"). · ana · 390 · ru · `ana-cocuk7-ru-390.png`, `ana-siradaki30-ru-390.png`
   — `lib/sayfa/ana/paneller.tsx:91` (11.5 px, `numberOfLines=1`, `flexShrink`) — Etiketi `minWidth:0` + ellipsis ile
   sınırla veya RU/uzun etikette 2×2 düzene geç (320'deki gibi).
4. **Reşit oldun / öğretici penceresinde RTL madde işaretleri solda.** Arapça metin sağa yaslı ama altın noktalar
   satırın solunda kalıyor. · ana-resit13 · 320/390 · ar · `ana-resit13-ar-320.png`
   — `lib/ui.tsx:341` (`flexDirection: "row"`, `rtl` yok) — `useI18n().rtl` ile `row-reverse` ve `textAlign: "right"`.
5. **Yıl karnesinde "Yılın izleri" başlığı boş kalıyor.** Başlıktan hemen sonra "Geçen yıla göre" ve "Gelecek yıl"
   blokları geliyor, yılın olayları en altta başlıksız görünüyor. · ana-karne3 · 320/390 · tümü · `ana-karne3-tr-320.png`
   — `app/oyun/index.tsx:394-418` (başlık 394, fark bloğu 395-411, olay listesi 412+) — Fark/not bloğunu "Yılın
   izleri" başlığının üstüne taşı ya da başlığı olay listesinin hemen önüne al.
6. **Yeni oyun anlatıcı altyazısı dil yüklenmeden Türkçe seçiliyor.** İlk ay "Dört kış geçti…" altyazısı ar/ru
   oturumlarında Türkçe çıktı. · ana-cocuk7 · 320/390 · ar, ru · `ana-cocuk7-ar-320.png`, `ana-cocuk7-ru-390.png`
   — `lib/anlar.tsx:48` (dil `GECIKME` öncesi okunuyor; ilk çizimde `lang` henüz AsyncStorage'dan gelmemiş olabilir)
   — Dili `setTimeout` içinde, `setAltyazi` anında `dil.current`tan oku; `langChosen` gelmeden "basla"yı tetikleme.
   (Önizlemede dil asenkron yüklendiği için tetiklendi; cihazda ilk açılış+yeni oyun akışında doğrula.)
7. **Masa "Boş koltuğa otur" düğmesi kesiliyor.** "BOŞ KOLTUĞA ." / "Занять свободное место" 2 satıra sığmıyor.
   · on-masa · 320 (390'da da ru) · tr, ru · `on-masa-alt-tr-320.png` — `lib/online/han-koltuk-ui.tsx:119`
   — `numberOfLines` 3 yap veya kısa etiket ("Otur") kullan.
8. **Çevrimiçi profil onay kutusu yapılandırmasız derlemede kilitli.** "Koşul ve gizlilik metinleri bu sürümde
   açılamıyor; onay şimdilik verilemez" bandı; sunucu adresi yoksa yeni oyuncu profil kuramaz. · on-profil · tümü ·
   `on-profil-alt-tr-320.png` — `lib/online/ayar.ts:22,55-68`; `.github/workflows/android-apk-local.yml:110`
   (`EXPO_PUBLIC_ONLINE_SUNUCU_URL` yalnız `kanal == 'test'`te dolu) — Mağaza derlemesinde sunucu/Koşul/Gizlilik
   adreslerinin dolu olduğunu CI'da doğrula (boşsa derlemeyi durdur). Önizlemede sunucu yok; ürün davranışı doğru.
9. **Dönüm noktası "Devam" düğmesi 40 px.** · ana-karne · 320/390 · tümü · `ana-karne-tr-320.png`
   — `lib/ui.tsx:222` (`paddingVertical: 11`) — `minHeight: 44` ekle.
10. **Vâris kartı 320'de sıkışıyor (RU).** Sol sütun ("Умелый — склонен к ремеслу", "Старт: очки +2 · 1770⚜ ·
    репутация 6") 4–5 satıra kırılıyor, sağdaki "Продолжение в возрасте 20" alanı yer kaplıyor. · nesil · 320 · ru ·
    `nesil-ru-320.png` — `app/oyun/nesil.tsx` (vâris satırı) — Dar ekranda sağ sütunu karta alt satır olarak indir.

### KÜÇÜK

11. **1 px yatay taşma, bütün `/oyun` ekranlarında.** Alt sekme zemininin 4. bölme çizgisi `left: width-0.5`
    konumunda; `scrollWidth` 321/391. · tüm oyun ekranları · 320/390 · tümü — `app/oyun/_layout.tsx:33`
    (`xs` dizisinin son elemanı) — Son bölmeyi çizme (yalnız 3 iç bölme).
12. **Okunmaz küçük yazı (<12 px), sistemli.** Alt sekme etiketleri 10.5 px (`app/oyun/_layout.tsx:79`), ana HUD
    etiketleri 11.5 px (`lib/sayfa/ana/paneller.tsx:91`), "şans %89" 10.5 px, giriş "BETA" 10 px (`app/index.tsx:113`),
    çevrimiçi yaşam takvimi "Gün 1–6" 10.5 px ve uyarı "!" 8.5 px (`lib/online/yasam-ui.tsx:291`), çevrimiçi adım
    göstergesi "Kimlik/Yerleşim/Varış" 10 px, karakter/kuşam etiketleri 11–11.5 px (`lib/sayfa/karakter/baslik.tsx:104`,
    `kusam.tsx:138-139`). Beceri ağacında 37, çevrimiçi yaşamda 33 öğe. — Taban 12 px'e çek (`lib/theme.ts`'de
    `F`/boy sabiti), rozet/etiketlerde en az 11 px + yüksek kontrast.
13. **Karakter alt sekmesi kesiliyor ve pusula üstüne biniyor (320).** "ÖZELLİKL…" kesik; ilk açılışta pusula
    "Ocak/Kuşam" sekmesinin üstünde. · karakter · 320 · tr, ru · `karakter-tr-320.png` — `lib/sayfa/karakter/`
    sekme şeridi — Etiketi küçült/kısalt; ilk konumda şeridi pusulanın üstüne kaldır.
14. **Uzun ad + lakap kesiliyor.** "Boran Yalçın Справ…" (RU 320); AR'de lakap Latin adın soluna geçiyor
    ("Boran Yalçın العادل"). · ana · 320 · ru, ar · `ana-cocuk7-ar-320.png` (AR), RU 320 yalnız scratch'te — `lib/home-hud.tsx` ad satırı —
    Lakabı ikinci satıra al.
15. **Orta sekme "Karara dön" uzun dillerde iki satır, pusulaya biniyor.** "Вернуться к решению",
    "العودة إلى القرار". · ana-aykarti30 · 320/390 · ru, ar · `ana-aykarti30-ru-390.png` — `app/oyun/_layout.tsx`
    orta etiket — Kısa anahtar ("К решению"/"القرار") ya da `numberOfLines={1}`+küçültme.
16. **Pazar "ПРОДАТЬ" düğmesi kesik** ("ПРОДА…", 85>60 px). · pazar · 320 · ru · `pazar-alt-ru-320.png`
    — `lib/sayfa/pazar/parcalar.tsx:54` (`adjustsFontSizeToFit` cihazda küçültebilir) — Cihazda doğrula; olmuyorsa
    fiyat rozetini alta indir.
17. **Diğer kesilmeler (web'de "…"; cihazda doğrula):** çevrimiçi varış "1257 · Son…" (`app/online/varis.tsx:138`),
    çevrimiçi karakter "Dayanıklılık/Kondisyon" (320), masa adı "MEHMET ÇEL…" (`han-koltuk-ui.tsx:101`), işletme sekmesi
    "Настрой…", meslek alt satırı "Выносливость · 4 ступен…", mülk "Постоялый двор" (RU 320), yaşam "9 sa 4 dk"
    (55>49 px, `lib/online/yasam-ui.tsx`).
18. **Para birimi adı tutarsız (RU).** Tek oyunculu HUD "Монета", mülkler "≈ 0 акче в месяц", çevrimiçi "Акче".
    · mulkler, on-yasam · ru · `mulkler-ru-390.png`, `on-yasam-ru-320.png` — RU çeviri dosyaları — Tek terim seç.
19. **Dönüm noktası başlığı RU 320'de iki satır, süs çizgileri arasında sıkışıyor** ("ПОВОРОТНЫЙ / МОМЕНТ").
    · ana-karne · 320 · ru — `lib/ui.tsx` MilestoneModal etiketi — Süs çizgilerini dar ekranda gizle.
20. **Reşit oldun düğmesi RU 320'de kenara dayanıyor** ("Посмотреть предложение мастера" iç boşluksuz).
    · ana-resit13 · 320 · ru · `ana-resit13-ru-320.png` — `lib/ui.tsx` TutorialModal `gotLabel` — 2 satıra izin ver.
21. **Yeni oyun adım göstergesi `role=button` ama devre dışı.** Ekran okuyucu "düğme, devre dışı" okur; dokununca
    bir şey olmaz. · yeni-oyun · tümü — `app/yeni-oyun.tsx` adım göstergesi — `accessibilityRole="progressbar"`/"text".
22. **Beceri ağacı RU dilbilgisi:** "В 1 древе(ах) ждёт выбора умение." · beceriler · ru · `beceriler-ru-320.png`
    — çoğul biçimi (`cogulCoz`) kullan.
23. **Giriş logosu her dilde Türkçe** ("KÜLLERİN MİRASI"). Bilinçli marka kararıysa sorun değil; değilse görsel
    logo + çevrilmiş alt başlık. · giris · ar, ru.

## İyi çalışanlar

- 320 ve 390'da hiçbir ekranda gerçek (içerik kaynaklı) yatay taşma yok; çevrimiçi ekranlar tamamen temiz.
- Ölçülen bütün dokunma hedefleri ≥44 px (tek istisna #9). Sekme çubuğu, geri düğmeleri, çipler, kartlar uyumlu.
- RTL genel olarak doğru: yeni oyun adımları, ana HUD, meslek/mülk/pazar/menü kartları, çevrimiçi han/masa/hesap
  ayna çevriliyor; geri okları ve "›/‹" doğru yönde.
- Güncelleme gerekli, Hesabı sil (iki adımlı, kırmızı ayrı başlık), Verimi indir, Bütün oturumları kapat ekranları
  üç dilde düzgün.
- Konsol/sayfa hatası yok (önizleme taslakları dışında).

## Öneri sırası

1. #1 `{0}` (tek satırlık dönüşüm, bütün çevrimiçi ekonomi ekranlarını düzeltir).
2. #2, #3, #4, #5 (oyuncunun karar/istatistik okumasını bozan dört nokta).
3. #8 için CI kuralı; #6, #7, #9, #10.
4. Küçük yazı tabanı (#12) ve kesilmeler (#13–#17) tek bir "dar ekran" turunda; ardından cihazda 320 dp doğrulama.
5. `design-preview.cjs`'i güncel koda uydur (scratch'teki taslak listesi yukarıda) ki bu tarama CI'da tekrar koşabilsin.

## Düzeltme sonrası (22 Aralık 2026)

Ekranlar düzeltmelerden sonra 320×700 ve 390×844'te tr / ar / ru yeniden çizildi (görüntüler: `gorsel-qa/sonra/`).
Son ölçümde yatay taşma, 44 px altı düğme ve sayfa hatası yok. Tarayıcı önizlemesidir; cihaz denemesinin yerine geçmez.

**Kapananlar**
- ENGEL ve ÖNEMLİ listesindeki metin, taşma, düğme boyu ve başlık bulguları; `{0}` yer tutucuları ve 12 px altı yazılar.
- İlk kez çizilenler: usta kapısı, peştamal sınavı, kervan, yıl niyeti, bölge siyaseti, hayrat ve meydan sofrası,
  dükkânda devralma uyarısı, tapu pazarında "satılığı kalmadı" satırı, savaş listesi, yüzleşme, haraç seçimi, dövüş, efsaneler.
- Savaş: kısa ekranda hamle düğmeleri alt menünün altında kalıyordu; artık hep görünür, üst bölüm kayar. "Üstüne yürü" ve
  "التقاط الأنفاس" iki satırda tam okunur. Anlatıcı yazısı düğmeleri örtmez. Talim ve maiyet kartları fotoğraf üstünde okunur.
- Çevrimiçi ekranlarda ~45 ikon adı tabloda yoktu ve sessizce boş çiziliyordu; hepsi geldi, `i18n-icon-check` artık yakalar.
- Dükkân etkilerinde meslek adı ham anahtardı ("ciftci"); altı dilde kendi adıyla.

**Açık kalanlar**
- 320×700'de dövüşün niyet cümlesi kısmen katlanır, kaydırınca okunur; niyetin kısa adı sahnedeki rozettedir.
- KÜÇÜK listesinden: Rusça para adı iki türlü (Монета / акче), Arapça haraç düğmesinde "قطعة نقدية" (başka yerde "أقجة"),
  giriş logosu her dilde Türkçe, bazı yer adları ru/ar'da Latin harfli.
- Kasaba haritası etiketleri (`mahalle`, `harita`) ve lonca tablosu 12 px altında; sütunlar dar olduğu için dokunulmadı.
- Pazar, topluluk ve siyaset ekranları bu turdan sonra değişti; yeniden çizilecek.
- 12 px'e çıkarılan bazı çevrimiçi ekranlar (hanedan, siparişler, gelen, kronik, künye, debdebe, tanıdıklar) hiç çizilmedi.

## Üçüncü tur (22 Aralık 2026)

Çevrimiçi ve tek oyunculu ekranlar 320 ve 390 px'te tr / ar / ru, çentik payıyla (üst 32, alt 24) çizilip gözle bakıldı
(görüntüler: `gorsel-qa/sonra/t3-*.png`). Her ekran her genişlik ve dilde çizilmedi; tarayıcı önizlemesi cihaz denemesi değildir.

**Kapananlar** (yukarıdaki "Açık kalanlar"ın tarihli maddeleri buna göre okunur)
- İlk kez çizilenler: pazar, topluluk, siyaset (bey, devlet üyesi, divan), Yaşam bekleyenler, oyuncu profili ve zaviye daveti, personel
  önerisi, mektup alıcı seçici, hanedan, siparişler, gelen, kronik, künye, debdebe, tanıdıklar; kariyer kartı, mülk kartı ve husumet
  uyarısı, vasiyet önizlemesi, hafif iş, müşteri kararı, meslek değiştirme uyarısı, savaş yenilgi kartı.
- Savaş: arena ve rakip satırı anlatı şeridiyle bile kesilmez. Dövüş sürerken alt sekme çubuğu ve pusula gizlenir; çıkış "Çekil"dedir.
- Para adı: Rusçada ve Arapçada tek ad (акче / أقجة); İngilizce, İspanyolca, Portekizcede de akçe. ⚜ yalnız dar fiyat rozetlerinde.
- Harita adları 12 px, komşu adlar bitişmez. Çift çerçeveli geri düğmeleri, koyu zeminde kaybolan seçili kartlar düzeldi.
- Dar ekranda kırpılan adlar ve açıklamalar iki satıra iner (çöpçatan, görevler, harita, atölye, kronik, sosyal, meslekler).
- Mektup teklifinde kapalı "Gönder"in nedeni yazar.

**Açık kalanlar**
- Çarşı (`/online/carsi`) dolu veriyle çizilemedi; yalnız "yerleşime ulaşılamadı" hâli görüldü.
- 320×568'de anlatı şeridi görünürken arena birkaç saniye örtülür; şerit çekilince açılır.
- Rusça adlarda Kiril, yer ve hane adlarında Latin harf yan yana durur (bilinçli: özel ad).
