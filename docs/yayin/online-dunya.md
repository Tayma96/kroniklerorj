# Yayın denetimi: çevrimiçi dünya sistemleri (17 Aralık 2026)

Kapsam: siyaset (makam, seçim, darbe, Sultanlık/Moğol, devlet), göç, kervan, hanedan/devir/vasiyet/yaşlılık/evlilik, lonca/zaviye, canlı etkinlikler, kronik/söylenti, Debdebe. Meslek, savaş, ekonomi dengesi ve güvenlik başka denetimlerde.
Yöntem: kod okuma ve ilgili 23 sunucu test dosyasının koşusu (`node --test`, 137/137 geçti). Bunlara ek olarak iki senaryo betiği yazıldı (scratchpad; depoya girmedi): çoklu hesapla oy doldurma ve az sayıda etkin beylikte Sultanlık.
Berkay'ın bağlayıcı kararları kabul edildi: Debdebe süre satışı, uzun yokluk kaybı, yaş beyanı yok, kurucu sınırsız. Bunlar için kaldırma önerisi yok.

## Özet
- **Siyaset oyuncu için salt seyirlik.** Sunucuda adaylık, oy, onay, makam yetkileri, itiraz, darbe hazırlığı ve özerklik tam ve test edilmiş. İstemcide bunların hiçbiri yok. Mağaza metni ise "siyasetin içine gir" diyor. **ENGEL.**
- **Az oyunculu dünyada Sultanlık çöküyor.** 7 beylikten 7'si de etkin değilse Moğol 6 ay içinde "seferde" kademesine çıkıyor. Etkin bölgenin göstergeleri ~30 oyun ayında (15 gerçek gün) 0'a iniyor. Hiç oyuncu girmemiş beyliğin BolgeDO'su hiç uyanmıyor, bu yüzden "rapor eksik" sayılıyor. **ÖNEMLİ** (oyuncu ekonomisine dokunmuyor, ama Divan ekranı çökmüş bir dünya gösteriyor).
- **Seçimde çoklu hesap:** oy hesap başına; küme izi (`kk`) ve yerleşim kıdemi aranmıyor. NPC bloğu liyakat çapası olarak kısmen koruyor. **ÖNEMLİ** (siyaset arayüzü açılınca ENGEL'e çıkar).
- **Zaviye 5 oyuncu ister.** ~60 yerleşime dağılan 5–50 oyuncuda zaviye pratikte hiç açılmaz. Mağaza metni "Lonca ve zaviyeye katıl" diyor. **ÖNEMLİ.**
- Göç, kervan, hanedan/devir, etkinlik, kronik ve Debdebe uçtan uca bağlı: tekrar güvenli, kümeye duyarlı, testli. Kalan bulgular küçük açıklar ve belge sapmaları.

## Dünya ölçeği (bütün sistemler için taban)
`dunya-veri.ts`: 7 beylik; her birinde 1 şehir, 2–3 kasaba ve 4–6 köy var, toplam ~60 yerleşim. Ev kapasitesi köyde 25, kasabada 60, şehirde 150. Yerleşim seçim ekranı (`mobile/app/online/yerlesim.tsx:28-46`) oyuncu sayısını gösteriyor ama sıralamıyor ve öneri yapmıyor. 20 oyuncu rastgele dağılırsa çoğu yerleşimde 0–1 oyuncu olur. Masa, zaviye, lonca "dolu", oy yeter sayısı ve kervan rekabeti hep bu yoğunluğa bağlı.
**Öneri (ÖNEMLİ):** açılışta "yaşayan yerleşimler" önerisi olsun: oyuncu sayısına göre sıralama, ilk 3'e "burada N kişi" rozeti. Ya da ilk sezonda beylik başına yalnız şehir ve bir kasaba açık kalsın (`TUR_VARSAYILANLARI`/`yerlesim.tsx` sıralaması).

---

## 1. Siyaset

```mermaid
graph LR
  subgraph Istemci
    S[siyaset.tsx] -->|GET /v1/siyaset| W
    S -->|POST darbeSavunma, darbeBaris*, darbeTalimat, devletYonet ittifak| W
    X[[aday / oy / onay / yetki / itiraz / darbeHazirla / darbeDestek / darbeIlan / ozerklik]]:::yok
  end
  W[Worker] --> H[HesapDO hesap-kopru] -->|siyasetKimlik| Y[YerlesimDO]
  H -->|gorunum / yaz / yoklama| B[BolgeDO bolge.ts makam.ts darbe.ts]
  Y -->|gorunum vergi orani, vergiYatir| B
  B -->|rapor + harac ayda bir| SU[SultanlikDO]
  SU -->|ozet| B
  B -->|ganimet kuyrugu| Y
  B <-->|diplomasi kutusu| B2[Diger BolgeDO]
  classDef yok fill:#511,stroke:#f66
```

**Uçtan uca.** Sunucu tam: `bolge.ts:508-690` 20+ işlem içeriyor; `siyaset.test.ts` 25 test, `siyaset-uclar` 4 test. İstemci (`mobile/app/online/siyaset.tsx`) yalnız şunları gösteriyor: bölge kartı, makam listesi (`:122-133`, düğmesiz), darbe savunma/ateşkes/talimat (`:149-167`) ve ittifak (`:192-212`).
Eksik halka şu: adaylık, oy ve onay ekranı yok, vali/bey/ahi yetki paneli yok (`vergiOrani`, `bayindirlik`, `alarm`, `azil`, `vekil`, `cekil`, `ozerklik`), itiraz yok, darbe hazırlığı/desteği/ilanı yok.
Sonuç: hiçbir oyuncu makam tutamıyor. Darbe savunması makam sahibi ister, ittifak darbeyle kurulan devlet ister; bu yüzden ekrandaki düğmeler hiç açılmıyor. Ölü arayüz.
`kethudaAdayligi`, `bolgeMakami` ve `kasabaMakami` hak düğümleri oyuncuya fayda vermiyor (kanca boşta kalıyor). Testlerde "oy" yolu (seçim usulü makam) hiç sınanmıyor.

**Az oyunculu dünya.**
- Seçim takvimi oyuncu azlığında askıda kalmıyor. Yeter oy 3 ile başlıyor, her denemede 1 düşüyor; aday yoksa kurum (NPC) tutuyor, 3 başarısız denemeden sonra geçici atama yapılıyor. Senaryoda tek oyunculu kasabada tek aday kendine oy verip **geçici** ağa oldu: dönem yarım (6 ay), kayıtta "geçici". Doğru davranış, ama oyuncuya "neden geçici" açıklanmalı.
- Vali adaylığı `bolgeMakami` hakkı ya da geçmiş makam ister (`makam.ts:115`); senaryoda hak olmadan `aday_uygun_degil` döndü. İlk sezonda vali olmak için önce kasaba/şehir makamı gerekir. Bu merdiven iyi, ama UI yokken anlamsız.
- **Sultanlık çöküşü** (senaryo `sultan-seyrek`, 36 ay):

| Etkin beylik | Ay 6 | Ay 18 | Ay 36 |
|---|---|---|---|
| 1 | Moğol seferde, hazine 0 | bölge arz/moral 22, güvenlik 0 | hepsi 0, meşruiyet zayıf |
| 3 | Moğol temkinli | seferde, güvenlik 12 | hepsi 0 |
| 7 | memnun, hazine 1222 | memnun | memnun, hazine 5332 |

  Neden: `bolge-do.ts:69-79` BolgeDO'yu ilk çağrıda kuruyor. Hiç oyuncusu olmayan beylik hiç kurulmuyor. `sultanlik.ts:81-87` raporu olmayan bölgeyi `eksik` sayıyor (+3 gerilim/ay) ve haraç yetmeyince 220 akçelik Moğol talebi ödenemiyor. 3 ay gecikme "ağır ihlal" sayılıyor ve tutum seferde kademesine çıkıyor (`mogol.ts`). Seferdeyken her darbe "mogol" sonucuyla bitiyor (`darbe.ts:236`).
  Öbür uç: 7 bölge etkinken hazine sınırsız birikiyor (harcama yolu yok). Ekonomi denetimine not.

**Kötüye kullanım ve yarış.**
- *Oy doldurma:* `bolge.ts:538-547` oyu `kimlik.hesap` anahtarıyla yazıyor. Küme (`kk` cihaz/IP izi) ve yerleşim kıdemi denetlenmiyor; göçle gelen biri hemen oy veriyor.
  NPC bloğu (`makam.ts:269-283`) en yüksek liyakatli adaya oyuncu oylarının 2/3'ü kadar ağırlık veriyor. Senaryoda 3 alt hesap, liyakatli rakibin tek oyuna yenildi (3'e 4). Formüle göre rakibin tek oyu varken alt hesap adayı ancak 7+ oyla kazanıyor. Rakip hiç oy vermezse 3 alt hesap yetiyor. Ayrıca ana hesap en yüksek liyakatliyse NPC bloğu da ona gidiyor.
- *Onay:* kasaba ağası koltuğu `kume:false` (`sabitler.ts`). Alt hesaplar farklı kasabalarda ağa olup aynı kümenin vali adayını onaylayabilir (`onaySay`). Valiyi yalnız onaylayan koltuklar seçer; karşı ağırlık yok.
- *Darbe ve ganimet:* başlatanın kümesi destek ya da savunma yazamıyor, aynı küme iki tarafta olamıyor, ganimet %25 tavanlı ve 6 ay pencereli, hesap tekil (`darbe.ts:26-56`, `ganimet.ts:114-158`). Varlık aklama yolu görülmedi. Bütün şehir beyleri gerekiyor (`sehirDestekOrani: 1`); az oyunculu dünyada darbe pratikte imkânsız, bu bilinçli ve kabul edilebilir.
- *Varlık izi (yoklama):* `bolge-do.ts:327-333` `sg`yi yalnız hesaba bakarak tazeliyor. Ölen karakterin koltuğu, vâris Divan ekranını açana kadar "etkin" görünüyor; vâris o koltukta yetki kullanamıyor. Makam iz kaydı (`hesap-kopru.ts:28-35`) yalnız `/v1/siyaset` okununca yazılıyor. Ay dönümünde seçilen oyuncu Divan'ı açmazsa 7 gün sonra vekile, 90 gün sonra boşalmaya düşüyor (yokluk kaybı bilinçli; burada sorun gerçek varlığın görülmemesi).

**Görünürlük.** Makam satırında yalnız NPC rozeti var: dönem sonu, açık seçim, aşama ve "aday ol" düğmesi yok. Moğol tutumu, haraç ve meşruiyet nedenleri sunucuda döküm olarak var (`bolgeGorunumu`), istemci bunların yalnız kademesini gösteriyor.

## 2. Göç

```mermaid
graph LR
  G[goc.tsx] -->|GET/POST /v1/goc, /v1/goc/emanet| H[HesapDO goc-hesap.ts kalici kuyruk]
  H -->|1 muhur + paket| E[Eski YerlesimDO goc.ts]
  H -->|2 sakin kaydi| N[Yeni YerlesimDO]
  H -->|3 kapat| E
  H -.ganimet/makam kapisi.-> B[BolgeDO]
  E --> K[kronik: goc etti] 
  N --> K2[kronik: geldi]
```

- Uçtan uca bağlı ve testli (`goc`, `goc-uclar`, `goc-emanet`, `goc-emanet-uclar`). Kapılar şunlar (`goc.ts:35,95-128`): ölü, yaş, soğuma, aile, mülk, makam, darbe, borç, sözleşme, açık iş, dolu, para. Üç adımlı paket akçe ve malı iki yerde var etmiyor; iptalde bütün paket geri yazılıyor.
- Etkinlik izi (`ek`), teveccüh ve nam karakterle taşınıyor. Aynı etkinliğe ikinci yerleşimde yeniden katılınamıyor. 12 aylık soğuma yerel kimliğe bağlı tavanları sıfırlama yolunu kapatıyor.
- **Açık 1:** aile kapısı (`goc.ts:118`, `!hd.es && !hd.dv`). Evli oyuncu hiç göç edemiyor; eşle birlikte göç yok. Uzun ömürlü karakteri bir yerleşime bağlıyor. Ekranda hata metni var, ama "ileride aile göçü" gibi bir yol gösterilmiyor. (SONRA)
- **Açık 2:** göçle gelen oyuncu yeni yerleşimde hemen oy verebiliyor (bkz. §1). Göç soğuması yeniden göçü engelliyor, oy kıdemini değil.
- "Göç Dalgası" etkinliği göçe değil NPC alım kotasına dokunuyor (`ETKINLIKLER.md` #16). Ad beklenti yaratıyor. (SONRA)

## 3. Kervan

```mermaid
graph LR
  KV[kervan.tsx] -->|/v1/kervan, /v1/kervan/haber| Y[Kaynak YerlesimDO kervan-uclar.ts]
  Y -->|varis ayi: kervan teslim islemId| T[Hedef YerlesimDO varisIsle]
  T -->|satilan/kalan/hasilat| Y
  Y -->|hasilat + donen mal| Kar[Tuccar envanteri]
```

- Testli (`kervan`, `kervan-akis`, `kervan-uclar`). İşlem kimliğiyle tekrar güvenli; satılan + kalan = yük doğrulanıyor (`kervan.ts:470-484`). Bekleme parayla kısalmıyor.
- **Rakipsizlik:** varış kotası ve kıtlık kotası tüccar (hesap) başına (`kervan.ts:430`, `:416`). İki tüccar aynı hedefte birbirinin talebini tüketmiyor; "rakip" hissi yok, ama az oyunculu dünyada tek tüccar da tıkanmıyor.
  Kıtlık primi hedefte o malı üreten **oyuncu** sayısı 0 iken uygulanıyor (`npc-taban.ts:55`). Seyrek dünyada hemen her hedefte prim kalıcı. `ONLINE_DURUM.md §4.7`deki "kıtlık satışla kapanır" cümlesi kodla uyuşmuyor: prim stoka değil oyuncu sayısına bağlı. Kıtlık kotası primli satışı ay başına sınırlıyor. Sayısal denge ekonomi denetiminin işi.
- **Çoklu hesap:** her alt hesap ayrı tüccar sayılıyor ve ayrı kota açıyor (ekonomi ve güvenlik kesişimi). Kalkışta `ayniKume` denetimi yok, çünkü alıcı NPC.
- Haydut, muhafız ve navlun ikinci dilimde; ekran rotayı 9,5–10,5 pt ile gösteriyor (`oynanabilirlik.md §5`).

## 4. Hanedan, devir, vasiyet, yaşlılık, evlilik

```mermaid
graph LR
  HD[hanedan.tsx / varis.tsx] -->|/v1/hanedan, /v1/vasiyet, /v1/devir/onizle, /v1/devir, /v1/evlilik| Y[YerlesimDO]
  Y --> D[donum.ts > hanedan-donum.ts]
  D -->|60+ yas gizli olum ayi| YA[yaslilik.ts]
  YA -->|son gunler -6 ay| DN[donus karti]
  YA -->|olum| TR[tereke 4 ay] -->|vâris secimi ya da varsayilan| DV[devir.ts: %10 vergi, vasiyet paylari, nam devri]
  DV --> KR[kronik] 
  DV -.makam.-> B[BolgeDO kimlikGor > bosalt]
```

- Ölüm yalnız yaşlılıkla geliyor (`yaslilik.ts`); devir yalnız ölümden sonra yapılıyor; önizleme "bu ay ölsen" planı. **Devir döngüsü yok:** bilerek öldürüp yeniden başlama yolu yok.
  Başlangıç yaşı 12 (`mantik.ts:22`). İlk ölüm en erken ~49 oyun yılı sonra, yani ~300 gerçek gün; kapalı testte devir hiç görülmeyecek. Devir yalnız testle doğrulanıyor (`devir`, `hanedan`, `hanedan-sim`).
- Miras parayı korunumlu bölüyor (Σ pay + vergi = tereke). Vâris ölünün aylık sayaçlarını devralıyor (E10/B10). Mülk vârise, makam boşalmaya gidiyor.
- **Aklama yolu (SONRA):** vasiyet alıcıları eş/akraba/vakıf (`vasiyet.ts:23-28`), oyuncu eş de dahil. Oyuncu–oyuncu görücü teklifinde küme denetimi yok (`teklif.ts:240-241` yalnız `is` türünde; `evlilik.ts:60-67` yalnız aynı kişi/akraba). Aynı cihazdaki alt hesapla evlenip %100 eş payıyla servet aktarılabilir. Yalnız yaşlılık ölümüyle ve %10 vergiyle işliyor, ~300 gün sürüyor; risk düşük, kapı ucuz.
  Düzeltme: görücü teklifinde `ayniKume` → `ayni_kume`; ya da küme içi eş payını armağan tavanına say.
- Görünürlük iyi: son günler uyarısı, vâris adayı sayısı, vasiyet notu (`hanedan.tsx:276-283`). Gizli ölüm ayı bilinçli (son 6 ay açıkça uyarılıyor).

## 5. Lonca ve zaviye

```mermaid
graph LR
  L[lonca.tsx] -->|GET /v1/lonca| Y[YerlesimDO lonca.ts tablo]
  T[topluluk.tsx] -->|/v1/zaviye kur/davet/katil/yatir/ver/oy| Y2[lonca-grup.ts]
  Y2 -->|ahiBaslari kancasi| B[siyaset ahi basi - istemcide yok]
```

- Lonca tablosu yalnız sayım yapıyor (0 boş, 1 az, 2+ dolu; `lonca.ts`); NPC'ler ayrı sütunda.
- **Zaviye 5 üye ister** (`lonca-grup.ts:28,88`). 5'in altında kasa, arma, ver ve oy kapalı. Kuruluş bedeli 20 akçe; süresiz "kuruluyor" kalabiliyor. Üyelik aynı yerleşimle sınırlı. 5–50 oyunculu dünyada pek az yerleşime 5 oyuncu düşer.
- **Kötüye kullanım:** 5 alt hesapla zaviye açılabilir, ama `ver` küme içine kapalı (`:228`), yatırma aylık 200 ile sınırlı, dağılınca yatırana oranlı dönüyor (E2/B6). Aklama yolu görülmedi.
- Görünürlük: "Kuruluyor · 5 üye bekleniyor" metni var (`online10.ts:281`), ama davet edilecek kimse yoksa ne yapılacağı söylenmiyor.
- **Öneri (ÖNEMLİ):** `ZAVIYE_EN_AZ` 3 olsun, ya da beylik içinden üye kabul edilsin, ya da 5'e kadar ödülsüz, kasasız NPC "mürit" dolgusu gelsin. Ayrıca 30 gün sonra dolmayan zaviyenin kuruluş bedeli iade edilip dağılsın.

## 6. Canlı etkinlikler

```mermaid
graph LR
  P[Yonetim paneli] -->|baslat/durdur| YO[YonetimDO etk:aktif]
  Y[YerlesimDO her istek] -->|parametrelerCalisma| YO
  Y -->|ETK birlesik etki + dert senkron| Y
  Ist[yasam.tsx etkinlik bandi] -->|/v1/yerlesim etkinlikler, POST /v1/etkinlik| Y
```

- Testli (`etkinlik.test.ts`). Karakter başına tek katılım (`kar.ek`, göçte ve devirde taşınıyor), 1 takat, aylık nam tavanı, en çok 2 düşük değerli mal, akçe yok. Kapsam ve çakışma kuralları doğru.
- Ortak dertli etkinlikte eşik oyuncu sayısıyla ölçekleniyor (`ortak-dert.ts:74-76`, 40 + 15×kişi). NPC + hazine katkısı en çok %50; tek oyunculu yerleşimde de başarılabilir.
- Çoklu hesap: her alt hesap katılıp 2 mal alıyor. Mallar düşük değerli; ekonomi denetimine not.
- Yalnız yöneticinin başlattığı etkinlik var; otomatik takvim yok. Az oyunculu dünyada canlılık Berkay'ın panel kullanımına bağlı. Öneri (SONRA): boş beyliklere haftalık otomatik "Panayır/Göç Dalgası" çizelgesi.

## 7. Kronik, haber, söylenti

- Kronik kalıcı ve sayfalı (`kronik.ts`, 64 satır/sayfa). Ölüm, devir, evlilik, doğum, göç, eşya ve ozan kalemi satırları var. Serbest metin yok (UGC riski yok). `kronikNami` aynı kümeye nam vermiyor (`:91`).
- Söylenti tanık ve NPC ağıyla yayılıp sönüyor, kendi söylentisini bir kez yalanlama hakkı var. `hanIhbar` (−3) han düzeyinde `ayniKume` ile korunuyor (`han-olay.ts:180,330`). Testli (`kronik`, `soylenti`).
- Az oyunculu dünyada kronik çoğunlukla NPC doğum/ölümü ve göç satırlarından oluşacak. Kalem ozan meslek düğümü istiyor, yılda 3 satır. Sorun yok.

## 8. Debdebe

- Mağaza (`/v1/debdebe/satin-al`) istemcide kapalı (Play Billing bekliyor; `denetim-online.md`). Var olanlar şunlar: deneme, kuşanma, armağan (günlük tavan), sezon defteri (günlük 150 puan tavanı, kozmetik ödül, düz tarih) ve levha görünürlüğü.
- **Seçim ve Debdebe:** siyasi kimlik teveccühü `teveccuhEkonomiKademesi` ile okuyor (`motor.ts:1656-1657`); parayla alınan teveccüh liyakate ve ahi şartına sayılmıyor. `ONLINE_DURUM.md §5`teki "Seçim liyakati hâlâ görünen kademeyi okur" cümlesi **eski**, düzeltilmeli.
- Süre satışı: Berkay 17 Aralık'ta bilinçli dedi. Kodda `POST /v1/beceri/hizlandir {kaynak:debdebe}` `hizlandirma_kapali` dönüyor (`index.ts:18`); katalogda kısaltma ürünü yok (E5). Karar ve kod ayrışık. Açılacaksa katalog, istemci ve makbuz türü (`hesap.ts:202` "kisaltma") birlikte açılmalı. Berkay'ın listesine "açılsın mı, ne zaman" maddesi olarak girmeli.
- Cömertler Levhası (`debdebe/levha.ts`, baskısız tasarım) sunucuda var, ama `GET /v1/debdebe/levha` istemcide hiç çağrılmıyor. Oyuncu "levhada görün" düğmesine basıyor (`debdebe.tsx:89`), levhayı göremiyor. (SONRA)

---

## Bulgular

### ENGEL
1. **Mağaza metni olmayan siyaseti vaat ediyor** (`mobile/store/listing/tr.md:31` + öbür 5 dil; `mobile/app/online/siyaset.tsx:122-212`). En az biri yapılmalı:
   (a) Asgari siyaset arayüzü: makam satırında aşama, bitiş ayı ve "Aday ol / Çekil" düğmesi (`islem:"aday"/"adayCekil"`); oy aşamasında aday listesi ve "Oy ver" (`"oy"`); onay aşamasında ileri gelen için Evet/Hayır (`"onay"`); makam sahibine yetki paneli (`"yetki"` + `vergiOrani`, `bayindirlik`, `ortakDert`, `esnafNizami`, `pazarVergisi`, `vekil`, `cekil`). Darbe hazırlığı, itiraz ve özerklik SONRA'ya kalabilir.
   (b) Ya da 6 dilde metin "bölgenin ve sultanlığın gidişatını izle; makamlar yakında" diye değiştirilmeli.
   Sunucu (a) için hazır; `siyaset-veri.ts` `yaz()` tekrar güvenli. Yalnız ekran ve 6 dil metni gerekiyor.

### ÖNEMLİ
2. **Uyuyan beylikler Sultanlığı çökertiyor** (`bolge-do.ts:69-79`, `sultanlik.ts:81-87`, `mogol.ts` `hedefTutum`). Düzeltme seçenekleri:
   (a) SultanlikDO alarmı (ay dönümü + `SULTANLIK_GECIKME_MS`) önce raporu olmayan her beyliğe `bolgeCagir({islem:"gorunum", bolge})` atar; `#ac(id)` kurar, `#yetistir` NPC raporu ve haracı gönderir.
   (b) Ya da `sultanlikAyi` hiç rapor vermemiş bölgeyi "NPC vali, tam haraç" sayar.
   (a) tercih edilmeli: tek kaynak, bölge kayıtları da oluşur. Test: 1 ve 3 etkin beylikle 36 ayda Moğol memnun, göstergeler ≥ zayıf eşik.
3. **Oyda küme ve kıdem** (`bolge.ts:538-547`). Oy anahtarı küme temsilcisi olsun: aynı `kumeAnahtarlari` kesişimine sahip ikinci oy öncekinin yerine geçsin. Oy hakkı için yerleşimde en az 2 oyun ayı (göç `gg` ya da kayıt ayı) aransın; hata `oy_hakki_yok` + neden. Kasaba ağası onayına da küme tekilliği gelsin (`onaySay` içinde aynı kümeden ikinci koltuk sayılmasın). Önce test: 3 alt hesap + `kk` ortak → tek oy.
4. **Zaviye eşiği** (`lonca-grup.ts:28`). `ZAVIYE_EN_AZ` 3; ya da beylik içi üyelik ya da kasasız NPC mürit dolgusu (§5). Bekleyen zaviyeye 30 gün sonra iade ile dağılma.
5. **Yerleşim önerisi** (`mobile/app/online/yerlesim.tsx:53-64`). Oyuncu sayısına göre sıralama ve "burada N kişi" rozeti; ilk sezonda açık yerleşimleri daraltma seçeneği.
6. **Makam varlık izi** (`hesap-kopru.ts:28-35,70-82`, `bolge-do.ts:327-333`). Seçim/atama ayında makam izi BolgeDO'dan HesapDO'ya yazılsın (ya da yoklama her zaman bölge kimliğiyle gitsin). Yoklama `kisi` de taşısın; ölü karakterin koltuğu vâris yoklamasıyla tazelenmesin, `bosalt(...,"olum")` çalışsın.
7. **Belge sapmaları:** `ONLINE_DURUM.md §5` (Debdebe liyakat), `§4.7` (kıtlık kapanışı), `§4.5` (aile kapısı belgede yok).

### SONRA
8. Görücü teklifine `ayniKume` (`teklif.ts:240`) ve küme içi vasiyet payının armağan tavanına sayılması.
9. Aile göçü (eşle birlikte) ya da en azından ekranda "evliyken göç edilemez" açıklaması.
10. Cömertler Levhası ekranı (`GET /v1/debdebe/levha`).
11. "Göç Dalgası" adı/etkisi uyumu; boş beyliklere otomatik hafif etkinlik takvimi.
12. Seçim kayıtlarında "geçici atama: yeter oy 3, katılan 1" açıklaması; Moğol/meşruiyet nedenlerinin istemcide döküm olarak gösterilmesi.
13. Sultan hazinesi 7 etkin bölgede sınırsız birikiyor (36 ayda 5332): ekonomi denetimine harcama yolu notu.
14. Debdebe süre satışı: karar–kod uyumu Berkay'ın listesine (kaldırma değil; açılış zamanı ve ürün tanımı).

## Test önerileri
- `siyaset.test.ts`: seçim usulü makamda "oy" yolu: yeter oy düşüşü, NPC ağırlığı, beraberlikte liyakat, küme tekilliği (madde 3 ile birlikte).
- `sultanlik`: seyrek bölge senaryosu (madde 2).
- `istemci-uyum.test.ts`: siyaset ekranı açılınca `aday/oy/onay/yetki` gövdeleri.
- `teklif`: görücüde `ayni_kume` (madde 8).

Koşulan testler: `siyaset`, `siyaset-uclar`, `darbe-*` (3), `diplomasi-red`, `goc*` (4), `kervan*` (3), `hanedan`, `hanedan-sim`, `devir`, `lonca`, `etkinlik`, `debdebe`, `han-debdebe`, `kronik`, `soylenti`, `dunya-veri`: 137/137 geçti. Cihazda görülmedi.
