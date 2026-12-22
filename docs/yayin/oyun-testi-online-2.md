# Bağımsız oyun testi 2: çevrimiçi mod (22 Aralık 2026)

Testi kodu yazan ajan yapmadı, kod değiştirilmedi. Oynanan sürüm `df67b179`. Rapor yazılırken dal `f779dae0`e ilerledi; Y1 ve Y2 bu sürümde
yeniden oynandı ve sürüyor. Canlı ya da deneme sunucusuna istek atılmadı.

**Yöntem.** Gerçek `/v1/...` uçları, oyunun kendi istemci modülleriyle, yerelde sahte Durable Object ve ileri alınan saatle çağrıldı (12 gerçek
saat = 1 oyun ayı). 2–6 oyunculu kasabalarda 24–60 ay, siyaset hattında 40 ay oynandı. Yaş, başlangıç akçesi, bazı mallar ve hizmet düğümleri
hızlandırmak için elle verildi. **[oyun]** oynandı, **[kod]** yalnız koddan okundu. Ekranlar telefonda açılmadı.

## Kısa hüküm

Önceki iki engel ve dokuz önemli bulgunun hepsi kapanmış ya da büyük ölçüde kapanmış. Yeni engel yok. Dört yeni önemli sorun var: aylık akçe
aktarma sınırı pazarda aynı malı dolaştırarak tümüyle aşılıyor, oyuncular birbiriyle evlenemiyor, dükkân rafı çeşit koydukça daha az kazandırıyor,
çalışan sözleşmesi iki tarafa da haber verilmeden bozuluyor.

| Önem | Önceki | Kapanan | Yeni |
|---|---|---|---|
| ENGEL | 2 | 2 | 0 |
| ÖNEMLİ | 9 | 9 (Ö9 büyük ölçüde) | 4 |
| KÜÇÜK | 11 | 11 (K1, K6, K10 koddan) | 11 |

## 1) Önceki bulgular

| No | Durum | Kanıt |
|---|---|---|
| E1 pazar düğmeleri ham anahtar | Kapandı | 9 `onl.pz.*` anahtarı 6 dilde var |
| E2 zaviyeye davet edilemiyor | Kapandı | Davet → katılma → üyelik oynandı; profilde de düğme var (`oyuncu/[id].tsx:379`) |
| Ö1 olay metinleri boş | Kapandı | Bütün senaryolarda 6 dilde boş ya da ham metin 0; `istemci-metin` testi geçiyor |
| Ö2 Hal metinleri | Kapandı | Anahtarlar 6 dilde var |
| Ö3 üretim sonucunda ham ad | Kapandı | `tarif-ui.tsx` `tarifAdi` mal adına düşüyor |
| Ö4 darbe hazırlığı sızıyor | Kapandı | Yabancıya `darbe:null`; kasa farkı da gizli (halk 650 görüyor, gerçek 610) |
| Ö5 devlet başkanının işi yok | Kapandı | Vali vergisi `devlet_vergisi` ile reddediliyor; başkanın koyduğu 2 oranı gerçekten uygulandı; yemin çalışıyor |
| Ö6 aynı kişi hep makamda | Kapandı | İki dönemden sonra rakip varken bir dönem bekliyor. Rakipsizken sınırsız (belgeli karar) |
| Ö7 divan temsilcisi boş makam | Kapandı | Ayda bir "dilek" işi var, üst makama aday olabiliyor, boşalacak makam önceden yazıyor |
| Ö8 mal katkısı yok | Kapandı | Tek oyuncu yalnız tahılla 5 dertten 5'ini savuşturdu, yalnız el emeğiyle 0. Şenlik katkısı denenmedi |
| Ö9 üretici kazanamıyor | Büyük ölçüde | Tek demirci ~26 akçe/ay; 60 ayda demirci 833, ozan 773, aşçı 1292. "Alet" 32 malzeme → 36 satış, hâlâ kârsıza yakın |
| K1 onarım işi | Kapandı [kod] | Alet yokken kapalı ve nedenli (`temel-is.ts:205, 221`) |
| K2, K3, K4, K9 | Kapandı | Davet bezdirmesi, tanınmayan kodlar, ham kimlikler ve ortaklık reddi düzeldi |
| K5 çift harcama | Kapandı | Yanıt yolda koparıldı, düğmeye yeni numarayla yine basıldı: çeşme, sofra, ilan, pazar alımı, ısmarlama, armağan, dükkân bir kez işledi |
| K6 oturum | Kapandı | 80 gün her gün oynayan 5 kez yenilendi, hiç düşmedi |
| K7 darbe sonucu | Kapandı | Dört sonuç da kazananı ve güçleri yazıyor |
| K8 ölen dost | Kapandı | Adı kalıyor, "öldü" işaretli, silinebiliyor |
| K10 adsız işletme uyarısı | Kapandı [kod] | `isletmeEtiketi` tür, numara ve yer ekliyor |
| K11 düello şartı | Kapandı | Yedi gün şartı meydan okurken söyleniyor |

## 2) Yeni bulgular

### ENGEL
Bulunmadı.

### ÖNEMLİ

**Y1. Pazarda aynı malı dolaştırarak sınırsız akçe aktarılıyor.** [oyun]
- Tekrar: farklı cihaz ve IP'den iki hesap, tek zincir. B 105'e satar, A alır; A aynı zinciri 18'e satar, B geri alır.
- Sonuç: tek ayda 40 turda A 5000 → 1448, B 5000 → 8352, zincir yine B'de. 40 benim koyduğum tur sayısıydı. Armağan yoluyla sınır ayda 60.
- Mal elde kalarak da oluyor: adil fiyatın üç katına satışla ayda 1284 akçe geçti. Yan hesapların kazancı tek hesapta toplanabilir.
- Neden: 0,5–3 kat bandın içindeki fark hiç sayılmıyor (`online-server/src/yerlesim/pazar-tahta.ts:179–180, 239`). Aynı cihaz/IP/hane kümesinde bant kilitli.
- Öneri: aynı iki kişi arasında ayda ilk birkaç işlemden sonra adil fiyattan her sapmayı armağan tavanına yaz. Aynı ay alıcısına geri satılan malda bandı kapat.

**Y2. Oyuncular birbiriyle evlenemiyor.** [oyun]
- Tekrar: iki yetişkin oyuncu, `gorucu` teklifi, kabul. Altı ay sonra `hanedan.es` hâlâ `null`; `/v1/evlilik` oyuncu hedefi `hedef_uygun_degil` ile reddediyor.
- Hanedan ekranı "Oyuncularla evlilik görücü teklifiyle olur" diyor (`mobile/lib/i18n-sayfa/online6.ts:231`). Teklif metni "evlilik yüz yüze rızayla olur" diyor, böyle bir eylem yok.
- Neden: kabul yalnız `t.sn = "kayit"` yazıyor (`yerlesim/teklif.ts:457`); `evlilikKaydet` yalnız NPC yolundan çağrılıyor (`evlilik.ts:117`).
- Öneri: kabulde iki tarafın kapısını yeniden denetle, düğün bedelini al, `evlilikKaydet` çağır.

**Y3. Dükkâna çeşit koymak kazancı düşürüyor, bazı mallar NPC'ye hiç satılmıyor.** [oyun]
- Tekrar: demirci dükkânı, 18 ay. Yalnız nal ayda 24 akçe; nal, bıçak ve alet birlikte ayda 8 akçe. 3 akçe bakımla 120 akçelik dükkân ~24 ayda dönüyor.
- Kasabada 55 malın 16'sı taban fiyatına bile NPC'ye satılmıyor (kılıç, kağnı, giysi, çadır, pastırma…); köyde 25, şehirde 6.
- Neden: mesleğin hane bütçesi raftaki mal sayısına eşit bölünüyor, artan yanıyor (`mulk/hane-butcesi.ts:172`).
- Öneri: bütçeyi yalnız fiyatını karşılayabildiği mallara böl, artanı öteki mallara ya da sonraki aya aktar. Satılmayacak malı rafa koyarken söyle.

**Y4. Çalışan sözleşmesi sessizce bozuluyor.** [oyun]
- Tekrar: emanet 0 iken çalışan teklifi gönder, karşı taraf kabul etsin, bir satış ayı geçsin.
- Sonuç: sözleşme `sozlesmeBozuldu` oluyor, işverenin sicili ve itibarı düşüyor. Ne işverene ne çalışana olay gidiyor; iz yalnız işletme defterinde.
- Teklifin kendisi de olay ya da gelen kutusu kaydı üretmiyor; aday onu ancak işler ve mülk ekranını açarsa görüyor (`isim.tsx:96`, `mulk.tsx:40`).
- Neden: `mulk/isletme.ts:868–896` yalnız deftere yazıyor.
- Öneri: teklif için en az bir aylık maaşı emanette iste; teklifte, ödenmeyen maaşta ve fesihte iki tarafa olay gönder.

### KÜÇÜK

1. **Ölüm dönüş ekranında yok.** [oyun] 58 yaşında bırakılan karakter öldü; oyuncu "Yeniden hoş geldin" ile başka biri olarak açıyor, kartta yalnız NPC iş ve borç
   teklifleri var. Ölüm satırı defterde duruyor. Neden: `yerlesim/donus.ts:24` kişinin kendi olaylarını eliyor. Öneri: ölüm ve devri en üste koy.
2. **Yeni gelene yanlış yönlendirme.** 13 yaş altında "Takatin dolu; yapacak işin var" kartı çıkıyor, açılan ekranda bütün işler kapalı (`simdi-rehber.tsx:66`, `isler.tsx:94, 245`). [kod]
3. **Etkisiz hizmet para alıyor.** Canı dolu alıcı "yara bakımı"na 18 ve 12 akçe ödedi, etki boş döndü (`hizmet-pazari.ts:415–440`). Öneri: satın almadan önce uyar ya da reddet. [oyun]
4. **Han sohbetinde telefon ve bağlantı süzülmüyor.** "0532 123 45 67 www.site.com" aynen geçti; küfür yarım süzülüyor (`han/filtre.ts`). [oyun]
5. **Yanlış kişiye ret.** Usta o malı yapamıyorsa ısmarlayana "Önce bu mesleği ana ya da yan sanat olarak seçmelisin" deniyor (`ismarlama.ts:105`). [oyun]
6. **Yanlış bağlamda ret.** `yetki_yok` zaviye ekranında "Bunu yalnız masa başı yapabilir." oluyor (`topluluk.tsx:50`, `online6.ts:266`). [oyun]
7. **Muhafız teklifi** alıcı uygun değilken gönderilebiliyor; alıcı kabulde `dugum_kapali` alıyor, akçe süre dolana dek emanette. [oyun]
8. **Valilik kasası birikiyor.** Devletten sonra 3004 akçeye çıktı, ayda en çok 60 harcanabiliyor. [oyun]
9. **Darbesi düşen vali** iki ay sonra aynı makama döndü. Bu deneme alarm sırası düzeltilmeden önceki düzenekle yapıldı, yeniden bakılmalı. [oyun]
10. **Metin:** "80'ye karşı 40" (doğrusu 80'e); "0 yaşında hayata gözlerini yumdu". [oyun]
11. **24. aydan sonra tekdüze.** Sohbet edilmezse gönül 100. aya doğru 5'e iniyor. [oyun]

## 3) İstismar denemeleri

| Deneme | Sonuç |
|---|---|
| Armağanla aktarma | Ayda 60'ta duruyor |
| Pazar fiyatı şişirme, mal dolaştırma | **Tutmuyor (Y1)** |
| Ismarlamayla şişirme | Tek işlemden sonra `pompa_siniri` |
| Raf fiyatı şişirme, kendi dükkânından alma | `fiyat_bant_disi`, `kendine` |
| Kendine ısmarlama, kendi ilanını alma | `kendine` |
| Borcu batırma | Vade gelince kendiliğinden tahsil |
| Dükkân kasasını boşaltma | Yabancı çekemiyor; yönetici günde 20 |
| Zaviye kasasını boşaltma | Başkan kendine veremiyor (`kendi_hedef`), yeni üyeye veremiyor (`kidem_yetersiz`) |
| Aynı anda iki istek | Son nallara iki alıcıdan biri aldı; aynı numarayla üç alım bir kez işledi |

Kaybolan ya da yoktan türeyen akçe görülmedi. İki hesaplı oy denemesi, hizmet çeşidi çevirme, mektup teslimi, hamilik ve NPC ile düğün
(89 adayda uygun ve görüşü yeten çıkmadı) sonuna kadar denenmedi.

## 4) Puanlar

| Alan | Puan | Oyuncu neden bırakır |
|---|---|---|
| İlk oturum | 5 | İlk işe 6, ilk mülk ve makama 24 gerçek gün var · Rehber kapalı işe gönderiyor · İlk 8 ayda akçe 5'ten 8'e çıkıyor |
| Ekonomi | 6 | Dükkân temel işten az getiriyor · Çeşit cezalı · İki hesaplı oyuncu öne geçiyor |
| Sosyal | 6 | Oyuncuyla evlenilemiyor · İş teklifi ve fesih duyulmuyor · Kimse yokken hanın çoğu boş |
| Siyaset | 7 | Az nüfusta rakip yok · Kasada harcanacak yer yok · Uzun beklemede yapılacak iş az |

Kimse yokken oyun yürüyor: tek demirci 40 ayı sorunsuz tamamladı ve ortak derdi tek başına savuşturabiliyor, ama 24. aydan sonra yeni hedef azalıyor.

## 5) Önce ne yapılmalı

1. Y1: tek dosyalık kural, ekonominin tamamını etkiliyor.
2. Y2: ekranda söz verilen ve hiç gerçekleşmeyen eylem.
3. Y4 ve küçük 1: iki olay satırı ve dönüş kartı sırası.
4. Y3: denge değişikliği, sonra yeniden ölçülmeli.
