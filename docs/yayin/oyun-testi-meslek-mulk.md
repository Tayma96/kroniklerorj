# Bağımsız oyun testi: meslek ve mülk/işletme, tek oyunculu (22 Aralık 2026)

Bu testi kodu yazan ajan yapmadı. Taban `6f5eee1c`; satır numaraları o sürümündür. Kod değiştirilmedi. Motor esbuild ile paketlendi, gerçek fonksiyonlar çağrıldı; betikler scratchpad'de (`meslek-test/`).

**Yöntem ve örnek sayısı**

| Betik | Ne yaptı | Örnek |
|---|---|---|
| `kariyer` | 15 meslek, 7 yaştan 62'ye; `odaklı` (puanı meslek statına) ve `dağınık` (hiç puan harcamaz) | 180 hayat |
| `sinav` | Görünen şans ile gerçek geçiş, 15 kademe×özellik hücresi | 7.200 sınav |
| `vaat`, `vaat2` | 15 yol etkisi, talep, lonca, imza | imza 13.500, divan 4.800 |
| `mulk2`, `ayri` | 24 aylık defter ile ekran tahmini | 480 + 108 kayıt |
| `sabotaj`, `yer` | Bakımı ne düşürüyor | 72 + 64 koşu |
| `strateji`, `islet`, `son` | Geri ödeme, işletme ayarları, karar değerleri, düğme sıklığı | hesap + 48 oyun yılı |
| `yatirim2` | 30 yaştan 65'e mülk alan oyuncu | 8 hayat |
| `kapi`, `hayat`, `zindan`, `degis`, `pirkayip` | Kapı, miras, zindan, meslek değiştirme, tören | 8–24'er |
| `metin` | 309 anahtar × 5 dil; 113 canlı olay anahtarı | 3.420 basım |

Mülk koşuları 30 yaşında 8 kayıttan başladı; bunlar yalnız çalışıp büyümüş, çoğu düşük itibarlı karakterlerdir. Sabotaj sıklığı itibarı yüksek oyuncuda daha az olur.

## Kısa hüküm

**ENGEL yok.** Peştamal sınavı dürüst. Yer sınırı delinmiyor, eski kayıt bozulmuyor, metinlerde ham anahtar yok. Kimse sınavda ömür boyu takılmadı: 180 hayatın hepsi zirveye vardı.

Asıl sorunlar, tutulmayan sözler (tüccarın yolu, bekçi, işçi yeri) ve sonucu değiştirmeyen kararlar (sınava hazırlık, üst yükseltmeler, müşteri kartları).

## Sağlam çıkanlar

- **Sınav şansı:** tahmin 0,406, gerçek 0,405 (7.200). Hayat içinde 434 sınavda 0,60/0,62, 1.173 sınavda 0,228/0,230.
- **Meslekler arası adalet:** 50 yaşında iş geliri yılda 1.031–1.393 akçe (`odaklı`, meslek başına 6 hayat); asker biraz önde, ezici meslek yok.
- **Mülk tahmini:** sabotaj görmeyen 34 kayıtta gerçek/tahmin 0,97 (0,89–1,02).
- **Yer sınırı:** her türden 8 alım denendi: tarla/ev/bağ 4, değirmen 1, işletme toplam 3. Vakfetmek yer açmıyor; başka şehirde pasif mülk yeniden açılıyor.
- **Eski kayıt:** 10 tarla, 3 değirmen, 6 han `migrate` ve 24 aydan sonra 19 mülk olarak duruyor. Yeni tarla alınamıyor.
- **Tutan vaatler:** çiftçi, hancı, marangoz, kâtip (güç 1'de +8, güç 4'te +24 puan), talep (+%15; yalnız askerde diğer çarpanlarla +%12), demirci loncası (+%12).
- **İşletme ayarları:** kalfasız han pahalı/seçkinde (260), iki kalfalı han olağan/iyide (278) en iyi. Gerçek bir seçim var.
- **Kapı:** iki kez erteleyen 8 çocuk da ırgatlıkla yaşadı ve 15'inde meslek buldu. Zindanda 12 ay kariyeri düşürmüyor.

## ÖNEMLİ bulgular

**Ö1. Tüccarın yolu ustalıkla büyümüyor.**
- *Adım:* tüccarı güç 1'den 4'e çıkar, aynı üç kervan rotasına bak.
- *Beklenen:* ekran "kervan zarına %8 / %8 / %16 / %24" diyor.
- *Gerçekleşen:* yağmasız varış her güçte aynı: 83→91, 84→92, 99→99.
- *Neden:* baskın tabanı %12, ilk kalem %4'e indiriyor, alt sınır %3 (`caravanAttackChance`, ~5953–5970).
- *Öneri:* taşan payı kâra ya da yağma kaybına çevir, ya da metni "baskın ihtimali en aza iner" yap ve büyüyen ikinci bir etki ver.

**Ö2. Mülke asıl zararı düşman hane veriyor; bekçi buna karışmıyor, ekran söylemiyor.**
- *Adım:* düşük itibarlı kayıtta mülk al, bekçi tut, 24–48 ay ilerlet.
- *Beklenen:* bekçi mülkü korur.
- *Gerçekleşen:* 108 kaydın 74'ü en az bir sabotaj yedi (tek vuruş −22/−25 bakım). Onların 24 aylık geliri tahminin %57'si. Bekçili 4 mülkte yılda 0–2 sabotaj. Tarla geliri/tahmin bekçisiz 0,62, bekçili 0,57: bekçi yalnız gider oldu.
- *Neden:* hane sabotajı (5410–5418) ve dava sabotajı (5578–5582) `pr.guard`'a bakmıyor. `mulkler.guardSub` yalnız yağma ve yangını anıyor; yağma da yalnız güvenlik 30'un altındayken işliyor (5059).
- *Öneri:* bekçi sabotaj ihtimalini ya da hasarını yarıya indirsin. Husumet varken mülk sayfasında "şu hane mülküne göz dikti" satırı ve barış yolu görünsün.

**Ö3. Üst kademe yükseltmeler kendini ödemiyor.**
- *Adım:* Demirhan'da enflasyon 1 iken yükseltme bedelini aylık artışa böl.
- *Gerçekleşen:*

| Mülk | Yeni alım | 1→2 | 2→3 | 3→4 | 4→5 |
|---|---|---|---|---|---|
| Tarla | 5,7 yıl | 8,3 | 17,8 | 25 | 33 |
| Han | 5,4 yıl | 8,6 | 17,1 | 25,6 | 34 |
| Ev (kiracısız) | 9,1 yıl | 12,8 | 25,6 | 38,5 | 51 |

- *Neden:* bedel kademeyle artıyor, kazanç sabit (339). Kart yalnız "≈ +86/ay" diyor; geri ödeme yılı alımda var, yükseltmede yok. Ayrıca yükseltme ve onarım enflasyonsuz (339, 10148): enflasyon 2'de han alımı 22.000'e çıkıyor, yükseltme 8.800'de kalıyor ve ilk yükseltme 4,3 yılda dönüyor.
- *Öneri:* bedel çarpanını yumuşat (1 / 1,3 / 1,6 / 2), iki bedeli de enflasyona bağla, yükseltmeye "~N yılda öder" ekle.

**Ö4. Miras payı alım sırasına göre kesiliyor; sonradan alınan büyük mülk kayboluyor.**
- *Adım:* sırayla tarla, tarla, ev, bağ, değirmen, han al; "eşit" vasiyetle devret.
- *Beklenen:* "Mirasın yarısı vârise".
- *Gerçekleşen:* vârise tarla, tarla, ev geçiyor: 492 akçelik aylık gelirin 83'ü (%17). Vakıf varsa önizleme de yanlış: ekran +109 dedi, gerçek +261; "tek" vasiyette ekran +356, gerçek +318.
- *Neden:* `serbest.slice(0, …)` (10757); `nesil.tsx:80` vakfı ayırmadan ilk N mülkü alıyor.
- *Öneri:* geçecek mülkleri değere göre dengeli böl ya da oyuncuya seçtir; ekran ile motor aynı fonksiyonu kullansın.

**Ö5. Sınava hazırlanmak hayatın akışını neredeyse değiştirmiyor.**
- *Adım:* bir oyuncu bütün puanını meslek statına versin, diğeri hiç harcamasın.
- *Gerçekleşen:* hazırlıksız oyuncu sınavların %77'sinde kalıyor (en uzun 17 kez üst üste), zirveye yine 21–23 yaşında varıyor; hazırlıklı 20–21. **İkisi de ortanca 27 yaşında pir.** Metin o anda "bir ömür verdin" diyor (`my.pir`); kalan 35 yılda yeni basamak yok.
- *Neden:* pirlik yalnız çalışılan aya bağlı (`meslekYoluKademesi`), kalınan sınav ay kaybettirmiyor.
- *Öneri:* pirlik ayı zirveden itibaren sayılsın ya da pirlik için yetiştirilmiş çırak gibi bir emek şartı eklensin. En azından metin 27 yaşına uysun.

**Ö6. Geç zirveye varan törenini kaybediyor.**
- *Adım:* kariyer 126 ayı geçtikten sonra son sınavı ver.
- *Beklenen:* "kök saldın" olayı, +4 şöhret, +5 itibar.
- *Gerçekleşen:* olay ve ödül hiç gelmiyor; dağınık 90 hayatın 22'sinde (%24) oldu. 180 ayı geçende pir töreni de (+12 şöhret, +10 itibar, +8 şeref) kayboluyor: 90'da 1. Kayıt yeniden yüklenince pirlik ödülsüz ekleniyor.
- *Neden:* `meslekYoluEsikKontrol` (6961) yalnız eşik aşılırken bakıyor.
- *Öneri:* zirve sınavı geçildiğinde aşılmış eşikleri de kutla.

**Ö7. Deneyimli oyuncu yeni meslekte üç ayda zirveye çıkıyor.**
- *Adım:* 300 aylık zirve çoban, özellikler 11 iken demirciliğe geçsin.
- *Beklenen:* sayfa "kariyerin en alttan başlar", "her kademe 30 ay hizmet ister" diyor.
- *Gerçekleşen:* 90 ay taşınıyor, üç sınav birden açılıyor; 24 denemede ortanca 3 ay. 200 ayla 31, 100 ayla 61 ay.
- *Neden:* `MESLEK_DEGISIM_TASIMA` tavansız (8508).
- *Öneri:* taşınan tecrübeye tavan koy (örneğin 45 ay).

## KÜÇÜK bulgular

1. **"+1 işçi yeri" sözü** handa hiç, dükkân ve atölyede 3. kademeden sonra tutulmuyor: 3→3 (`propWorkerSlots` 602, `mulkler.gain`). Yer artmıyorsa o parça yazılmasın.
2. **Pazar etiketi** kuyumcu ve dokumacının yol primini göstermiyor: akik yüzükte etiket 39, ele geçen 49 (`tezgahlar.tsx:50`; motor 7505).
3. **Müzisyen** "+4 itibar" vaadi itibar 30'da +2, 70'te +1 veriyor (`unEkle`). Metne "en çok" eklensin.
4. **Demirci** "+2 / +3 / +5 / +6" yazıyor, motor 1,5 / 3 / 4,5 / 6 uyguluyor (3958).
5. **Zindanda** mülk alma, yükseltme, onarım ve meslek değiştirme çalışıyor; vakıf ve iş kapalı (buyProperty 10139, changeProfession 8511).
6. **Kapı açıkken "Zanaatlar" sekmesinden** meslek seçen 7, karttan seçen 11 özellik puanıyla başlıyor. Uyarı satırı var ama düğme açık (`meslekler.tsx:81`). Sekme de `ustaKapisiSec`'e yönlendirsin.
7. **Kiracısız ev** ayda 24, kiracılı 44 akçe kazandırıyor. "Kiracısız" yazarken gelir gelmesi tuhaf; kiracısız bırakmanın nedeni yok.
8. **Nadas** bakımı tam tarlada nötr: 36 ayda 1.044'e karşı 1.068. Yalnız yıpranmış tarlada işe yarıyor (bakım 60: 576'ya 828). Alt yazı bunu söylesin.
9. **Müşteri kartlarında risksiz seçenek çoğu zaman üstün:** muhtesipte %52 şansla bile −72'ye −60 akçe, +0,2'ye +3 nam. Kervanda 41'e 180 akçe. Zarlı seçeneğin kaybedince bedeli kartta yazmıyor (`isletme-karti.tsx:114` yalnız `ok.para`).
10. **Açlık ve hastalık işi etkilemiyor:** sağlık 5, tokluk 0 iken ücret aynı. 80 yaşında da 30 yaşındakiyle aynı.
11. **Meslek Fırsatı kartı** şansı ve riski göstermiyor: özellik 2'de %44, 6'da %79, 12'de %96; kaybedince itibar −1, askerde sağlık −7 (`kariyer.tsx:131–148`).
12. **Kapalı düğmenin nedeni eksik** (kod okuması): zindanda Meslek Fırsatı, akçe yetmeyince çırak alma, meydan okuma ve şaheser (`lonca.tsx:144, 186`, `kariyer.tsx:209`). Mülk alımında neden ve eksik akçe doğru yazıyor; yükseltme ve onarımda bedel yalnız kızarıyor.
13. **İşe alma satırı** kadın işçide de eril: es/pt "contratado", ru "нанят"; ar da eril kalıpta. İşçi adı ar/ru metinde Latin harfle kalıyor (`evj.workerHired`, 1479).
14. **"Vakıf" rozeti** es ve pt'de çevrilmemiş (`isl.vakifRozet`).

## Tekrar ve baskın strateji

- 30–50 yaşında, üç işletmeli usta yılda 7,1 müşteri kararı, 5,6 imza, 2,5 çırak dersi, 0,4 yarış, 0,2 tezgâh kartı görüyor. İmzada seçenek yok: hep aynı düğme. İmzaya "sağlam/iddialı" gibi iki yol eklemek tekrarı kırar.
- Alabildiği en pahalı mülkü alan 8 oyuncudan uzun yaşayanların sırası aynı: dört tarla, sonra bağlar, sonra üç dükkân. Üç dükkân işletme hakkını doldurduğu için han hiç alınmadı. 60 yaşında mülk geliri ayda 334–837, iş ücreti en çok 32–59 akçe.

## Koşulmayanlar

- Ekran cihazda açılmadı; arayüz bulguları kod okumasıdır.
- `tsc` ve 300 hayat testi koşulmadı (kod değişmedi).
- Zindan ve hastalık 15 meslekte tek tek değil, örnek kayıtta denendi. Vâris devri tek kuşak sınandı.
- Fırıncı, şifacı, asker, avcı, balıkçı ve çobanın yol etkisi yalnız kodda formülle karşılaştırıldı.
- Tezgâh kartlarının seçenek değerleri ölçülmedi.
