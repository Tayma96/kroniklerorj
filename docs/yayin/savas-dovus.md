# Yayın denetimi: savaş ve dövüş mekanikleri (17 Aralık 2026)

Kapsam: tek oyunculu dövüş ve savaş sistemleri, sinematik katman, çevrimiçi düello. Kod değiştirilmedi.
Dağılım ölçümü geçici bir esbuild betiğiyle yapıldı: `combat.ts` motoru, her yapı × karşılaşma × strateji için 400 dövüş.
Repoya betik eklenmedi.

## Kısa hüküm

- **Motor sağlam, karar zayıf.** Taktik düello (`lib/combat.ts`) temiz, tohumlu, NaN'a karşı korunaklı ve
  okunur bir taş-kağıt-makas. Ama rakibin niyeti %84–93 doğrulukla **hamle adıyla** gösteriliyor. "Niyetin
  karşısını bas" stratejisi her yapıda baskın. Orta yapı (güç 44, zırh 20) ilk 14 karşılaşmanın tümünü %100 kazanıyor,
  geç yapı en güçlü efsaneyi 2–3 can kaybıyla geçiyor.
- **İki yayın engeli var.** (1) Taktik dövüşte her yenilgi ölümle bitiyor, çünkü yenilgi ancak can 0'a inince
  geliyor ve `applyBattleOutcome` bu 0 canı kayda yazıyor. (2) Yenilgiden sonra Android geri tuşuyla ekrandan
  çıkan oyuncu ölüm, yara ve bedelden kurtuluyor.
- **Ordu savaşında oyuncunun ajansı simgesel.** Askerin üç hamlesi orduyu 1–7 er ve ±2 moral değiştiriyor, ödül her hamlede aynı.
  Hükümdarın üç emri var, sonucu ise `clashArmies` zarı belirliyor.
- **Sinematik dövüş oyunda yok.** Oyunda Karagöz perdesi tarzı 2D SVG arena (`duel-arena.tsx`), kıvılcım, sarsıntı,
  uçan sayı, tek kılıç sesi ve haptik var. Blender hattının betikleri (`scripts/blender/`, 21 dosya, ~3.200 satır Python) ve
  belgeleri hazır. Ama repoda **tek bir dövüş klibi yok** ve oyunla bağlantı kurulmadı. 3D'nin canlı denemesi "0 FPS" ile başarısız oldu (`docs/DEVIR.md`).

---

## 1. Envanter ve akış

| Tür | Giriş | Karar sayısı | Çözüm | Tohum | Ödül / bedel | Dosya |
|---|---|---|---|---|---|---|
| **Taktik dövüş** (17 karşılaşma + hasım) | Savaş ekranı, ayda 1 (`battle_turn`) | Yüzleşmede 1 + her tur duruş ve hamle (2–15 tur) | `stepBattle`: RPS + okuma isabeti + güç/zırh/silah sınıfı | Evet (`rng_state ^ 0xa341316c`) | Akçe×enflasyon, şöhret, şeref, korku, mertlik; yara (%18 zafer, %50 yenilgi); **yenilgi = ölüm** | `combat.ts:61-196`, `game.ts:12139-12185`, `savas.tsx:65-118` |
| **Yüzleşme** (eşkıya/hayvan/düello) | Taktik dövüşün önü | 1 (konuş/saldır/gard/kaç) | `yzSans` → başarı/kısmi/başarısız | Evet (ayrı tuz) | Kavgasız kapanış (söz, haraç, kaçış, kaçış bedeli) ya da açılış avantajı/cezası | `yuzlesme.ts`, `game.ts:12188-12215` |
| **Hasım (nemesis) hesaplaşması** | Savaş ekranı | Taktik dövüşle aynı | Aynı | Evet | 90×enf. akçe, +16 şöhret; yenilgi = ölüm, katil kaydı | `game.ts:12539-12560` |
| **Talim** | Savaş ekranı | 1 | Sabit | – | −45×enf. akçe, +9 dövüş becerisi, +2 güç XP, ayda 1 | `game.ts:6098` |
| **Maiyet** | Savaş ekranı | işe al/çıkar | – | – | +3/+5 güç her muhafız, 10×enf. ulufe/ay, en çok 3 | `game.ts:9933-9946` |
| **Lonca cephesi** | Örgütler | 1 | `0.4 + güç×0.02` tek zar | Evet | 20–45 akçe (**enflasyonsuz**), şöhret, lonca puanı; yenilgide −4…−26 can, ölüm olabilir | `game.ts:~6612` |
| **Beylik ordusunda manga görevi** (asker) | Savaş ekranı `ArmyFront` | Katıl + ayda 3 temas (tut/ilerle/kurtar) | `frontContact` | Evet | +5 beceri, +1 kariyer XP; savaş biterse zafer +3 şöhret | `army.ts:frontContact`, `game.ts:6566-6604` |
| **Sınır savunma emri** (hükümdar) | Savaş ekranı | ikmal/siper/keşif, ayda 1 | Sabit etki | – | 60–120×enf. akçe | `game.ts:6544-6563` |
| **Taht seferi** | Hanedan | Hedef + ayda 1 emir (ikmal/keşif/hücum) × 3 ay | Yürüyüş ve kuşatma zarı, sonra en çok 3 `clashArmies` | Evet | −800×enf.; zaferde 300–600 ganimet (**enflasyonsuz**), +12 şöhret, toprak | `game.ts:13921-14030` |
| **Kan davası meydan savaşı** | Hanedan, 3. aşama | 1 (vur/sulh) | `0.25 + (güç×2 − hane gücü)×0.008` | Evet | 100×enf., şöhret; yenilgide 18–25 can, ölüm olabilir | `game.ts:5577-5636` |
| **Diyet / barış hediyesi** | Savaş ekranı | 1 | Şans dökümü (`SansDokumu` görünür) | Evet | Bedel, hasım kapanır | `game.ts:12502-12537`, `savas.tsx:338` |
| **Yol pusuları** | Yolculuk (patika/at) | 0 (rota seçimi dolaylı karar) | `0.3 − güç×0.012` | Evet | −can, −akçe, at kaybı, ölüm olabilir | `game.ts:8405-8430` |
| **At yarışı, güreş kulübü** | Panayır / mektep | 0–1 | Tek zar | Evet | Küçük akçe/şöhret/beceri | `game.ts:3713`, `8975` |
| **Savaşın bedeli (F6)** | Otomatik, seferber yıl | 0 | %15 şehit, %35 gazi, silah arkadaşı | Evet | Yas: −1…−5 can, vâris temizliği | `game.ts:2307-2350` |
| **Çevrimiçi düello** | Han masası teklif/kabul | 0 | Döküm toplamı + d20, eşitlikte savunan | HMAC olay anahtarı | Kazanana +2 mertlik (mevsimde bir), kaybeden bir şey yitirmez | `online-server/src/yerlesim/duello.ts` |

Rastgelelik: dövüş ve savaş dosyalarında `Math.random` kalmadı (`combat.ts`, `army.ts`, `yuzlesme.ts`, `war-world.ts`,
`savas.tsx`). `game.ts`'teki 8 çağrı yeni oyun kurulumuna ve piyasa olayı kimliğine ait, savaşa dokunmuyor.

### 1.1 Taktik dövüş akışı

```mermaid
flowchart TD
  A[Savaş ekranı: karşılaşma kartı] -->|DÖVÜŞ| B{canFight?<br/>yaş≥13, can≥15, bu ay girilmedi}
  B -- hayır --> A
  B -- evet --> C[startBattleAttempt: battle_turn = ay<br/>ay hakkı yanar]
  C --> D{yüzleşme türü var mı?}
  D -- eşkıya/hayvan/düello --> E[Yüzleşme: konuş/saldır/gard/kaç<br/>yzOran sözlü şans etiketi]
  E -- kavgasız --> F[applyYuzlesme: söz/haraç/kaç/kaç bedeli]
  E -- kavga --> G[startBattle + yzUygula açılış etkisi]
  D -- yok/hasım --> G
  G --> H[Tur: duruş seç + hamle seç]
  H --> I[stepBattle: niyet okunursa telegraf doğru<br/>değilse fent; RPS; hasar = güç×duruş×sınıf×üstünlük − zırh]
  I -->|over değil| H
  I -->|over| J[ZAFERİ TOPLA / GERİ ÇEKİL]
  J --> K[applyBattleOutcome]
  K -- zafer --> L[akçe×enf, şöhret, şeref, korku, mertlik, %18 yara]
  K -- yenilgi --> M[can = 0 → die]
  J -. Android geri tuşu .-> N[Hiçbir sonuç uygulanmaz]
```

### 1.2 Ordu ve sefer akışı

```mermaid
flowchart LR
  R[realmArmyTick: %8/ay sınır seferi] --> W[ArmyWar a/b]
  T[launchCampaign: −800×enf] --> CC[crownCampaign 3 ay]
  CC -->|ay 1 yürüyüş zarı| E1[edge ±]
  CC -->|ay 2 kuşatma zarı| E2[edge ±, can −4]
  CC -->|ay 3| CL[≤3 × clashArmies]
  W --> CL2[aylık clashArmies]
  O1[Asker: joinArmy → 3 temas/ay<br/>tut/ilerle/kurtar] --> W
  O2[Hükümdar: ikmal/siper/keşif] --> W
  O3[Hükümdar: ikmal/keşif/hücum] --> CC
  CL --> Z[Zafer: toprak, 300–600 ganimet, otorite +10]
  CL2 --> WW[warWorld: hasar, kıtlık, göç, enflasyon] --> F6[savasBedeli: şehit/gazi/silah arkadaşı]
```

### 1.3 Formüller (özet)

- `combatPower = güç×2 + dayanıklılık + dövüş becerisi`. Stat ve beceri `statEtki`/`effEtki` ile 10'dan sonra ×0,2'ye iner.
  Üstüne silah (kalite ×0,75–1,4, çift el ×1,32), asker loncası +3, **maiyet +3/+5 her biri**, canlı çocukluk +2, yiğit +1, kalkanlı +2 eklenir (`game.ts:12023`).
- Oyuncu hasarı `6 + 0.6×güç`, rakip hasarı `6 + 0.9×rakipGücü`. Kazanan özel ×1,4, denklik ×0,4.
  Zırh **düz çıkarılıyor** (`taken(d) − armorDefense`).
- `readAccuracy = 0.70 + beceri×0.018 + zekâ×0.004 − (rakip−6)×0.012 + arketip fenti`. Hızlı silah +0,05,
  Çevik +0,08, çaresizlik −0,12. Tavan 0,93; elit rakipte (güç 14+) 0,85.

---

## 2. Derinlik ve his

### 2.1 Ölçüm: strateji × yapı (kazanma %, ortalama tur, ortalama can kaybı)

| Yapı | Rakip | Niyeti oku (dengeli) | Niyeti oku (savunmacı) | Hep hamle | Rastgele |
|---|---|---|---|---|---|
| Acemi (güç 18, zırh 0, bıçak) | Haydut (6) | 100%, 3,6 tur, −4 | 100%, −5 | 100%, −32 | 100%, −26 |
| | Kuşatma (18) | **97%**, −34 | 99%, −34 | 58%, −82 | 43%, −86 |
| | Kara Alp (26) | 39%, −87 | 36% | 6% | 11% |
| | Kayıp Sancaktar (36) | 4% | 2% | 0% | 1% |
| Orta (güç 44, zırh 20, 1 muhafız) | Kara Alp | 100%, −9 | 100%, −3 | 100%, −35 | 100%, −19 |
| | Kayıp Sancaktar | 97%, −34 | **100%, −17** | 74%, −65 | 96%, −46 |
| Geç (güç 70, zırh 36, 3 muhafız) | Kayıp Sancaktar | 100%, 5 tur, **−2** | 100%, −2 | 100%, −7 | 100%, −5 |
| Geç zırhsız (balta, güç 59) | Kayıp Sancaktar | 74%, −59 | 68% | 30% | 39% |

Okumalar:

1. **Baskın strateji var.** Rozet niyeti doğrudan hamle adıyla gösteriyor, `MOVES` ipucu da karşı hamleyi söylüyor.
   Okuma %84'ten başlıyor, bu yüzden "karşıtını bas" acemiyi bile güç 18'lik kuşatmada %97 kazandırıyor. Fent payı (%7–16)
   düelloyu zar sürprizine çeviriyor ama okumayı gerçek bir karar hâline getirmiyor. Pusula ilke 7 (baskın seçenek yok) ihlal ediliyor.
2. **Savunmacı duruş zor dövüşte baskın.** Zamanlayıcı olmadığı için uzayan tur bedelsiz. Savunmacı duruş canı
   yarı yarıya koruyor (orta yapı, Sancaktar: −34 yerine −17). Nefes bedeli savunmacıda daha düşük, bu da baskınlığı pekiştiriyor.
3. **Zırh yığmak oyunu bitiriyor.** Zırh düz çıkarıldığı için 36 zırh, en güçlü efsanenin denk darbesini (15) 1'e indiriyor.
   Geç oyunda dövüş "kazanmak kesin, kaç tur sürecek" sorusuna dönüşüyor.
4. **Maiyet teke tek dövüşe giriyor.** "Meydan Okuma" düellosunda bile 3 muhafız +9/+15 güç veriyor. Bu hem kurguya hem dengeye aykırı.
5. **Silah sınıfları fark yaratıyor ama görünmüyor.** Ezici ×1,2 sabit, delici ilk iki turda ×1,25, hızlı denklikte ×1,5.
   Bu çarpanlar oyuncuya yalnız sınıf adıyla gösteriliyor.
6. **Hayvan dövüşü insan dövüşüyle aynı.** Ayıya "savuştur" ve "özel" seçenekleri sunuluyor. Yalnız niyet metni (`cb.tel.hayvan.*`) farklı.

### 2.2 Şans görünürlüğü

- Yüzleşme sözlü şans etiketi kullanıyor (iyi/orta/zor/çok zor, `yzOran`). Diyette tam `SansDokumu` gösteriliyor. İkisi de iyi örnek.
- Taktik dövüşün kartında kazanma tahmini ve okuma isabeti görünmüyor. Yalnız `rakip gücü > güç+8` olunca kırmızı renk çıkıyor.
  Güç 18'lik acemi için Kara Alp (26) uyarısız görünüyor, oysa kazanma şansı %39 ve kaybetmek ölüm demek.
- Lonca cephesi, kan davası meydan savaşı ve taht seferi tek zarla çözülüyor. Seferde `campaignOdds`/`campaignForecast`
  gösteriliyor. Lonca cephesi ve kan davasında oran hiç gösterilmiyor.

### 2.3 Ordu savaşında ajans

- Asker oyuncunun hamleleri: "tut" 5–8 can kaybı ve +1/+2 moral getiriyor. "İlerle" 10–15 can kaybı ve 2–7 düşman eri.
  "Kurtar" 6–11 can kaybı ve 2–5 yaralı. Ödül üçünde de aynı (+5 beceri). Kişisel açıdan "tut" baskın,
  öbür ikisi ölü karara yakın. Ordular 650–1.300 kişilik olduğu için katkı fark edilmiyor. Bu tasarım gereği
  (`army.ts` başlığı: "kişisel başarı bütün meydan muharebesinin sonucu değildir"), ama sonuç oyuncuya his olarak hiç ulaşmıyor.
- Hükümdar: üç emir sabit getirili (+30 erzak, +7 moral, −4 düşman morali). Hücum ×Sefer ayı sırası gibi bir gerilim yok.
  Ay 1–2 zarı keşifle %50'den %80'e çıkıyor, bu anlamlı bir karar. Ay 3 tamamen `clashArmies` zarı.

### 2.4 Tekrar, zorluk, ölüm

- Ayda bir dövüş kilidi farmı önlüyor. Ama aynı 17 karşılaşma her ay aynı metinle, aynı arenada dönüyor. Değişen yalnız arketipin niyet satırı.
- Zorluk eğrisi kısa: güç 40 civarında efsaneler dışındaki her şey %100 oluyor, efsaneler de güç 45–50 ve 20 zırhla eriyor.
  Teçhizat, talim ve maiyet orta yaşa kadar bu eşiği aşıyor.
- **Ölüm adil değil.** Yenilgi her zaman ölüm (`combat.ts:194` canı 0'a çekiyor, `game.ts:12172` `die`). Dövüş içinde
  teslim ya da çekilme seçeneği yok. Yenilgi dalındaki "yaralarını sardın", yara (`maybeInjure(heavy)`) ve hasım doğuşu
  (%40) **taktik dövüşte hiç çalışmayan ölü kod**. Pusula ilke 8 (kayıp emekle telafi edilir) ve 5 (ölüm anlaşılır ve zirve) ihlal ediliyor:
  sıradan bir haydut dövüşü hayatı bitirebiliyor. Kalıcı yaralar (%12–20) ise iyi kurgulanmış.

---

## 3. Sinematik ve etkileşimli dövüşün durumu

| Katman | Oyunda var | Durum |
|---|---|---|
| Arena | `duel-arena.tsx`: Karagöz perdesi, iki SVG tasvir, kol/kılıç dönüşü, hamle ve geri tepme, kıvılcım, düşüş, nefes/üstünlük çubukları, niyet rozeti | Çalışıyor. Sade modda hareket kapanıyor. Kalkan yalnız "savuştur"da görünüyor. Silaha göre görsel yok, hep kılıç çiziliyor (yay, mızrak ve balta da) |
| Efekt | `Slash`, `FloatingNumber`, ekran sarsıntısı (`savas.tsx:95-110`) | Var |
| Ses | `davul_cenk` + `akin` müziği girişte, her vuruşta `kilic`, zaferde fanfar, yenilgide `yenilgi`. `gazi`/`sehit` efektleri F6'da | Ayıya da kılıç sesi çalıyor. Blok, özel ve fent için ayrı ses yok. Ordu ekranında ses ve haptik yok |
| Haptik | `hap("tap"/"advance")` | Var, yalnız iki düzeyde |
| Anlatıcı | `anlat("savas")`, hayat başına bir kez | Var |
| Sinematik oynatıcı | `lib/sinematik/oynatici.tsx`, yalnız açılış (`giris.mp4`, 7,1 MB klasör) | Dövüş sineması **yok** |
| 3D / Blender | `scripts/blender/k01–k12` (karakter, kılıç, hareket, kıyafet, sahne, işleme, kurgu, Mixamo aktarımı, kalkan), `KAYNAK.md` lisanslar, `.claude/skills/blender-karakter` | Aşama 1 (kalite kanıtı) belgelerde "sürüyor". Repoda üretilmiş dövüş klibi, `.blend`, `.bvh` ya da `.glb` yok. Canlı 3D (Filament) "0 FPS" ile düştü |
| Plan belgeleri | `docs/SAVAS_SINEMATIK_PLAN.md`, `SAVAS_HAREKET_HARITASI.md`, `SAVAS_3D_VE_SAYFA_PLANI.md` | Yüzleşme katmanı kuruldu ve `yz.<tür>.<seçim>.<sonuç>` klip anahtarı hazır, ama hiçbir klip bağlı değil. Önerilen "3 doğru okuma → açık → kritik an" uygulanmadı. Meydan muharebesi emir kartları uygulanmadı |

Eksik halkalar: (1) klip yok. (2) Klip için bir `DovusKlip` oynatıcı kancası yok (açılış oynatıcısı yeniden kullanılabilir).
(3) Silah sınıfına göre arena çizimi yok. (4) "Açık" veya "bitiriş" anı yok: üstünlük 3/3'e ulaşınca yalnız %15 hasar artıyor, görsel karşılığı yok.
(5) Ordu savaşının hiçbir görselleştirmesi yok, sayı metni gösteriliyor. (6) Klip başına 2–4 sn ve ~45 dk CPU işleme gerekiyor,
APK bütçesi klip başına 0,3–0,6 MB. Haydut pususu için 8–12 klip ≈ 5 MB. Bu yapılabilir ama Berkay'ın "gerçekçi ve akıcı" onay kapısı henüz geçilmedi.

---

## 4. Denge

- **combatPower bileşenleri** (geç yapı örneği, 70 güç): stat/beceri ~28 (azalan getiri sonrası), silah 15, maiyet 15, hüner/mizaç 2–4.
  **Maiyet (aylık 30×enf. ulufe) silahtan daha değerli** ve tek düelloya bile giriyor. Asıl baskın eksen ise zırh, çünkü düz çıkarılıyor (§2.1/3).
- **Silah ve zırh**: yatağan (210 akçe, 15) ile çelik kılıç (140, 13) arasındaki fark küçük. Plaka zırh (250 akçe, 13) en verimli yatırım.
  Kalkan, `DEFENSE_SLOTS` içinde olduğu için hem zırh hem blok (%45'e dek) veriyor. Çift elli silahın ×1,32'si bu ikiliyi telafi etmiyor (geç zırhsız yapı Sancaktar'da %74).
- **Ekonomi**: taktik dövüş ödülü enflasyonla ölçekleniyor. Lonca cephesi ganimeti (20–45) ve sefer ganimeti (300–600) ölçeklenmiyor, sefer bedeli ise
  ölçekleniyor (800×enf.). Enflasyon 1,5'i aşınca zaferle biten sefer bile kasadan zarar ettiriyor (en iyi hâlde 600 − 1.200).
  Asıl kazanç toprak ve otorite olduğu için bu kabul edilebilir, ama oyuncuya söylenmiyor.
- **Farm**: talim, dövüş, cephe, manga görevi, sulh ve diyet ayda bir kilitli. Talim bedelli. Tekrarlanabilir kazanç ayda bir dövüşle sınırlı:
  geç oyunda 380×enf. akçe ve +48 şöhret risksiz kazanılıyor (zırhlı yapıda ölüm ~0). Bu farm sayılmaz ama riski olmayan aylık gelir.
  Efsane karşılaşmalar tekrar edilebiliyor (`enc_won` yalnız defter tutuyor). Kayıp Sancaktar'ı her ay yenip 420×enf. akçe almak mümkün.
  Öneri: efsane ödülü ilk zaferden sonra şöhretsiz ve yarı akçe versin.
- **Savaşın dünya bağları** iyi kurulmuş: `warWorld` hasar/kıtlık/göç → `warCivilianTick` gerçek haneleri taşıyor, `savasBedeli` %15 şehit ve %35 gazi üretiyor,
  NPC etiketleri ve vâris temizliği yapılıyor. Bu, sistemin en "hissettiren" parçası, ama yalnız günlük satırı olarak görünüyor.

---

## 5. Hatalar ve riskler

| # | Önem | Bulgu | Yer |
|---|---|---|---|
| H1 | **Kritik** | Taktik dövüş ve hasım hesaplaşmasında her yenilgi ölüm. Yaralanarak yenilme dalı ölü kod | `combat.ts:194`, `game.ts:12171-12182`, `12555` |
| H2 | **Kritik** | Dövüş/yüzleşme açıkken `BackHandler`/`usePreventRemove` yok. Yenilgide geri tuşuyla çıkan oyuncu ölümden, yaradan, haraçtan ve kaçış bedelinden kurtuluyor. Sonuç yalnız React durumunda tutuluyor, kayda yazılmıyor. Ay hakkı yansa da kaçış bedelsiz | `savas.tsx:24-118` |
| H3 | Orta | "Toparlan" düğmesi `26 + beceri` gösteriyor, motor `26 + statEtki(beceri)` kullanıyor. Beceri 10'un üstündeyken yanlış sayı görünüyor | `savas.tsx` hamle düğmesi, `combat.ts:154` |
| H4 | Orta | `ArmyFront` düğmelerinde `accessibilityRole`/`Label`/`State` yok. Ekran okuyucu "düğme" demiyor. `savas.tsx`'teki öbür düğmeler doğru | `army-ui.tsx` |
| H5 | Düşük | `❧` ve `⚜` glif olarak kullanılıyor (kural: emoji ve glif yerine `GameIcon`). Duruş yüzdesi `%` ile yerelleştirmesiz (AR rakam/yüzde) | `savas.tsx:~420-440` |
| H6 | Düşük | `DuelArena` içindeki `Figure` her render'da yeniden tanımlanıyor, bu yüzden SVG tasvirler her turda baştan kuruluyor. Düşük cihazda kare kaybı riski. Bileşen dışarı alınıp `memo` ile sarılmalı | `duel-arena.tsx:~125` |
| H7 | Düşük | Ayıya kılıç sesi, perde ve kılıç çizimi kullanılıyor. Yay, mızrak ve balta da kılıç olarak çiziliyor | `duel-arena.tsx`, `sound.ts:132` |
| H8 | Düşük | Lonca cephesi ganimeti ve sefer haracı enflasyonla ölçeklenmiyor | `game.ts:~6625`, `~14012` |
| H9 | Bilgi | Kara Alp gibi ölümcül efsaneler acemiye uyarısız görünüyor (`tooStrong = güç > pw+8`), oysa kaybetmek ölüm demek | `savas.tsx:430` |

Kilitlenme yok: 400×96 simülasyonun hiçbirinde 60 turda bitmeyen dövüş çıkmadı. Nefes tükenince otomatik
yorgunluk cezası işliyor, "toparlan" dolu nefeste devre dışı. NaN korumaları var (`Number.isFinite(finalHp)`, `repairArmyWar`).
Çeviri: `cb.tel.*` 18 anahtar × 6 dil tam. `yz.*` ve `war*` dosyaları 6 dil satır düzeninde (tam i18n denetimi bu raporda koşulmadı).

---

## 6. Öneriler

### 6a. Yayın öncesi (şart ya da çok değerli, küçük–orta)

1. **Yenilgi = ölüm olmasın (K, şart).** Can 0'a düşünce dövüş "yere serildin" ile bitsin, oyuncu `max(1, giriş canı×0,25)`
   canla kalsın, ağır yara zarı ve hasım doğuşu çalışsın. Ölüm yalnız hasım/kan davası hesaplaşmasında ve oyuncu
   **"ölümüne"** seçeneğini açıkça seçtiğinde ya da giriş canı düşükken (<30) %X şansla, nedeni gösterilerek gelsin. Yüzleşmede
   "çekil" seçeneği zaten var, tasarımla uyumlu. Pusula 5/8.
2. **Geri tuşu açığını kapat (K, şart).** Dövüş başlayınca bekleyen sonuç kayda yazılsın (`p.battle_pending = {id, hp}`).
   Ekrandan çıkılırsa ya da uygulama kapanırsa bir sonraki ayda "meydandan kaçtın" sonucu uygulansın (düelloda şeref/mertlik,
   eşkıyada kese, hayvanda sıyrık). Bu, `applyYuzlesme`'nin `kac_bedel` dalını yeniden kullanır. Ölüm uygulanmasın (1. maddeyle tutarlı).
3. **Niyet rozetini belirsizleştir (K–O).** Okuma isabeti %60'ın altındaysa rozet "?" ya da iki olası hamleyi göstersin. Elit rakipte niyet
   "ağır vuruş mu, savunma mı" diye iki seçenekli çıksın. Okuma oranı sözlü şans etiketiyle (`yzOran` kalıbı) rozette görünsün. Bu tek değişiklik
   baskın stratejiyi kırar ve becerinin/Çevik hünerinin değerini görünür kılar.
4. **Zırhı düz çıkarmaktan orana çevir (K).** `taken × (1 − zırh/(zırh+30))` gibi bir formül kullanılsın. 36 zırh %55 korusun, %95 değil.
   Maiyet teke tek karşılaşmalarda (`duello`, efsaneler, hasım) güce katılmasın, eşkıya, akın ve kuşatmada katılsın.
5. **Karşılaşma kartında tahmini sonuç (K).** Kart sözlü şans etiketi göstersin ("iyi/orta/zor/çok zor" + "ölümcül"). Değer 20 hızlı simülasyonun
   ortalaması ya da kapalı bir formül olabilir (tohumlu, kayda dokunmadan). Lonca cephesi ve kan davası meydan savaşı da aynı etiketi alsın.
6. **Küçük düzeltme paketi (K).** H3 (toparlan sayısı), H4 (ordu düğmelerinde erişilebilirlik), H5 (glifler → `GameIcon`), H6 (`Figure` dışarı + `memo`),
   H8 (ganimet × enflasyon). Hayvan karşılaşmasında kılıç sesi yerine `hav`/`tehlike` efekti çalsın.

Doğrulama: `combat` değişikliği `smoke:rng` + hedefli dövüş dağılımı. 1. ve 2. maddeler `game.ts`'e dokunduğu için
bundle + `migrate-check` gerekir (yeni alan opsiyonel olmalı).

### 6b. Yayın sonrası: "AAA metin RPG" savaş vizyonu (yeni hikâye yayı yazmadan)

| # | İş | İçerik | Mevcut parça | Efor | Risk |
|---|---|---|---|---|---|
| V1 | **Niyet kartları düellosu** | Her tur 3 kart elde: silah sınıfına göre deste (ezici "zırh kır", delici "erim", hızlı "araya gir", menzilli "açılış oku"), hünerler kart ekler (Çevik: "oku" kartı niyeti açar). Nefes = kart bedeli | `MOVES`, `classAtkMult`, hüner ağacı | O | Denge, kart metni 6 dil |
| V2 | **Açık ve bitiriş anı** | 3 doğru okuma ya da üstünlük 3/3 → "açık". Ağır çekim, perde kararır, tek tuşla bitiriş (ya da "aman ver": şeref ve hasım yerine dost). Çatışma ahlaki bir karara döner | `momentum`, NPC hafıza, `hesap` kararı | K–O | Az |
| V3 | **Ses ve haptik katmanı** | Hamle ve sonuç başına ses tablosu (blok tok, özel ağır, fent "hışırtı", hayvan kükremesi). Haptikte üç düzey ve bitirişte uzun titreşim. 8–12 yeni ses ElevenLabs/yerel üretimle | `sound.ts`, `hap` | K | Kredi |
| V4 | **Blender klipleri (yalnız doruk anlar)** | Bütün dövüş yerine yalnız açılış (yüzleşme) ve bitiriş klipleri, silah sınıfı başına 2–3. 8 set × 3 = 24 klip ≈ 10 MB. Arena perdesi turları taşımaya devam eder. Onay kapısı: tek haydut seti cihazda | `scripts/blender`, `lib/sinematik/oynatici`, `yz.*` anahtarları | B | Yüksek: CPU işleme süresi, kalite onayı, APK boyutu; sade modda kare görsel |
| V5 | **Komutan kararları (meydan muharebesi)** | Sefer ve sınır savaşının 3. ayında 3 turluk emir kartı: ok yağmuru, hücum, hattı tut, kanattan sar, sahte ricat (riskli). Düşman emri üçgende çözülür. `clashArmies` çarpanı karttan gelir. Asker oyuncu bunun yerine "sancağı kaldır / yaralıyı çek / hattı tut" anında seçim yapar, sonucu tek cümle görür | `army.ts` (`EnemyOrder` zaten var), `campaignForecast` | O | Denge, ordu ölçeği |
| V6 | **Savaşın yüzü** | Zafer ve yenilgi sonrası "akıbet" kartı: şehit ve gazi adları, silah arkadaşının durumu, yağma ya da aman kararı (mertlik/zalimlik), şehre etkisi tek ekranda | `savasBedeli`, `warWorld`, `nam` | K–O | Az |
| V7 | **Yol pususu yüzleşmeye bağlansın** | Patika pususu otomatik çözülmesin, `yuzlesme` ile aynı 4 seçenek gelsin, kavga çıkarsa kısa dövüş (2–3 tur) | `yuzlesme.ts`, `travel` | K | Az |
| V8 | **Çevrimiçi düelloya tek karar** | Sunucu tarafında iki taraf gizlice duruş seçsin (saldırgan/dengeli/savunmacı, RPS ±3). Döküm yine görünür kalsın | `duello.ts` | K | Protokol sürümü |

Pusula uyumu: hepsinde zamanlayıcı yok (V2'deki ağır çekim yalnız sunum, süre baskısı yok), parayla atlama yok, kayıp cezası telafi edilebilir,
yeni sistem yerine mevcut motor yeniden kullanılıyor. V4, Berkay'ın "yapay zekâ görüntüsü ve videosu yok, Blender'da gerçek koreografi" şartına
uyuyor ve "oyuncu karar verir → oyun hesaplar → sinematik sonucu canlandırır" ilkesini koruyor. Önerilen sıra: 6a → V2 + V3 → V1 → V5 → V6/V7 → V4 → V8.
