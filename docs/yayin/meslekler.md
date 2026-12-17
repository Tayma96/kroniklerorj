# Yayın denetimi — meslekler (tek oyunculu + çevrimiçi, 17 Aralık 2026)

Kapsam: `mobile/lib/game.ts` (PROFESSIONS, MESLEK_YOLLARI, usta kapısı, peştamal sınavı, WORK_STYLES, work, iş olayları,
TEZGAH, PROF_ACTIONS, SAHESERLER, çırak, lonca), `app/oyun/meslek.tsx`, `lib/sayfa/meslek/*`, `lib/usta-kapisi-ui.tsx`,
`lib/emek-ui.tsx`; `online-server/src/icerik/{meslekler,kanca-kayit,bosta-kancalar}.ts`, `icerik/agaclar/*`,
`yerlesim/{meslek,beceri,temel-is,teklif,npc-taban,hizmet-tarif}.ts`, `app/online/meslek.tsx`. Savaş/dövüş ayrı raporda
(`savas-dovus.md`); asker yalnız meslek yönüyle ele alındı. Kod değiştirilmedi.

**Ölçüm.** Tek oyunculu: scratchpad'de gerçek motorla kariyer simi (meslek başına 20 hayat; 13 yaşında meslek verilir,
her ay olağan çalışma, imza eylemi hazır oldukça, sınav hazır oldukça, tezgâh kartında rastgele ilk iki yol, mülk ve
ticaret yok). Üç politika: **odaklı** (özellik puanı meslek statına), **odaklı+lonca** (kendi loncasına üye), **dağınık**
(puan harcanmaz). Çevrimiçi: ağaç/kanca dökümü betiği (`ETKILER` × `KANCA_BAGLARI` × `BOSTA_KANCALAR` × `yapisalKancaMi`)
ve mevcut `test/ekonomi-sim.test.ts` çıktısı. Sentetik test eğlence kanıtı değildir.

## Hüküm

Tek oyunculu meslek sistemi **sağlam, çökme/NaN/kilit yok ve yayınlanabilir**; önceki denetimin iki meslek bulgusu
kapanmış (usta kapısında ölü aday kilidi: `ustaKapisiAcik` adayın yaşadığına bakıyor ve `ustaKapisiYenile` var;
`work()` zindan savunması ve tohumlu zar 350982c'de). Asıl sorun **kimlik ve eğri**: 15 meslek tek kalıptan çıkmış
(6 iş olayı, 4 tezgâh kartı, 1 imza, 2 şaheser), gelirler %±20 bandında, odaklı oyuncu **23 yaşında pir** oluyor ve
ömrün kalan 40 yılında meslek yeni bir şey sunmuyor. Peştamal sınavı karizma meslekleri (tüccar, müzisyen, hancı) için
neredeyse formalite, diğerleri için üçüncü kademede %16–27.

Çevrimiçi meslekler **altı üretici meslekte dengeli ve dolu** (ekonomi simi aylık 22,8–27,2 akçe), ama **sekiz hizmet
mesleği** (hancı, şifacı, ozan, kâtip, tüccar, arabulucu, asker, divan) gelir ölçümünden geçmemiş ve oyuncu talebine
bağlı; **arabulucu (33 etkinin 20'si boşta) ve divan (16/33)** ağacının yarısı vaat. İstemcide iki yanlış metin
(yan sanat "yarı hızda ilerler", pir "kapalı") var.

---

## 1. Envanter

### 1a. Tek oyunculu (15 meslek)

Ortak çatı: 4 kademe (çırak→kalfa→usta→zirve), her kademe **30 ay hizmet + peştamal sınavı** (3 aşama, 2/3 geçer,
kalınca 6 ay bekleme). Zirveden sonra meslek yolu eşikleri `MESLEK_YOLU_ESIK` 90/126/180 kariyer ayı (usta·ocak·pir).
Kariyer XP'si ayda 1 iş + imza başına 1 (+1 parlak iş) + kâtipte divan hizmeti 2 artar. Ücret
`(base + stat×2 + zar) × çarpanlar × TITLE_MULT[1;1.4;1.9;2.15] × enflasyon`.

| Meslek | Giriş (stat ≥, beceri XP, sermaye) | Stat / beceri | Yol etkisi (`MESLEK_YOLLARI`) | İş geliri/yıl 15·30·60 yaş | 60'a dek iş+imza | Sınav geçme k1/k2/k3 (odaklı) | Lonca | Özgün dış kanca |
|---|---|---|---|---|---|---|---|---|
| Çiftçi | açık | day./zanaat | tarla/bağ geliri +%6/güç | 482·1124·1222 | 124,7k | 50/49/19 | Ahi | turfanda tarifi |
| Demirci | güç 5, 100 XP | güç/zanaat | dövülen silah kalitesi | 480·1126·1192 | 141,2k | 53/30/18 | Demirci | savaşta talep, atölye uyumu |
| Tüccar | kar. 5, 100 XP, 120 | kar./ticaret | kervan zarı | 540·1168·717* | **163,7k** | **95/67/63** | Tüccar | dükkân uyumu, divan erişimi, ticaret yolu dilekçesi, yay |
| Balıkçı | açık | day./zanaat | ayda tokluk (kıtlıkta ×3) | 489·1094·1222 | 127,1k | 54/38/16 | Ahi | tuzlu balık |
| Avcı | güç 4, 40 XP | güç/dövüş | yol zarı | 460·1023·1020 | 123,9k | 53/30/17 | Asker | — |
| Marangoz | zekâ 5, 100 XP | zekâ/zanaat | mülk onarımı −%10/güç | 504·1038·1107 | 129,9k | 57/42/27 | Demirci | atölye uyumu |
| Çoban | açık | day./zanaat | **yol zarı (avcıyla aynı)** | 429·1016·1179 | **114,0k** | 32/22/17 | Ahi | yün kaftan |
| Fırıncı | zekâ 4, 40 XP | zekâ/zanaat | mahalle görüşü | 482·989·1077 | 115,2k | 53/45/22 | Ahi | ballı çörek |
| Asker | güç 5, 100 XP | güç/dövüş | cephe gücü | 480·1251·1241 | 143,1k | 48/51/44 | Asker | ücret savaş gelirine bağlı, cepheye katılma, yay, Gazi lakabı |
| Müzisyen | kar. 4, 40 XP | kar./sosyal | şenlik itibarı | 502·1064·1053 | 135,7k | **100/87/74** | Ahi | Dertli lakabı |
| Şifacı | zekâ 5, 100 XP | zekâ/zanaat | aile sağlığı, eş vefatı −%8/güç | 494·1005·1229 | 129,2k | 80/51/49 | Şifacılar | savaşta talep, kefil/aile şifacısı kancası, yay |
| Kâtip | zekâ 5, 100 XP | zekâ/ticaret | divan zarı | 481·1084·1146 | 126,9k | 59/31/25 | Tüccar | divan hizmeti, elçilik, kırılma kapısı |
| Kuyumcu | zekâ 6, 160 XP, 250 | zekâ/ticaret | takı satışı +%6/güç | 535·1128·1195 | **160,7k** | 65/32/20 | Tüccar | atölye uyumu |
| Dokumacı | zekâ 4, 40 XP | zekâ/zanaat | kıyafet satışı +%6/güç | 501·1054·997 | 129,3k | 59/48/24 | Demirci | atölye uyumu |
| Hancı | kar. 5, 100 XP, 150 | kar./ticaret | han geliri +%10/güç | 509·1076·1131 | 132,4k | **83/74/77** | Tüccar | han işletmesi |

\* Tüccarın 60 yaş düşüşü küçük örnekte; ayrıca ölçülmeli.
İçerik **her meslekte aynı**: 6 iş olayı (`WORK_EVENTS`), 4 tezgâh kartı (`TEZGAH`: kademe a/b/c + ihtiyar kartı),
1 imza eylemi (`PROF_ACTIONS`), 2 şaheser, 1 lakap; tarif yalnız 4 meslekte (çiftçi, balıkçı, fırıncı, çoban).
Sınav ilk çağrı genel şansı (odaklı): karizma meslekleri 0,92–0,95 / 0,80–0,83 / 0,64–0,82; diğerleri
0,41–0,65 / 0,27–0,56 / 0,10–0,46. Odaklı+lonca: karizma 0,93–0,97 (k3), diğerleri 0,22–0,67. Dağınık: hepsi k3'te 0,03–0,12.

### 1b. Çevrimiçi (14 meslek)

Kademe: kalfa 24, usta 72 hizmet; pir 72 + **iki oyuncu çırağı kalfa yapmak** (`PIR_CIRAK`). Ağır meslekte (oduncu,
asker) kalfalık 16 yaşında. Ana meslek yılda bir değişir, beceri hiç silinmez; tecrübe faaliyetin mesleğine yazılır
(Tam Özgürlük). Her ağaç 14 düğüm / 32 seviye; puan tavanı 40 (ağacın ~yarısı).

| Meslek | Aile | Etki | Yapısal | Kayıtlı | **Boşta** | Tarif | Hizmet tarifi | Müşteri ← / tedarik → | Gelir (sim, akçe/ay) |
|---|---|---|---|---|---|---|---|---|---|
| Çiftçi | toprak | 33 | 16 | 13 | 4 | 8 | — | aşçı, dokumacı, tüccar / demirci | 27,2 |
| Oduncu | toprak (ağır) | 33 | 21 | 11 | 1 | 9 | — | demirci, marangoz, hancı / demirci | 26,9 |
| Demirci | zanaat | 38 | 21 | 11 | 6 | 14 | 2 | çiftçi, oduncu, asker, marangoz / oduncu | 22,9 |
| Marangoz | zanaat | 33 | 12 | 16 | 5 | 6 | — | hancı, tüccar, çiftçi / oduncu, demirci | 26,2 |
| Dokumacı | zanaat | 33 | 16 | 12 | 5 | 9 | 1 | asker, tüccar, hancı / çiftçi | 23,9 |
| Aşçı | zanaat | 35 | 14 | 20 | 1 | 7 | 1 | hancı, asker, ozan / çiftçi, oduncu | 22,8 |
| Hancı | hizmet | 33 | 2 | 23 | 8 | 0 | 1 | tüccar, ozan, kâtip / aşçı, marangoz | ölçülmedi |
| Şifacı | hizmet | 33 | 4 | 19 | **10** | 1 | 5 | asker, hancı, çiftçi / çiftçi | ölçülmedi |
| Ozan | hizmet | 33 | 0 | 28 | 5 | 0 | 6 | hancı, divan / hancı | ölçülmedi |
| Kâtip | hizmet | 34 | 7 | 22 | 5 | 5 | — | tüccar, divan, arabulucu / tüccar | ölçülmedi |
| Tüccar | ticaret | 33 | 0 | 23 | **10** | 0 | — | çiftçi, demirci, dokumacı / kâtip, marangoz | ölçülmedi |
| Arabulucu | toplum | 33 | 0 | 13 | **20** | 0 | 1 | divan, tüccar / kâtip | ölçülmedi |
| Asker | toplum (ağır) | 33 | 0 | 23 | **10** | 0 | — | divan, tüccar / demirci, dokumacı | ölçülmedi |
| Divan | toplum | 33 | 0 | 17 | **16** | 0 | — | asker, kâtip / kâtip | ölçülmedi |

Boşta toplamı 106 satır = 104 tekil anahtar (`hak:haberSatisi` hancı+tüccar, `kalite:elcilik` iki kez) — `BOSTA_TAVAN`
ile tutarlı. Lonca: çevrimiçide meslek loncası değil oyuncu grubu (`lonca-grup.ts`, 5–30 kişi, ahi başı) ve yerleşim
doluluk tablosu (`lonca.ts`).

### 1c. Mod farkları

| Yalnız tek oyunculu | Yalnız çevrimiçi | İkisinde (ad farkıyla) |
|---|---|---|
| balıkçı, avcı, çoban, kuyumcu, fırıncı* | oduncu, aşçı*, arabulucu, divan | çiftçi, demirci, marangoz, dokumacı, hancı, şifacı, kâtip, tüccar, asker, müzisyen=ozan |

\* Fırıncı ≈ aşçı. Çevrimiçi NPC eşlemesi (`NPC_MESLEK_ESLEME`) balıkçı/avcı/çoban'ı çiftçiye katlıyor; oduncu, marangoz,
dokumacı, hancı, kâtip, arabulucu, divan için hiç NPC yok — bu meslekler oyuncu yoksa lonca tablosunda hep "boş".

```mermaid
graph LR
  subgraph Tek[Tek oyunculu]
    UK[Usta kapısı 13/17] --> M((Meslek))
    M -->|ücret, stat/beceri XP| IS[work + 6 iş olayı]
    M -->|4 kart| TZ[Tezgâh]
    M -->|3 ayda 1| IM[İmza eylemi]
    M -->|3 aşama| SN[Peştamal sınavı]
    SN --> ZR[Zirve → usta/ocak/pir]
    ZR --> SH[Şaheser → vâris alanı]
    ZR --> CR[Çırak NPC]
    M -->|yol etkisi| MUL[Mülk: tarla, han, onarım]
    M -->|yol etkisi| ZAR[Zar: kervan, yol, divan, cephe]
    M -->|yol etkisi| SAT[Satış: takı, kıyafet]
    M --> ISL[İşletme uyumu: han, dükkân, atölye]
    M --> LON[Lonca 5 örgüt]
    LON -->|kefil| SN
    M -.->|yalnız kâtip| DIV[Divan / elçi]
    M -.->|yalnız asker| CEP[Cephe]
    M -.->|yalnız tüccar| TY[Ticaret yolu dilekçesi]
  end
```

```mermaid
graph LR
  subgraph Cevrim[Çevrimiçi]
    MS((Ana meslek)) --> AG[Beceri ağacı 14 düğüm]
    AG -->|yapısal| TRF[Tarif / temel iş / kalite / verim]
    AG -->|KANCA_BAGLARI| DK[Dükkân H, raf, depo, atölye kalitesi]
    AG -->|KANCA_BAGLARI| HZ[Hizmet pazarı, kasaba görevleri, barınma, kervan]
    AG -.->|104 boşta| BOS((Makam, meclis, kervan riski, yemin, kitabe))
    MS --> NPC[NPC bütçe/kıtlık sayımı]
    MS --> TEK[Usta-çırak ve ortaklık teklifi]
    TEK -->|2 çırak kalfa| PIR[Pir]
    MS -->|yan meslek| SIP[Sipariş teslimi / stok kapısı]
  end
```

---

## 2. Fantezi ve oynanış kimliği

**Tek oyunculu — gerçek durum.** Oyuncunun ay ayı yaptığı şey her meslekte aynı: düzen ayı çalışır, %30 ihtimalle
statla zar atılan bir iş olayı satırı düşer, üç ayda bir imza düğmesine basılır, yılda bir-iki sınav çağrısı gelir.
Mesleği ayıran üç şey var: (1) ana stat (sınavı ve olayları belirler), (2) tek satırlık yol etkisi, (3) birkaç dış kanca.
Bu yüzden kimlik **sonuçta** var, **eylemde** yok.

| Grup | Meslekler | Kimlik gücü | Not |
|---|---|---|---|
| Güçlü (dış sisteme gerçekten bağlı) | kâtip, asker, tüccar, hancı, şifacı | iyi | divan/elçi, cephe, kervan+dükkân+dilekçe, han işletmesi, aile sağlığı + yay (arc) |
| Orta | demirci, kuyumcu, dokumacı, marangoz, çiftçi | orta | etki yalnız oyuncu atölye/mülk/satış yaparsa hissedilir |
| Zayıf / tek kalıp | **çoban, avcı, balıkçı, fırıncı, müzisyen** | zayıf | çoban ve avcı aynı yol etkisini (`yol_zar`) paylaşıyor; balıkçının etkisi görünmez tokluk; fırıncının görüş +1,5'i ve müzisyenin şenlik itibarı seyrek tetiklenir |

**Tek kalıp kümesi:** çiftçi/çoban/balıkçı/fırıncı — hepsi Ahi zaviyesi, base 3–4, dayanıklılık/zekâ, "sofra"
temalı yol etkisi ve tek tarif. Oyuncu açısından birbirinin kopyası.

**Ölü meslek yok**, hepsi ilerliyor ve kazanıyor. **Baskın seçenekler:**
- *Gelir:* tüccar (163,7k) ve kuyumcu (160,7k) en üstte, çoban (114k) ve fırıncı (115k) en altta — **%44 fark**. Fark
  çoğunlukla imza ödülünden (tüccar 80, kuyumcu 75 taban; fırıncı 36, çoban 38). Kabul edilebilir ama sermaye şartlı
  iki meslek hem en kârlı hem sınavda (tüccar) en kolay.
- *Sınav:* karizma meslekleri (tüccar, müzisyen, hancı) ustalık aşamasında da karizma kullandığından **üç aşamanın
  ikisi aynı stat** → odaklı oyuncuda k3 geçme %63–77, diğerlerinde %16–27 (çoban %17, balıkçı %16).
- *Lonca:* `workForecast` Demirciler Loncası üyesine **her meslekte +%20 ücret** veriyor (`game.ts:6676`), kendi
  loncası ise +%8 (`loncaUcretPayi`). Kalfalıktan sonra sınav kefili önemini yitirince Demirciler herkes için baskın.
- *Ekonomi çekirdeği:* imza eylemi (3 ayda 1, pirde 2) yılda ~2.000 akçe getiriyor; aynı yaşta **12 aylık çalışma
  ~1.100**. Oyuncunun en kârlı düğmesi mesleğin "işi" değil imzası.

**Meslekler arası denge (sayılarla):** iş geliri 30 yaşta 989–1.251 (±%12), prestij imzada fame 1–5 (müzisyen 5,
demirci/asker/kuyumcu 4, çiftçi/balıkçı/çoban/fırıncı 1), risk imzada sağlık 0–7 (asker 7, şifacı 6, balıkçı/avcı 5),
sosyal bağ: yalnız fırıncı (görüş) ve şifacı (aile) yakın çevreye dokunuyor.

**Çevrimiçi.** Üretici meslekler zincirle gerçek kimlik kazanıyor (oduncu→demirci→marangoz/asker; çiftçi→aşçı/dokumacı)
ve gelirleri ±%20 içinde. Hizmet meslekleri kimliğini başka oyuncuya hizmet satarak kazanıyor: ozan 6, şifacı 5 hizmet
tarifi; tüccar, kâtip, asker, divan için **hizmet tarifi yok**, gelir kasaba görevleri ve kervana dayanıyor. Az
oyunculu yerleşimde bu sekiz meslek "boş vaat" gibi hissedebilir.

---

## 3. İlerleme ve kancalar

**Kariyer eğrisi (tek oyunculu, odaklı medyan yaş):** kalfa 14–15, usta 16–18, zirve 18–21, ocak 20–21, **pir 23**
(20/20 hayatta). Dağınık oyuncuda zirve 22–29, pir 24–29. Tasarım notu (`MESLEK_YOLU_ESIK` "90/126/180 ay") 15 yıllık
bir yol öngörüyor; imzanın her başarıda +1 (parlak işte +2) kariyer XP'si yolu ~10 yıla indiriyor.

**Tıkanma tersine:** erken tıkanma yok, **geç boşluk** var. Pirden (23) ölüme (~65–70) kalan: nesil başına bir şaheser,
yılda +1–3 itibarlık çırak satırı, imzada 1 ay kısalma. Tezgâh kartları ömürde 4, iş olayı havuzu 6 — 50 yıllık
kariyerde her iş olayı ~30 kez tekrar ediyor (ölçülen 0,30 olay/ay). Orta-geç yaşta mesleğin kendisinden karar gelmiyor.

**Peştamal sınavı:** üç aşama (ustalık: meslek statı+beceri, zorluk 7+3h; ahlak: itibar/şeref/nam, 3h; sohbet:
karizma+sosyal, 6+3h). Usta bağı ve lonca kefili kalem veriyor, kapıda şartı eksik seçilen meslekte ilk sınav −2.
Geçme oranları §1a'da; karizma meslekleri dışında k3'te 2–6 deneme (3 yıla kadar bekleme) normal. Bu bir ceza değil
ama **karizmanın iki aşamada sayılması** dengesiz.

**Meslek değiştirme:** kariyer XP'sinin %30'u taşınır, beceri korunur, kademe çırağa iner, sermaye ödenir; bekleme yok.
Cazibe düşük (yol etkisi ve TITLE_MULT sıfırlanır), ceza makul ve görünür (`mes.switchWarn`). Zirveye her meslekte
bir kez ödül (+60 akçe, +6 fame) — 15 meslek sınırlı, farm değil. Beş meslekten sonra "Deli" lakabına sayılıyor.

**Çevrimiçi:** pir yalnız iki **oyuncu** çırağıyla açılıyor; az oyunculu sunucuda pir ve pir düğümü (ör. demirci
`saheserUstaligi`: usta damgası, kethüda adaylığı) fiilen kapalı. Boşta kancaların meslek başına dağılımı §1b'de:
oyuncunun en çok hissedeceği eksikler **arabulucu** (elçilik, diyet, barış yemini, kadılık adaylığı — 20 boşta),
**divan** (meclis, oylama, dilekçe, bütçe, makamlar — 16), **tüccar** (navlun, rota, haydut, kafile, vadeli alım — 10),
**asker** (birlik, akın, keşif, serdar — 10), **şifacı** (merhem/panzehir tarifleri, ebe/hekim icazeti — 10).
Tüccarın kervan riskleri ve arabulucunun elçilik zinciri ağacın kalfa-usta katında olduğundan oyuncu 2–3 ayda bu
duvara çarpar.

---

## 4. Arayüz ve anlaşılırlık

| Soru | Tek oyunculu | Çevrimiçi |
|---|---|---|
| Bu meslek ne işe yarar? | Kısmen. Meslek listesi ve usta kapısı yol etkisini tek cümleyle gösteriyor (`yolEtkiMetni`); gelir, imza, sınav statı ve dış kancalar (divan, cephe, kervan) **görünmüyor**. | İyi: kim ister / tedarik / aile ikonları, ağaç görünümü. |
| Nasıl yükselirim? | İyi: kariyer merdiveni, hizmet sayacı, üç aşamanın ayrı şansı (`ms.sinav.genel`), bekleme. | İyi: hizmet barı, şartlar listesi. |
| Sıradaki adım? | İyi: sekmede bekleyen iş noktası, ana ekranda `ah.ehil` ipucu (yalnız açık kapılı işte). | Orta: **pir için yanlış metin** (aşağıda). |

Metin/çeviri sorunları:
- **Çevrimiçi `onl.ms.pirNot`** (online3.ts:346): "Çırak yetiştirme usta-çırak sistemiyle gelecek; o zamana dek pir
  kapalı" — sistem `teklif.ts` `cirak` teklifiyle **var** ve `ciraklikDonumu` `cy`'yi artırıyor. Metin yanıltıcı.
- **Çevrimiçi yan sanat** (`onl.ms.yanNot`, `yanVar`, `yanYok`): "yarı hızda ilerler" — sunucu tecrübeyi faaliyetin
  mesleğine **tam** yazıyor (`hizmetEkle`); yan meslek yalnız sipariş teslimi ve stok kapısını açıyor
  (`npc-taban.ts:73 malMeslegindeMi`). Sunucu yorumu ise "v2'de etkisiz" diyor (`meslek.ts:181`). Üç kaynak üç şey söylüyor.
- `work.hint.*` (i18n.tsx:226–229): ES sözlüğünde Türkçe, PT'de İngilizce, AR'de İspanyolca, RU'da Portekizce metin —
  dil kaymış. Anahtarlar arayüzde kullanılmıyor (ölü); temizlenmeli.
- `ms.ws.kaytarici` artık "Yarım Gün" (önceki S6 kapandı); iç kimlik `kaytarici` kalıyor, sorun değil.
- Tek oyunculu meslek ekranı lonca sekmesi rakip/çırak/lonca panellerini gösteriyor; Demirciler'in her mesleğe +%20
  vermesi hiçbir ekranda yazmıyor (perk metni "İşten kazancın artar").

---

## 5. Hatalar ve riskler

| # | Önem | Bulgu | Yer |
|---|---|---|---|
| R1 | ÖNEMLİ | Demirciler Loncası her mesleğe +%20 ücret (kendi loncası +%8): baskın seçenek, ilke 7. | game.ts:6676, `loncaUcretPayi` |
| R2 | ÖNEMLİ | Karizma iki sınav aşamasında: tüccar/müzisyen/hancı k3 %63–77, çoban/balıkçı %16–17. | `sinavAsamaGirdisi` |
| R3 | ÖNEMLİ | Pir 23 yaşında; geç kariyer boş. İmza +1 XP tasarım süresini %35 kısaltıyor. | `professionAction`, `MESLEK_YOLU_ESIK` |
| R4 | ÖNEMLİ (çevrimiçi) | Yan sanat ve pir metinleri sunucuyla çelişiyor (ölü/yanlış vaat). | online3.ts:332,346,372–373 |
| R5 | ORTA (çevrimiçi) | Usta-çırak teklifinde aynı hesap kümesi/ocak denetimi yok (`cirakDenetle`); ortak ve iş teklifinde var. İkinci hesapla pir sayacı doldurulabilir (6 ay + kalfa şartı yavaşlatıyor). | teklif.ts:134 |
| R6 | ORTA (çevrimiçi) | Sekiz hizmet mesleğinin geliri ölçülmemiş (`ONLINE_DURUM` S5 açık); ekonomi simi yalnız 6 üretici. | test/ekonomi-sim.test.ts |
| R7 | DÜŞÜK | Avcı ve çoban aynı yol etkisi — iki meslek tek kimlik. | `MESLEK_YOLLARI` |
| R8 | DÜŞÜK | Tüccarın 60 yaş iş geliri düşüşü (717) — küçük örnek, nedeni bulunmadı. | sim |
| R9 | DÜŞÜK | `work.hint.*` yanlış dilde, kullanılmıyor. | i18n.tsx:226 |

Temiz bulunanlar: NaN/kilit yok (sim 300 hayat boyu hata vermedi); farm kapalı (ayda tek maaş `work_turn`, imza
bekleme süreli, sınav ayda bir, tezgâh kartı ömürde bir, zirve ödülü meslek başına bir, çevrimiçi kanca akçe basmıyor);
meslek kodunda tohumsuz `Math.random` kalmadı; usta kapısı kilidi kapandı; çevrimiçi kademe sabitleri sunucudan
geliyor (`kademeHizmet`), `PIR_CIRAK` istemci kopyası eşit.

---

## 6. Öneriler

### 6a. Yayın öncesi (en değerli 6 iş)

| # | İş | Efor | Neden |
|---|---|---|---|
| 1 | **Çevrimiçi metinleri düzelt:** `onl.ms.pirNot` → "Pir için kendi mesleğinden iki çırağı kalfalığa taşı (usta-çırak teklifi)"; yan sanat metni → "Bu mesleğin siparişlerini teslim edebilir, stoğuna erişirsin" (6 dil, Sonnet çeviri); `meslek.ts:181` yorumunu düzelt. | K | Oyuncuya yanlış vaat, yayında ilk şikâyet konusu. |
| 2 | **Demirciler +%20'yi kendi meslek loncasına bağla:** üye kendi zanaat loncasındaysa +%8 ile aynı çatı (ya da demirci/marangoz/dokumacıya +%12), başkasına 0. Perk metni sayıyı söylesin. | K | Baskın seçenek kalkar (ilke 7). |
| 3 | **Sınavda karizma çakışmasını kır:** karizma mesleklerinde ustalık aşaması zekâ (tüccar/hancı hesap) veya dayanıklılık (müzisyen meşk) kullansın; ya da sohbet aşaması meslek statı karizmaysa zekâ+sosyal. Kısa sim: k3 geçme bütün mesleklerde %25–50 bandı. | K | Sayılarla dengesiz, düzeltmesi tek fonksiyon. |
| 4 | **Pir süresini tasarıma geri getir:** imzanın kariyer XP'si yalnız zirveye kadar sayılsın ya da yol eşikleri ayda 1 iş XP'siyle ölçülsün (pir ~28–30). | K | Geç kariyer boşluğunu azaltır, ekran metni ("yıllarca sürdür") doğrulanır. |
| 5 | **Usta-çırak teklifine küme denetimi:** `cirakDenetle` içinde `u.h === c.h` veya aynı ocak (`e`) → `ayni_kume` (ortak/iş teklifiyle aynı kural) + birim test. | K | Çevrimiçi pir farmını kapatır. |
| 6 | **Meslek kartında "ne işe yarar" satırı (tek oyunculu):** meslek listesi ve usta kapısına üç rozet: imza ödülü kademesi (az/orta/çok), sınav statları, dış kanca ("Divan'a girer", "Cepheye çıkar", "Kervan zarı"). Veri zaten var (`PROF_ACTIONS`, `PROF_STAT`, kanca listesi). | O | İlke 4 ve "sonuç nedenini söyler". |

Yanına küçük temizlik: `work.hint.*` sil (R9). Doğrulama: tsc, i18n-icon-check, dil-karisma, olu-karar, meslek-yolu-check,
merdiven-check, ekonomi.cjs; çevrimiçi `teklif`/`meslek` testleri.

### 6b. Yayın sonrası — meslek başına kimlik güçlendirme

İlke: yeni hikâye yayı yok; mevcut sistemler (tezgâh kartı kalıbı, ikilem, işletme, kervan, divan, şenlik, mülk,
görüş, çırak, takvim olayları) yeniden kullanılır. Zamanlayıcı, kaçırma korkusu, kayıp cezası, parayla atlama yok.
Efor K/O/B, öncelik 1 (yüksek) – 3.

| Meslek | Öneri | Yeniden kullanılan | Efor | Önc. |
|---|---|---|---|---|
| Çoban | **Sürü sayacı** (koyun = mülk benzeri sayaç; kırkım/doğum ikilemi, kurt yılı); yol etkisini avcıdan ayır: göç yolunda **kervan riskine** kalem. | mülk kartı, ikilem, kervan zarı | O | 1 |
| Avcı | **Av mevsimi seçimi** (yılda bir: kürk/et/doğan) → satış malı ya da beylik avına davet (itibar). Yol zarı avcıda kalsın. | takvim, satış, divan daveti | O | 1 |
| Balıkçı | **Kıtlıkta sofra açma kararı**: tokluk etkisini görünür kıl — kıtlıkta mahalleye balık dağıt (görüş+, akçe−) ya da sat (akçe+, söylenti). | ikilem, görüş, söylenti | K | 1 |
| Fırıncı | **Narh kararı** (ayda bir değil, mevsimde bir): ucuz ekmek (mahalle görüşü, kâr−) / olağan / pahalı (kâr+, kadıya şikâyet ihtimali). | işletme fiyat ayarı kalıbı, sabıka | K | 1 |
| Müzisyen | **Repertuvar**: şenlik ve düğün kartlarında seçilen makam (neşeli/hüzünlü/destan) kalıcı nam etiketi verir; Saray Mutribi kademesinde divan meclisine çağrı. | şenlik ikilemi, nam, divan | O | 2 |
| Çiftçi | **Ekin seçimi** (yılda bir: buğday/bağ/nadas) → tarla geliri ve kıtlık olayına farklı tepki. | mülk geliri, pazar olayı | O | 2 |
| Demirci | **Sipariş defteri**: savaş yılında ordu siparişi (gelir+, cephe tarafı seçimi) ya da köylü sabanı (görüş+). | atölye siparişi, savaş bölgesi | O | 2 |
| Marangoz | **Kamu işi** (köprü, cami kapısı) — mevsimlik tezgâh kartı; itibar ve kitabe kaydı (kronik). | tezgâh kartı, kronik | K | 2 |
| Dokumacı | **Desen defteri**: şaheser alanını erken aç — her yeni desen kıyafet satışına kalıcı küçük çarpan, vârise geçer. | satış çarpanı, şaheser mirası | O | 3 |
| Kuyumcu | **Emanet/rehin**: NPC takı rehin bırakır (borç sistemi), geri alınmazsa takı oyuncuya kalır; dürüstlük ikilemi. | borç/alacak, ikilem | O | 2 |
| Tüccar | **Kervan ortaklığı** tek oyunculuda: kervan zarını NPC ortağıyla paylaşma kararı (risk bölüşümü). | kervan, NPC girişimi | O | 2 |
| Hancı | **Hancı→han otomatik işletme kartı**: hancı mülksüzse kiralık han kartı (gelir payı), haber/söylenti duyma kancası. | işletme kartı, söylenti | O | 1 |
| Şifacı | **Salgın yılı kararı**: karantina önerisi (divan zarı) ya da kapı kapı (sağlık riski, itibar). | divan dilekçesi, sağlık | K | 2 |
| Kâtip | Zaten güçlü; **ferman sızdırma** ikilemi (Gölge Kardeşliği ile bağ). | divan, örgüt | K | 3 |
| Asker | Meslek yönü: **terhis/sipahilik tımarı** kararı zirvede (tımar = mülk benzeri gelir, sefer çağrısına bağlı). Savaş tarafı `savas-dovus.md`'de. | mülk, savaş çağrısı | O | 2 |

Genel (bütün meslekler): her meslek havuzuna 6 → 10 iş olayı (metin işi, Sonnet), **tezgâh kartını orta yaşta
yenilenen** havuza çevir (kademe başına 2 kart, 10 yılda bir yeniden gelebilir), pirlikten sonra **çırak dersini**
gerçek karar yap (çırağın huyuna göre iki yol).

Çevrimiçi (yayın sonrası, öncelik sırasıyla): (1) hizmet meslekleri için ekonomi simini 14 mesleğe genişlet (R6);
(2) arabulucu ve divan boşta kancalarından **elçilik zinciri** ve **dilekçe** sistemini bağla — ikisi tek oyunculuda
var (`elciUygun`, `dilekce*`), sunucuya taşınabilir; (3) tüccarın kervan riski ikinci dilimi (navlun, haydut, kafile);
(4) az oyunculu yerleşimde pir için NPC çırak seçeneği (oyuncu çırağının yarı değeri, aynı 6 ay kuralı).

**Uygunluk:** Hiçbir öneri zamanlayıcı, yokluk cezası, kaybı emekle telafisiz kılma ya da parayla atlama eklemiyor.
Berkay'ın bağlayıcı kararlarına (Debdebe süre satışı ve yokluk kaybı çevrimiçide kalır; yaş beyanı yok) dokunan öneri
yok; Debdebe'nin beceri öğrenme süresine etkisi bu raporun konusu dışında bırakıldı.
