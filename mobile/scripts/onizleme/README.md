# Tarayıcı önizlemesi ve ekran görüntüsü araçları

Bağımlılıklar (bir kez, oturum başına): `mkdir -p $SP/webview && cd $SP/webview && npm i react@19.2.3 react-dom@19.2.3 react-native-web@0.21.2`
(`$SP` = oturumun scratchpad klasörü). Playwright ve Chromium bulut makinesinde hazırdır.

1. Paket: `cd mobile && KRONIKLER_PREVIEW_DEPS=$SP/webview node scripts/design-preview.cjs $SP/webview/<ad>`
2. Ekran görüntüsü: `cd $SP && S=$SP DIR=$SP/webview/<ad> node <depo>/mobile/scripts/onizleme/snapdir.cjs sayfa/<onek> 390 "screen=/oyun/karakter" "screen=/online/yasam&lang=ar"`
   (`full=1` tam sayfa; genişlik 320/390).
3. Sinematik kareleri: `S=$SP/cine DIR=$SP/webview/<ad> node <depo>/mobile/scripts/onizleme/sinematik-kareleri.cjs tr390 390`
4. Çevrimiçi ayrım taraması (mobile/ içinde): `python3 scripts/onizleme/ictarama.py app/online/*.tsx lib/online/*.ts lib/online/*.tsx`
   — "ULASIYOR" satırı çıkmamalı (çevrimiçi kod tek oyunculu store/game/nufus'a ulaşmaz).

## Görsel QA çekimi (320/390 × dil, ölçümlü)

1. Paket: `KRONIKLER_PREVIEW_DEPS=$SP/webview npm run design:preview -- $SP/webview/qa`
2. İş listesi (JSON): `[{"ad":"ana-ar-320","q":"screen=/oyun&sim=30&lang=ar","w":320}]`.
   Sorgu: `screen=` rota (`/oyun`, `/oyun/nesil`, `/online/mulk`, `/online/isletme/[id]&p_id=develi.han.4`…), `lang=`,
   `sim=<yaş>` (motorla o yaşa ilerletir; `isci=0` usta kapısını seçmez, `ay=1` ay kartı kurar, `meslek=`, `tohum=`),
   `yas=<yaş>` (yalnız yaşı değiştirir), `ipucu=tam`, `hesap=1` (çevrimiçi Hesabı sil bölümü), `state=child|ruler|dead|war`,
   `ikilem=<ikilem kimliği>` (ay kararını doğrudan açar), `teklif=<tür>` (`borc`, `kardes`…; `kisi=`, `sebep=`),
   `kart=<kart kimliği>` (ay kartını doğrudan açar, ör. `usta`), `haber=1` (Yaşam'da makam haberleri), `kepenk=1` (oyuncunun dükkânı 24 aydır satışsız),
   `osiyaset=sade|bey|vali|darbe|devlet` (`/online/siyaset`; veri sunucunun gerçek motorundan, `siyaset-tohum.mjs`).
   Çevrimiçi durumlar: `osiyaset=devletuye|divan`, `zaviye=kurucu`, `davet=1`, `dert=kapali`, `oneri=1`, `konum=<yer>`, `debdebe=1`,
   `bekleyen=1`, `bos=1` (boş listeler), `hata=<kod>` + `hataM=<yol kalıbı>` (sunucu hatası), `pay=0` (çentik payı yok; olağanı üst 32, alt 24).
   Çevrimiçi ana sayfa hâlleri: `oana=yeni|oturmus|donus|acil` (`ana-tohum.mjs`), `etkinlik=1`; `yigin=1` açılan ekranı üstte açar, geri dönünce alttaki sayfa odağını geri alır.
   `yama=<js>`: tek oyunculu durumu çizimden önce değiştirir (`s`, `g`, `npc`, `p` adlarıyla), ör. `yama=p.health=20;p.money=3`.
   `js` içinde `__TIKLA('<metin anahtarı>')` o düğmeye basar, `__T('<anahtar>')` çeviriyi verir.
   İsteğe bağlı: `tikla` (metin, `__ROLE_LASTBTN_DIALOG`, yeni oyun için `__TABn`), `js` (çekim öncesi kod), `kaydir` (px), `bekle` (ms), `h` (görünüm yüksekliği; uzun sayfa için 4300).
3. Çekim: `DIR=$SP/webview/qa npm run design:qa -- $SP/qa-cikti isler.json` (`YAVAS=4` → 4× CPU).
   Her iş için PNG ve `sonuc-isler.json`: `yatay` (sayfa taşması), `kucuk` (<44 px hedef), `fontK` (<12 px yazı),
   `tasan` (kırpılan/satırı kesilen metin), `errs` (konsol/sayfa hatası). Web `hitSlop`/`adjustsFontSizeToFit` uygulamaz.

Önizleme reanimated'i durağan taklit eder: zamanlanmış animasyonlar ilk karede görünür; cihazdaki davranışın yerine geçmez.
