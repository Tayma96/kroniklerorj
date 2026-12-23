# Bağımsız oyun testi 3: çevrimiçi düzeltmelerin yeniden testi (23 Aralık 2026)

Testi kodu yazan ajan yapmadı, kod değiştirilmedi. Oynanan sürüm `9061d696`. Kapsam yalnız `oyun-testi-online-2.md` bulgularının düzeltmeleri
(4f980974..9061d696) ve komşuları.

**Yöntem.** Kısa betikler sunucunun saf motorunu ve test yardımcılarını kullandı; ilk oturum gerçek `/v1/...` uçlarıyla yerelde, sahte Durable
Object ve ileri alınan saatle oynandı. Ağa istek atılmadı. Akçe, yaş, çocuk, mal ve bazı durumlar (darbenin çatışma aşaması dahil) elle
kuruldu. **[oyun]** betikle çalıştırıldı, **[kod]** yalnız koddan okundu. Mevcut test takımı koşulmadı, ekranlar telefonda açılmadı.

## Kısa hüküm

Önceki rapordaki Y1–Y4 asıl biçimleriyle kapandı: mal dolaştırma ayda 120 akçede duruyor, oyuncu evliliği iki tarafa yazılıyor, çeşitli raf artık ceza değil,
iş teklifi haber veriyor. Oyunu durduran engel yok, yoktan akçe üreten bir yol bulunmadı. Düzeltmelerin çevresinde üç yüksek, dört orta,
altı düşük bulgu var.

| Önem | Sayı | Konu |
|---|---|---|
| Yüksek | 3 | Ortak çocukla sınırsız miras, çekilerek darbe yasağından kaçma, ödenmeyen ücretin silinmesi |
| Orta | 4 | Görücüyle bezdirme, ısmarlamada ustanın ceza alması, 1. seviye rafta satılmayan mal, han maskesi |
| Düşük | 6 | Çok hesaplı aktarma, satışsız dükkânda sessiz ücret, evlilikte engelleme, boşa hizmet, mesleksiz iş, ilk oturum süresi |

## 1) Yüksek

**Y5. Ortak çocuk üzerinden eş payı sınırı aşılıyor.** [oyun]
- Tekrar: A ve B evli, iki ortak çocukları var. A'nın 10 000 akçesi var ve vasiyetinde payın %100'ünü C1'e, vârisliği C2'ye yazıyor. A ölüyor.
  Sonra B ölüyor ve vâris olarak C1'i seçiyor.
- Sonuç: 9000 akçe önce C1'in emanetinde bekliyor, sonra B'nin hesabına geçiyor. Eşe doğrudan pay 120 akçeyle sınırlı.
- Neden: sınır yalnız `kime` "o" ile başlıyorsa uygulanıyor; NPC çocuğun emaneti (`hd.em`) vâris olunca tavansız ödeniyor (`devir.ts`, "emanet" kalemi).
- Ağırlığı: iki ölüm ve ortak çocuk gerektiği için yavaş, ama tutar sınırsız.
- Öneri: emanete payın kimden geldiği yazılsın; başka hesaptan gelen kısım vâris oyuncuya geçerken `esPayiEnCok()` ile sınırlansın, artanı hazineye ya da
  ölenin kendi vârisine gitsin.

**Y6. Darbeci vali çekilerek 12 aylık yasaktan kurtuluyor.** [oyun]
- Tekrar: darbe çatışma aşamasındayken vali `yetki: cekil` kullanıyor, ay dönüyor, darbe bastırılıyor.
- Sonuç: `darbeYasagi` yazılmıyor, aynı kişi aynı ay yeniden aday olabiliyor. Çekilmeyen vali `darbe_yasagi` alıyor.
- Neden: yasak yalnız koltukta hâlâ darbeyi başlatan oturuyorsa yazılıyor (`siyaset/bolge.ts:320-329`). Azil ve yokluk da aynı kapıyı açıyor [kod].
- Öneri: yasağı koltuğun o anki sahibinden bağımsız yaz; koltuğu boşaltma koşulu ayrı kalsın.

**Y7. Geciken ücret, istifa ya da çıkarma ile siliniyor.** [oyun]
- Tekrar: 60 akçeyle işe al. İlk ay ödeniyor, emanet 0 kalıyor. İkinci ay ödenmiyor, "ücretin gecikti" haberi gidiyor. Çalışan istifa ediyor.
- Sonuç: iki ay çalışan 60 akçe alıyor, öteki 60 siliniyor, işverenin sicili 0 kalıyor.
- İşveren emanete 60 koyup çalışanı çıkarırsa yalnız tazminat ödeniyor: çalışan 120 akçe ücret ve 60 tazminat yerine toplam 120 alıyor, sicil yine 0.
- Neden: `istifa` ve `cikar` dalları `gm` (geciken ay) borcuna bakmıyor (`mulk/isletme.ts`, `personel`).
- Öneri: iki dalda da önce geciken ücret emanetten ödensin; emanet yetmezse kalan ödensin ve işverenin siciline yazılsın.

## 2) Orta

**O1. Görücü teklifi bedelsiz bezdirme aracı.** [oyun]
- Tekrar: aynı ayda teklif et, ret al, yeniden teklif et. Ya da teklif et, geri al, yeniden teklif et.
- Sonuç: 50 denemenin 50'si geçti; karşı tarafa 50 özel olay düştü, bedel her seferinde döndü, takat harcanmadı.
- Tek çare engellemek. Uçtaki genel istek sınırının bunu ne kadar yavaşlattığına bakılmadı.
- Öneri: aynı kişiye ret sonrası en az 3 ay, geri alma sonrası 1 ay bekleme.

**O2. Müşteri, ustayı teslim edemez duruma düşürebiliyor.** [oyun]
- Tekrar: müşteri adilin 60 akçe üstüne bir aylık ısmarlama açıyor, usta kabul ediyor. Aynı ay müşteri ustadan pazarda adilin üstüne 120 akçelik
  fark ödeyerek mal alıyor. Usta teslim etmek istiyor.
- Sonuç: teslim `pompa_siniri` ile reddediliyor, ay dönünce ısmarlama "gecikti" oluyor, ustanın sicili [0 teslim, 1 gecikme].
- Kötü niyetsiz biçimi de var: 160 akçelik 20 nala usta 3. kalite verirse (adil 400) teslim yine reddediliyor.
- Neden: bekleyen ısmarlamanın farkı yalnız yeni ısmarlama açılırken sayılıyor, pazar, raf ve hizmet onu görmüyor.
- Öneri: `bekleyenSapma` bütün kanallarda sayılsın; teslim denetimi istenen kaliteyle yapılsın; sınır yüzünden kalan ısmarlama gecikme sayılmasın.

**O3. 1. seviye dükkânda 30 akçeden pahalı mal hiç satılmıyor, uyarı yanıltıyor.** [oyun]
- Tekrar: şehirde 1. seviye dükkâna 38 akçeye kılıç koy, 12 ay bekle. Hasılat 0.
- Neden: aylık NPC tavanı 30 akçe, tek birim sığmıyor. "Pahalı" uyarısı yalnız hane bütçesine bakıyor; oyuncu "seviye tavanına ulaşıldı" okuyor,
  oysa tavan boş duruyor.
- Öneri: fiyat seviye tavanını aşıyorsa rafa koyarken belirgin söyle ("Bu seviyede tek seferde en çok 30 akçelik mal satılır").

**O4. Han maskesi sıradan ticaret sözünü gizliyor.** [oyun]
- Fiyat dizileri telefon sanılıyor: "120 45 38 24 16 akçe", "precio 120 115 110 105 98", "цена 120 115 110 105 98", "السعر ١٢٠ ١١٥ ١١٠ ١٠٥ ٩٨".
  Virgülle ya da mal adıyla yazılınca geçiyor.
- Noktadan sonra boşluk bırakmayan cümle bağlantı sanılıyor: "Gel.Biz buradayız", "Mal hazır.Net fiyat 40 akçe", "Dükkân kapandı.Online ol gel", "ok.Online now".
- Dönem sözleri küfür sanılıyor: "bastard sword 60 akce", "ass for sale", "сука и щенки 20" (dişi köpek).
- Öneri: telefon için 0 ya da + öneki yoksa en az bir kümenin 3 haneden uzun ya da dizilişin telefon kalıbında olması aransın; `biz, net, online, shop, tv`
  büyük harfle başlıyorsa bağlantı sayılmasın; "bastard sword" istisna olsun.

## 3) Düşük

1. **Çok hesapla aktarma hesap sayısıyla büyüyor.** [oyun] Farklı cihaz ve IP'den 1, 3, 5, 10 hesap tek hesaba ayda 120, 240, 360, 660 akçe geçirdi. Armağan
   tavanı toplamda 60, ama 60 akçelik serbest pay her çift için ayrı ve yan hesabın aylık gelirinden büyük. Öneri: serbest paya kişi başı toplam üst sınır.
2. **Satışsız dükkânda çalışan habersiz bekliyor.** [oyun] 8 ay satış olmadı: ücret 0, sözleşme sürüyor, olay yok. Askı bilinçli; öneri yalnız ilk ay haber.
3. **Engellenen eş evli kalıyor.** [oyun] Engelleme evliliği çözmüyor, 20 yılda 2 çocuk doğdu. Bezdirilen eş ayrılırsa 12 ay bekleme ona yazılıyor.
   Öneri: engelleyen, bekleme cezası olmadan ayrılabilsin.
4. **Fazla adet hizmet boşa gidiyor.** [oyun] Canı 98 olan alıcı 3 yara bakımına 36 akçe ödedi, 2 can kazandı; bir adet yeterdi. Öneri: gereken adedi söyle.
5. **13 yaşında mesleksiz iş çoğu zaman boşa.** [oyun] Açık 17 temel işin 12'si ne mal ne akçe veriyor, ayak işleri de kapanıyor. Meslek seçen ilk ay 15–20
   akçe kazanıyor. Rehber meslek seçimini öneriyor; işler ekranında da "önce meslek seç" denmeli.
6. **İlk oturum birkaç dakikada bitiyor.** [oyun] 12 yaşında başlayan oyuncunun 6 takatı 6 eylemde tükendi, yenisi 12 saat sonra. Dört ayak işi önce yapılırsa
   sohbete 2 takat kalıyor ve ilk günün "2 sohbet" hedefi 1'de kalabiliyor. Öneri: ilk güne mahsus birkaç takat ya da takatsiz tanışma adımları.

## 4) Sağlam çıkanlar

- **Evlilik** [oyun]: ikinci teklif `evli`, ayrılanın teklifi `bosanma_soguma`, doğrudan eş payı 120 akçede duruyor, toplam akçe korunuyor.
- **Dükkân, 12 ay** [oyun]: tek meslekte köy 120, kasaba 288, şehir 672 akçe (5. seviye). Dört meslekli 5. seviye raf köyde ayda en çok ~37, kasabada ~93, şehirde
  ~212 (bakım sonrası, malın maliyeti hariç). NPC stoğundan alıp rafta satarak kâr eden mal yok; sonsuz kazanç yok.
- **Dürüst müşteri** [oyun]: rafın en yüksek fiyatıyla aynı kişi ayda 30 nal, 10 alet ya da 6 kılıç alabiliyor. Yalnız çok pahalı malda (pul zırh) sınır 1 adet.
- **Bayındırlık** [oyun]: 3000 akçelik kasa her ay sonuna dek harcanınca 12 ayda 1139'a indi. Harcanan akçe dünyadan çıkıyor, valinin cebine girmiyor [kod].
- **Dönüş kartı** [oyun]: iki devir de en üstte, sırası doğru. Etkisiz hizmetin reddi yalnız koddan okundu.
- **Ayak işleri** [oyun]: 7, 11 ve 12 yaşında dördü de açık.

## 5) Doğrulanmamış kuşkular ve denenmeyenler

- Mülk devri kişi sayacını okumuyor ve yazmıyor, yalnız kendi bandına ve armağan tavanına bakıyor; ek aktarma payı açabilir [kod].
- Vâris NPC başka bir oyuncuyla evliyse iki oyuncu, yaş farkı ve hesap kümesi denetlenmeden evli kalıyor (`npcyiKaraktereCevir`) [kod].
- Denenmedi: evlilikte göç ve hesap silme uçtan uca, ücretli "iş" sözleşmelerinin (muhafız, mektup) tekrarla aktarma payı, 18+ için 2 günden uzun akış,
  ekranların görünümü, küfür listesinin tamamı.
