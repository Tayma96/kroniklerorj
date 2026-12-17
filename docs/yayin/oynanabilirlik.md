# Oynanabilirlik denetimi — tek oyunculu ve çevrimiçi (16 Aralık 2026)

Statik okuma; cihazda görülmedi. Satır numaraları o günkü `apk` kopyasına göre.

## Özet
- Çekirdek döngü sağlam (ay kararı, danışan sesler, şans etiketi, mersiye, vâris; çevrimiçide "Şimdi" rehberi ve Dönüş ekranı).
- En büyük açık **tek oyunculunun ilk 10 dakikası**: ilk ekranda karar yok, öğretici tek satır, 7–12 yaşta "sonraki adım" yok, ilk başarım en erken 13 yaşta.
- Çevrimiçi: han masaları yalnız oyuncuyla doluyor (az oyuncuyla yalnızlık); barınma zinciri yokken can/kondisyon düşürüyor (yokluk cezası); Debdebe ile beceri süresi kısaltma altyapısı (parayla atlama riski).

## 1. Tek oyunculu ilk 10 dakika
- Yaratma 3 adım (`yeni-oyun.tsx:42-44`) → sinema → ana ekran, 7 yaşında başlangıç (`game.ts:4003`).
- Tabiat/ocak seçiminin etkisi önizlenmiyor (`yeni-oyun.tsx:373,380`).
- İlk ekranda karar yok: `newGame` ay sahnesi kurmuyor (`game.ts:3999-4022`), ama şerit "aşağıdan bir çocukluk anı seç" diyor (`i18n.tsx:2663`, `index.tsx:434`).
- Çocuklukta ayların ~%46'sı boş (`events.ts:1693-1707`); ilk "vay" anı şansa kalmış.
- Öğretici: `TutorialModal` ve `sp.tut.b2–b6` kullanılmıyor; uzun basma (6 ay) görünmez (`_layout.tsx:129-131`); 13 yaşta menüye birden 7 kart (`menu-data.ts:19,33-46`).
- Çocukken `ayNotu` yok (`game.ts:3103`); Görevler çocukta boş (`gorevler.tsx:25-42`); ilk başarım 13 yaş + meslek (`game.ts:12529`).
- Terk noktaları: kart bulunamayan ilk ekran, ardışık boş aylar, 8–11 yaş boşluğu, 13 yaş menü patlaması.

## 2. Çevrimiçi ilk 10 dakika
- İyi: varış kartı (`varis.tsx:139-151`), "Şimdi" rehberi (`lib/online/simdi-rehber.tsx:56-78`), 6 günlük öğrenme dönemi hedefleri (`yasam.tsx:79-108`).
- Boş dünya: masalarda NPC yok (`han/ikram.ts:1`), boş masa metni; rehber handan ancak 3+ kişide söz ediyor.
- İlk gün insan bağı yok; Yaşam ekranında 10 panel alt alta (`yasam.tsx:183-310`).
- Beceri hızlandırma kaynağında `debdebe` (`yerlesim/beceri.ts:34-36`) → parayla atlama.
- "KAÇTI" etiketi (`i18n-sayfa/online2.ts:128,139`) FOMO dili.
- Barınma: 24 sa sonra Evsiz (kondisyon −20/ay), 72 sa sonra can −15/ay (`yerlesim/barinma.ts:5-7,56-63`), uyku kademesi 30 gün → yokluk cezası.

## 3. Zorluk ve sürtünme
- Gençlik orta yaştan daha boş (eğri ters; `events.ts:1696`). Tekrar koruması son 6 kart. 5 bedelsiz kart (`events.ts:39,48,66,75,84`).
- Ana ekranda yalnız Sağlık/Güç/Zekâ/Akçe (`index.tsx:393-398`); seçenekte şans "%X", statın adı yok (`home-mockup-ui.tsx:75`).
- Gündem içerikleri gizli sayfada (`index.tsx:533-740`).
- Başarımlar anlık durumdan hesaplanıyor (`game.ts:12528-12641`), görülen küme yalnız bellekte (`index.tsx:153-162`).

## 4. Tutma kancaları
| Vade | Var | Eksik |
|---|---|---|
| Kısa | Ay kararı, danışan, şans etiketi, mersiye | Çocukta ay notu; "bu geri dönecek" izi; uzun basma ipucu |
| Orta | Niyet, hüner, mektep→icazet→usta kapısı, rakip | Kademeye kalan mesafe; yıllık hedef |
| Uzun | Vâris, nesil, kronik/roman | Ocak namı/gelenek (F7) |
| Sosyal (çevrimiçi) | Gelen, tanıdık, gerilimler, masa oyunları | NPC dolgusu; ilk gün insan bağı |

Yıl karnesinde delta ve "gelecek yıl" yok. Dönüş ekranı yargılamıyor ama önce barınma krizi gösteriyor.

## 5–6. Görünürlük ve hissiyat
- Görevler yalnız bekleyen işler; ana ekranda kısayolu yok. Başarım bildirimi ham Türkçe.
- Mikro an/kan defteri/destan seçimleri yalnız "tap" titreşimi; divanda yalnız 0. seçenek ses çalıyor (`index.tsx:586,612,638,663`). Çevrimiçide ses modülü hiç kullanılmıyor. Kervan rotası 9.5–10.5 pt.

> **Berkay kararı (17 Aralık):** 9. maddedeki Debdebe süre satışı ve yokluk kaybı bilinçli gelir/tasarım kararlarıdır; kaldırılmaz. Yalnız "KAÇTI" dili ve oyuncuya ne kaybettiğinin açıkça gösterilmesi gibi şeffaflık iyileştirmeleri düşünülebilir.

## 7. Öneriler — yayından ÖNCE
1. İlk ay garantili çocukluk kartı; ilk 6 ayda boş payı 0.2 (K).
2. Bağlamsal öğretici: 5 tek seferlik şerit (ilk ilerleme, ilk karar, 3. ayda uzun basma, 13 yaş, ilk açlık) (K).
3. Çocukluğa ay notu (sıradaki mektep kartı, 12 yaş yol kararı, 13'te usta kapısı) (K).
4. Ana ekranda "Sıradaki adım" (en çok 3 öneri; çevrimiçi `useSimdiOnerileri` deseni) (O).
5. Yıl karnesinde değişim + "gelecek yıl" satırı (K).
6. Sonuç kartında "Bu seçim hatırlanacak" iz rozeti; `kok` tarih/kronikte de (K).
7. Tabiat/ocak seçiminde etki çipleri (K).
8. 13 yaş "Reşit oldun" açılım anı + yeni kartlara bir kerelik rozet (K).
9. Çevrimiçi: Debdebe süre kısaltmasını kaldır; barınma can kaybı çevrimdışıyken işlemesin / uyku 72 saat; "KAÇTI" → nötr dil (K–O, ilke 6 zorunlu).
10. Çevrimiçi: boş hana NPC müdavimler (tek replik, ödülsüz) (O).
Ek: başarım bildirimi çevirisi + kalıcı görülen kümesi; çevrimiçiye ses köprüsü.

## Yayından SONRA
F7 Ocak; 5 sekmeli gezinme; stat adlı şans etiketi; hayat boyu "görüldü" kaydı ve "sessiz ay" satırı; kademe ilerleme çubuğu; çevrimiçi Yaşam sadeleşmesi; Dönüş ekranında önce "seni arayanlar"; kapalı testte onaylı terk hunisi.

Doğrulanmadı: 2–6. günlerde rehber içeriği, başarım rafında ilerleme göstergesi, han haritasında NPC. Gerçek eğlence için 5–10 kişilik cihaz denemesi şart.
