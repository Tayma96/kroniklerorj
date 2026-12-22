# Bağımsız oyun testi: savaş ve dövüş (18 Aralık 2026)

Bu testi kodu yazan ajan yapmadı, ayrı bir testçi yaptı. Taban `origin/claude/upbeat-ptolemy-quj32r` @ `95584af`; test sürerken bu dala yeni commit gelmedi. Kod değiştirilmedi.

**Yöntem.** Motor esbuild ile paketlendi (`lib/game`, `combat`, `yuzlesme`, `army`, `i18n.renderEvt`; `_smoke` kalıbı). Betikler repoya eklenmedi, scratchpad'de duruyor:
- `matris.cjs`: 13 yapı × 17 karşılaşma × 8 strateji, her hücrede 150 dövüş.
- `akis.cjs`: gerçek akış (`startBattleAttempt` → yüzleşme → `stepBattle` → `applyBattleOutcome`), 4 yapı × karşılaşma × 5 yüzleşme seçimi, her hücrede 100 dövüş. Olay metinleri 6 dilde basıldı.
- `kalib.cjs` / `kalib2.cjs`: rastgele 160 yapıyla kart tahmini ve okuma etiketinin kalibrasyonu.
- `ozel.cjs`: sınır durumları, kayıt-yükle, kan davası, patika, ekonomi.

**Stratejiler.**
- `akıllı`: net niyete karşı hamle, belirsizde iki adayı karşılayan hamle, nefes bitince toparlan.
- `akıllı-saldırgan` ve `akıllı-savunmacı`: aynı mantık, farklı duruşla.
- `fente kanan`: net görünen niyete körü körüne karşılık verir.
- `hep hamle`, `hep özel`, `hep savunma`, `rastgele`, `kaçış`.

Arayüzden okunanlar: `savas.tsx`, `duel-arena.tsx`, `army-ui.tsx`, `hanedan.tsx` kan davası kartı, `orgutler.tsx` cephe düğmesi.

## Kısa hüküm

İlk denetimin iki engeli kapanmış. Yenilgi artık ölüm değil, geri tuşu ve uygulama kapatma açığı kapalı, kayıt-yükle ve ay ilerletme yarım dövüşü doğru kapatıyor. Kilitlenme yok: 400 bin dövüşte hiç takılma olmadı, en uzun dövüş 34 tur sürdü. Olay metinlerinde 6 dilde ham anahtar ya da yer tutucu yok.

Kalan sorunlar **yayın engeli değil**, ama oyuncuya "saçma" dedirtecek türden:
- Haber verilmeyen iki ölüm yolu var (patika, kan davası meydanı).
- Kart tahmini gürültülü.
- Canavar "Asker" diye etiketleniyor.
- Kusursuz zaferde bile kılıç yarası çıkıyor, ayı ve cirit de kılıç yarası veriyor.
- Kale kuşatmasından adlı hasım doğuyor.
- Duruş seçimi sonuca neredeyse hiç etki etmiyor.
- Tam zırhlı usta efsaneleri %94–100 geçiyor; silahsız 16 yaşındaki ayıyı %90 yeniyor.

## Ölçüm tabloları

### Kazanma, tur ve can kaybı (`akıllı` / `hep hamle` / `rastgele`, 150 dövüş)

| Yapı (güç/zırh) | Haydut | Ayı | Düello | Kuşatma | Kara Alp | Kayıp Sancaktar |
|---|---|---|---|---|---|---|
| 16 silahsız (9/0) | **%95** 9,9t −38 / %13 / %53 | **%90** −57 / %8 / %26 | %57 / %0 / %22 | %5 / %0 / %0 | – | – |
| 16 bıçaklı (14/0) | %99 −28 / %37 / %69 | %99 −38 | %82 −62 | %27 −92 | – | – |
| 25 güç, kılıç+deri (37/4) | %100 3,2t −8 / %94 | %100 −10 | %100 −15 | %95 −35 | – | – |
| 25 zekâ, hançer (21/0) | %100 −7 | %100 −9 | %100 −19 | %96 −46 | – | – |
| 25 karizma, kılıç (23/0) | %100 −15 | %100 −18 | %100 −32 | %73 −65 | – | – |
| 25 dayanıklı, gürz+zincir (36/9) | %100 −7 | %100 −9 | %100 −14 | %99 −26 | – | – |
| 40 usta tam zırh (58/36) | %100 2,2t −2 | %100 −2 | %100 −3 | %100 −6 | **%99 −19** | **%94 −40** |
| 40 usta zırhsız balta (57/0) | %100 −4 | %100 −5 | %100 −8 | %100 −17 | %89 −45 | %49 −78 |
| 40 usta yay+deri (51/4) | %100 | %100 | %100 | %100 | %86 −49 | %43 −82 |
| 40 usta mızrak+zincir (55/9) | %100 | %100 | %100 | %100 | %91 −41 | %56 −75 |
| 60 yaşlı usta, can 55 (39/9) | %100 | %100 | %100 | %97 −17 | %49 −45 | %15 −52 |
| 25 hasta, can 18 (37/4) | %91 | %81 | %73 | %33 | – | – |

Strateji karşılaştırması: `akıllı`, `akıllı-saldırgan` ve `akıllı-savunmacı` birbirinden en çok ±8 puan ayrışıyor (bkz. Ö5). `fente kanan` akıllıdan 0–29 puan geride, yani okuma gerçek bir beceri. `hep özel` her yapıda %0–15, `hep savunma` hayvanda %0. Akılsız tek düğme stratejisi yok; baskın olan, beceriyle oynanan okuma stratejisi. Umutsuz yapı da yok: en zayıf yapı bile haydut/ayı/düelloyu ve 25 yaşta her şeyi yenebiliyor.

### Sonuç dağılımı (gerçek akış, `akıllı`, 100 dövüş)

| Yapı | Karşılaşma | Kazanma / yenilgi | Δakçe | Yara (kalıcı) | Hasım doğumu | Ölüm |
|---|---|---|---|---|---|---|
| 16 bıçaklı | Düello | %80 / %20 | +20 | %20 (0) | %7 | 0 |
| 16 bıçaklı | Eşkıya reisi | %56 / %44 | +40 | %34 (%3) | %23 | 0 |
| 16 bıçaklı | Kuşatma | %30 / %70 | +39 | %35 (%1) | **%31** | 0 |
| 25 güç | Kuşatma | %93 / %7 | +121 | %23 (%1) | %4 | 0 |
| 40 usta zırh | Kayıp Sancaktar | %88 / %12 | +370 | %15 (%2) | %6 | 0 |

- **Ölüm oranı.** Taktik dövüşte 0. Hasım hesaplaşmasında yenilgi her zaman ölümle bitiyor; bu doğru ve kartta "ölümcül" diye uyarılıyor. Kan davası meydanında zayıf yapıyla can 15–34 arasındayken ölüm %26. Patikada can 6–17 arasındayken ölüm %18,8 (Ö1, Ö2).
- **Yüzleşme.** Konuşma eşkıyada %57–82 kavgasız bitiyor. Kaçış %56–81 kaçış ya da kaçış bedeliyle sonuçlanıyor.

### Ekonomi (ayda bir dövüş)

| Enflasyon | Kuşatma zaferi (40 usta, %100, −6 can) | Kayıp Sancaktar ilk / sonraki | Asker ücreti (workForecast) |
|---|---|---|---|
| 1 | 130 | 420 / 210 | ~30 |
| 2 | 260 | 840 / 420 | ~60 |
| 4 | 520 | 1.680 / 840 | ~120 |

Ödül enflasyonla doğru ölçekleniyor. Ama zırhlı ustanın riski sıfır olan aylık dövüş geliri, meslek ücretinin 4 katı (Ö7).

## Bulgular

### ENGEL

Yok.

### ÖNEMLİ

**Ö1 — Patika pususu uyarısız öldürüyor.**
- *Tekrar:* `ozel.cjs` §5. `travelBy(s, dest, "patika")`, can 6–17, silahsız, köpeksiz, 600 tohum.
- *Beklenen:* Ölüm ya hiç olmamalı ya da açıkça yazmalı ("ölümcül olabilir").
- *Gerçekleşen:* Ölüm %18,8. Rota açıklaması yalnız "Kestirme — ama haydut riski var." diyor. Hasta karakter kestirmede habersiz ölüyor.
- *Kaynak:* `game.ts:8458-8462` (`p.health = Math.max(0, …)` ve `die`), `route.patika.d`.
- *Düzeltme:* Taktik dövüşle aynı kural uygulansın: `Math.max(1, …)` ile yere serilme, kese ve yara kalsın. Ya da can <20 iken patika kartında kırmızı "ölümcül" etiketi gösterilsin.

**Ö2 — Kan davası meydan savaşının ölümü cana bağlı ama oyuncuya söylenmiyor.**
- *Tekrar:* `ozel.cjs` §5. `feud.stage=3`, can 15–34, güç düşük, `feudStrike`.
- *Gerçekleşen:* Ölüm %26. Yenilgi 18–25 can götürüyor, bu yüzden can ≤25 iken yenilgi kesin ölüm, can ≥26 iken ölüm imkânsız. Kart her durumda aynı "Ölümcül" etiketini gösteriyor. 15 canla girmek "yaralıyken çıkılmaz" kapısından (`<15`) geçiyor.
- *Kaynak:* `game.ts:5665-5667`, `hanedan.tsx:636-645`.
- *Düzeltme:* Kapı `health ≤ 25` olsun ya da kartta "canın bu darbeye dayanmaz" uyarısı çıksın. Gerekirse ölüm yalnız iki tarafın açıkça "ölümüne" seçtiği durumda gelsin.

**Ö3 — Kart tahmini 12 örnekle gürültülü ve iyimser.**
- *Tekrar:* `kalib.cjs`, `kalib2.cjs`. 160 rastgele yapı × 17 karşılaşma, 160–400 gerçek dövüşle kıyaslandı.
- *Gerçekleşen:*
  - Etiket gerçek kazanma kategorisiyle %16–17 uyuşmuyor; 42 vakada iki kademe yanlış.
  - Yanılma iyimser yönde ağırlıklı: iyimser 327, kötümser 122; ortalama sapma +2,3 puan.
  - Aynı tohum formülüyle n=400 alınınca uyuşmazlık %5'e iniyor.
  - Örnekler: Kara Alp için güç 39'da kart "iyi" (%67) diyor, gerçek %41. Kuşatma için güç 17'de kart "çok zor" diyor, gerçek %45.
- *Kaynak:* `combat.ts:248` `battleOdds(…, n = 12)`.
- *Düzeltme:* n=48 kullanılsın: 17 karşılaşma masaüstünde 37 ms sürüyor, zaten kare kare ve önbellekli hesaplanıyor. Ya da etiket sınırlarına ±0,08 tampon konup "orta" bandı genişletilsin.

**Ö4 — Gece Canavarı ve tüm efsaneler "ASKER · disiplinli ve dengeli" diye etiketleniyor.**
- *Tekrar:* `startBattle` ile `canavar` ya da `golge_okcusu`, `kirk_yamali`; dönen `bs.arch === "asker"`.
- *Gerçekleşen:* Savaş başlığında (`savas.tsx:306-308`) canavar "Asker" diye geçiyor. Aynı anda niyet satırı hayvan dilinde (`cb.tel.hayvan.*`), hamle adları da pençe ve atılma. Gölge Okçusu (okçu) ve Kırk Yamalı (asalı derviş) da "Asker". Rakip her zaman kılıçla çiziliyor (`eWeapon="kesici"`).
- *Kaynak:* `combat.ts:39-42` `ENCOUNTER_ARCH`.
- *Düzeltme:* `canavar: "vahsi"`, `golge_okcusu: "usta"`, `kirk_yamali: "usta"`, `cansiz_bey: "kaba"` gibi bir eşleme eklensin. Efsaneler için ayrı bir `cb.archd.<id>` satırı da düşünülebilir.

**Ö5 — Duruş seçimi sonucu neredeyse değiştirmiyor.**
- *Tekrar:* `matris.cjs`, `akıllı` ile `akıllı-savunmacı` ve `akıllı-saldırgan` karşılaştırması.
- *Gerçekleşen:* Kazanma oranı ±8 puan içinde. Can kaybı savunmacıda da aynı, örnek 40 usta × Kayıp Sancaktar: −40 / −41 / −41. Savunmacı yalnız turu uzatıyor (7,7 → 11,0).
- *Sebep:* Savunmacı alınan hasarı ×1/1,3 azaltıyor ama üstünlüğü tavana bağlı ve vuruşu ×0,7; uzayan tur bu kazancı yiyor. Ekranın üçte biri, oyuncuya hiçbir şey hissettirmeyen bir karara ayrılmış.
- *Kaynak:* `combat.ts:22-26`, `stepBattle` üstünlük tavanı.
- *Düzeltme:* Duruşa durumsal bir artı verilsin. Örnek: savunmacıda savuşturma başarısı +nefes ve karşı vuruş; saldırganda net okumada ×1,4 ama belirsizde ceza. Sonra aynı matrisle "doğru duruş ≥10 puan fark" hedefi ölçülsün.

**Ö6 — Kusursuz zaferde yara; ayı ve cirit kılıç yarası veriyor.**
- *Tekrar:* `ozel.cjs` §1. 40 usta tam zırh, haydut/ayı/cirit, 400 dövüş.
- *Gerçekleşen:* 838 zaferde can kaybı ≤3, buna rağmen %20'sinde "Kılıç yarası aldın" ya da "Burkulan bilek". Ayıdan aldığın yaraların 21/70'i, ciritte 21/70'i "Kılıç yarası" (TR) / "Sword wound" (EN). Yenilen 6 hafta güç cezası da yiyor.
- *Kaynak:* `game.ts:12183` `INJURY_POOL`, `12189` `maybeInjure` (sabit %18, aldığın hasardan bağımsız), `12277` ve `12284`.
- *Düzeltme:* Yara ihtimali dövüşte kaybedilen can oranına bağlansın (≤%10 kayıpta yara yok). Havuz türe göre seçilsin: hayvanda "pençe izi / ısırık", ciritte "çürük / burkulma". Yeni `wound.*` anahtarları 6 dilde eklenmeli.

**Ö7 — Zırhlı ustanın aylık dövüşü risksiz ve meslekten kârlı.**
- *Tekrar:* Ekonomi tablosu.
- *Gerçekleşen:* Kuşatma her ay %100 kazanılıyor, ödülü 130×enf. Bu, asker ücretinin ~4 katı. Şöhret tavandayken bile sürüyor. Kayıp Sancaktar ikinci zaferden sonra da %94 ihtimalle 210×enf. veriyor.
- *Kaynak:* `applyBattleOutcome` ödül satırı; karşılaşma güçleri sabit (`game.ts:12055-12073`).
- *Düzeltme:* Ya rakip gücü oyuncunun şöhretiyle ölçeklensin ("adın büyüdükçe kuşatmada sana zor kapı verilir"), ya da sıradan karşılaşmanın ödülü aynı karşılaşmada art arda zaferlerde azalan getiriyle düşsün (efsanedeki yarı ödül kuralının genişletilmesi). Kayıp cezası olmaz, farm kapanır.

**Ö8 — Efsaneler tam zırhla sınav olmaktan çıkıyor; silahsız çocuk ayıyı deviriyor.**
- *Tekrar:* `matris.cjs`. 40 usta tam zırh × 8 efsane; 16 silahsız × haydut/ayı.
- *Gerçekleşen:*
  - Tam zırh (36) bütün efsaneleri %94–100 geçiyor, en ağırında can kaybı −40. Aynı usta zırhsızken %49–89 kazanıyor; zırh hâlâ tek baskın eksen.
  - Öbür uçta, güç 9'luk silahsız 16 yaşındaki "Yol Haydutları"nı (çoğul) %95, "Dağda Ayı"yı %90 yeniyor.
- *Kaynak:* `armorReduction` tavanı 0,6 (`combat.ts`); `ENCOUNTERS` güç 6/8; rakip canı `30 + güç×5`.
- *Düzeltme:*
  - Efsanelere `armorPierce` (ör. zırh etkisi ×0,6) ya da güç 14+ rakipte zırh tavanı 0,45 verilsin.
  - Silahsızken rakip darbesine ×1,25 ya da başlangıç `momentum` cezası uygulansın.
  - Hayvan için rakip canı ×1,3 olsun.
  - Hedef: silahsız acemi ayıya karşı "zor", tam zırhlı usta Kayıp Sancaktar'a karşı "orta".

### KÜÇÜK

**K1 — Kuşatma ve sınır yenilgisinden adlı hasım doğuyor.** Kale kuşatmasında yenilenlerin %44'ünde "Kara Yusuf seni yendiğiyle övünüyor" yazıyor; ordu çatışmasında kimin övündüğü belli değil. Kaynak `game.ts:12295`. Düzeltme: `SAVAS_KARSILASMA` setinde hasım doğmasın, ya da hasım "kale komutanı" kimliğiyle doğsun.

**K2 — Yenilgi ipucu yanlış türde.** Yenilgi ipucu her yenilgide "eşkıya keseni alır" diyor; ayı, düello ve kuşatmada kese alınmıyor. Kaynak `i18n-yuzlesme.ts:22` `cb.downHint`. Düzeltme: `cb.downHint.eskiya` ve genel sürüm, 6 dil.

**K3 — Konuşmanın yarım başarısı zorunlu haraç ödetiyor.** 40 usta tam zırhla haydutla konuşunca %21 ihtimalle haraç otomatik kesiliyor; kavgayı seçme hakkı yok. Kaynak `yuzlesme.ts:59`. Düzeltme: Kısmi sonuçta "öde / kılıca davran" iki düğmesi gelsin.

**K4 — Ekran okuyucu kendi gücünü "düşman gücü" diye okuyor.** Kuşam şeridinde oyuncunun kendi gücü `t("cb.enemyPower")` ile okunuyor ("foe power 58"). Kaynak `savas.tsx:318`. Düzeltme: `cb.yourPower` anahtarı.

**K5 — Zindanda açıklama yok.** Zindandayken savaş kartları ve "HESAPLAŞ" düğmesi sessizce devre dışı kalıyor; genç, yaralı ve bu ay dövüştün uyarıları var, zindan uyarısı yok. Kaynak `savas.tsx:140`, uyarı bloğu `~440-460`. Düzeltme: `inJail(p)` için bir uyarı satırı.

**K6 — Cirit zaferi korku ve mert nâmı veriyor.** Spor yarışmasını kazanmak `fear += şöhret/2` ve `mert +6` getiriyor. Kaynak `game.ts:12273`. Düzeltme: `sporKarsilasma` durumunda korku yerine itibar verilsin.

**K7 — Ordu yardım metni bir durumda yanlış.** `army.gain.rescue` "orta yara", `advance` "en ağır yara" diyor. Ama piyade baskısında (`press`) kurtarma 11, ilerleme 10 can götürüyor. Kaynak `army.ts` `frontContact`. Düzeltme: Metni "baskı altında ağırlaşır" diye değiştir ya da sayıları hizala.

**K8 — Aynı açılış cümlesi.** Her karşılaşmanın tek bir yüzleşme açılışı var (`yz.dur.<id>`). Aylık dövüşte aynı cümle tekrarlanıyor. Düzeltme: Karşılaşma başına 3 varyant, tohumla seçilsin.

**K9 — Glif.** `hanedan.tsx:337` sefer bedelinde `⚜` glifi kullanıyor; kural `GameIcon`.

**K10 — 13 yaşında efsane dışı her rakip açık.** 13 yaşındaki "Eşkıya Reisi" ve "Nehir Korsanları"na girebiliyor; yalnız ordu çatışmaları 16 yaş. Yenilgi ölümsüz olduğu için zararsız, ama kurguda tuhaf. Öneri: `reis` ve `korsan` için 15 yaş.

## Doğrulanan sınır durumları

| Durum | Sonuç |
|---|---|
| 12 yaş | Giriş kapalı, uyarı var |
| Zindan | Giriş kapalı, uyarı yok (K5) |
| Can 14 | Giriş kapalı, uyarı var |
| Parasız / borçlu yenilgi | Kese 0, borç değişmiyor, negatif para yok |
| Kayıt-yükle (JSON) ile yarım düello | Çekilme bedeli: şeref −4, not edilen can korunuyor |
| Yarım dövüş + ay ilerletme | `advance` girişte kapatıyor, kayıt `kacb` |
| Çekilmeden sonra aynı ay yeniden giriş | Kapalı |
| Hasım hesaplaşmasında yenilgi | Ölüm, `evj.dieNemesis` |
| Hasım hesaplaşmasından sonra vâris devri | Çocuksuz senaryoda oyun sonu; çocuklu vâris devri bu testte koşulmadı |
| 6 dilde olay metni (akış betiği) | 0 sorun |

## İyi çalışanlar

- Yenilgi yere serilme, ölüm yalnız açıkça seçilen hesaplaşmada; kartta, savaş başlığında ve bitiş düğmesinde "ölümcül" tutarlı.
- Geri tuşu, arka plana düşme, uygulama kapatma ve ay ilerletme yarım dövüşü aynı çekilme bedeliyle kapatıyor; kaçış bedeli türe göre (kese, sıyrık, şeref).
- Okuma artık beceri: "iyi" okumada net niyet %80 doğru, "çok zor"da %38. Belirsiz okuma iki aday gösteriyor; körü körüne güvenmek 30 puana kadar kaybettiriyor.
- Zırh oransal (tavan %60), maiyet teke tek dövüşe girmiyor, efsanenin tekrar zaferi yarı akçe ve şöhretsiz.
- Ödüller enflasyonla ölçekli, ay kilidi farmı kesiyor, NaN ya da takılma yok.
- Hayvan dövüşünde hamle adları ve niyet dili hayvana özgü, ses pençe ve tok darbe ayrımlı.
- Yüzleşme dört seçenekle anlamlı: karizmalı yapı eşkıyada %78 kavgasız çıkıyor, ağır yapı saldırıyla açılış avantajı alıyor.

## Önerilen sıra

1. Ö1 ve Ö2: haber verilmeyen ölüm.
2. Ö4, Ö6, K2: metin–sonuç tutarlılığı.
3. Ö3: tahmin örnek sayısı.
4. Ö5, Ö8: duruş ve zırh dengesi; aynı matrisle yeniden ölçülmeli.
5. Ö7: aylık gelir.
6. KÜÇÜK paketi.

Denge değişikliklerinden sonra bu matris (`matris.cjs`, `kalib.cjs`) bağımsız testçi tarafından yeniden koşulmalı.
