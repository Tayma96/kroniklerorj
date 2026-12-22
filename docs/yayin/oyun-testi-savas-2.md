# Bağımsız savaş testi 2 (22 Aralık 2026)

Bu testi ne kodu yazan ne de düzelten ajan yaptı. Motor `0fa56513` sürümünden paketlendi; sonraki `a110e0af` yalnız ekran yerleşimini değiştirdi. Kod değişmedi. Arayüz koddan okundu, cihazda açılmadı.

"Makul el" kartın varsaydığı oyundur: niyete karşı hamle, hep dengeli duruş. "Kural" aynı hamleyi yapar; net niyette saldırgan, belirsizde savunmacı durur.

## Kısa hüküm

Önceki 18 bulgunun 14'ü kapandı, 4'ü kısmen kapandı. Şans kartı artık dürüst. Taktik dövüş, patika ve meydan doğrudan öldürmüyor. Yayından önce düzeltilmesi gereken iki ölüm sorunu kaldı: yenilgiden sonraki aylarda gelen, haber verilmeyen ölüm (S1) ve hikâye kartlarındaki dövüşler (S2). Duruş artık sonucu değiştiriyor ama ezber (S3).

## 1. Önceki bulgular

| Bulgu | Durum | Kanıt |
|---|---|---|
| Ö1 patika | KAPANDI | 900 yolculuk, can 1–34, ölüm 0 |
| Ö2 meydan | KAPANDI | 900 hamle, ölüm 0; can ≤25 iken kapı kapalı ve nedeni yazılı |
| Ö3 kart | KAPANDI | Bkz. §3 |
| Ö4 kimlik | KAPANDI | Canavar vahşi, okçu ve derviş usta; silah çizimi ayrı |
| Ö5 duruş | KISMEN | Etkisi var, karar yok (S3) |
| Ö6 yara | KAPANDI | Can kaybı ≤10 olan 573 zaferde yara 0; yara türü rakibe uyuyor |
| Ö7 gelir | KISMEN | Azalıyor; yenilgi sıfırlıyor (S4) |
| Ö8 zırh/silahsız | KAPANDI | Tam zırhlı usta Kayıp Sancaktar'ı %60 yeniyor (kart "orta"); silahsız 16 yaş ayıyı %30 |
| K1, K2, K3, K4 | KAPANDI | Kuşatma, sınır ve akında hasım %0; haraç reddi 99/99 kavga açtı |
| K5, K6, K7, K8 | KAPANDI | Cirit zaferinde korku ve mert artmıyor; üç açılış eşit dağılıyor |
| K9 glif | KISMEN | Sefer bedeli düzeldi; `hanedan.tsx`te 14 satırda `⚜` duruyor |
| K10 yaş | KISMEN | Reis ve korsan 15 yaşında açılıyor; şöhreti yeten 13 yaşındaki efsanelere girebiliyor |

## 2. Duruş: ezber

Kazanma %, N=400:

| Yapı × rakip | Dengeli | Saldırgan | Savunmacı | Kural | Tersi |
|---|---|---|---|---|---|
| Tam zırhlı usta × Sancaktar | 60 | 58 | 64 | **78** | 32 |
| Usta okçu × Kırk Yamalı | 28 | 26 | 29 | **49** | 8 |
| Yaralı (can 30) × kuşatma | 45 | 46 | 35 | **59** | 19 |
| 60 yaş × Kara Alp | 44 | 46 | 43 | **59** | 21 |
| Silahsız 16 × ayı | 30 | 31 | 35 | **62** | 5 |

- Kural 44 hücrenin 29'unda birinci; kalanında fark örnek gürültüsü kadar.
- İleri bakan oyuncuyla sınandı (gizli niyeti görmez, her seçeneği 80 devam oyunuyla tartar; N=150, 8 hücre). Yalnız duruşu serbest bırakmak −6…+3 puan getirdi. Nefes, can ve rakip tipi doğru duruşu değiştirmiyor.
- **Asıl karar hamlede.** Yalnız hamleyi serbest bırakmak +9…+32 puan getirdi. Rakibin huyunu hesaba katan el (ağır vuran kuşatmada belirsizken Hamle) yaralı yapıda %58'den %85'e çıkıyor.

## 3. Şans kartı: dürüst

150 yeni rastgele yapı × 18 karşılaşma (hasım dahil), hücre başına 300 dövüş:
- Uyuşmazlık **%6,6**, iki kademe yanılma 0; iyimser 101, kötümser 77; ortalama sapma +0,3 puan.
- Sonucu belirsiz hücrelerde (kazanma %8–92, 924 hücre, 1.500 dövüş) uyuşmazlık %15,7.
- Kuralı bilen oyuncu karttan ortalama 7 puan iyi; ona göre etiket %20 kötümser.

En kötü beş (kart / gerçek):
1. Bozkır Kurdu, güç 36, can 48: 92 / 72
2. Ayı, güç 27, can 17: 65 / 46
3. Reis, güç 14, can 78: 27 / 46
4. Kara Alp, güç 34: 67 / 49
5. Kırk Yamalı, güç 51, can 37: 33 / 15

`ODDS_TOHUM` genel olarak kayırmıyor ama rakip başına küçük kalıcı sapma bırakıyor: akın +5…+7, kuşatma +4, korsan −5 puan. Bkz. K-A.

## 4. Yeni ve umutsuz yapılar

- Gerçek yeni oyuncu (13 yaş, n=40): güç 3, kese ortancası 69 akçe. Bıçaksızken yalnız haydut denenebilir (zor 17, orta 14, iyi 9); ayı, düello ve cirit hep "çok zor".
- 20 akçelik bıçakla haydut 40/40 "iyi", ayı ve düello "orta" ya da "iyi". Çözüm var ve ucuz; ekran bunu tek silik cümleyle söylüyor (K-B).
- Silahsız 16 yaş × haydut: makul el %81, rastgele basan acemi %27. Yüzleşmede konuşmak ya da kaçmak yaklaşık %60 kavgasız bitiyor.
- Zırhsız usta Sancaktar'da %45, okçu %25, 60 yaş Kara Alp'te %44. Hiçbiri umutsuz değil; hep hamle %0–62. Baskın yapı görülmedi.

## 5. Gelir (60 ay, n=12; kural eliyle, iksir gideri düşülmüş)

| Yol | 25 yaş, ayda net | Usta, ayda net |
|---|---|---|
| Sıradan rakipler, en kârlısı | 24 | 35 |
| Yalnız kuşatma | 22 | 26 |
| Kuşatma: 2 zafer, 1 bilerek yenilgi | **44** | **39** |
| Efsaneler dahil | – | **102** (5 yılda 6.112) |
| Karşılaştırma: asker mesleği | 25 | 35 |

Lonca cephesi ayda 28 akçe veriyor ama savaş ayların %10'unda var. Ordu görevi akçe vermiyor. Taç seferi ortalama 532 akçe zarar (n=200, zafer %61).

## 6. Ölüm taraması

Can 1–60, yol başına 900 deneme: dört yol türü, kan davası, taktik dövüş, çekilme, lonca cephesi ve ordu görevinde anında ölüm 0. Hesaplaşma öldürüyor ve bunu açıkça söylüyor. Kalan yollar S1 ve S2.

## 7. Yarım dövüş ve eski kayıt

- Yedi karşılaşmada kayıt-yükle ve ay ilerletme dövüşü çekilme olarak kapattı; aynı ay yeniden giriş ve sonradan ödül yok.
- Eski kayıt biçimleri (cansız not, bozuk can, silinmiş karşılaşma, geçmiş ya da gelecek ay, serisiz) hatasız açıldı.
- Geri tuşu yalnız koddan okundu; akışı doğru.

## 8. Metinler

450 anahtar × 6 dil, 21.564 günlük satırı ve yaklaşık 470 bin olay çizimi: savaş metinlerinde ham anahtar, eksik çeviri ya da dolmamış yer tutucu yok. Çelişkiler S5, K-B ve K-C'de.

## Bulgular

**ENGEL:** yok.

### ÖNEMLİ

**S1 — "Ölüm yok" deniyor, yenilen aylar içinde ölüyor.** *(yayından önce)*
- *Tekrar:* `applyBattleOutcome(s,"ayi",false,0)`, ardından tedavisiz ve tok 12 ay; N=300.
- *Beklenen:* Ölüm riski yoksa artmamalı, varsa söylenmeli.
- *Gerçekleşen:* 25 yaşta 12 aylık ölüm %5,3; dövüşmeyende %0,3. Can 60 ile girende %11,3, can 30 ile girende %15,3. Metin "ecel" ya da "amansız hastalık" diyor.
- *Kaynak:* `game.ts:4883-4884` (can <25 ve <40 aylık ölüm zarı), `12339`; `i18n-yuzlesme.ts:22-23`.
- *Düzeltme:* Yenilgiden sonra 12 ay bu iki ek zar işlemesin. Ya da yenilgi ekranı "can 40 altında hastalık öldürebilir; hekim ya da şifalı ot al" desin ve düğmesini versin. Cephe ve ordu da aynı canlara indiriyor.

**S2 — Hikâye ve olay kartındaki dövüş habersiz öldürüyor.**
- *Tekrar:* `advanceArc`, can 15: `kan_davasi/s2b` "Yüzleş" ve `cephe_cagri/s2` "Öne atıl" %100 ölüm (n=20). Olay `haydut` "Karşı koy" can 15'te %80 (n=100).
- *Beklenen:* Dövüşle aynı kural ya da açık uyarı.
- *Gerçekleşen:* Yay düğmesinde can bedeli hiç yazmıyor, olay kartında yalnız "Sağlık" yazıyor. Metin "yara aldın ama adın 'yılmaz' diye anıldı" deyip ölüm getiriyor.
- *Kaynak:* `game.ts:12963`, `13196`, `13224`; `hikayeler.tsx:43`.
- *Düzeltme:* İki yerde de canı en az 1'de tut; yay düğmesine can bedelini yaz.

**S3 — Duruş tek satırlık ezber.**
- *Tekrar, gerçekleşen:* §2. İpucu metni kuralı zaten söylüyor.
- *Kaynak:* `combat.ts:26-30`, `battleMoveCost`.
- *Düzeltme:* Çarpanı okunuştan ayır, bedeli nefese taşı: saldırgan 1,35/0,75 ve nefes +8; savunmacı 0,65/1,5 ve nefes −6. Denemede (N=260, 5 hücre) kural avantajını yitirdi. İleri bakan duruş ortalama %64, en iyi sabit duruş %56 kazandı. Savunmacı iki hücrede hâlâ önde; ince ayar ister. Rakibin huyunu niyet satırında öne çıkarmak asıl kararı görünür kılar.

**S4 — Bilerek yenilmek kârlı, efsaneler meslekten çok kazandırıyor.**
- *Tekrar, gerçekleşen:* §5. Yenilgi ödülü %25'ten %100'e döndürüyor; bedeli can, o da 25 akçelik iksirle (60 can) sınırsız doluyor.
- *Kaynak:* `game.ts:12120`, `12335`, `12345`.
- *Düzeltme:* Yenilgi seriyi silmesin, en çok bir basamak indirsin. Efsane tekrarı ikinci zaferden sonra akçe vermesin.

**S5 — Ciriti kazanmak kaybetmekten çok yaralıyor.**
- *Tekrar:* Makul el, N=600.
- *Gerçekleşen:* 16 bıçaklı: zafer −58 can, yara %34; yenilgi −10 can, yara %17. 25 kılıçlı: zafer −25, yenilgi −10.
- *Kaynak:* `game.ts:12327`; spor sınırı yalnız yenilgi dalında.
- *Düzeltme:* Zaferde de can kaybı en çok 10 olsun.

### KÜÇÜK

- **K-A Kart örneği.** Tohumu oyuncu ve rakipten türet; oran etiket sınırına yakınsa örneği 48'den 240'a kadar artır. Denemede uyuşmazlık %15,7'den %7,3'e indi, ortalama 109 dövüş. `combat.ts:273`.
- **K-B Bıçak satırı yanlış.** Bıçak ya da kılıç kuşanana da "Bir bıçak işine yarardı" yazıyor; yalnız envantere bakıyor. `eliBos(p)` kullan; eli boşsa öne çıkan "20 akçeye bıçak al" kartı göster. `savas.tsx:457`.
- **K-C Kese metni.** Keseden 5–19 akçe giderken "kesen boşaldı" deniyor; parasızda "kesen düştü (−0 akçe)" çıkıyor. `game.ts:8471`, `12265`.
- **K-D Bıçak uçurumu.** 20 akçelik bıçak 16 yaşta ayıyı %30'dan %94'e çıkarıyor. Boş el cezasını yumuşat, ayıyı biraz güçlendir.

## Koşulmayanlar

Cihazda ekran ve geri tuşu, vâris devri, 300 hayat testi. Acemi davranışı rastgele basan elle temsil edildi; gerçek oyuncu denemesi gerekir.
