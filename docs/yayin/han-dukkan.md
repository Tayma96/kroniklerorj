# Çevrimiçi han ve dükkân etkileşimleri — uçtan uca denetim (16 Aralık 2026)

Kapsam `online-server/src/{han,mulk}`, `masa-do.ts`, `isletme-do.ts`, istemci `mobile/{lib,app}/online`, testler. Salt okuma; test çalıştırılmadı.

## 1. Handa sesli sohbet
**Kod tam, yapılandırma kısmen hazır, gerçek cihazda denenmedi.**
- Sunucu: `POST /v1/han/masa/:no/ses/{oturum|yayin|dinle|anlas|kapat}` (`index.ts:67-71,180,881-887`); Realtime ayarı yoksa `ses_kapali` 503. Yetki MasaDO'da (`masa-do.ts:180-182,503-504`, `han/ses.ts:47-77`): masaya bağlı herkes dinler, yalnız oturan yayın açar; susturulan/sesi kesilen açamaz (`han/ses.ts:40-45`); engelli çiftler birbirini duymaz (`:130`); kayıt yok.
- Cloudflare Realtime (`han/realtime.ts:8`): `REALTIME_APP_ID` + `REALTIME_APP_TOKEN` gerekir, TURN isteğe bağlı. `REALTIME_APP_ID` üretim ve testte dolu (`wrangler.toml:88`, `wrangler.test.toml:90`); `REALTIME_APP_TOKEN` sırrının konduğu depodan doğrulanamaz.
- Masa ayarında ses varsayılan açık (`han/kurallar.ts:55`), masa başı kapatabilir.
- İstemci `lib/online/ses.ts`: tek RTCPeerConnection, mikrofon izni çalışma anında; masa ekranında mikrofon, söz iste/ver, masa başının ses kes/aç, yerel sessize alma (`app/online/han/[masa].tsx:421-581`).
- Derleme: `react-native-webrtc ~124.0.8` + config plugin (`mobile/package.json`, `app.json:57`); `RECORD_AUDIO` kalıyor.
- Sır yoksa sessiz kırılma yok: `ses.acik=false`, düğme gizli, neden "sunucu".
- Test: `test/han-ses.test.ts` (sahte Realtime). WebSocket/ses istemci uyum testinde yok.

## 2. Dükkân/atölye/han edinme — çalışıyor
- `POST /v1/mulk/edin` (`mulk/tapu.ts:260-286`), istemci `app/online/mulk.tsx:50,104` (han kur / NPC hanını devral dahil).
- Şart (`tapu.ts:230-240`, `mulk/kurallar.ts`): akçe (şehirde han 600, dükkân 180, atölye 220; beyliğe gider), nam ≥60 ya da herhangi meslekte kalfa, yaş ≥16, kişi başı en çok 2 mülk, yerleşimde en çok 1 han. Yuvalar şehirde 5/12/9, kasabada 2/6/4; köyde oyuncu hanı yok.
- Oyuncuya devir `devir {teklif|geri|kabul}` (`tapu.ts:657-713`): 0–10.000 akçe, adil bant + pompa denetimi, aynı kümeye bedelli devir yok; istemci `isletme/[id].tsx:324-325,408`; test `devir.test.ts`.
- Uzun süre kapalı dükkânı devralma (`tezgah-uclar.ts:718-753`), miras bölünmeden vârise (`mulk/miras.ts:12-27`).
- Eksik: mülkü isteyerek kapatıp beyliğe bırakma yolu yok.

## 3. Dükkânda satış — çalışıyor
- `depo {koy|al}`, `raf {koy|al|fiyat}` (`tezgah-uclar.ts:506-648`), fiyat bandı, yetki `musteri/kasa/fiyat`.
- NPC satışı ay dönümünde, deterministik (`tezgah-donum.ts`); gün sonu dökümü.
- Oyuncu alışı `satinal` (`tezgah-uclar.ts:655-710`): `fiyat_degisti`, pompa/küme denetimi, bölgeye göre %0–4 vergi (`tapu.ts:387-392`), sahip/çalışan kendinden alamaz; istemci `tezgah-ui.tsx:745-808`.
- Konsinye/komisyon (rafın en çok yarısı, yalnız NPC'ye, NPC tavanı), istemci `k4-ui.tsx:120-182`. Hileli tartı (zar sırrı gerekir), ozan övgüsü.

## 4. Dükkân seçenekleri
| Seçenek | Durum |
|---|---|
| Ad (ilki bedava, sonra jeton), tezyin | Var |
| Fiyat çarpanı %50–150 | Yalnız han; dükkânda satır başı fiyat |
| Kasa yatır/çek/emanet (sahip günlük 200, çalışan 20) | Var |
| Seviye | İtibar + faaliyet + gelirden; parayla alınmaz |
| Genişletme, atölye (zanaat, üretim emri, toplu sipariş) | Var |
| Kapı | Hanın var; dükkânda raf boşsa kepenk iner |
| İflas (3 ay borç) | Var |
| İsteyerek kapatma/terk | **Yok** |

## 5. Han açma
Edinme, işletme ve gelir çalışıyor (fiyat çarpanı, kapı, tezyin, kira/ikram/ziyafet geliri, yolcu payı). **Hancının masa üzerinde yetkisi yok:** masa ayarı/kilit/kovma/ses kesme/söz verme en eski oturan "masa başına" ait (`han/masa.ts:130-137`); pano ilanını yalnız yazan siler.

## 6. Han çalışanları
Roller `hanci, garson, asci, ozan, yonetici`; işe alım, maaş (1–60, emanetten), yetki, çıkarma, istifa, vekâlet çalışıyor (`isletme.ts:636-765`, istemci `[id].tsx:83-96,312-314,401-402`). Eksik: **`masa` yetkisi tanımlı ama hiç denetlenmiyor**; garson/aşçı/ozan için etkin hizmet eylemi yok (yalnız kaliteye edilgen katkı); `oner/onayla` akışının istemcisi yok.

## 7. Dükkânda çalışan/kalfa
Başka oyuncuyu çalıştırma var; tezgâh yetkileri `musteri/kasa/fiyat`, mesai herkese, üretim emri/genişletme/komisyon/tartı yalnız sahip/vekil. "Ortak"/kâr payı yok.

## 8. Müşteri olarak
- Dükkândan alışveriş var; **pazarlık yok** (sabit fiyat).
- Oyuncudan oyuncuya ısmarlama var, ama **vitrinden ustaya/ısmarla bağlantısı yok**.
- Dükkâna puan/yorum yok; nam dolaylı (müşteri başına +1 tavanlı, ozan övgüsü, hileli tartı lekesi). Sahibe doğrudan mesaj yok.
- Han müşterisi: masa, sıra, söz, ikram/ziyafet, oda kirası, sandık, masa oyunları (çanak, dokuztaş, çatı, vitrin), ozan sahnesi/atışma.

## Öneriler
**ENGEL:** (1) `REALTIME_APP_TOKEN` üretim/test sırrı doğrulanmalı ve iki gerçek cihazla ses denenmeli; (2) yaş beyanı + kural onayı, yaş altına ses kapalı, şikâyete "çocuk güvenliği" (çevrimiçi uyum işinde).
**ÖNEMLİ:** (3) `masa` yetkisini bağla (hancı/ozan/yönetici için kendi hanında moderasyon: kilit, kovma, ses kesme, pano ilanı kaldırma) ya da kaldır; (4) han sahibine kendi hanında moderasyon yetkisi (H9 kararı); (5) vitrinde sahip profili + "ısmarla" bağlantısı; (6) WebSocket/ses protokolü uyum testi.
**SONRA:** isteyerek kapatma; aday öner/onayla ekranı; çalışana etkin hizmet eylemi; eskimiş notlar (`oda.ts:1-5`, `ONLINE_DURUM.md:170,21`).

```mermaid
flowchart LR
  M[Müşteri oyuncu] -->|satinal / konsinye| V[isletme/id vitrin, carsi.tsx]
  M -->|masa, ikram, ziyafet, kira, ses| H[han.tsx, han/masa.tsx]
  M -->|ismarlama| IS[ismarlama.tsx]
  V --> W[Worker index.ts]
  H --> W
  IS --> W
  S[Sahip / vekil] -->|edin, devir, raf, depo, fiyat, personel, kapi| P[mulk.tsx, isletme/id]
  C[Çalışan] -->|raf, depo, mesai, istifa, kabul| P
  P --> W
  W --> YD[YerlesimDO: tapu, raf, depo, NPC satışı, vergi, ay dönümü]
  W --> MD[MasaDO: koltuk, masa başı, ses kapısı]
  MD -->|SFU vekilliği| RT[(Cloudflare Realtime)]
  YD -->|çıkış kutusu| ID[IsletmeDO: kasa, personel, maaş, itibar, seviye]
  ID -->|maaş, tazminat, iflas iadesi| YD
```
