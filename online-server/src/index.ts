// Kronikler Online HTTP uçları (yalnız uygulama içindir; CORS başlığı verilmez).
//   POST /v1/giris {idToken}             → {oturum, profilVar, adOnerisi?}
//   GET  /v1/dunya                       → saat + beylikler/yerleşimler (doluluk)
//   GET  /v1/profil                      → profil                     (oturum gerekir)
//   POST /v1/profil {ad, cinsiyet, yerlesim, davet?, istekNo} → profil (oturum gerekir)
//   POST /v1/oturumlar/kapat             → {kapatildi: true}; hesabın bütün belirteçleri (bu dahil) düşer
//   POST /v1/davet                       → {kod}                      (oturum gerekir)
//   GET  /v1/davet/:kod                  → {kod, yerlesim, beylik, davetEden} (oturum gerekir)
//   GET  /v1/yerlesim?dil=               → saat, yerleşim, karakterim, harita, Dönüş Kartı, imleç (Faz 2)
//   GET  /v1/olaylar?imlec=&dil=         → imleçten sonraki görünür olaylar (sayfalı)
//   GET  /v1/kisi/:id?dil=               → profil + bana bakışın dökümü + eylemler (§13.9 görünürlük)
//   POST /v1/eylem {tur, hedef?, secim?, ozellik?, istekNo, dil?} → şans, zar, sonuç, olay, takat
//   POST /v1/tanidik {hedef, isaret, dil?}  → tanıdıklar
//   POST /v1/meslek {islem: sec|yan|kademe, meslek, istekNo} → meslek kaydı, beceri puanı, tarifler (ana tasarım §5)
//   GET  /v1/beceri?meslek=              → beceri ağacı v2: düğümler, seviyeler, puan, öğrenme, kilit nedenleri
//   POST /v1/beceri/ogren {meslek, dugum, istekNo} → öğrenme başlar (tek sıra; süre bitince tembel açılır)
//   POST /v1/beceri/iptal {istekNo}      → puan iadesi
//   POST /v1/beceri/hizlandir {kaynak: egitim|debdebe, istekNo} → süre kısaltma (debdebe: hizlandirma_kapali)
//   POST /v1/beceri/yeniden {meslek, istekNo} → kalfa+ sıfırlanır, puan iade, akçe + bekleme
//   POST /v1/ayak-isi {is, istekNo}      → 13 yaş altı küçük iş: akçe, küçük beceri/nam/tanışıklık
//   POST /v1/temel-is {is, istekNo}      → çıktı, fırsat dökümü, envanter, takat
//   POST /v1/taban-al {mal, adet, istekNo} → NPC taban alımı, envanter, para
//   GET  /v1/lonca                       → yerleşimin lonca tablosu
//   POST /v1/tarif {tarif, istekNo}      → çıktı, girdi, araç aşınması, hizmet, Hal, tarifler, envanter
//   POST /v1/sat {mal, adet, istekNo}    → NPC'ye satış: birim dökümü, tutar, aylık kota, para
//   POST /v1/siparis/teslim {siparis, istekNo, dil?} → ödül, hizmet, görüş, teşekkür izi olayı
//   GET  /v1/siparisler?dil=             → açık ve son kapanan lonca siparişleri
//   GET  /v1/oyuncu/:id?dil=             → oyuncu profili (yalnız görünür alanlar; Faz 3a)
//   GET  /v1/numara                      → {numara}: kendi 8 haneli oyuncu numaran (src/kunye/)
//   GET  /v1/oyuncu-ara?no= | ?ad=&imlec= → {sonuclar: [{numara, ad, yerlesim, beylik}], imlec}
//   GET  /v1/kunye/:numara?dil=          → oyuncu sayfası (yalnız herkese açık alanlar)
//   POST /v1/dostluk {hedef, islem: iste|kabul|ret|bitir, istekNo} → {hedef, bag}
//   POST /v1/teklif {tur, hedef, ...şartlar, istekNo} → {teklif}
//   POST /v1/teklif/:id/cevap {cevap: kabul|ret|geri|bitir|ode, tutar?, istekNo} → {teklif}
//   POST /v1/arabuluculuk {islem: ac|cevap|geri|taslak|imza|uygula, hedef?, arabulucu?, dosya?, cevap?, sTutari?, kTutari?, not?, surum?, istekNo} → {dosya}
//   GET  /v1/sakinler?imlec=             → {sakinler: [{id, ad, meslek}], imlec} (yerleşimin oyuncuları, sayfa 30)
//   GET  /v1/gelen?dil=                  → gelen/giden/süren/kapanan teklifler, dostluk, husumet, söylenti, engel
//   POST /v1/husumet {hedef, islem: ilan|kaldir, istekNo} → {hedef, husumet}
//   POST /v1/engelle {hedef, islem: engelle|kaldir, istekNo} → {engellenenler}
//   GET|POST /v1/duzen {gelen?, borcCevap?, borcEnCok?, istekNo} → {duzen}
//   POST /v1/yalanla {soylenti, istekNo} → {soylentiler}
//   POST /v1/vitrin {goster: armaganId[], istekNo} → {vitrin}
//   GET  /v1/ucgen?npc=&hedef=&dil=      → sözlerim, arabuluculuk talepleri, casusum, barışlar, parametreler, önizleme (Faz 4)
//   POST /v1/ucgen {tur: kiskirt|katil|sozBoz|araciIste|araciKapat|arabulucu|sartOde|casus, ..., istekNo} → şans dökümü, zar, sonuç
//   GET  /v1/hanedan?dil=                → hanedan, eş, çocuklar, vâris adayları, vasiyet, yaşlılık (Faz 7)
//   POST /v1/vasiyet {vasiyet, istekNo}  → vasiyet (null siler)
//   GET  /v1/devir/onizle?varis=&dil=    → {plan, pk, varsayim}
//   POST /v1/devir {varis?, pk, istekNo} → vâris karakteri, plan (pk tutmazsa 409 devir_degisti)
//   POST /v1/evlilik/ayril {istekNo}     → oyuncu eşten tek taraflı ayrılma
//   POST /v1/evlilik {hedef, istekNo}    → NPC ile evlilik (görüş eşiği, düğün bedeli)
//   GET  /v1/kronik?imlec=&dil=          → yerleşim kroniği (sayfalı, budanmaz)
//   POST /v1/kronik/yaz {olay, istekNo}  → {kalem: {olay, yil, yazilan, kalan, nam?}, kurallar} (ozan kronik kalemi)
//   GET  /v1/pazar?mal=&dil=             → oyuncu pazarı: açık ilanlar (NPC taban karşılaştırmalı), benim ilanlarım (Faz 6)
//   POST /v1/pazar/ilan {tur: sat|al, mal, adet, fiyat, sure?, kalite?, istekNo} → {ilan} (emanet kilitlenir)
//   POST /v1/pazar/islem {ilan, adet, kalite?, istekNo} → {islem: tutar, bac, net, karsilastirma, pompa}
//   POST /v1/pazar/geri {ilan, istekNo}  → {ilan, iade}
//   GET  /v1/ismarlama?dil=              → gelen/giden ısmarlamalar, ustalık sicili
//   POST /v1/ismarlama {hedef, mal, adet, kalite?, sure, ucret, istekNo} → {ismarlama} (ücret emanete)
//   POST /v1/ismarlama/cevap {ismarlama, cevap: kabul|ret|geri|teslim, kalite?, istekNo} → {ismarlama, teslim?}
//   POST /v1/hizmet/talep-teslim {talep, istekNo} → ödüllü NPC doğum/yas hizmet talebini tamamlar
//   GET  /v1/levha?mal=                  → Ustalar Levhası (üstün/şaheser ürünler: kim, ne, ay)
//   GET  /v1/defter?ay=                  → gelir-gider dökümü (son N ay), emanetteki akçe
//   POST /v1/sikayet {hedef, neden, aciklama?, istekNo} → {id, durum, kalan}
//   GET  /v1/duyurular                   → son 5 duyuru
//   POST /v1/hesap/sil {onay: "HESABIMI_SIL", istekNo} → {silindi, zaman}; bütün oturumlar düşer (src/hesap/silme.ts)
//   GET  /v1/hesap/veri                  → kendi verinin JSON dökümü (dakikada bir)
//   POST /v1/onay {onay: KOSULLAR_SURUMU, dogumYili?, istekNo} → {onay} (src/hesap/onay.ts)
//   Her /v1 isteği: `x-istemci-surum` (ya da WebSocket'te ?surum=) ISTEMCI_EN_AZ altındaysa 426 guncelleme_gerekli
//   GET /gizlilik, /kosullar, /hesap-sil; POST /hesap-sil/istek, /hesap-sil/google, /hesap-sil/google/onay → girişsiz
//   web sayfaları (src/web/sayfa.ts); Google ile doğrulanan hesap onay adımından sonra doğrudan silinir.
//   GET  /v1/han?dil=&han=               → seçili han (yoksa 1.) ve masaları + hanlar[] kartları (Faz 10; 4.9 çoklu han)
//        4.9: han seçen uçlar `?han=N` (GET, baglan, ses) ya da gövdede `han` (POST); yoksa 1. han (eski istemci).
//   GET  /v1/han/masa/:no/baglan         → WebSocket yükseltmesi (Upgrade: websocket + oturum); iletiler src/han/tipler.ts
//   GET  /v1/han/masalar                 → {masalar:[{han, masa, oyun, asama, oyuncu, enCok, bos, seyirci, katilabilir}]} (canlı masa oyunları)
//   (:no 90 hanın salonudur: 9 konuşma yeri, 60 dinleyen, herkes yazar)
//   POST /v1/han/masa/kur {davet?, ucret, bolus?, gizli?, istekNo, han?} → {masa, davetli, ucret, pay, para}  (boş masayı
//        özel açar, salondakileri çağırır; `ucret` istemcinin gösterdiği tutar, sunucununkiyle aynı değilse para çekilmez)
//   POST /v1/han/masa/yer {masa, istekNo, han?} → {}  (açık özel masadan yer ister; masanın sahibi içeride yanıtlar)
//   POST /v1/han/masa/davet {masa, davet, istekNo, han?} → {masa, davetli}  (oturduğu masaya salondan çağırır)
//   POST /v1/han/eylem {masa, tur, hedef?, olay?, sart?, istekNo} → {olay} (katılım listesiyle)
//   POST /v1/han/masa/:no/ses/oturum {}            → {ice}  (Faz 16 ses; Realtime yoksa 503 ses_kapali)
//   POST /v1/han/masa/:no/ses/yayin {sdp, mid}     → {sdp, yeniden, iz}  (yalnız oturan, susturulmamış, sesi kesilmemiş)
//   POST /v1/han/masa/:no/ses/dinle {izler}        → {sdp, yeniden, izler:[{mid, iz, hesap}]}  (ayaktakiler de dinler)
//   POST /v1/han/masa/:no/ses/anlas {sdp}          → {}  (çekilen izler için istemci answer'ı)
//   POST /v1/han/masa/:no/ses/kapat {mids?, sdp?, tum?} → {sdp}  (ses kaydedilmez; uygulama anahtarı istemciye gitmez)
//   POST /v1/han/ikram {masa, hedef, ikram, istekNo} → {ikram, fiyat, para, anons}  (ödeme YerlesimDO'da, teveccüh yazılır)
//   GET  /v1/han/pano → {ilanlar}; POST /v1/han/pano {metin, tur, istekNo}; POST /v1/han/pano/sil {ilan, istekNo}  (H10)
//   POST /v1/han/ziyafet {masa, istekNo} → {bedel, para, nam, anons}  (H7; bütün masaya; src/han/ziyafet.ts)
//   GET  /v1/barinma?dil=                → barınma: durum, konaklama, zincir (eşik/etki), misafirhane, odalar, tesis (Faz 14)
//   POST /v1/barinma/kira {oda, sure: 1|3|12, istekNo} → {kira, barinma, para}  (NPC hancı: akçe dünyadan çıkar)
//   POST /v1/barinma/tesis {istekNo}     → {tesis, barinma}  (imaret/zaviye, D-23 önerisi)
//   POST /v1/barinma/otomatik {mod: kapali|oda|tesis|uyar, istekNo} → {otomatik, barinma}
//   POST /v1/barinma/sandik {islem: koy|al, mal, adet, kalite?, istekNo} → {sandikIslem, sandik, envanter}  (H12)
//   POST /v1/barinma/emanet {istekNo}    → {emanet: {alinan}, sandik, envanter}  (han emaneti / sandık boşaltma)
//   POST /v1/barinma/gorusme {islem: davet|kabul|bitir|soz, hedef?, sart?, istekNo} → {gorusme, soz?}  (özel oda)
//   GET  /v1/donus?dil=                  → dönüş ekranı (yokluk, barınma, Hal, olanlar, tek dokunuş seçenekleri)
//   GET  /v1/debdebe                     → {acik, katalog, fiyatKademeleri, seviyeler, ben, sezon, armagan, paraliKutu:false} (Faz 11/15)
//   GET  /v1/debdebe/dene?urun=&dil=     → {urun, tur, gercekOyuncuYok, sahneler: [hanMasasi|sehirKapisi|profilKarti]}
//   POST /v1/debdebe/satin-al {urun, magaza: google|apple, makbuz, istekNo} → {urun, islem, verilen, tekrar, ben}
//   POST /v1/debdebe/kusan {yuva, urun|null, sira?, istekNo} → {kusanilan}
//   POST /v1/debdebe/armagan {urun, hedef, masa?, istekNo} → {urun, hedef, teveccuh, stok, gunluk, anons?}
//   POST /v1/debdebe/levha-gorunur {gorunur, istekNo} → {levhaGorunur}
//   GET  /v1/debdebe/levha               → Cömertler Levhası (yalnız adlar, alfabetik; tutar/sıra yok)
//   GET  /v1/debdebe/sezon               → Sezon Defteri (bedava + ücretli iz)
//   GET  /v1/debdebe/kisi/:id            → başkasının Debdebe görünüşü (kuşanılan, seviye etiketi, rozetler)
//   GET  /v1/topluluk?dil=               → meşrep, hami, ortak dertler (defter), şenlik (Cömertler Levhası), müdavim, zaviye, göstergeler (E5–E7)
//   POST /v1/mesrep {el, cesaret, gurur, istekNo} → {mesrep}  (her eksen bir uç ya da "orta"; etkiler yazılı)
//   POST /v1/hami {islem: teklif|iste|kabul|ret|birak, hedef, istekNo} → {bag, hami}  (hami akçe almaz, aşamada nam)
//   POST /v1/ortak-dert {dert, katki, mal?, adet?, istekNo} → {dert, katki (döküm), odul, basardi}
//   POST /v1/senlik {katki: yemek|sus|hayir, mal?, adet?, tutar?, istekNo} → {senlik, katki, odul}
//   POST /v1/hayrat {islem: yaptir, tur: cesme|imaret|fener} | {islem: sofra} + istekNo → {islem, bedel, nam, kademe?|moral?}
//   GET  /v1/yeralti?dil=                → gece işleri (kendi işleri, kararları, ortaklığı, ağacı) ve asayiş dosyaları (fail kimliği taşımaz)
//   POST /v1/yeralti {islem: isle|davet|kabul|ret|vazgec|izSil|yerineKoy|gozdagi|siyril|sus|itiraf|teslim|dugum|izSur|kurgu, ..., istekNo} → {sonuc} ya da {ortaklik}
//   POST /v1/koru {istekNo}              → {koru: {sonDikim, sonraki, yenilenen, pay?, kurallar}} (oduncu koru dikimi)
//   POST /v1/etkinlik {id, istekNo}      → {etkinlik, tur, odul, etkinlikler}  (canlı etkinliğe bir kez katılım; src/etkinlik/)
//   POST /v1/zaviye {islem: kur|davet|katil|reddet|ayril|cikar|yatir|ver|arma|oy, ..., istekNo} → {zaviye, zaviyeler}
//   GET  /v1/siyaset?bolge=&kayit=       → bölge, makamlar, seçimler, kasa/defter, meşruiyet, Sultanlık, Moğol, kayıt (Faz 7, src/siyaset/)
//   POST /v1/siyaset {islem: aday|adayCekil|oy|onay|yetki|itiraz|ozerklikCevap|ozerklikBirak, makam?, ..., istekNo} → {sonuc, gorunum}
//   GET  /v1/goc?hedef=                  → göç önizlemesi: kapılar (sırasıyla), uygun/engel, akçe ve envanter dökümü, soğuma, misafirhane, taşınan/kalan (D1)
//   POST /v1/goc {hedef, istekNo}        → {goc: {kaynak, hedef, id, yolBedeli, akce, tasinan, emanet}, profil}; yarıda kalırsa 409 goc_suruyor (sonraki istek sürdürür)
//   GET  /v1/goc/emanet → eski yerleşimdeki emanet önizlemesi {kaynak, emanet, tasinacak, kalacak, sinir, bedel}
//   POST /v1/goc/emanet {istekNo} → {emanet: {kaynak, bedel, tasinan, para, envanter}}; yarıda kalırsa 409 goc_suruyor
//   GET  /v1/kervan?hedef=&mallar=mal:adet,… → kapılar, engel, bedel, yük tavanı, aylık sayaç, hedefte tahmin (satış
//        dökümü + varış kotası), varış ayı, yoldakiler, geçerli fiyat haberi; hedefsiz: yalnız yoldakiler + haber
//   POST /v1/kervan {hedef, mallar: {mal: adet}, istekNo} → {kervan: {id, hedef, mallar, kalkisAyi, varisAyi}, bedel, aylik}
//   POST /v1/kervan/haber {istekNo}      → {haber: {ay, gecerli, yerlesimler: [{yerlesim, lonca, pahali}]}, yeni, bedel}
// Uzaklaştırılmış hesapta giriş dışındaki /v1/* uçları 403 {hata: "uzaklastirildi", bitis} döner.
//
// Yönetim (ana tasarım §7; oyuncu oturumundan ayrı yönetici belirteci, src/yonetim/kimlik.ts):
//   GET  /yonetim                        → tek sayfalık panel (HTML, sıkı CSP)
//   POST /yonetim/giris {idToken}        → {oturum, rol}
//   POST /yonetim/anahtar-giris {anahtar} → {oturum, rol: "kurucu"} (YONETIM_KURUCU_ANAHTARI tanımlıysa; yoksa 404)
//   GET  /v1/mulk                        → yuvalar (boş/sahipli, bedel), benim, çalıştığım, teklifler, edinim şartı, bekleyen transferler (Faz 12)
//   POST /v1/mulk/edin {tur: han|dukkan|atolye, istekNo} → {edinim, transferDurumu, para}  (akçe + nam ya da lonca; D-17)
//   GET  /v1/isletme/:id                 → panel (konuma ve yetkiye göre; dışarıdan vitrin)
//   GET  /v1/isletme/:id/devir           → devir önizlemesi: kasa, emanet, borç, sözleşmeler, sicil, sürüm
//   POST /v1/isletme/:id/<islem> {..., istekNo}: yatir {tutar} | cek {tutar} | emanet {yon, tutar} | ad {ad} |
//        tezyin {grup, secim} | fiyat {carpan} | kapi {acik} (yalnız han) | personel {islem, ...} | devir {islem: teklif|geri|kabul}
//        Tezgâh (Dilim 1): depo {yon: koy|al, mal, kalite?, adet} | raf {islem: koy|al|fiyat, ...} |
//        satinal {satir, adet, fiyat?} | devral {}
//        Atölye (Dilim 2): zanaat {meslek} | uret {tarif} | mesai {emek} | emir {islem: ac, tarif, kez | iptal, emir} |
//        toplu {siparis} | genislet {} (dükkân da)
//   GET  /v1/dukkanlar                   → yerleşimdeki dükkânlar (raf özeti, kepenk, devralma), yuva doluluğu, edinim bedeli
//   GET  /v1/atolyeler                   → yerleşimdeki atölyeler (zanaat, kepenk, devralma) ve toplu siparişler
//   GET  /v1/isletme/:id/tezgah          → raf (herkese); depo, gün sonu dökümü, izinler (yetkiliye)
//   GET  /v1/isletme/:id/onizle?mal&kalite&fiyat&adet → tahmini NPC payı ve adet (salt okuma)
//   GET|POST /yonetim/<uc>               → YONETIM_UCLARI (src/tipler.ts); kurallar src/yonetim/islem.ts
// Hata gövdesi {hata: kod}; metin istemcide çevrilir. Hız sınırı hesap başına HesapDO'da.

import { GoogleDogrulayici, GoogleHatasi, istemciKimlikleri } from "./google.ts";
import { dunyaCagir, hesapCagir, hesapKimligi, jsonYanit, yonetimCagir } from "./ic.ts";
import { OTURUM_YENI_BASLIGI, oturumDogrula, oturumOlustur, oturumYenile, sabitSurecliEsit, type OturumSonucu } from "./oturum.ts";
import { oyuncuOturumAnahtari } from "./dunya-surumu.ts";
import { girisIzleri, izOzeti } from "./kume-izi.ts";
import {
  basarili,
  hata,
  HATA_DURUMU,
  YONETIM_UCLARI,
  type Basarisiz,
  type Env,
  type GovdeliIslem,
  type BarinmaIslem,
  type HanedanIslem,
  type EkonomiIslem,
  type ToplulukIslem,
  type HataKodu,
  type HesapIleti,
  type DebdebeIslem,
  type Sonuc,
  type YoneticiKimligi,
  type YonetimUcu,
} from "./tipler.ts";
import { KURUCU_ANAHTAR_KIMLIGI, kurucuAnahtariAcik, yoneticiOturumuDogrula, yoneticiOturumuOlustur } from "./yonetim/kimlik.ts";
import { panelYaniti } from "./yonetim/panel.ts";
import { masayaYukselt } from "./han/ic.ts";
import type { MasaBileti, SesAlt } from "./han/tipler.ts";
import { realtimeAyari } from "./han/realtime.ts";

import { formOku, GOOGLE_FORM_EN_BUYUK, govdeDili, gizlilikSayfasi, hesapSilSayfasi, kosullarSayfasi, silOnaySayfasi, silSonucSayfasi, webDili, type WebDil } from "./web/sayfa.ts";
import { SILME_ONAY_METNI } from "./hesap/silme.ts";
import { takmaMetin } from "./takma.ts";
export { DunyaDO } from "./dunya-do.ts";
export { IsletmeDO } from "./isletme-do.ts";
export { HesapDO } from "./hesap-do.ts";
export { MasaDO } from "./masa-do.ts";
export { BolgeDO } from "./bolge-do.ts";
export { SultanlikDO } from "./sultanlik-do.ts";
export { YerlesimDO } from "./yerlesim-do.ts";
export { YonetimDO } from "./yonetim-do.ts";

const AZAMI_GOVDE = 16 * 1024;
const OTURUM_ANAHTARI_EN_KISA = 32;
const DAVET_YOLU = /^\/v1\/davet\/([^/]+)$/;
const KISI_YOLU = /^\/v1\/kisi\/([^/]+)$/;
const OYUNCU_YOLU = /^\/v1\/oyuncu\/([^/]+)$/;
const KUNYE_YOLU = /^\/v1\/kunye\/([^/]{1,32})$/;
const TEKLIF_CEVAP_YOLU = /^\/v1\/teklif\/([^/]+)\/cevap$/;
const MASA_YOLU = /^\/v1\/han\/masa\/([^/]+)\/baglan$/;
const SES_YOLU = /^\/v1\/han\/masa\/([^/]{1,8})\/ses\/(oturum|yayin|dinle|anlas|kapat)$/;
const DEBDEBE_KISI_YOLU = /^\/v1\/debdebe\/kisi\/([^/]+)$/;
const DEBDEBE_YAZMA: Readonly<Record<string, DebdebeIslem>> = {
  "/v1/debdebe/satin-al": "debdebeSatinAl",
  "/v1/debdebe/kusan": "debdebeKusan",
  "/v1/debdebe/armagan": "debdebeArmagan",
  "/v1/debdebe/levha-gorunur": "debdebeLevhaGorunur",
};
const ISLETME_YOLU = /^\/v1\/isletme\/([^/]{1,64})(?:\/([a-z]{1,16}))?$/;
const ISLETME_POST = new Set(["yatir", "cek", "emanet", "ad", "tezyin", "fiyat", "masa", "kapi", "personel", "devir", "depo", "raf", "satinal", "devral", "zanaat", "uret", "mesai", "emir", "toplu", "genislet"]);

/** Örnek yaşadıkça JWKS önbelleğini tutar. `fetch` çağrı anında çözülür (testte değiştirilebilir). */
const google = new GoogleDogrulayici({ fetch: (url) => fetch(url) });

function hataYaniti(kod: HataKodu): Response {
  return jsonYanit({ hata: kod }, Object.hasOwn(HATA_DURUMU, kod) ? HATA_DURUMU[kod] : 500);
}

function basarisizYanit(s: Basarisiz): Response {
  const durum = Object.hasOwn(HATA_DURUMU, s.hata) ? HATA_DURUMU[s.hata] : 500;
  return jsonYanit({ hata: s.hata, ...(s.bitis !== undefined ? { bitis: s.bitis } : {}), ...(s.kalanAy !== undefined ? { kalanAy: s.kalanAy } : {}) }, durum);
}

/** [PARAMETRE] `GET /v1/dunya` kenar önbelleği süresi (sn; 17 Kasım denetimi S4): herkese aynı özet, tek DO'ya yük binmez. */
export const DUNYA_ONBELLEK_SN = 45;

interface KenarOnbellegi {
  match(istek: Request): Promise<Response | undefined>;
  put(istek: Request, yanit: Response): Promise<void>;
}

/** Cloudflare `caches.default` (Node testlerinde yoksa önbelleksiz). */
function kenarOnbellegi(): KenarOnbellegi | undefined {
  const c = (globalThis as { caches?: { default?: KenarOnbellegi } }).caches;
  return c?.default;
}

async function dunyaOzeti(istek: Request, env: Env): Promise<Response> {
  const onbellek = kenarOnbellegi();
  const anahtar = new Request(new URL("/v1/dunya", istek.url).toString(), { method: "GET" });
  if (onbellek) {
    try {
      const v = await onbellek.match(anahtar);
      if (v) return v;
    } catch {
      // önbellek erişilemezse doğrudan DO'dan
    }
  }
  const sonuc = await dunyaCagir(env, { islem: "ozet" });
  if (!sonuc.ok) return basarisizYanit(sonuc);
  const govde = JSON.stringify(sonuc.deger);
  if (onbellek) {
    try {
      await onbellek.put(anahtar, new Response(govde, {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${DUNYA_ONBELLEK_SN}` },
      }));
    } catch {
      // en iyi çaba
    }
  }
  return jsonYanit(sonuc.deger);
}

function sonucYaniti<T>(sonuc: Sonuc<T>): Response {
  return sonuc.ok ? jsonYanit(sonuc.deger) : basarisizYanit(sonuc);
}

function oturumAnahtari(env: Env): string | undefined {
  const a = env.OTURUM_ANAHTARI;
  return a && a.length >= OTURUM_ANAHTARI_EN_KISA ? a : undefined;
}

/** Oyuncu belirteçlerinin anahtarı: dünya sürümüne bağlıdır (sürüm "1"de sırrın kendisi; src/dunya-surumu.ts). */
function oyuncuAnahtari(env: Env): string | undefined {
  const a = oturumAnahtari(env);
  return a ? oyuncuOturumAnahtari(a, env) : undefined;
}

/** Gövdeyi akış olarak okur; AZAMI_GOVDE baytı aşınca okumayı keser (undefined). Content-Length'e güvenmez. */
async function sinirliMetin(istek: Request): Promise<string | undefined> {
  if (!istek.body) return "";
  const okuyucu = istek.body.getReader();
  const parcalar: Uint8Array[] = [];
  let toplam = 0;
  for (;;) {
    const { done, value } = await okuyucu.read();
    if (done) break;
    toplam += value.byteLength;
    if (toplam > AZAMI_GOVDE) {
      await okuyucu.cancel().catch(() => undefined);
      return undefined;
    }
    parcalar.push(value);
  }
  const birlesik = new Uint8Array(toplam);
  let i = 0;
  for (const p of parcalar) {
    birlesik.set(p, i);
    i += p.byteLength;
  }
  return new TextDecoder().decode(birlesik);
}

async function govdeOku(istek: Request): Promise<Sonuc<Record<string, unknown>>> {
  if (Number(istek.headers.get("content-length") ?? 0) > AZAMI_GOVDE) return hata("govde_buyuk");
  const metin = await sinirliMetin(istek);
  if (metin === undefined) return hata("govde_buyuk");
  try {
    const v: unknown = JSON.parse(metin);
    if (typeof v === "object" && v !== null && !Array.isArray(v)) return basarili(v as Record<string, unknown>);
  } catch {
    // aşağıda
  }
  return hata("gecersiz_istek");
}

/** Bearer oturumunu doğrular; hesap kimliğini ve belirteçteki oturum sürümünü döndürür (sürüm HesapDO'da denetlenir). */
async function yetkilendir(istek: Request, env: Env): Promise<Sonuc<string> & { surum?: number; oturum?: Extract<OturumSonucu, { ok: true }> }> {
  const anahtar = oyuncuAnahtari(env);
  if (!anahtar) return hata("yapilandirma_eksik");
  const m = /^Bearer\s+(\S+)$/i.exec(istek.headers.get("authorization") ?? "");
  if (!m?.[1]) return hata("oturum_yok");
  const sonuc = await oturumDogrula(m[1], anahtar, Date.now());
  // Web'den hesap silme bileti (kısa ömürlü, aynı anahtarla imzalı) oturum değildir: uçlarda kullanılamaz, yenilenemez.
  if (sonuc.ok && sonuc.hesapId.startsWith(WEB_SIL_ONEK)) return hata("oturum_gecersiz");
  return sonuc.ok ? { ...basarili(sonuc.hesapId), surum: sonuc.surum, oturum: sonuc } : hata(sonuc.hata);
}

/** Bu işlemler oturumu kapatır: yanıtlarında belirteç yenilenmez. */
const YENILEMESIZ: ReadonlySet<string> = new Set(["oturumlariKapat", "hesapSil"]);

/**
 * Oturumu doğrular, iletiyi oyuncunun HesapDO'suna iletir. HesapDO sürümü onaylayıp başarılı yanıt verdiyse ve belirteç
 * ömrünün yarısını geçtiyse yanıta yenisi eklenir (`x-oturum-yeni`); reddedilen istek asla belirteç kazandırmaz.
 */
const MASA_YANITLARI: ReadonlySet<string> = new Set(["hanEylem", "hanIkram", "hanZiyafet", "hanSes", "debdebeArmagan"]);

async function hesaba(
  istek: Request,
  env: Env,
  ileti: (hesapId: string) => Promise<Sonuc<HesapIleti>> | Sonuc<HesapIleti>,
): Promise<Response> {
  const yetki = await yetkilendir(istek, env);
  if (!yetki.ok) return hataYaniti(yetki.hata);
  const hazir = await ileti(yetki.deger);
  if (!hazir.ok) return basarisizYanit(hazir);
  const sonuc = await hesapCagir(env, yetki.deger, { ...hazir.deger, oturumSurumu: yetki.surum ?? 0 });
  // Han masası yanıtları oyuncuları kimlikle anar: istemciye takma kimlik gider (src/takma.ts).
  const yanit = sonucYaniti(MASA_YANITLARI.has(hazir.deger.islem) ? (JSON.parse(takmaMetin(JSON.stringify(sonuc))) as typeof sonuc) : sonuc);
  const anahtar = oyuncuAnahtari(env);
  if (sonuc.ok && yetki.oturum && anahtar && !YENILEMESIZ.has(hazir.deger.islem)) {
    const yeni = await oturumYenile(yetki.oturum, anahtar, Date.now());
    if (yeni) yanit.headers.set(OTURUM_YENI_BASLIGI, yeni);
  }
  return yanit;
}

/** O4: istemcinin kalıcı rastgele kurulum kimliği (kişisel veri değil; uygulama kurulumunda bir kez üretilir). */
const KURULUM_DESENI = /^[A-Za-z0-9_-]{16,64}$/;
/** Gövdedeki kurulum kimliği (biçimsizse ya da yoksa yok sayılır; eski istemci girişi bozulmaz). */
function kurulumKimligi(ham: unknown): string | undefined {
  return typeof ham === "string" && KURULUM_DESENI.test(ham) ? ham : undefined;
}

/** [PARAMETRE] Test girişi (17 Kasım denetimi S5): IP başına saatte açılabilecek yeni hesap; cihaz başına dakikada deneme. */
export const TEST_HESAP_IP_SAATLIK = 5;
export const TEST_GIRIS_CIHAZ_DAKIKALIK = 10;
/** [PARAMETRE] Yeni test hesabında cihaz kimliğinin rastgele kısmı en az bu uzunluk (base64url; 22 ≈ 128 bit). */
export const TEST_CIHAZ_EN_AZ = 22;
/**
 * Güvenlik Y1: test girişi hız kovası tek örnekli YonetimDO'da kalıcıdır (isolate belleği her isolate'te ayrı sayardı).
 * Anahtar tuzlu özettir (ham IP/cihaz kimliği DO'ya gitmez). DO'ya ulaşılamazsa hata fırlar (500); giriş açılmaz.
 */
async function testKovaAl(env: Env, anahtar: string, pencereMs: number, sinir: number): Promise<boolean> {
  const r = await yonetimCagir<{ izin: boolean }>(env, { islem: "testKova", anahtar, pencereMs, sinir });
  return r.ok && r.deger.izin === true;
}

export async function testGiris(istek: Request, env: Env): Promise<Response> {
  // Kapalıysa uç dışarıdan görünmez. Açık tutulacaksa bu Worker yalnız test ortamı olmalıdır.
  const gizliKod = env.TEST_GIRIS_KODU;
  if (env.TEST_GIRIS_ACIK !== "1" || typeof gizliKod !== "string" || gizliKod.length < 32) {
    return hataYaniti("bulunamadi");
  }
  const govde = await govdeOku(istek);
  if (!govde.ok) return hataYaniti(govde.hata);
  const kod = govde.deger.kod;
  const cihazId = govde.deger.cihazId;
  if (typeof kod !== "string" || kod.length !== gizliKod.length || typeof cihazId !== "string"
    || !/^test-[A-Za-z0-9_-]{16,64}$/.test(cihazId)) return hataYaniti("gecersiz_istek");
  const kodBayt = new TextEncoder().encode(kod);
  const gizliBayt = new TextEncoder().encode(gizliKod);
  if (!sabitSurecliEsit(kodBayt, gizliBayt)) return hataYaniti("gecersiz_istek");
  const anahtar = oyuncuAnahtari(env);
  if (!anahtar) return hataYaniti("yapilandirma_eksik");

  // Cihaz kimliği yerel depoda üretilir; "test:" ad alanı Google sub'larıyla çakışmaz.
  const sub = `test:${cihazId}`;
  const hesapId = hesapKimligi(env, sub);
  if (!await testKovaAl(env, `cihaz:${await izOzeti(anahtar, "cihaz", cihazId)}`, 60_000, TEST_GIRIS_CIHAZ_DAKIKALIK)) return hataYaniti("hiz_siniri");
  type GirisYaniti = { profilVar: boolean; uzaklastirma?: { bitis: number | null }; oturumSurumu?: number };
  // Önce var olan hesap (eski kısa kimlikli hesaplar da girer); yoksa yeni hesap şartları ve IP kovası.
  // B3: hesap kümesi izi (IP'nin ve kurulum kimliğinin tuzlu özeti; ham değer saklanmaz). Test cihaz kimliği hesabın
  // kendisidir (sub), küme işareti taşımaz; ayrı kurulum kimliği (O4) aynı cihazdaki hesapları kümeler.
  const iz = await girisIzleri(anahtar, istek.headers.get("cf-connecting-ip"), kurulumKimligi(govde.deger.kurulum));
  let kayit = await hesapCagir<GirisYaniti>(env, hesapId, { islem: "giris", hesapId, sub, yeniYasak: true, iz });
  if (!kayit.ok && kayit.hata === "hesap_yok") {
    if (cihazId.length - "test-".length < TEST_CIHAZ_EN_AZ) return hataYaniti("gecersiz_istek");
    const ip = istek.headers.get("cf-connecting-ip") ?? "bilinmiyor";
    if (!await testKovaAl(env, `ip:${await izOzeti(anahtar, "ip", ip)}`, 3_600_000, TEST_HESAP_IP_SAATLIK)) return hataYaniti("hiz_siniri");
    kayit = await hesapCagir<GirisYaniti>(env, hesapId, { islem: "giris", hesapId, sub, iz });
  }
  if (!kayit.ok) return basarisizYanit(kayit);
  const oturum = await oturumOlustur(hesapId, anahtar, Date.now(), undefined, kayit.deger.oturumSurumu ?? 0);
  return jsonYanit({ oturum, profilVar: kayit.deger.profilVar, ...(kayit.deger.uzaklastirma ? { uzaklastirma: kayit.deger.uzaklastirma } : {}) });
}

async function giris(istek: Request, env: Env): Promise<Response> {
  const govde = await govdeOku(istek);
  if (!govde.ok) return hataYaniti(govde.hata);
  const idToken = govde.deger.idToken;
  if (typeof idToken !== "string" || idToken.length === 0 || idToken.length > 8192) {
    return hataYaniti("gecersiz_istek");
  }
  const kimlikler = istemciKimlikleri(env.GOOGLE_CLIENT_ID);
  const anahtar = oyuncuAnahtari(env);
  if (kimlikler.length === 0 || !anahtar) return hataYaniti("yapilandirma_eksik");

  let kimlik;
  try {
    kimlik = await google.dogrula(idToken, kimlikler);
  } catch (e) {
    if (e instanceof GoogleHatasi) {
      return hataYaniti(e.kod === "jwks" ? "google_erisilemiyor" : "google_gecersiz");
    }
    throw e;
  }

  const hesapId = hesapKimligi(env, kimlik.sub);
  const kayit = await hesapCagir<{ profilVar: boolean; uzaklastirma?: { bitis: number | null }; oturumSurumu?: number }>(env, hesapId, {
    islem: "giris",
    hesapId,
    sub: kimlik.sub,
    // B3 + O4: hesap kümesi izi (IP'nin ve kurulum kimliğinin tuzlu özeti; ham değer saklanmaz).
    iz: await girisIzleri(anahtar, istek.headers.get("cf-connecting-ip"), kurulumKimligi(govde.deger.kurulum)),
  });
  if (!kayit.ok) return basarisizYanit(kayit);
  const oturum = await oturumOlustur(hesapId, anahtar, Date.now(), undefined, kayit.deger.oturumSurumu ?? 0);
  const { profilVar, uzaklastirma } = kayit.deger;
  return jsonYanit({
    oturum,
    profilVar,
    ...(!profilVar && kimlik.ad ? { adOnerisi: kimlik.ad } : {}),
    ...(uzaklastirma ? { uzaklastirma } : {}),
  });
}

// ---------------------------------------------------------------- yönetim

/** Yönetici belirtecini doğrular (oyuncu belirteci burada geçmez). Rol burada değil, YonetimDO'da çözülür. */
async function yoneticiYetkilendir(istek: Request, env: Env): Promise<Sonuc<YoneticiKimligi>> {
  const anahtar = oturumAnahtari(env);
  if (!anahtar) return hata("yapilandirma_eksik");
  const m = /^Bearer\s+(\S+)$/i.exec(istek.headers.get("authorization") ?? "");
  if (!m?.[1]) return hata("oturum_yok");
  const s = await yoneticiOturumuDogrula(m[1], anahtar, Date.now());
  if (!s.ok) return hata(s.hata);
  return basarili({ eposta: s.eposta, sub: s.sub, hesap: hesapKimligi(env, s.sub), surum: s.surum });
}

async function yonetimGiris(istek: Request, env: Env): Promise<Response> {
  const govde = await govdeOku(istek);
  if (!govde.ok) return hataYaniti(govde.hata);
  const idToken = govde.deger.idToken;
  if (typeof idToken !== "string" || idToken.length === 0 || idToken.length > 8192) return hataYaniti("gecersiz_istek");
  const kimlikler = istemciKimlikleri(env.YONETIM_GOOGLE_CLIENT_ID);
  const anahtar = oturumAnahtari(env);
  if (kimlikler.length === 0 || !anahtar) return hataYaniti("yapilandirma_eksik");
  let kimlik;
  try {
    kimlik = await google.dogrula(idToken, kimlikler);
  } catch (e) {
    if (e instanceof GoogleHatasi) return hataYaniti(e.kod === "jwks" ? "google_erisilemiyor" : "google_gecersiz");
    throw e;
  }
  if (!kimlik.eposta) return hataYaniti("eposta_dogrulanmamis");
  if (kimlik.sub === KURUCU_ANAHTAR_KIMLIGI.sub) return hataYaniti("yetki_yok");
  const yonetici: YoneticiKimligi = { eposta: kimlik.eposta, sub: kimlik.sub, hesap: hesapKimligi(env, kimlik.sub) };
  const sonuc = await yonetimCagir<{ rol: string; oturumSurumu?: number }>(env, { islem: "giris", yonetici });
  if (!sonuc.ok) return basarisizYanit(sonuc);
  const oturum = await yoneticiOturumuOlustur({ sub: kimlik.sub, eposta: kimlik.eposta }, anahtar, Date.now(), sonuc.deger.oturumSurumu ?? 0);
  return jsonYanit({ oturum, rol: sonuc.deger.rol });
}

/**
 * POST /yonetim/anahtar-giris {anahtar}: Google girişi kurulana dek kurucu girişi. YONETIM_KURUCU_ANAHTARI tanımsız
 * ya da kısaysa yol yoktur (404). Karşılaştırma, IP başına deneme sınırı ve işlem kaydı YonetimDO'dadır.
 */
async function yonetimAnahtarGiris(istek: Request, env: Env): Promise<Response> {
  if (!kurucuAnahtariAcik(env.YONETIM_KURUCU_ANAHTARI)) return hataYaniti("bulunamadi");
  const anahtar = oturumAnahtari(env);
  if (!anahtar) return hataYaniti("yapilandirma_eksik");
  const govde = await govdeOku(istek);
  if (!govde.ok) return hataYaniti(govde.hata);
  const verilen = govde.deger.anahtar;
  if (typeof verilen !== "string" || verilen.length === 0 || verilen.length > 512) return hataYaniti("gecersiz_istek");
  // D4: YonetimDO'ya ve işlem kaydına ham IP değil, oyuncu küme iziyle aynı tuzlu özet gider (kume-izi.ts).
  const ip = await izOzeti(oyuncuAnahtari(env) ?? anahtar, "ip", istek.headers.get("cf-connecting-ip") ?? "bilinmiyor");
  const sonuc = await yonetimCagir<{ rol: string; oturumSurumu?: number }>(env, { islem: "anahtarGiris", ip, anahtar: verilen });
  if (!sonuc.ok) return basarisizYanit(sonuc);
  const oturum = await yoneticiOturumuOlustur(KURUCU_ANAHTAR_KIMLIGI, anahtar, Date.now(), sonuc.deger.oturumSurumu ?? 0);
  return jsonYanit({ oturum, rol: sonuc.deger.rol });
}

async function yonetimUcu(istek: Request, env: Env, uc: YonetimUcu, url: URL): Promise<Response> {
  if (istek.method !== YONETIM_UCLARI[uc]) return hataYaniti("yontem_yok");
  const yetki = await yoneticiYetkilendir(istek, env);
  if (!yetki.ok) return hataYaniti(yetki.hata);
  let govde: unknown;
  if (istek.method === "POST") {
    const g = await govdeOku(istek);
    if (!g.ok) return hataYaniti(g.hata);
    govde = g.deger;
  }
  const sorgu: Record<string, string | null> = {};
  for (const ad of ["ad", "hesap", "durum", "imlec", "no"]) {
    const d = url.searchParams.get(ad);
    if (d !== null) sorgu[ad] = d.slice(0, 128);
  }
  return sonucYaniti(await yonetimCagir(env, { islem: "yonet", yonetici: yetki.deger, uc, govde, sorgu }));
}

/** Han masasına WebSocket: oturum + HesapDO bileti (yaptırım, plaka), sonra MasaDO yükseltmesi. */
/** 4.9 Çoklu han: `?han=` sorgu parametresi (yoksa null → 1. han; doğrulama HesapDO/YerlesimDO'da). */
function hanSorgu(url: URL): string | null {
  const h = url.searchParams.get("han");
  return h === null ? null : h.slice(0, 4);
}

async function masaBaglan(istek: Request, env: Env, no: string, han: string | null = null): Promise<Response> {
  if ((istek.headers.get("upgrade") ?? "").toLowerCase() !== "websocket") return hataYaniti("yukseltme_gerekli");
  const yetki = await yetkilendir(istek, env);
  if (!yetki.ok) return hataYaniti(yetki.hata);
  const bilet = await hesapCagir<MasaBileti>(env, yetki.deger, { islem: "masaBilet", hesapId: yetki.deger, masa: no.slice(0, 8), han, oturumSurumu: yetki.surum ?? 0 });
  if (!bilet.ok) return basarisizYanit(bilet);
  return masayaYukselt(env, bilet.deger);
}

/** Gövdeli han POST iletisi. */
function hanGovdeli(istek: Request, env: Env, islem: "hanEylem" | "hanIkram" | "hanZiyafet" | "hanPanoYaz" | "hanPanoSil" | "hanMasaKur" | "hanMasaDavet" | "hanMasaYer"): Promise<Response> {
  return hesaba(istek, env, async (hesapId) => {
    const govde = await govdeOku(istek);
    return govde.ok ? basarili({ islem, hesapId, govde: govde.deger }) : govde;
  });
}

/** Gövdeli POST iletisi. */
function govdeli(istek: Request, env: Env, islem: GovdeliIslem | HanedanIslem | BarinmaIslem): Promise<Response> {
  return hesaba(istek, env, async (hesapId) => {
    const govde = await govdeOku(istek);
    return govde.ok ? basarili({ islem, hesapId, govde: govde.deger } as HesapIleti) : govde;
  });
}

/** Gövdeli kervan POST iletisi (D2). */
function kervanGovdeli(istek: Request, env: Env, islem: "kervanGonder" | "kervanHaber"): Promise<Response> {
  return hesaba(istek, env, async (hesapId) => {
    const govde = await govdeOku(istek);
    return govde.ok ? basarili({ islem, hesapId, govde: govde.deger }) : govde;
  });
}

/** Gövdeli topluluk POST iletisi (E5–E7). */
function toplulukGovdeli(istek: Request, env: Env, islem: ToplulukIslem): Promise<Response> {
  return hesaba(istek, env, async (hesapId) => {
    const govde = await govdeOku(istek);
    return govde.ok ? basarili({ islem, hesapId, govde: govde.deger }) : govde;
  });
}

/** Gövdeli ekonomi POST iletisi (Faz 6). */
function ekonomiGovdeli(istek: Request, env: Env, islem: EkonomiIslem): Promise<Response> {
  return hesaba(istek, env, async (hesapId) => {
    const govde = await govdeOku(istek);
    return govde.ok ? basarili({ islem, hesapId, govde: govde.deger }) : govde;
  });
}

async function yonlendir(istek: Request, env: Env): Promise<Response> {
  const url = new URL(istek.url);
  const yol = url.pathname;
  const yontem = istek.method;
  const dil = url.searchParams.get("dil");
  switch (yol) {
    case "/v1/test-giris":
      return yontem === "POST" ? testGiris(istek, env) : hataYaniti("yontem_yok");
    case "/v1/giris":
      return yontem === "POST" ? giris(istek, env) : hataYaniti("yontem_yok");
    case "/v1/dunya":
      return yontem === "GET" ? dunyaOzeti(istek, env) : hataYaniti("yontem_yok");
    case "/v1/profil":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "profil", hesapId }));
      if (yontem === "POST") {
        return hesaba(istek, env, async (hesapId) => {
          const govde = await govdeOku(istek);
          return govde.ok ? basarili({ islem: "profilOlustur", hesapId, govde: govde.deger }) : govde;
        });
      }
      return hataYaniti("yontem_yok");
    case "/v1/oturumlar/kapat":
      return yontem === "POST"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "oturumlariKapat", hesapId }))
        : hataYaniti("yontem_yok");
    case "/v1/davet":
      return yontem === "POST"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "davetOlustur", hesapId }))
        : hataYaniti("yontem_yok");
    case "/v1/yerlesim":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "yerlesim", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/olaylar":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "olaylar", hesapId, imlec: url.searchParams.get("imlec"), dil }))
        : hataYaniti("yontem_yok");
    case "/v1/eylem":
      return yontem === "POST" ? govdeli(istek, env, "eylem") : hataYaniti("yontem_yok");
    case "/v1/tanidik":
      return yontem === "POST" ? govdeli(istek, env, "tanidik") : hataYaniti("yontem_yok");
    case "/v1/meslek":
      return yontem === "POST" ? govdeli(istek, env, "meslek") : hataYaniti("yontem_yok");
    case "/v1/temel-is":
      return yontem === "POST" ? govdeli(istek, env, "temelIs") : hataYaniti("yontem_yok");
    case "/v1/ayak-isi":
      return yontem === "POST" ? govdeli(istek, env, "ayakIsi") : hataYaniti("yontem_yok");
    case "/v1/taban-al":
      return yontem === "POST" ? govdeli(istek, env, "tabanAl") : hataYaniti("yontem_yok");
    case "/v1/tarif":
      return yontem === "POST" ? govdeli(istek, env, "tarif") : hataYaniti("yontem_yok");
    case "/v1/beceri":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "beceri", hesapId, meslek: url.searchParams.get("meslek")?.slice(0, 32) ?? null }))
        : hataYaniti("yontem_yok");
    case "/v1/beceri/ogren":
      return yontem === "POST" ? govdeli(istek, env, "beceriOgren") : hataYaniti("yontem_yok");
    case "/v1/beceri/iptal":
      return yontem === "POST" ? govdeli(istek, env, "beceriIptal") : hataYaniti("yontem_yok");
    case "/v1/beceri/hizlandir":
      return yontem === "POST" ? govdeli(istek, env, "beceriHizlandir") : hataYaniti("yontem_yok");
    case "/v1/beceri/yeniden":
      return yontem === "POST" ? govdeli(istek, env, "beceriYeniden") : hataYaniti("yontem_yok");
    case "/v1/sat":
      return yontem === "POST" ? govdeli(istek, env, "sat") : hataYaniti("yontem_yok");
    case "/v1/siparis/teslim":
      return yontem === "POST" ? govdeli(istek, env, "siparisTeslim") : hataYaniti("yontem_yok");
    case "/v1/siparisler":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "siparisler", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/lonca":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "lonca", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/hanedan":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "hanedan", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/vasiyet":
      return yontem === "POST" ? govdeli(istek, env, "vasiyet") : hataYaniti("yontem_yok");
    case "/v1/devir/onizle":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "devirOnizle", hesapId, varis: url.searchParams.get("varis"), dil }))
        : hataYaniti("yontem_yok");
    case "/v1/devir":
      return yontem === "POST" ? govdeli(istek, env, "devir") : hataYaniti("yontem_yok");
    case "/v1/evlilik":
      return yontem === "POST" ? govdeli(istek, env, "evlilik") : hataYaniti("yontem_yok");
    case "/v1/evlilik/ayril":
      return yontem === "POST" ? govdeli(istek, env, "ayril") : hataYaniti("yontem_yok");
    case "/v1/kronik/yaz":
      return yontem === "POST" ? govdeli(istek, env, "kronikYaz") : hataYaniti("yontem_yok");
    case "/v1/kronik":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "kronik", hesapId, imlec: url.searchParams.get("imlec"), dil }))
        : hataYaniti("yontem_yok");
    // Topluluk (E5–E7): src/yerlesim/topluluk-uclar.ts
    case "/v1/topluluk":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "topluluk", hesapId, dil })) : hataYaniti("yontem_yok");
    // Suç ve asayiş (src/yerlesim/suc-uclar.ts)
    case "/v1/yeralti":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "yeraltiOku", hesapId, dil }));
      return yontem === "POST" ? toplulukGovdeli(istek, env, "yeralti") : hataYaniti("yontem_yok");
    case "/v1/mesrep":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "mesrep") : hataYaniti("yontem_yok");
    case "/v1/hami":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "hami") : hataYaniti("yontem_yok");
    case "/v1/ortak-dert":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "ortakDert") : hataYaniti("yontem_yok");
    case "/v1/koru":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "koru") : hataYaniti("yontem_yok");
    case "/v1/hayrat":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "hayrat") : hataYaniti("yontem_yok");
    case "/v1/senlik":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "senlik") : hataYaniti("yontem_yok");
    case "/v1/zaviye":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "zaviye") : hataYaniti("yontem_yok");
    case "/v1/etkinlik":
      return yontem === "POST" ? toplulukGovdeli(istek, env, "etkinlik") : hataYaniti("yontem_yok");
    // Ekonomi (Faz 6) ve hizmet pazarı (E4.3): src/yerlesim/ekonomi-uclar.ts
    case "/v1/hizmet":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "hizmet", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/hizmet/hazirla":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetHazirla") : hataYaniti("yontem_yok");
    case "/v1/hizmet/ilan":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetIlan") : hataYaniti("yontem_yok");
    case "/v1/hizmet/satin-al":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetIslem") : hataYaniti("yontem_yok");
    case "/v1/hizmet/geri":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetGeri") : hataYaniti("yontem_yok");
    case "/v1/hizmet/talep-teslim":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetTalepTeslim") : hataYaniti("yontem_yok");
    case "/v1/hizmet/gorev":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "hizmetGorev") : hataYaniti("yontem_yok");
    case "/v1/pazar":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "pazar", hesapId, mal: url.searchParams.get("mal"), dil }))
        : hataYaniti("yontem_yok");
    case "/v1/pazar/ilan":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "pazarIlan") : hataYaniti("yontem_yok");
    case "/v1/pazar/islem":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "pazarIslem") : hataYaniti("yontem_yok");
    case "/v1/pazar/geri":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "pazarGeri") : hataYaniti("yontem_yok");
    case "/v1/ismarlama":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "ismarlamalar", hesapId, dil }));
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "ismarla") : hataYaniti("yontem_yok");
    case "/v1/ismarlama/cevap":
      return yontem === "POST" ? ekonomiGovdeli(istek, env, "ismarlamaCevap") : hataYaniti("yontem_yok");
    case "/v1/levha":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "levha", hesapId, mal: url.searchParams.get("mal") }))
        : hataYaniti("yontem_yok");
    case "/v1/defter":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "defter", hesapId, ay: url.searchParams.get("ay") }))
        : hataYaniti("yontem_yok");
    case "/v1/barinma":
    case "/v1/donus": {
      const islem = yol === "/v1/barinma" ? "barinma" : "donus";
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem, hesapId, dil, ...(islem === "barinma" ? { han: hanSorgu(url) } : {}) })) : hataYaniti("yontem_yok");
    }
    case "/v1/barinma/kira":
      return yontem === "POST" ? govdeli(istek, env, "barinmaKira") : hataYaniti("yontem_yok");
    case "/v1/barinma/tesis":
      return yontem === "POST" ? govdeli(istek, env, "barinmaTesis") : hataYaniti("yontem_yok");
    case "/v1/barinma/otomatik":
      return yontem === "POST" ? govdeli(istek, env, "barinmaOtomatik") : hataYaniti("yontem_yok");
    case "/v1/barinma/sandik":
      return yontem === "POST" ? govdeli(istek, env, "barinmaSandik") : hataYaniti("yontem_yok");
    case "/v1/barinma/emanet":
      return yontem === "POST" ? govdeli(istek, env, "barinmaEmanet") : hataYaniti("yontem_yok");
    case "/v1/barinma/gorusme":
      return yontem === "POST" ? govdeli(istek, env, "barinmaGorusme") : hataYaniti("yontem_yok");
    case "/v1/sikayet":
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "sikayet", hesapId, govde: govde.deger }) : govde;
      });
    case "/v1/dostluk":
      return yontem === "POST" ? govdeli(istek, env, "dostluk") : hataYaniti("yontem_yok");
    case "/v1/teklif":
      return yontem === "POST" ? govdeli(istek, env, "teklif") : hataYaniti("yontem_yok");
    case "/v1/arabuluculuk":
      return yontem === "POST" ? govdeli(istek, env, "oyuncuArabuluculuk") : hataYaniti("yontem_yok");
    case "/v1/husumet":
      return yontem === "POST" ? govdeli(istek, env, "husumet") : hataYaniti("yontem_yok");
    case "/v1/engelle":
      return yontem === "POST" ? govdeli(istek, env, "engelle") : hataYaniti("yontem_yok");
    case "/v1/yalanla":
      return yontem === "POST" ? govdeli(istek, env, "yalanla") : hataYaniti("yontem_yok");
    case "/v1/vitrin":
      return yontem === "POST" ? govdeli(istek, env, "vitrin") : hataYaniti("yontem_yok");
    case "/v1/ucgen":
      if (yontem === "GET") {
        const q = url.searchParams;
        return hesaba(istek, env, (hesapId) => basarili({ islem: "ucgenOku", hesapId, npc: q.get("npc"), hedef: q.get("hedef"), dil }));
      }
      return yontem === "POST" ? govdeli(istek, env, "ucgen") : hataYaniti("yontem_yok");
    case "/v1/sakinler":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "sakinler", hesapId, imlec: url.searchParams.get("imlec") })) : hataYaniti("yontem_yok");
    case "/v1/gelen":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "gelen", hesapId, dil })) : hataYaniti("yontem_yok");
    case "/v1/duzen":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "duzenOku", hesapId }));
      return yontem === "POST" ? govdeli(istek, env, "duzen") : hataYaniti("yontem_yok");
    case "/v1/hesap/sil":
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "hesapSil", hesapId, govde: govde.deger }) : govde;
      });
    case "/v1/hesap/veri":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "hesapVeri", hesapId })) : hataYaniti("yontem_yok");
    case "/v1/onay":
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "onay", hesapId, govde: govde.deger }) : govde;
      });
    case "/gizlilik":
      return yontem === "GET" ? gizlilikSayfasi(env.ILETISIM_EPOSTA) : hataYaniti("yontem_yok");
    case "/kosullar":
      return yontem === "GET" ? kosullarSayfasi(env.ILETISIM_EPOSTA) : hataYaniti("yontem_yok");
    case "/hesap-sil":
      return yontem === "GET" ? hesapSilSayfasi(webDili(url, istek), undefined, 200, webGoogle(env, url)) : hataYaniti("yontem_yok");
    case "/hesap-sil/google":
      return yontem === "POST" ? webGoogleGiris(istek, env, url) : hataYaniti("yontem_yok");
    case "/hesap-sil/google/onay":
      return yontem === "POST" ? webGoogleSil(istek, env) : hataYaniti("yontem_yok");
    case "/hesap-sil/istek":
      return yontem === "POST" ? webSilmeIstegi(istek, env) : hataYaniti("yontem_yok");
    case "/v1/duyurular":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "duyurular", hesapId })) : hataYaniti("yontem_yok");
    case "/v1/numara":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "numara", hesapId })) : hataYaniti("yontem_yok");
    case "/v1/oyuncu-ara": {
      if (yontem !== "GET") return hataYaniti("yontem_yok");
      const q = url.searchParams;
      return hesaba(istek, env, (hesapId) => basarili({ islem: "oyuncuAra", hesapId, no: q.get("no"), ad: q.get("ad"), imlec: q.get("imlec") }));
    }
    case "/v1/siyaset":
      if (yontem === "GET") {
        return hesaba(istek, env, (hesapId) => basarili({ islem: "siyaset", hesapId, bolge: url.searchParams.get("bolge"), kayitSayfa: url.searchParams.get("kayit") }));
      }
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "siyasetYaz", hesapId, govde: govde.deger }) : govde;
      });
    // Göç (D1): src/goc-hesap.ts (HesapDO yürütür) ve src/yerlesim/goc.ts
    case "/v1/goc":
      if (yontem === "GET") {
        return hesaba(istek, env, (hesapId) => basarili({ islem: "gocOnizle", hesapId, hedef: url.searchParams.get("hedef")?.slice(0, 32) ?? null }));
      }
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "goc", hesapId, govde: govde.deger }) : govde;
      });
    case "/v1/goc/emanet":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "gocEmanetOnizle", hesapId }));
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "gocEmanet", hesapId, govde: govde.deger }) : govde;
      });
    // Kervan (D2): src/yerlesim/kervan-uclar.ts
    case "/v1/kervan":
      if (yontem === "GET") {
        return hesaba(istek, env, (hesapId) => basarili({
          islem: "kervan", hesapId, hedef: url.searchParams.get("hedef")?.slice(0, 32) ?? null, mallar: url.searchParams.get("mallar")?.slice(0, 512) ?? null,
        }));
      }
      return yontem === "POST" ? kervanGovdeli(istek, env, "kervanGonder") : hataYaniti("yontem_yok");
    case "/v1/kervan/haber":
      return yontem === "POST" ? kervanGovdeli(istek, env, "kervanHaber") : hataYaniti("yontem_yok");
    case "/v1/han":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "han", hesapId, dil, han: hanSorgu(url) })) : hataYaniti("yontem_yok");
    case "/v1/han/masalar":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "hanMasalar", hesapId })) : hataYaniti("yontem_yok");
    case "/v1/han/eylem":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanEylem") : hataYaniti("yontem_yok");
    case "/v1/han/ikram":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanIkram") : hataYaniti("yontem_yok");
    case "/v1/han/pano":
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "hanPano", hesapId, han: hanSorgu(url) }));
      return yontem === "POST" ? hanGovdeli(istek, env, "hanPanoYaz") : hataYaniti("yontem_yok");
    case "/v1/han/pano/sil":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanPanoSil") : hataYaniti("yontem_yok");
    case "/v1/han/masa/kur":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanMasaKur") : hataYaniti("yontem_yok");
    case "/v1/han/masa/davet":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanMasaDavet") : hataYaniti("yontem_yok");
    case "/v1/han/masa/yer":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanMasaYer") : hataYaniti("yontem_yok");
    case "/v1/han/ziyafet":
      return yontem === "POST" ? hanGovdeli(istek, env, "hanZiyafet") : hataYaniti("yontem_yok");
    case "/v1/debdebe":
    case "/v1/debdebe/levha":
    case "/v1/debdebe/sezon": {
      const islem = yol === "/v1/debdebe" ? "debdebe" : yol === "/v1/debdebe/levha" ? "debdebeLevha" : "debdebeSezon";
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem, hesapId })) : hataYaniti("yontem_yok");
    }
    case "/v1/debdebe/dene":
      return yontem === "GET"
        ? hesaba(istek, env, (hesapId) => basarili({ islem: "debdebeDene", hesapId, urun: url.searchParams.get("urun")?.slice(0, 40) ?? null, dil }))
        : hataYaniti("yontem_yok");
    case "/v1/mulk":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "mulk", hesapId, alt: "liste", dil })) : hataYaniti("yontem_yok");
    case "/v1/dukkanlar":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "mulk", hesapId, alt: "dukkanlar", dil })) : hataYaniti("yontem_yok");
    case "/v1/atolyeler":
      return yontem === "GET" ? hesaba(istek, env, (hesapId) => basarili({ islem: "mulk", hesapId, alt: "atolyeler", dil })) : hataYaniti("yontem_yok");
    case "/v1/mulk/edin":
      if (yontem !== "POST") return hataYaniti("yontem_yok");
      return hesaba(istek, env, async (hesapId) => {
        const govde = await govdeOku(istek);
        return govde.ok ? basarili({ islem: "mulk", hesapId, alt: "edin", govde: govde.deger }) : govde;
      });
    case "/yonetim":
    case "/yonetim/":
      return yontem === "GET" ? panelYaniti() : hataYaniti("yontem_yok");
    case "/yonetim/giris":
      return yontem === "POST" ? yonetimGiris(istek, env) : hataYaniti("yontem_yok");
    case "/yonetim/anahtar-giris":
      return yontem === "POST" ? yonetimAnahtarGiris(istek, env) : hataYaniti("yontem_yok");
  }
  if (Object.hasOwn(DEBDEBE_YAZMA, yol)) {
    if (yontem !== "POST") return hataYaniti("yontem_yok");
    const islem = DEBDEBE_YAZMA[yol]!;
    return hesaba(istek, env, async (hesapId) => {
      const govde = await govdeOku(istek);
      return govde.ok ? basarili({ islem, hesapId, govde: govde.deger }) : govde;
    });
  }
  const dk = DEBDEBE_KISI_YOLU.exec(yol);
  if (dk?.[1]) {
    if (yontem !== "GET") return hataYaniti("yontem_yok");
    const kisi = dk[1].slice(0, 16);
    return hesaba(istek, env, (hesapId) => basarili({ islem: "debdebeKisi", hesapId, kisi }));
  }
  if (yol.startsWith("/yonetim/")) {
    const uc = yol.slice("/yonetim/".length);
    return Object.hasOwn(YONETIM_UCLARI, uc) ? yonetimUcu(istek, env, uc as YonetimUcu, url) : hataYaniti("bulunamadi");
  }
  const isl = ISLETME_YOLU.exec(yol);
  if (isl?.[1]) {
    const isletme = isl[1];
    const alt = isl[2];
    if (alt === undefined || alt === "devir") {
      if (yontem === "GET") return hesaba(istek, env, (hesapId) => basarili({ islem: "mulk", hesapId, alt: alt ? "devirOnizle" : "panel", isletme, dil }));
      if (alt === undefined) return hataYaniti("yontem_yok");
    }
    // Tezgâh (Dilim 1): raf/depo görünümü ve fiyat önizlemesi (salt okuma; sorgu → gövde).
    if (alt === "tezgah" || alt === "onizle") {
      if (yontem !== "GET") return hataYaniti("yontem_yok");
      const p = url.searchParams;
      const govde = alt === "onizle" ? { mal: p.get("mal")?.slice(0, 24), kalite: Number(p.get("kalite") ?? 0), fiyat: Number(p.get("fiyat")), ...(p.get("adet") ? { adet: Number(p.get("adet")) } : {}) } : undefined;
      return hesaba(istek, env, (hesapId) => basarili({ islem: "mulk", hesapId, alt, isletme, dil, ...(govde ? { govde } : {}) }));
    }
    if (!ISLETME_POST.has(alt!)) return hataYaniti("bulunamadi");
    if (yontem !== "POST") return hataYaniti("yontem_yok");
    return hesaba(istek, env, async (hesapId) => {
      const govde = await govdeOku(istek);
      return govde.ok ? basarili({ islem: "mulk", hesapId, alt: alt as "yatir", isletme, govde: govde.deger }) : govde;
    });
  }
  const masa = MASA_YOLU.exec(yol);
  if (masa?.[1]) return yontem === "GET" ? masaBaglan(istek, env, masa[1], hanSorgu(url)) : hataYaniti("yontem_yok");
  const ses = SES_YOLU.exec(yol);
  if (ses?.[1] && ses[2]) {
    if (yontem !== "POST") return hataYaniti("yontem_yok");
    // Realtime yapılandırılmamışsa DO'lara hiç gitmeden kapalı döner.
    if (!realtimeAyari(env)) return hataYaniti("ses_kapali");
    const masaNo = ses[1];
    const alt = ses[2] as SesAlt;
    return hesaba(istek, env, async (hesapId) => {
      const govde = await govdeOku(istek);
      return govde.ok ? basarili({ islem: "hanSes", hesapId, masa: masaNo, alt, govde: govde.deger, han: hanSorgu(url) }) : govde;
    });
  }
  const kisi = KISI_YOLU.exec(yol);
  if (kisi?.[1]) {
    if (yontem !== "GET") return hataYaniti("yontem_yok");
    const ham = kisi[1];
    return hesaba(istek, env, (hesapId) => basarili({ islem: "kisi", hesapId, kisi: ham, dil }));
  }
  const kunye = KUNYE_YOLU.exec(yol);
  if (kunye?.[1]) {
    if (yontem !== "GET") return hataYaniti("yontem_yok");
    const numara = kunye[1];
    return hesaba(istek, env, (hesapId) => basarili({ islem: "kunye", hesapId, numara, dil }));
  }
  const oyuncu = OYUNCU_YOLU.exec(yol);
  if (oyuncu?.[1]) {
    if (yontem !== "GET") return hataYaniti("yontem_yok");
    const ham = oyuncu[1];
    return hesaba(istek, env, (hesapId) => basarili({ islem: "oyuncu", hesapId, oyuncu: ham, dil }));
  }
  const cevap = TEKLIF_CEVAP_YOLU.exec(yol);
  if (cevap?.[1]) {
    if (yontem !== "POST") return hataYaniti("yontem_yok");
    const teklif = cevap[1];
    return hesaba(istek, env, async (hesapId) => {
      const govde = await govdeOku(istek);
      return govde.ok ? basarili({ islem: "teklifCevap", hesapId, govde: { ...govde.deger, teklif } }) : govde;
    });
  }
  const davet = DAVET_YOLU.exec(yol);
  if (davet?.[1]) {
    if (yontem !== "GET") return hataYaniti("yontem_yok");
    const ham = davet[1];
    return hesaba(istek, env, (hesapId) => {
      try {
        return basarili({ islem: "davetCoz", hesapId, kod: decodeURIComponent(ham) });
      } catch {
        return hata("davet_gecersiz");
      }
    });
  }
  return hataYaniti("bulunamadi");
}

/**
 * 500 dönen beklenmedik hatanın Workers Logs kaydı: hata adı, mesajı, yöntem ve uç yolu. Kişisel veri ve sır
 * girmesin diye sorgu dizesi atılır, ilk iki kesimden (`/v1/<uç>`) sonraki yol kesimleri (kişi kimliği, davet kodu,
 * künye numarası) `:p` olur; mesaj 300 karakterle kısılır.
 */
export function hataKaydi(e: unknown, istek: Request): { ad: string; mesaj: string; yontem: string; yol: string } {
  let yol = "?";
  try {
    const kesim = new URL(istek.url).pathname.split("/");
    yol = kesim.map((k, i) => (i > 2 && k ? ":p" : k)).join("/");
  } catch {
    // Biçimsiz adres: yol bilinmiyor olarak kalır.
  }
  const ad = e instanceof Error ? e.name : typeof e;
  const mesaj = (e instanceof Error ? e.message : String(e)).slice(0, 300);
  return { ad, mesaj, yontem: istek.method, yol };
}

/** [PARAMETRE] Web Google silme bileti ömrü (ms). Bilet yalnız /hesap-sil/google/onay kabul eder. */
export const WEB_SIL_BILET_MS = 10 * 60_000;
/** Bilet hesap kimliğinin öneki: oyuncu API'sinde (Bearer) geçersizdir (DO kimliği bu önekle çözülmez). */
const WEB_SIL_ONEK = "websil:";

/** /hesap-sil sayfasındaki GIS bölümü: `HESAP_SIL_GOOGLE_CLIENT_ID` tanımlıysa. */
function webGoogle(env: Env, url: URL): { istemci: string; giris: string } | undefined {
  const istemci = istemciKimlikleri(env.HESAP_SIL_GOOGLE_CLIENT_ID)[0];
  return istemci ? { istemci, giris: `${url.origin}/hesap-sil/google` } : undefined;
}

function cerezAl(istek: Request, ad: string): string | undefined {
  for (const p of (istek.headers.get("cookie") ?? "").split(";")) {
    const i = p.indexOf("=");
    if (i > 0 && p.slice(0, i).trim() === ad) return p.slice(i + 1).trim();
  }
  return undefined;
}

/**
 * POST /hesap-sil/google (GIS login_uri): `credential` (Google kimlik belirteci) + `g_csrf_token` (çerez ile gövde
 * eşleşmeli; GIS çift gönderim). Belirteç sunucuda doğrulanır (src/google.ts); hesap bulunursa onay sayfası ve kısa
 * ömürlü silme bileti döner. Silme bu adımda yapılmaz.
 */
async function webGoogleGiris(istek: Request, env: Env, url: URL): Promise<Response> {
  const govde = await formOku(istek, ["credential", "g_csrf_token", "dil"], GOOGLE_FORM_EN_BUYUK);
  const dil = govdeDili(govde?.dil, istek);
  const kimlikler = istemciKimlikleri(env.HESAP_SIL_GOOGLE_CLIENT_ID);
  const anahtar = oyuncuAnahtari(env);
  if (!kimlikler.length || !anahtar || !webGoogle(env, url)) return silSonucSayfasi(dil, "googleHata", 503);
  const csrf = typeof govde?.g_csrf_token === "string" ? govde.g_csrf_token : "";
  const cerez = cerezAl(istek, "g_csrf_token") ?? "";
  const enc = new TextEncoder();
  if (!csrf || !cerez || !sabitSurecliEsit(enc.encode(csrf), enc.encode(cerez))) return silSonucSayfasi(dil, "googleHata", 400);
  const belirtec = typeof govde?.credential === "string" ? govde.credential : "";
  if (!belirtec || belirtec.length > 8192) return silSonucSayfasi(dil, "googleHata", 400);
  let kimlik;
  try {
    kimlik = await google.dogrula(belirtec, kimlikler);
  } catch (e) {
    if (e instanceof GoogleHatasi) return silSonucSayfasi(dil, "googleHata", 400);
    throw e;
  }
  const hesapId = hesapKimligi(env, kimlik.sub);
  const ozet = await hesapCagir<{ olusturma: number }>(env, hesapId, { islem: "yonetimOzet", hesapId });
  if (!ozet.ok) return silSonucSayfasi(dil, "hesapYok", 404);
  const profil = await hesapCagir<{ ad?: string }>(env, hesapId, { islem: "profil", hesapId }).catch(() => null);
  const ad = profil?.ok && typeof profil.deger.ad === "string" ? profil.deger.ad : "—";
  const bilet = await oturumOlustur(WEB_SIL_ONEK + hesapId, anahtar, Date.now(), WEB_SIL_BILET_MS);
  return silOnaySayfasi(dil, ad, bilet);
}

/** POST /hesap-sil/google/onay {bilet, onay=1}: bilet doğrulanır, HesapDO'da uygulama içi silmeyle aynı akış yürür. */
async function webGoogleSil(istek: Request, env: Env): Promise<Response> {
  const govde = await formOku(istek, ["bilet", "onay", "dil"]);
  const dil: WebDil = govdeDili(govde?.dil, istek);
  const anahtar = oyuncuAnahtari(env);
  if (!anahtar) return silSonucSayfasi(dil, "googleHata", 503);
  const bilet = typeof govde?.bilet === "string" ? govde.bilet : "";
  const d = bilet ? await oturumDogrula(bilet, anahtar, Date.now()) : ({ ok: false, hata: "oturum_gecersiz" } as const);
  if (!d.ok) return silSonucSayfasi(dil, d.hata === "oturum_suresi_doldu" ? "biletDoldu" : "googleHata", 400);
  if (!d.hesapId.startsWith(WEB_SIL_ONEK)) return silSonucSayfasi(dil, "googleHata", 400);
  const hesapId = d.hesapId.slice(WEB_SIL_ONEK.length);
  if (govde?.onay !== "1") return silOnaySayfasi(dil, "—", bilet, true);
  // istekNo biletten türer: aynı biletle tekrar gönderilen form aynı silme sonucunu alır.
  const iz = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bilet)));
  const istekNo = "websil-" + [...iz.slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await hesapCagir<{ silindi: true }>(env, hesapId, { islem: "hesapSil", hesapId, govde: { onay: SILME_ONAY_METNI, istekNo } });
  if (r.ok) return silSonucSayfasi(dil, "silindi");
  return r.hata === "hesap_yok" ? silSonucSayfasi(dil, "hesapYok", 404) : silSonucSayfasi(dil, "hata", 500);
}

/** POST /hesap-sil/istek: girişsiz silme isteği → YonetimDO kuyruğu; yanıt aynı sayfa + durum notu. */
async function webSilmeIstegi(istek: Request, env: Env): Promise<Response> {
  const govde = await formOku(istek);
  const dil = govdeDili(govde?.dil, istek);
  if (!govde) return hesapSilSayfasi(dil, "hata", 400);
  const ip = istek.headers.get("cf-connecting-ip") ?? "bilinmiyor";
  const r = await yonetimCagir(env, { islem: "silmeIstegi", ip, govde });
  if (r.ok) return hesapSilSayfasi(dil, "alindi");
  return r.hata === "hiz_siniri" || r.hata === "kuyruk_dolu" ? hesapSilSayfasi(dil, "sinir", 429) : hesapSilSayfasi(dil, "hata", 400);
}

/**
 * Zorunlu güncelleme kapısı (ENGEL 3): ISTEMCI_EN_AZ > 0 iken /v1 istekleri `x-istemci-surum` başlığı (WebSocket'te
 * `?surum=`) bu değerin altındaysa ya da hiç yoksa 426 `guncelleme_gerekli` alır. Yönetim ve web sayfaları etkilenmez.
 */
export function surumEngeli(istek: Request, url: URL, env: Env): Response | undefined {
  if (!url.pathname.startsWith("/v1/")) return undefined;
  const enAz = Number(env.ISTEMCI_EN_AZ ?? 0);
  if (!Number.isSafeInteger(enAz) || enAz <= 0) return undefined;
  const ham = istek.headers.get("x-istemci-surum") ?? url.searchParams.get("surum");
  if (ham !== null && /^[0-9]{1,9}$/.test(ham) && Number(ham) >= enAz) return undefined;
  return jsonYanit({ hata: "guncelleme_gerekli", enAz }, HATA_DURUMU.guncelleme_gerekli);
}

export default {
  async fetch(istek: Request, env: Env): Promise<Response> {
    try {
      const engel = surumEngeli(istek, new URL(istek.url), env);
      if (engel) return engel;
      return await yonlendir(istek, env);
    } catch (e) {
      console.error("sunucu_hatasi", JSON.stringify(hataKaydi(e, istek)));
      return hataYaniti("sunucu_hatasi");
    }
  },
};
