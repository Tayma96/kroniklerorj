# Bağımsız oyun testi: çevrimiçi mod (22 Aralık 2026)

Testi kodu yazan ajan yapmadı. Oynanan sürüm `22a5264a`. Rapor yazılırken dal `6c9adf04`e ilerledi: çevrimiçi tarafta yalnız birkaç arayüz satırı değişmişti, eksik metin anahtarları bu sürümde yeniden arandı ve hâlâ yok. Kod değiştirilmedi, canlı ya da deneme sunucusuna istek atılmadı.

**Yöntem.** Gerçek uç noktalar (`/v1/...`) yerelde, sahte Durable Object ve ileri alınan saatle çağrıldı. Olay metinleri istemcinin kendi `ozetYaz` ve `kayitMetni` işlevleriyle 6 dilde basıldı. Ekranlar telefonda açılmadı; düğme ve ekran bulguları koddan okundu ve **[kod]** ile işaretlendi. **[oyun]** çalıştırılıp görülen bulgudur. Bazı senaryolarda yaş, nam ve akçe elle yükseltildi; 60 aylık oyunlarda yükseltilmedi.

## Kısa hüküm

Sunucu sağlam: 60 aylık oyunlarda çökme ya da kilitlenme olmadı, denenen ağ kopmalarında çift harcama ve kayıp çıkmadı. Sorun istemcide. Pazar tahtasının Al/Sat düğmeleri ham anahtar gösteriyor, zaviyeye kimse davet edilemiyor ve yeni sistemlerin olaylarının çoğu "Yerleşimde bir şey oldu." diye görünüyor. Bunlar kapanmadan bu modu yayına vermeyi önermem.

| Önem | Sayı |
|---|---|
| ENGEL | 2 |
| ÖNEMLİ | 9 |
| KÜÇÜK | 11 |

## İlk 60 ay

| Rol | 1 kişilik dünya (60. ay akçe) | 5 kişilik dünya |
|---|---|---|
| Ozan | 1262 (+120'lik dükkân) | 1258 |
| Siyaset (divan mesleği) | 1262 | 1226 |
| Hancı | 743 (+250'lik han) | 725 |
| Demirci | 570 (+150'lik atölye) | 12 (atölyeli) ve 141 (atölyesiz) |

- Kademe 1'e 17–21., kademe 2'ye 25–31. ayda geçiliyor.
- **Sıkıldığım yer:** 18. aydan sonra her ay aynı. Ozan 4 kez aynı işi yapıyor, parası birikiyor, yeni karar çıkmıyor.
- **Ne yapacağımı bilemediğim yer:** 16 yaşında açılan Divan temsilciliği (Ö7) ve pazar tahtası (E1).
- Demirciyi basit bir bot oynadı, usta bir oyuncu daha iyi kazanır. Aradaki fark yine de büyük (Ö9).

## ENGEL

### E1. Pazar tahtasında düğme ve başlıklar ham anahtar [kod + anahtar taraması]
- **Adım:** Pazar tahtasını aç, bir ilana bak, al ya da sat.
- **Beklenen:** "Al", "Sat", "satıyor".
- **Gerçekleşen:** 6 dilde `onl.pz.al`, `onl.pz.sat`, `alBaslik`, `satBaslik`, `satiyor`, `aliyor`, `dokumGizle`, `emanetNotSat`, `emanetNotAl` tanımsız; `t()` anahtarın kendisini yazar.
- **Kaynak:** `mobile/app/online/pazar.tsx:43, 67, 70, 146, 157, 182`.
- **Öneri:** 9 anahtarı 6 dilde ekle. `i18n-icon-check` bunları kaçırıyor ("0 sorun" dedi); üçlü ifadedeki ve `"onl." + değişken` biçimindeki anahtarları da tarasın.

### E2. Zaviyeye kimse davet edilemiyor [kod; sunucu tarafı oyun]
- **Adım:** Zaviye kur, birini davet et.
- **Beklenen:** Kişiyi listeden seçmek ya da 8 haneli oyuncu numarasını yazmak.
- **Gerçekleşen:** Alan yalnız `o123` biçimli iç kimliği kabul ediyor. Bu kimliği gösteren bir ekran bulamadım. Üç üyeden azken kasa kilitli olduğu için kurucu ödediği bedelle yalnız kalıyor. Aynı alan üye çıkarmada, kasadan vermede ve hamilikte de var.
- **Kaynak:** `mobile/app/online/topluluk.tsx:200, 250, 254–258`.
- **Öneri:** Dost ve sakin listesinden seçtir; oyuncu profiline "Zaviyeye davet et" düğmesi koy.

## ÖNEMLİ

### Ö1. 25'ten çok olay "Yerleşimde bir şey oldu." diye görünüyor [oyun, 6 dil]
- **Adım:** Zaviye kur, ilan aç, ısmarlama ver ya da beceri öğren; olay akışına bak.
- **Gerçekleşen:** Genel cümle basılıyor. Oyunda 18 anahtar görüldü: `olay.zaviye.*` (8), `olay.pazar.{ilan.sat, ilan.al, islem.sat, dustu}`, `olay.ismarlama.{geldi, kabul, gecikti}`, `olay.beceri.tamam`, `olay.gundem.{yeni, cozuldu}`. Taramada ayrıca `olay.hami.*`, `olay.levha`, `olay.mudavim.rozet`, `olay.debdebe.armagan`, `olay.beceri.yeniden`, `olay.zaviye.ahiBasi` metinsiz çıktı.
- **Etki:** Davet ve ısmarlama gibi yanıt bekleyen işler fark edilmiyor.
- **Kaynak:** `lonca-grup.ts:160–343`, `pazar-tahta.ts:328, 452, 506`, `ismarlama.ts:119–243`, `hami.ts:136–220`, `gundem.ts:105`, `motor.ts:1215`; geri düşüş `mobile/lib/online/metin.ts:164`.
- **Öneri:** Metinleri ekle; sunucudaki her `olay.*` anahtarını istemci sözlüğüyle karşılaştıran bir test yaz.

### Ö2. "Neden böyle hissediyorum" satırı ham anahtar [oyun + kod]
- **Adım:** Yeni oyuncuyla hâl kartını aç.
- **Gerçekleşen:** `hal.neden.yalnizlik` yazıyor; `husumet`, `ortakDert`, `senlik` de tanımsız. Tek başına oynayan her yeni oyuncu yalnızlık nedenini alıyor (gönül 43–47'de kalıyor).
- **Kaynak:** `mobile/lib/online/hal-ui.tsx:80, 84`, `donus.tsx:152`.
- **Öneri:** 4 anahtarı ekle.

### Ö3. Üretim sonucu başlığı çoğu tarifte ham anahtar [kod + tarama]
- **Gerçekleşen:** 59 tarifin 38'inde `onl.tarif.<id>` yok. Liste mal adına düşüyor (`:37`), sonuç kartı düşmüyor.
- **Kaynak:** `mobile/lib/online/tarif-ui.tsx:112`.
- **Öneri:** Sonuç kartında da listedeki ad çözümünü kullan.

### Ö4. "Gizli" darbe hazırlığı herkese görünüyor [oyun]
- **Adım:** Bir oyuncu darbe hazırlasın, makamsız başka biri bölge kayıtlarını okusun.
- **Beklenen:** Hazırlığı yalnız içindekiler bilir.
- **Gerçekleşen:** `darbe` alanı yabancıya boş dönüyor ama açık kayıtta "Darbe için gizli hazırlık başladı." satırı kişinin adıyla duruyor. Destek, ikmal ve sadakat satırları da öyle.
- **Kaynak:** `siyaset/bolge.ts:631, 640`.
- **Öneri:** Bu kayıtları ilana ya da baskına kadar yalnız taraflara göster.

### Ö5. Darbe başarılı olunca vali vergisi etkisiz, devlet yönetiminin ekranı yok [oyun + kod]
- **Adım:** Darbeyi kazan, vergiyi 4'ten 3'e indir, bir ay bekle.
- **Gerçekleşen:** İstek 200 dönüyor, gerçek oran 4 kalıyor; `d.devlet.vergiOrani` valininkini eziyor. Sunucudaki devlet eylemlerinin (vergi, ad, Moğol, Sultanla barış, divan üyesi ekleme/çıkarma, tanınma, yemin) düğmesi yok; ekranda yalnız ittifak var.
- **Kaynak:** `siyaset/bolge.ts:168, 181, 417, 709`, `devlet.ts:32–134`.
- **Öneri:** Devlet varken vali vergisini kapat, devlet başkanına bu eylemlerin panelini ver.

### Ö6. Dönem sınırı işlemiyor, tek kişi iki makamı elde tutuyor [oyun]
- **Adım:** Bir kişilik dünyada kasaba ağası ve vali ol, 60 ay sürdür.
- **Gerçekleşen:** İki dönemden sonra makam NPC'ye geçiyor. Aynı kişi hemen aday olup 2 ayda dönüyor ve sayaç 1'den başlıyor. Ağalık 2, valilik 4 ayda alınıyor, ikisi birlikte tutulabiliyor. Beş kişilik dünyada rakip çıkınca ağalık el değiştirdi, yani kilit mutlak değil.
- **Kaynak:** `siyaset/sabitler.ts:128`, `makam.ts:139`.
- **Öneri:** Kişi başına "son bıraktığı ay" tut ve rakip varken bir tam dönem beklet. Az nüfusta serbest bırakılacaksa ekranda söyle.

### Ö7. Divan temsilciliği yeni oyuncuya tuzak [oyun]
- **Adım:** 16 yaşında açık görünen ilk makamı al, sonra şehir beyliğine aday ol.
- **Gerçekleşen:** Makamın vekil atama ve çekilme dışında yetkisi yok. Üstelik şehir beyliği adaylığı `kume_cakisma` ile reddediliyor; çözüm istifa.
- **Kaynak:** `siyaset/sabitler.ts` (`divanTemsilcisi`).
- **Öneri:** Aday olmadan önce "şunlara engel olur" yaz, makama en az bir gerçek iş ver.

### Ö8. Ortak dert tek başına çözülemiyor, çözecek katkının düğmesi yok [oyun + kod]
- **Adım:** Bir kişilik dünyada her ay el emeği hakkının tamamını kullan.
- **Gerçekleşen:** 48 ayda 6 dertten 6'sı başarısız; dördü 38/40 ile kıl payı. Sunucu erzak, malzeme ve alet katkısını kabul ediyor (10 tahıl 20 puan); bununla aynı oyuncu ilk iki derdi çözdü. Ekran bu üç katkıyı listeden siliyor. Şenlikte de yalnız 1 akçelik hayır düğmesi var, yemek ve süsleme yok. Beş kişiyle 6 dertten 5'i çözüldü.
- **Kaynak:** `mobile/app/online/topluluk.tsx:26, 81, 170`.
- **Öneri:** Mal ve adet seçtiren katkı satırı ekle.

### Ö9. Hizmet mesleği üretimi eziyor [oyun; denge]
- **Gerçekleşen:** Ozan, divan ve hancı ilk aydan sonra malzemesiz ve risksiz ayda 29–33 akçe alıyor. Demirci malzeme ve atölye parası öderken yarısından azında kalıyor.
- **Kaynak:** `temel-is.ts:84` (ayda 4 kapı müşterisi).
- **Öneri:** Aynı hizmeti art arda yapınca müşteriyi azalt ya da çeşit iste; üretime ilk 12 ayda başlangıç siparişi ver. Bu, 18. aydan sonraki tekdüzeliği de kırar.

## KÜÇÜK

1. Demircinin "onarım" işi açık görünüyor, yıpranmış alet yokken hep `arac_yok` veriyor (`temel-is.ts:142`). [oyun]
2. Aynı kişiye üst üste zaviye daveti her seferinde yeni bildirim üretiyor; bezdirme aracı olabilir (`lonca-grup.ts`, davet). [oyun]
3. `yetki_yok`, `kendi_hedef`, `tutar_gecersiz`, `talep_yok` kodlarını `istemci.ts` tanımıyor; topluluk ekranı "uygulamayı güncelle" diyor. [betik]
4. Zaviye defterinde ham `o1`, dert ve şenlikte "149. aya dek" gibi mutlak ay sayısı, üye listesinde ham meslek kimliği var (`topluluk.tsx:242`). "Kur" düğmesi 16 yaş altında ve akçe yokken de açık. [kod]
5. Yanıt bütün otomatik denemelerde kaybolur ve oyuncu yeniden basarsa hayrat, zaviye yatırma ve pazar işlemi yeni `istekNo` üretiyor, ikinci işlem geçiyor. İki ayrı `istekNo` ile imaret iki kademe alındı (`topluluk.tsx:75, 110`, `pazar.tsx:107`). Öneri: mülk ediniminde olduğu gibi başarıya kadar aynı numarayı sakla. [sunucu oyun, düğme kod]
6. Oturum 30 günde düşüyor, her gün oynayan da yenilenmiyor (`oturum.ts:8`). [oyun]
7. "Darbe süreci sonuçlandı." satırı kimin kazandığını söylemiyor (`kayit.darbeSonuc`). [oyun]
8. Ölen dost listede "?" adıyla kalıyor ve silinemiyor (`kisi_yok`). [oyun]
9. Ortaklık yalnız tedarik zincirindeki mesleklerle kurulabiliyor (demirci–ozan olmuyor). Profilde düğme açık, ret metni "şartları kontrol et" diyor (`teklif.ts:153`). [oyun]
10. Ad verilmemiş işletmelerde devralma uyarısı hangisi olduğunu söylemiyor: iki adsız atölyesi olan aynı cümleyi iki kez alıyor ("İşletmen için uyarı"). [oyun]
11. Düello kabul edildikten sonra "iki taraf da en az yedi gündür bulunmalı" diye düşüyor; şart meydan okurken söylenmeli. [oyun]

## Çalışan ve iyi olanlar

- **Ağ:** Aynı istek üç kez (ikisi eşzamanlı) taban alış, satış, hayrat, sofra, pazar, mülk, kasa ve raf alışında tek etki yaptı. Son stoka iki alıcı gelince biri aldı, öteki temiz hata gördü. Satın almanın öncesinde ve sonrasında sunucu düşürüldü; akçe ve mal korundu.
- **Siyaset:** Aday, oy, gösterme, onay, azil, Divan itirazı ve iade, özerklik, darbe, devlet kuruluşu çalışıyor. NPC bölgeye ittifak isteği ertesi ay yanıtlanıyor, askıda kalmıyor.
- **Hayrat ve meydan sofrası:** Akçe, moral ve olay metni doğru.
- **Devralma:** 24, 12 ve 3 ay uyarıları zamanında geldi. 60. ayda devralma açıldı, 61. ayda devir oldu; eski sahip bedeli (150) ve kasasını (500) geri aldı.
- **Ölüm ve vâris:** Makam hemen boşalıyor, pazar ilanları kapanıp emanet dönüyor, dükkân ve borçlar vârise geçiyor, açık armağan iade ediliyor, çıraklık kapanıyor. 15 ay sonra yarım iş kalmadı. Zaviye kasası üyelerde kalıyor, üye üçün altına inince donuyor, dağılınca yatırma oranında dönüyor.
- **Düello:** Sonuç güç dökümüyle geliyor; aynı çiftin ardışık düellosu nam kazandırmıyor.
- **Debdebe:** Mağaza kapalıyken sunucu satın almayı ve hızlandırmayı `debdebe_kapali` ile reddediyor; süre kısaltma düğmesi de gizleniyor (`beceri-agaci/durum.ts`) [kod].
- **Uyum:** `istemci-uyum` testi 2/2 geçti.

## Çalıştırılamayanlar

- Gerçek telefon ya da tarayıcı ekranı: yerleşim, taşma, dokunma ve sağdan sola görünüm denenmedi.
- Savunma ve ateşkes elle oynanmadı; ilgili mevcut birim testleri (`darbe-talimat`, `siyaset-dunya`, `han-duello-uclar`) 13/13 geçti.
- Han masasında kadeh, itham ve barış eylemleri: betiğin gövdesi eksikti, sonuç çıkarılmadı.
- Mağaza açıkken Debdebe satın alma ve süre kısaltma.
- Beşten fazla oyunculu dünya ve gerçek ağ gecikmesi.
