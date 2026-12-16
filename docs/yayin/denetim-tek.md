# Yayın denetimi — tek oyunculu mod (16 Aralık 2026)

Kapsam `mobile/lib/game.ts`, `events.ts`, `month-scene*.ts`, `app/oyun/**`, `lib/sayfa/**`. Statik okuma; test çalıştırılmadı.

## Özet
- **ENGEL: 0.** Kilitlenme/sonsuz döngü/NaN kanıtı yok. `advance` sahne bekliyorsa değişmeden döner (game.ts:4848); ölü/hapiste ay kararı askıda (month-scene-state.ts:17); bozuk ay sahnesi onarılır (month-scene-state.ts:20-70).
- **ÖNEMLİ: 6** (aşağıda). **SONRA: 8.**
- F0–F6 kancaları bağlı: 32 hünerin hepsinin uygulama yeri, 15 meslek yolu etkisinin hepsi okunuyor, yetim rota yok.
- Yönetici notu: denetçinin "vâris huyu addan türüyor" bulgusu (Ö6) yanlış — `childNature(name, gen, s)` F6a'da `Kisi.tr` ve yatırımlardan türetiliyor (game.ts:505); listeden çıkarıldı.

## Kanca haritası

```mermaid
graph LR
  NIY[Niyet yıllık] -->|ayda XP 8523| STAT[Stat 4x20]
  NIY -->|kademe eşiği -1 12857| HUN[Hüner ağacı 4x4]
  STAT --> ZAR{{zar 321-334}}
  HUN -->|hunerKalemleri 12897| ZAR
  ICZ[İcazet] -->|icazetKalemi 12901| ZAR
  MYOL[Meslek yolu] -->|yol/kervan/divan zarı 12902, 2132| ZAR
  MEK[Mektep 7-12] -->|yol kararı 8827| YOL[Çırak / Medrese]
  YOL -->|kapı yaşı 13/17 10192| UK[Usta kapısı]
  MED[Medrese 13-16] -->|yıl sonu 8760| ICZ
  ICZ -->|aday havuzu 10222| UK
  ICZ -->|divanErisim menu-data:47| DIV[Divan]
  UK -->|meslegeBasla 10234| MES[Meslek / Lonca]
  MES -->|etki 3941-3954, 6564| ISL[İşletme / Mülk]
  ISL -->|isletmeItibarTick 701| ITB[İtibar / Nam]
  ISL -->|vakıf 10609/10670| VAR[Vâris devri]
  ZAR --> SUC[Suç]
  SUC -->|crime_heat 4863| TEH[Tehlike sayaçları]
  ITB -->|kötü nam -> Söz 303| TEH
  TEH -->|kancaSahnesi events:1673| KAN[Telafi kartı]
  SUC -->|sabıka 10635/10714| VAR
  SAV[Savaş] -->|savasBedeli 1328/2318| NPC[NPC / yakın çevre]
  NPC -->|husumet kartı events:1672| HUS[Husumet]
  NPC -->|girişim 1907| ITB
  DAN[Danışan sesler] -->|danisanEtkisi month-scene:26| NPC
  IKL[İkilem / olay] -->|izEkle, sowSeed 12743| TOH[Tohum / ip]
  TOH -->|seedTick 2708, kok 2703| KRO[Kronik]
  KRO -->|kok yalnız ana ekran index:253| UI[Ana ekran]
  EVL[Evlat eğitimi] -->|child_edu 4896| VAR
  VAR -->|dynasty kaydı 10715| OCK[Ocak]
  OCK -.->|icazet yazılır, okunmaz 10719| X1((KOPUK))
  OCK -.->|Ocak namı / gelenek yok| X3((F7 YOK))
  KAN -->|elçi / muhbir 2155| DIP[Diplomasi]
```

Kopuk/tek yönlü: ocak kaydındaki icazet okunmuyor (10719); Ocak namı/gelenek yok; `kok` yalnız ana ekranda (tarih/kronik/roman'da yok); ikilem tekrar koruması yalnız son 6 kart.

## ÖNEMLİ
- **Ö1 Usta kapısında olası yumuşak kilit** (month-scene-state.ts:76; game.ts:10193-10196, 10276-10284): sahne geçerliliği adayların yaşadığına bakmıyor; `ustaKapisiSec` ölü adayda ya da `ustaKapisiAcik` false iken ("henüz değil" dahil) değişmeden dönüyor → aynı ay aday ölürse ay ilerlemez. Düzeltme: geçerlilik `ustaKapisiAcik` ile aynı koşul; geçersiz seçimde sahne kapanıp adaylar yenilensin.
- **Ö2 Başarım bildirimi ham Türkçe** (lib/ui.tsx:241, index.tsx:330): "BAŞARIM AÇILDI" → `t("ach.unlocked")` 6 dil.
- **Ö3 Öğretici ölü**: `TutorialModal` (lib/ui.tsx:332) kullanılmıyor, `sp.tut.b2–b6` boşta. İlk açılışta ve 13 yaşında bir kez gösterilsin.
- **Ö4 Erişilebilirlik**: Pressable/etiket — hanedan 36/1, orgutler 12/0, savas 16/2, diyar/[name] 9/0, divan 5/0, diplomasi 4/0, copcatan 3/0, nesil 8/2.
- **Ö5 Tohumsuz rastgelelik**: game.ts'de 236 `Math.random()`; kayıt-yükle ile yeniden deneme mümkün. En azından `chance` (3973), ikilem `jit` (12732), `seedTick` (2716), kan davası/savaş (5566, 5596) → `gameRandom(s)`.
- **Ö7 Okunmayan ocak alanı**: `DynastyRecord.icazet` (10719) ata satırında gösterilsin ya da rezerv olarak belgelensin.

## SONRA
- S1 `applyParams` her `%sayı`yı parametre sanıyor (i18n.tsx:2846); parametreli metinde "%40" tuzak.
- S2 45 yerde `.replace("%1", …)` (hanedan, nesil, roman, sarraf, kervan) → `applyParams`.
- S3 `toLocaleString()` dilsiz (hanedan.tsx:577); "YENİDEN DENE / RETRY" (app/_layout.tsx:74); vâris notunda ham Türkçe (game.ts:10703, 10722).
- S4 Boş ay payı ~%50 (events.ts:1693).
- S5 Bariz doğru seçenekli 5 kart (events.ts:39, 48, 66, 75, 84) → iyi seçeneğe küçük bedel.
- S6 `kaytarici` etiketi "yarım gün" olmalı (game.ts:6628).
- S7 `work()` içinde `inJail` savunması yok (game.ts:6700).
- S8 Rotalar yalnız menüde yaş kapılı.

## F7–F10 kararı
| Faz | Karar |
|---|---|
| F7 Ocak | SONRA — yeni mekanik yayın riskini artırır; mevcut vâris döngüsü oynanabilir. |
| F8 Gezinme | Öğretici ŞART (Ö3); 5 sekme ve ay vakti SONRA. |
| F9 Olay kalitesi | SONRA; S5'teki 5 kart ucuz ve önerilir. |
| F10 Son | Erişilebilirlik (Ö4) ve `smoke:full` ŞART; clone maliyeti büyük ölçüde çözülmüş (game.ts:4104-4113). |

## Yayın öncesi iş listesi
Ö1, Ö2, Ö3, Ö4, Ö5 (en az chance/jit/seedTick), S5, S6, S7; ardından `smoke:full`, `migrate-check`, `i18n-icon-check`, `dil-karisma`.
