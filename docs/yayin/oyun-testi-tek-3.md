# Bağımsız oyun testi, tur 3: tek oyunculu (savaş, meslek, mülk) — 22 Aralık 2026

Bu testi kodu yazanlar yapmadı; kod değiştirilmedi. Taban `07fb0163`, satır numaraları o sürümün `mobile/lib/game.ts` dosyasınındır (başkası yazılmadıysa).
Motor esbuild ile paketlendi, gerçek fonksiyonlar node'da çağrıldı. Ekranlar cihazda açılmadı; arayüz notları kod okumasıdır.

## Kısa hüküm

- **ENGEL yok.** Önceki iki rapordaki 12 ÖNEMLİ bulgunun **11'i kapandı, 1'i kısmen** (Ö3).
- **Yeni 5 ÖNEMLİ bulgu var.** En görüneni: çocuklu vâris oyuna başlayınca yetişkin evlatları aylar içinde "ilk adımını atıyor, mektebe başlıyor, çırak giriyor".
- Düzeltmelerin birbirini bozduğu büyük bir yer bulunmadı. Küçük izler: hafif iş tabanı, vakıf ile vasiyet, yara koruması.

## 1. Önceki ÖNEMLİ bulgular

| Bulgu | Durum | Kanıt |
|---|---|---|
| S1 yenilgi sonrası habersiz ölüm | Kapandı | 12 ayda ölüm: 25 yaşta %0–0,5; 40 yaşta %1–1,5 (dövüşmeyen %0,5). Satır başına n=200 |
| S2 hikâye/olay kartı öldürüyor | Kapandı | Bütün yay ve ikilemler, can 8/15/25, seçenek başına n=20–100: 0 ölüm |
| S3 duruş ezberi | Kapandı | 44 hücre × 400: eski kural hiçbirinde en iyi değil. Duruş değiştiren el, en iyi sabit duruşu geçiyor (44→63, 38→58; n=120) |
| S4 bilerek yenilmek kârlı | Kapandı | n=12 × 60 ay: 2 zafer + 1 bilerek yenilgi ayda −39 akçe, dürüst dövüş +12; ustada −18'e karşı +25 |
| S5 ciriti kazanmak daha çok yaralıyor | Kapandı | n=300: kazanan da kaybeden de −10 can |
| Ö1 tüccarın yolu büyümüyor | Kapandı | Aynı rota, 1.000 akçe, basamak başına n=200: net kâr çırakta 433, zirvede 433, kök salınca 494, pirde 532 |
| Ö2 bekçi sabotaja karışmıyor | Kapandı | n=32 × 36 ay: yılda 1,22→0,70 sabotaj, vuruş 23,5→11,6. Husumet uyarısı mülk sayfasında var |
| Ö3 üst yükseltme kendini ödemiyor | **Kısmen** | Tarla 8/12/13/17 yıl, han 9/11/14/17 (eski 8–33). Enflasyona bağlandı. Evin 3→4 ve 4→5'i hâlâ 21–26 yıl |
| Ö4 miras alım sırasına göre | Kapandı | n=480 devir: önizleme ile sonuç adet, para, itibar, puan ve aylık nette 0 fark |
| Ö5 hazırlık fark etmiyor, 27'de pir | Kapandı | Pir artık 30–33 yaşında. Hazırlıklı ortanca 30, hazırlıksız 32 (n=5+5, küçük örnek) |
| Ö6 geç zirve törenini kaybediyor | Kapandı | 100–200 ay arası 7 başlangıcın 7'sinde "kök" töreni geldi |
| Ö7 meslek değiştirip 3 ayda zirve | Kapandı | n=24: 100/200/300 ayla 61/46/46 ay |

Kart şansı dürüst: 1.260 hücrede sapma %4,8, yanlılık 0,04. Lonca yarışı da dürüst: görünen 0,741, gerçek 0,746 (n=3.000).
Önceki KÜÇÜK 9 (müşteri kartında risksiz seçenek üstün) **sürüyor**, aşağıda K3.

## 2. Ay ay oynanan hayatlar

Her hayat 7 yaşından ölüme, sabit bir oyuncu kararıyla oynandı; Türkçe olay metinleri okundu. Rol başına 1 hayat okundu, sayılar tek örnektir.

| Hayat | Sonuç | İzlenim |
|---|---|---|
| Asker (64) | 94 dövüş, 86 zafer; şöhret 100; kesede 35 bin | Gençliği hızlı ve keyifli. 22'den sonra şöhret dolu, zafer iz bırakmıyor |
| Demirci→pir (69) | 30 yaşında pir, 4 çocuk, 1 şaheser; 42 bin | Pire kadar iyi tempo. 45'ten sonra kese neredeyse sabit, nedeni söylenmiyor (Y2) |
| Tüccar + 5 mülk (63) | 143 bin | Kazanç hissi güçlü; 262 işletme kartı yoruyor (Y4) |
| Irgat, kapıyı reddeden (75) | 15'inde kendiliğinden çoban; 29 bin, 2 mülk | Yoksul kalmak zor: iki yıl ayda 12–13 akçe, sonra oyun meslek veriyor |
| Dokumacı + vâris (70) | Vâris 38'inde devraldı, 45'inde öldü | Devir ekranı dürüst; vârisin ilk yılı tuhaf (Y1) |

Ayrıca 12 asker/çiftçi (32 yaşına dek) ve 12 iki kuşaklı hayat sayım için koştu.

## 3. Yeni bulgular

**ENGEL:** yok.

### ÖNEMLİ

**Y1. Vârisin büyük çocukları yeniden bebek oluyor.**
- *Adım:* 38 yaşında çocuklu bir vârisle `continueAsHeir`, sonra ay ay ilerlet.
- *Gerçekleşen:* 1. ay "Veli ilk adımlarını attı", 2. ay "mektebe başladı", 3. ay "çırak girdi (+11 akçe)", 4. ay "yetişkin oldu". Sonra sıra öbür çocuklarda. Çocuklu başlayan 8 vârisin 8'inde oldu; ilk 24 ayda 3–19 böyle satır.
- *Neden:* vârisin `child_meta` kaydı doğum yılıyla kuruluyor ama `ms` (kutlanan basamak) boş kalıyor (11046); kilometre taşı döngüsü her ay bir basamak kutluyor (4411–4433). Her "yetişkin oldu" +2 itibar da veriyor ve çeyiz sandığını açabiliyor (sandık kısmı kod okuması).
- *Öneri:* devirde `ms`yi çocuğun yaşına göre doldur (1/7/13/18).

**Y2. Servete bağlı yaşam gideri kesenin çoğunu sessizce götürüyor.**
- *Adım:* 40 yaş, mülksüz, kesede farklı akçeyle bir ay ilerlet (n=48).
- *Gerçekleşen:* ayda 2.000'de −12, 10.000'de −51, 35.000'de −149, 100.000'de −474 akçe. Demircinin ömür boyu 118 bin akçelik iş ve imza gelirinin 75 bini ay sonlarında gitti. Kronikte tek satır yok; yıl karnesi yalnız "kesen 84 akçe eridi" diyor.
- *Neden:* `lifestyleUpkeep` (379) kesintisi olay yazmıyor (5206). Gideri yalnız Pazar → Sarraf sekmesi gösteriyor (`lib/sayfa/pazar/sarraf.tsx:44, 106`).
- *Öneri:* denge kalsın, söylensin: yıl karnesine "hane ve konum gideri: N akçe" kalemi; gider aylık kazancı ilk geçtiğinde bir kez uyarı.

**Y3. En ucuz tarlayı vakfetmek kötü adı bir anda siliyor.**
- *Adım:* itibar −100 iken 2.000 akçelik tek tarlayı `vakfet`.
- *Gerçekleşen:* itibar o an −100→+2, 12 ay sonra +7. −69 ve −30'dan başlayan da +2'ye geliyor. Taban her ay yeniden uygulandığı için sonraki kötülükler de adı eksiye düşüremiyor. Bedeli bir tarlanın gelirinin %40'ı (ayda ~12 akçe).
- *Neden:* `vakfet` itibarı doğrudan tabana çekiyor (830), ay sonu yine çekiyor (5146).
- *Öneri:* taban yalnız kaybı durdursun, yukarı taşımasın; ya da itibar tabana ayda +2–3 ile yaklaşsın.

**Y4. İşletme kartı çok sık ve hep aynı.**
- *Adım:* dükkân, han ve atölyeyle 22–63 yaş arası oyna.
- *Gerçekleşen:* 262 kart (yılda ~6); 259'u dört konu: muhtesip, rakip, kervan, sipariş. Risksiz cevap zarlı cevaptan kötü çıkmıyor (K3), yani 41 yıl aynı düğmeye basılıyor.
- *Neden:* her işletme her mevsim %60 ihtimalle ayrı kart açıyor (`isletmeKararTetik`, 774).
- *Öneri:* bütün işletmeler için mevsimde en çok bir kart; "kalfa hep böyle yapsın" seçeneği; ad yükseldikçe yeni konu.

**Y5. Dövüşte ilerleme 20'li yaşların başında bitiyor.**
- *Adım:* askeri 13'te kılıç ve zırhla kuşat, ayda bir talim yaptır; aynısını çiftçiyle dene (6+6 hayat).
- *Gerçekleşen:* 14 yaşında dokuz sıradan rakibe karşı kart şansı %72–100 (akın, kuşatma ve sınır 16'da açılıyor). Şöhret 98'e askerde 20–24, çiftçide 23–26 yaşında varıyor. Sonrasında "şöhret 100→100". 12 hayatın hiçbiri 32'sine kadar sekiz efsaneyi bitirmedi, yani hedef var ama ödülü görünmüyor.
- *Neden:* şöhret tavanı 100; efsane tekrarında yalnız akçe var (`dovusOdulu`, 12274).
- *Öneri:* yeni hikâye gerekmez: yenilen efsaneleri sayan bir silsile ("8'de 3") ve sıradan rakibin gücünü yaşla biraz büyütmek yeter.

### KÜÇÜK

1. **K1. Aç ya da hasta ırgat sağlıklıdan çok kazanıyor.** Dayanıklılık 1/2/3 iken tok ücret 3/4/5 akçe; tokluk 15 ya da can 20 altında 6 akçe. Neden: `HAFIF_TABAN` 6 (6797, 6839). Öneri: hafif iş ücreti normal ücreti geçmesin.
2. **K2. Vakıf, vasiyetin yerini tutuyor.** Beş mülkü ölmeden vakfetmek vârise 433 akçe/ay ve +17 itibar bırakıyor; "eşit" vasiyet 427 ve −4 (n=8). "Tek" vasiyet 600 ile önde, seçim tümden boş değil. Öneri: son 12 ayda vakfedilen mülk paylaşıma girsin (816–833, 10885).
3. **K3. Kalite ayarı ve zarlı seçenek para getirmiyor.** Atölye, n=24 × 60 ay: hep düşük kalite 115, hep seçkin 116 akçe/ay; hep risksiz cevap 121. Kart gelince kaliteyi bedelsiz seçkine çekip geri almak şansı %28'den %52'ye çıkarıyor, kazancı 122 (714, 761). Öneri: kart açıkken kalite kilitlensin, zarlı ödül büyüsün.
4. **K4. Hikâye kendini kaynak gösteriyor.** "«Torun Ocağı» boyunca kasaba seni tanıdığı yoldan yürürken gördü: «Torun Ocağı» gününün sahibi buydu." Beş hayatta 205 satırın 31'i. `tutarlilik` (2891) aynı yayın önceki sahnesini elemiyor.
5. **K5. "İlk kez" anıları yineleniyor.** Bir hayatta "ilk kez gönül kaptırdın" 3–4, "ilk ak telini gördün" 6–7, "ilk kez alın terinle kazandın" 2–3 kez; biri dokuz yıl çalıştıktan sonra. Havuz görüleni tutmuyor (4575–4600). Öneri: `first*`, `love` ve `graying` bir kez çıksın.
6. **K6. Ölümden sonra olay yazılıyor.** Beş hayatın üçünde "huzur içinde göçtü" satırının ardından "Hekime görünmenin vakti", "kapına geldi" gibi satırlar var. `advance` ölümden sonra bazı tetikleri çalıştırıyor.
7. **K7. Şerefi 100 olan asker "korkulan biri".** 40 ve 60 yaş satırlarında korku 50'yi geçince şerefe bakılmıyor (4328). Öneri: en yüksek olan kazansın.
8. **K8. Mülk satılamıyor, vakıf metni satılabilir sanıyor.** "Satılamaz, el konulamaz" bir bedel gibi yazılmış (`i18n-sayfa/isletme.ts:37`), oysa motorda satış hiç yok. Darda kalan mülk sahibi elindekini çözemiyor. Öneri: değerin yarısına satış ya da metinden "satılamaz"ı çıkarmak.
9. **K9. Yaralı değil hasta olan, ilk yenilgiyle koruma alıyor.** Can 20'de kalan 45 yaşındakinin 36 ayda ölümü %49; 11 ayda bir bilerek yenilende %38 (n=150). Koruma sonra yenilenmiyor, istismar sınırlı. Neden: 4948'deki `yara_koruma === undefined` kolu.
10. **K10. Kalıp satır.** "Yılların birikimi işine ayrı bir kuvvet kattı" asker hayatında 214 kez (7073). Öneri: yılda bir ya da yalnız iş defterinde.

## 4. Puan

| Alan | Puan | Oyuncu neden sıkılır ya da kızar |
|---|---|---|
| Savaş | **7/10** | Şöhret 22'de doluyor (Y5). Sıradan rakip 14 yaşında bile kolay. 94 dövüş 8 bin akçe getirdi, iş ve imza 88 bin: silah geçim yolu gibi durmuyor |
| Meslek | **7/10** | 30'dan sonra yeni basamak yok. Kese eriyor, neden belli değil (Y2). Aylık iş satırları aynı |
| Mülk | **6/10** | Hep aynı kart (Y4). Kalite ve risk seçimi sonucu değiştirmiyor (K3). Mülk satılamıyor, üst yükseltme 15 yılı aşıyor |

## 5. Denenip açık bulunmayanlar

Bilerek yenilme, zafer serisini rakip değiştirerek delme, meslek değiştirerek zirveye atlama, vasiyet önizlemesi, lonca yarışı şansı, düşük canla hikâye kartı.

## 6. Koşulmayanlar

Cihaz ekranı ve dokunma akışı, 300 hayat testi, Türkçe dışı diller, taht ve yerleşim kurma, önceki rapordaki KÜÇÜK maddelerin çoğu.
