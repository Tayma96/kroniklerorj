# Yayın denetimi: bütüncül ekonomi (18 Aralık 2026)

Kapsam: çevrimiçi sunucu (`online-server/src/`) ve tek oyunculu motor (`mobile/lib/game.ts`). Salt denetim, kod değişmedi.
Bağlayıcı kararlar uygulandı: Debdebe ile süre satın alma ve uzun yoklukta barınma kaybı bilinçli gelir tasarımıdır, burada ilke ihlali sayılmadı. Kurucu sınırsızdır.

## Koşulan ölçümler
- Sunucu simleri (`ekonomi-sim`, `sim`, `pompa-sim`, `tezgah-sim`, `hanedan-sim`): 10/10 geçti.
- `ekonomi-sim`in 60 aylık kopyası (30 gerçek gün; geçici dizinde, depoya girmedi).
- `mobile/scripts/_smoke/ekonomi.cjs`: 150 hayat × 3 politika (pasif, etkin, usta).
- Aynı betiğin geçici kopyasına iki politika eklendi, 50 + 30 hayat koşuldu:
  - **isletme:** işletme ayarını en iyiye çeker, kalfa alır, mevsim kararını beklenen değere göre verir, önce işletme alır.
  - **tam:** isletme politikası + sigortalı kervan + 50 yaşta vakıf.

## Özet
- **Çevrimiçi:** akçe değişmezi sağlam. Sınırsız para basan bir döngü bulunmadı. Her kaynak takat, kota, yerleşim bütçesi ya da tek sefer iziyle sınırlı.
- Çevrimiçinde açık kalan riskler:
  - Uzun vadede batak (para çıkışı) zayıf.
  - Mülk yuvaları erken gelenlerde kilitleniyor.
  - Aynı kümedeki (aynı IP) hesaplar arası aktarım kanalları tutarsız korunuyor.
  - Hizmet meslekleri hiç ölçülmemiş.
  - 60 ayda meslekler arası gelir makası açılıyor.
- **Tek oyunculu:** önceki denetimin (04-ekonomi) açıklarının çoğu kapandı. Ama:
  - Pasif mülk sayısı hâlâ tavansız; politikalar 60 yaşta ortalama 9–18 mülk biriktiriyor.
  - Atölye, han ve değirmen kendi kazancıyla neredeyse hiç alınamıyor.
  - `ekonomi.cjs`teki pasif politika F4 sonrasında bozuk: meslek seçmediği için aç ölüyor (ölçüm geçersiz).
- KRİTİK bulgu yok.

---

## 1. Çevrimiçi: akçe kaynakları, batakları, para arzı

### Kaynaklar (dünyaya yeni akçe sokanlar) ve sınırları
| Kaynak | Yer | Sınır |
|---|---|---|
| NPC'ye satış | `yerlesim/pazar.ts:82` | Mal başına aylık kota; kıtlık primi ayda 2 birim (`KITLIK_KOTASI`) |
| Lonca/NPC siparişi | `yerlesim/siparis.ts:190` | Sipariş sayısı; takat |
| Raf ve hane bütçesi | `mulk/tezgah-donum.ts:246` | Yerleşim başına meslek bütçesi; dükkân seviye tavanı (`tezgah-kurallar.ts:32,60`) |
| Han yolcu havuzu | `tezgah-kurallar.ts:84` | Yerleşim başına 12/30/80 |
| Kervan varışı | `yerlesim/kervan.ts:404-427` | Hedefteki hesap kotası; ayda 2 sefer |
| Ayak işi | `eylem.ts:400` | Ayda 3 |
| NPC iş teklifi | `npc-teklif.ts:109` | 4 akçe, 2 takat |
| Öğrenme günleri | `ogrenme.ts:76` | Bit maskesiyle tek sefer, toplam 6 akçe |
| Çırak harçlığı, çorba | `donum.ts:229,244` | +1/ay |
| Başlangıç parası | `karakter.ts:25` | 5 |
| NPC taban vergisi (hazineye) | `siyaset/sabitler.ts:165` | NPC başına 0,1/ay |
| Yönetici telafisi | `motor.ts:690-723` | Gerekçe zorunlu; moderatör tavanı; kurucu sınırsız |

Hizmet NPC talepleri (`hizmet-pazari.ts:566-590`) ve görev ödülleri hazineden ayrılır, yeni akçe basmaz.

### Bataklar (dünyadan çıkan akçe)
- NPC'den alım (2,5× taban) ve stoktan alım (1,5×).
- Oda kirası 2/4/9 (`oda.ts:15-17`).
- İşletme bakımı 3–10 (`mulk/kurallar.ts:52-54`).
- Mülk edinimi 60–600 (beyliğe, tek sefer, kişi başı en çok 2 mülk).
- Tezyin, zanaat değişimi, beceri sıfırlama, NPC kalfa maaşı, yol bedeli.
- Beylik kasası giderleri: bayındırlık, alarm, haraç (`siyaset/bolge.ts:177-243`).

### Sayılar (10 oyuncu, 60 aylık sim)
| Ay | Toplam akçe | Kümülatif kaynak | Kümülatif gider |
|---|---|---|---|
| 1 | 1.127 | 400 | 73 |
| 12 | 3.730 | 4.231 | 1.301 |
| 24 | 6.994 | 9.396 | 3.202 |
| 60 | 17.354 | 24.914 | 8.360 |

- Para arzı doğrusal büyüyor: oyuncu başına net yaklaşık **+27 akçe/ay**. Batak, kaynağın yalnız %33'ünü geri alıyor.
- 60. ayda servet 1.061–2.421 arası; ortalama yaklaşık 1.735.
- Bileşik büyüme yok, çünkü her kaynak takat ya da kotayla sınırlı.
- NPC fiyatları sabit ve pazar bandı 0,5–3× tabanla sınırlı. Bu yüzden fiyat enflasyonu yapısal olarak tavanlı. Sorun fiyat değil, **akçenin geç oyunda değersizleşmesi**.

---

## 2. Çevrimiçi bulgular

### ORTA

**O1. Geç oyunda akçe batağı yok, para birikip anlamını yitiriyor.**
- Kanıt: 60 ayda kişi başı yaklaşık 1.700 akçe birikiyor (yukarıdaki tablo).
- Yapısal harcama tavanı:
  - İki mülk en çok 820 akçe (şehirde han + atölye, `kurallar.ts:34-49`).
  - Barınma ayda 2–9 (`oda.ts:15-17`). Ocakta kalan hiç ödemiyor (`barinma.ts:9`).
- Sonuç: 30 günlük oyuncunun harcayacak yeri kalmıyor. "Aktif oyuncu önde" ilkesi sürüyor ama önde olmanın akçe karşılığı sönüyor.
- Öneri (biri ya da birkaçı):
  1. Yinelenen, statü getiren bataklar ekle:
     - İşletme seviye yükseltme bedeli (`SEVIYE_ESIKLERI` yalnız itibar/faaliyet).
     - Ziyafet ya da şenlik bağışı (yerleşim göstergesine +1).
     - Vakıf/imaret kurma (çevrimiçi karşılığı yok).
  2. Ekonomi sağlığı paneline (`motor.ts:587`) "kişi başı aylık net akış" ve "batak/kaynak oranı" ekle. Hedef bant %50–70.
  3. Batak/kaynak oranını izleyen yeni bir test.

**O2. Meslekler arası gelir makası zamanla açılıyor.**
- Kanıt: aynı sim 24 ayda ±%40 testini geçiyor. 60 ayda ise:

  | Meslek | Aylık gelir |
  |---|---|
  | Marangoz | 39,0 |
  | Demirci | 28,4 |
  | Çiftçi | 27,6 |
  | Dokumacı | 27,3 |
  | Oduncu | 25,4 |
  | Aşçı | 21,9 |

  Oran 1,78×.
- Test yalnız 24 ayı ölçüyor (`test/ekonomi-sim.test.ts:33,346`).
- Öneri:
  1. Testin ufkunu 60 aya çıkar ya da 60 aylık ikinci bir koşu ekle.
  2. Marangozun geç düğüm tarif marjını ve aşçının girdi maliyetini birlikte ayarla (`icerik/tarifler.ts`).

**O3. Hizmet meslekleri ekonomi simlerinde hiç yok.**
- Ölçülmeyen 8 meslek: hancı, şifacı, ozan, kâtip, arabulucu, asker, divan, tüccar.
- Simler yalnız 6 üretici mesleği koşuyor (`ekonomi-sim.test.ts:47-66`, `sim.test.ts`).
- Hizmet gelirinin bağlı olduğu yollar:
  - Doğum/ölüm olaylarına ve hazineye bağlı NPC talepleri (`hizmet-pazari.ts:496-520`).
  - Oyuncu alıcılar.
  - Görev ulufesi (`hizmet-gorev.ts:14`, 4 akçe).
- Risk: az nüfuslu yerleşimde şifacı ve ozanın ayda 25 akçeye ulaşamaması; "her meslek önemli" hedefinin akçe tarafında karşılıksız kalması.
- Öneri:
  1. `ekonomi-sim`e hizmet meslekleri ekle; 20 oyuncu, gerçekçi doğum/ölüm oranı.
  2. Ölçüt: üretici ortalamasının ±%40'ı.
  3. Gerekirse hizmet tarifelerinde NPC tabanlı bir "kapıya gelen müşteri" kotası.

**O4. Aynı kümedeki hesaplar arası aktarım kanalları tutarsız korunuyor.**
- Pazar tutarsızlığı:
  - Oyuncu pazarında aynı kümede fiyat tam adil değere kilitli; sapma ×2 sayılıp hediye tavanına yazılıyor (`pazar-tahta.ts:231-258`).
  - Hizmet pazarında küme fiyatı sınırlamıyor: 0,5–3× her durumda serbest (`hizmet-pazari.ts:328-331`). Küme yalnız hizmet puanını kesiyor (`:469`).
- Teklif tutarsızlığı:
  - Armağan, ortaklık ve borç (`teklif.ts:163,290-298,400-410,640-660`) yalnız ocağa bakıyor (`ocakCarpani`), IP kümesine (`kk`) bakmıyor.
  - Bu yüzden aynı IP'den alt hesap, armağanda çarpansız sayılıyor ve verene cömertlik namı yazılıyor.
- Ek: küme izi yalnız IP'den üretiliyor. Cihaz kimliği hiçbir girişte gönderilmiyor (`index.ts:386,426`), oysa `kume-izi.ts:1-4` onu da anıyor.
  - Mobil CGNAT yüzünden yabancılar yanlışlıkla aynı küme sayılabilir.
  - Hesap başına yalnız son 3 iz tutuluyor (`KUME_IZ_EN_COK`).
- Farklı IP'li alt hesaplar için tavansız kanallar:

  | Kanal | Sınır | Kaynak |
  |---|---|---|
  | Pazar 3× bandı | Adet sınırı yok | |
  | Hizmet 3× | Adet sınırı yok | |
  | Ortaklık | 2 × 20/ay | |
  | Zaviye ver | 50/üye/ay | `lonca-grup.ts:36` |
  | Armağan | 60/ay | |

  Alt hesap gelirinin tamamı ana hesaba aktarılabiliyor. Ama alt hesabın geliri takatle sınırlı (~25/ay); hesap açmanın getirisi 5+6 akçe.
- Öneri:
  1. `hizmetSat`ta `pompaDenetle` eşdeğeri uygula: kümede fiyat tam `fiyatTaban`, sapma tavana sayılır.
  2. `teklif.ts`te `ocakCarpani` yerine `ayniKume` (ocak ∪ IP) kullan.
  3. Alıcı tarafına kanallar arası tek aylık "aktarım alma" sayacı ekle (armağan + ortaklık + zaviye + pazar/hizmet hediye payı). Öneri 120/ay.
  4. Belgedeki "cihaz kimliği" iddiasını düzelt ya da istemciden kurulum kimliği gönder.

**O5. Mülk yuvaları erken gelende kilitleniyor.**
- Yuvalar: şehirde 12 dükkân, 9 atölye, 5 han (`kurallar.ts:17`); kişi başı 2.
- Devralma ancak 60 ay (30 gün) hem satışsız hem eylemsiz kepenkten sonra (`tezgah-kurallar.ts:71`).
- Hiç satış yapmasa bile ayda bir fiyat ayarlayan sahip yuvayı süresiz tutuyor.
- Yeni oyuncuyla 30 günlük oyuncu arasındaki fark:

  | | Yeni oyuncu | 30 günlük usta |
  |---|---|---|
  | Emek geliri | ~14/ay (`sim-dilim` yıl1) | 25–39/ay |
  | Dükkân | yok | kâr ≤90/ay (`tezgah-sim`) |
  | Han | yok | ≤69/ay |
  | Servet | 5 | ~2.000 |

  Gelirde 3–8× fark. "Aktif önde" ilkesi tutuyor ama yuva doluysa yeni oyuncunun mülke giden yolu kapalı.
- Öneri:
  1. Devralma sayacında "eylem" yalnız satış ya da üretim sayılsın, salt fiyat/raf düzenlemesi sayılmasın.
  2. Yerleşim nüfusuyla ölçeklenen yuva sayısı.
  3. Panelde "dolu yuva / bekleyen aday" göstergesi.

### KÜÇÜK

**K1. Debdebe kısaltma iadesi tüketimden sonra geri alınmıyor.**
- `iadeUygula` stoğu eksiye yazıyor (`debdebe/cosmetic.ts:238-247`) ama uygulanmış süre kısaltması geri alınmıyor.
- Bugün katalogda kısaltma ürünü yok ve `beceriHizlandir` Debdebe kaynağını `hizlandirma_kapali` ile reddediyor (`yerlesim/beceri.ts:201`).
- Bu durum Berkay'ın 17 Aralık kararıyla çelişiyor; satış açılınca iade-sonrası-bedava açığı doğar.
- Öneri:
  1. Satış açılırken ret satırını kaldır.
  2. Eksi stok varken yeni Debdebe harcamasını reddet ("iade borcu").
  3. Play voided-purchases taramasını iade yoluna bağla.
- Çifte harcama yok: oyuncu istekleri `HesapDO#sirayla` ile sıralı (`hesap-do.ts:65-70,111`). Makbuz işlem kimliği defterde tekil (`debdebe/hesap.ts:184-186`).

**K2. Ortaklık ayda 40'a kadar hediye tavanı dışından aktarım sağlıyor; borç tek sefer 60.**
- Kaynak: `teklif.ts:47-56`.
- Öneri: O4'teki birleşik sayaca kat.

**K3. Kurucu telafisi değişmez denetiminde ayrı kalem değil.**
- Telafi yalnız olay ve deftere yazılıyor (`motor.ts:716-721`). Ekonomi sağlığı özetinde "yönetici kaynağı" satırı yok (§7.2 "ayrıca sayar").
- Öneri: `ekonomiSagligi` çıktısına son 12 ayın telafi toplamını ekle.

### Kapandığı doğrulananlar (çevrimiçi)
- Takat yalnız zamanla doluyor (`karakter.ts:102-112`); akçe→takat döngüsü yok.
- NPC kalfası maaşı tarif marjının üstünde (`tezgah-kurallar.ts:149`), yani takatsiz kâr yok.
- NPC stoktan alıp rafa satmak kâr ettirmiyor (`NPC_TAVAN_CARPANI` 1,5).
- Etkinlik parametreleri arbitrajsızlık için kenetli (`etkinlik/katalog.ts:329-341`); katılım ödülü tek sefer (`kar.ek`).
- Masa oyunlarında akçe yok.
- Mülk iflasında kasa sahibe dönüyor. Devralma iadesi batakla sınırlı, akçe basılmıyor (`tezgah-uclar.ts:739-743`).
- Göç paketinde iptal tam geri yazıyor (`goc.ts:224-230`).
- Ölüp dirilerek tavan tazelenmiyor (`devir.ts:313-326`).
- Darbe ganimeti istekNo ile tekrar güvenli (`motor.ts:731-745`).
- Moderatör kendi kümesine telafi yapamıyor (`yonetim/islem.ts:9-12,345-352`).

---

## 3. Tek oyunculu ekonomi (F0–F6 sonrası)

### Ölçüm
| Politika (60 yaş) | Kese medyanı | Mülk ort. | Mülk bedeli medyanı | Mülk geliri/ay | Nakit/yıllık gider | Ölüm yaşı |
|---|---|---|---|---|---|---|
| etkin (n=131) | 3.165 | 8,9 | 50.463 | ölçülmedi | 2,6 yıl (1.296) | 66 |
| usta (n=123) | 5.411 | 17,7 | 145.690 | ölçülmedi | 2,8 yıl (1.956) | 66 |
| isletme (n=41) | 4.810 | 13,9 (2,8 işletme) | 174.968 | 564 | 2,4 yıl (2.148) | 66 |
| tam (n=45) | 3.587 | 16,5 (2,9 işletme) | 222.102 | 527 | 1,6 yıl (2.364) | 66 |

Ömür boyu kaynaklar (usta): çalışma 34k, mülk ve ay kapanışı 71k, mülk alımı −101k. 30 hayatlık ikinci koşu aynı bantta.

### ORTA

**T1. Pasif mülk sayısı tavansız; "her yıl bir tarla" baskın.**
- Etkin ve usta politikaları 1.728 ve 3.098 tapunun tamamını tarla aldı.
- Hiçbir hayatta kese ev/bağ bedeline bir kez bile yetmedi ("yeten hayat: ev 0").
- Mülk geliri, ömür emeğinin yaklaşık 2 katı.
- İşletme sınırı (3, `game.ts:610`) yalnız han/dükkân/atölyeye uygulanıyor. Önceki denetimdeki "sayı sınırsız" (04-ekonomi) açık.
- Her yeni mülkün %15 pahalanması (`game.ts:361`) ve servet yükü (`game.ts:385-393`) sayıyı yavaşlatıyor ama durdurmuyor: 60 yaşta 18 tapu.
- Öneri:
  1. Bölge başına pasif mülk sınırı ya da "kâhya" eşiği. Örneğin 6 tapudan sonra her mülke aylık +%10 yönetim gideri.
  2. Mülk başına bakım 3 → 3 + 0,5 × (sayı − 4).
  3. `ekonomi.cjs` mülk politikası tipi gelir/bedel oranıyla seçsin ki tek tip baskınlık ölçülebilsin.

**T2. Büyük işletmelere kendi kazancıyla ulaşılamıyor.**
- isletme, tam ve usta politikalarında hiçbir hayatta kese atölye (8.000), han (11.000) ya da değirmen (15.000) bedeline ulaşmadı.
- İşletme politikası yalnız dükkân alabildi (139/150 hayat).
- F5 işletme kartının (`game.ts:602-786`) han ve atölye tarafı pratikte miras ya da olay olmadan oynanmıyor.
- Öneri:
  1. Atölye/hanı kalfalıkta kira ya da ortaklıkla aç (sermayenin yarısı peşin).
  2. Ya da işletme tiplerini +%15 artış kuralından muaf tut.

**T3. `ekonomi.cjs` pasif politikası F4 sonrası geçersiz.**
- Politika usta kapısını seçmiyor; karakter işsiz kalıyor ve çalışamıyor (`game.ts:6698,6726`).
- Sonuç: 150 hayatın 134'ü 20 yaşından önce öldü; ölüm yaşı medyanı 15; "13–20 yaşta dipte" %99.
- 20 hayatlık izlemede ölüm nedeni 16/20 açlık.
- Bu bir oyun hatası değil, ölçüm hatası. Ama "pasif ile etkin karşılaştırması" artık anlamsız.
- Öneri:
  1. Pasif politika usta kapısında ilk adayı seçsin ya da "henüz değil" deyip ırgatlık yapsın (`irgatMi`).
  2. Ayrı bir test: kapıyı erteleyen ama ırgat çalışan karakter 13–20 yaşta açlıktan ölmemeli.

### KÜÇÜK

**T4. Kervan baskın değil, ama "tam" politikası nakitsiz kalıyor.**
- Kervan sermayesi kese tamponunu yiyor: nakit/gider 60 yaşta 1,6 yıl (isletme 2,4).
- Doygunluk formülü (`game.ts:5980-5986`) ölçeği kırıyor; servet p90 kervansız politikayla aynı bantta (6.860 / 7.849).
- Öneri: kervan önizlemesinde "kese tamponu" uyarısı (aylık gider × 6).

**T5. Vakıf getirisi itibar odaklı.**
- 50 yaşta bir işletme vakfedildi; fon medyanı 3.208. Gelirin %40'ı hayra gitti, itibar tabanı +2.
- Para kaybı ölçülü, ölü seçenek değil.
- Öneri yok; ekranda "keseye düşen / hayra giden" ayrımının gösterildiği doğrulanmalı (`propAylikTahmin`, `game.ts:594`).

### Önceki denetim (04-ekonomi) maddeleri
| Madde | Durum | Kanıt |
|---|---|---|
| WORK_STYLES ölü/baskın | Kapandı | Hırslı beklenen değer 1,105 + sağlık bedeli; garantici dinlendiriyor (`game.ts:6645-6655`) |
| Değirmen en kötü | Kapandı | 15.000; ROI bandı %1,36–1,5 düz (`game.ts:349-357`) |
| Kervan hep en yüksek fark | Kapandı | Seçimsiz çağrı dengeli rota (`game.ts:6120`) |
| Yankesicilik risksiz | Kısmen kapandı | Deneme sayacı yakalanmayı artırıyor (`game.ts:225`) |
| Kumar karar değil | Kapandı | İki masa, ikisinde de beklenen değer −%8 (`game.ts:9963-9990`) |
| Valilik sayı tavanı yok | Kapandı | 2, itibar 80+ ise 3 (`game.ts:13600`) |
| Piyasa oynatma ödülü | Kapandı | Şöhret ömürde ilk 3 oynatmada (`game.ts:13586`) |
| Mülk sayısı sınırsız | **Açık** | T1 |
| Atölye siparişi %85 / +2 itibar | Doğrulanmadı | Bu turda bakılmadı |

---

### T1–T3 sonrası (22 Aralık 2026)
- **T1 kapandı:** aynı yerde en çok 4 tarla, 4 ev, 4 bağ ve 1 değirmen alınır (`MULK_YER_SINIR`); başka yerde yeniden açılır, eldeki ve miras kalan mülk etkilenmez, neden tapu kartında yazar.
- **T2 ölçüm kaynaklıydı:** eski politika kesesi yettikçe tarla aldığı için hiç biriktirmiyordu. Yeni `planli` politikası (iki küçük tapu, sonra birikim) değişiklikten önce de 40 hayatın 33'ünde hana, 28'inde değirmene yetti. Fiyatlara dokunulmadı.
- **T3 kapandı:** her politika usta kapısında aday seçer.
- 60 yaşta ortalama mülk (önce 40 hayat, sonra 10 hayat; küçük örnek, yön gösterir): etkin 11,8 → 7,9; usta 21,1 → 13,7; planlı 8,7 → 9,4. Etkin ve ustanın alımları önce yalnız tarlaydı, sonra tarla, ev, bağ ve dükkâna yayıldı. Usta kesesi 5,0 bin → 14,9 bin medyan: harcanmayan akçe kesede kalıyor.

## 4. Öncelik sırası
1. **O4:** hizmet pazarına küme fiyat kilidi; teklifte `ayniKume`; birleşik alma sayacı. Küçük, kapalı iş.
2. **T3:** ölçüm betiği. Diğer tek oyunculu ayarların ön şartı.
3. **T1 + T2:** tek oyunculu mülk tavanı ve büyük işletmeye yol.
4. **O1 + O2 + O3:** çevrimiçi geç oyun batağı, 60 aylık meslek dengesi, hizmet meslekleri simi (`denge-denetcisi` ile birlikte).
5. **O5, K1–K3, T4–T5:** yuva devri, Debdebe iade borcu, telafi kalemi, kervan uyarısı.
