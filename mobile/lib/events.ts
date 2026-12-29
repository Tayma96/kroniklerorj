// İkilemler — ay ilerlerken çıkan anlatısal seçimler. Saf veri; etki applyDilemma ile uygulanır.
import { esirYollari, kacisSansi, ataKapisi, ataKapisiGoruldu, esYabanci, izBaslik, GURES_KART, guresSansi, MEVSIM_AY, enTaze, kartTaze, kartGoruldu, kapiKartId, buAyKarar, GameState, Delta, Player, effEtki, statEtki, Opportunity, opportunitiesFor, kapiyaGelen, donumAni, inJail, acikIpler, senlikAni, kirilmaSahnesi, KirSahne, mektepSahnesi, husumetSahnesi, kancaSahnesi, KancaId } from "./game";

export interface Choice { label: string; delta: Delta; result: string; rk?: string; sans?: number; risk?: { taban: number; ticaret?: number; zeka?: number; kayip: Delta; metin: string }; gercek?: Delta; } // rk: sonuç metni anahtarı (riskli yolun kötü sonucu) · sans: görünür başarı şansı % · risk: kart açılırken zar atılır (şans = taban + ticaret×beceri + zekâ×stat), tutmazsa kayıp uygulanır · gercek: uygulanacak delta (delta kartta gösterilen)
export interface Dilemma {
  id: string; title: string; text: string; icon: string;
  when?: (p: Player, s?: GameState) => boolean;
  identity?: boolean; // kimliğe (nam/korku/şeref/şöhret) tepki veren olay — daha sık çıkar
  not?: string; // kartın altına düşen çevrilmiş not (ör. kilitli hüner yolu ipucu)
  choices: Choice[];
}

// Evlat adları ölümden sonra soy kaydı olarak kalır. Güncel aile sahneleri yalnız yaşayan kimlikleri sayar;
// s verilmeden yapılan veri/test sorgularında eski Player davranışı korunur.
const yasayanEvlatSayisi = (p: Player, s?: GameState): number => !s ? p.children.length : p.children.filter((name) => {
  const id = p.child_ids?.[name], k = id ? s.pop?.k[id] : undefined; return !k || k.ol == null;
}).length;
const yasayanTorunSayisi = (p: Player, s?: GameState): number => {
  if (!s) return p.grandchildren?.length || 0;
  const ids = p.grandchild_ids || []; if (!ids.length) return p.grandchildren?.length || 0;
  return ids.filter((id) => !s.pop?.k[id] || s.pop.k[id].ol == null).length;
};

export const DILEMMAS: Dilemma[] = [
  {
    id: "emanet_kese", icon: "coins", title: "Emanet Kese",
    text: "Bir yolcu geçen bahar sana ağzı mühürlü bir kese emanet edip yola düştü; dönmedi. Bugün kapına kardeşiyim diyen biri geldi — yüzü benziyor ama anlattığı tarif tutmuyor.",
    when: (p) => p.age >= 30,
    choices: [
      { label: "Keseyi teslim et", delta: { honor: 4 }, result: "Keseyi verdin. Adam mührü kırınca içinden çıkan mektupta senin adın yazılıydı: kardeşim gelirse tereddütsüz ver, o yüzden sana bıraktım. Emanete hıyanet etmeyenin adı keseden ağır tartar." },
      { label: "Kanıt iste, keseyi bekle", delta: { honor: -1, reputation: 1 }, result: "Adamı boş çevirdin; üç hafta sonra elinde kadı mührüyle döndü, keseyi öyle aldı. Kimse sana kötü diyemedi ama kapıda bekletilen bakış aklından çıkmadı." },
    ],
  },
  {
    id: "kuyudaki_oglak", icon: "bucket", title: "Kuyudaki Oğlak",
    text: "Komşunun oğlağı kör kuyuya düştü; meleme sesi taş duvarlarda yankılanıyor. Başına toplananlar birbirine bakıyor — ip senin elinde, kuyu dar ve karanlık.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "İpi beline dola, kuyuya in", delta: { honor: 3, health: -4 }, result: "Dizlerin sıyrıldı ama oğlak kucağında çıktın; alkışlar kuyudan derindi. Komşu akşam kapına bir tas süt bıraktı — kuyu karanlıktı, hatırası aydınlık." },
      { label: "İpi uzat, başkası insin", delta: { reputation: -1 }, result: "İp elden ele dolaştı, sonunda bir çoban çocuğu indi. Oğlak kurtuldu; herkes çocuğu övdü. İpin sahibi olduğunu hatırlayan az oldu." },
    ],
  },
  {
    id: "gece_misafiri", icon: "house", title: "Gece Misafiri",
    text: "Fırtınalı gece kapın çalındı: sırılsıklam bir yolcu, tanımadığın bir yüz. 'Han dolu, dam akıyor' diyor; rüzgâr lafını bölüyor.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "Kapıyı aç, ocağın başına al", delta: { honor: 3, reputation: 1, money: -8 }, result: "Yolcu ısındı, sabah dua edip gitti. Bir hafta sonra handa bir yabancı hesabını ödedi: 'O geceki ekmeğin karşılığı' dedi." },
      { label: "Kapıyı açma, hanın yolunu göster", delta: { honor: -2, fear: 1 }, result: "Yolcu karanlığa yollandı; sabah komşular fırtınada kapı kapı dolaşan adamı konuşuyordu. Gözler bir an sana kaydı." },
    ],
  },
  {
    id: "son_soz", icon: "tombstone", title: "Son Söz",
    text: "Eski bir hasmın ölüm döşeğindeymiş; adamları kapına geldi: 'Seni çağırıyor. Helallik istiyor.' Aranızdaki defter eski ama kapanmamış.",
    when: (p) => p.age >= 60,
    choices: [
      { label: "Git, helalleş", delta: { honor: 4 }, result: "Başucuna oturdun; iki eski düşman güldü de ağladı da. Adam üç gün sonra göçtü; cenazesinde ön safta sen vardın." },
      { label: "Gitme; defter çoktan kapandı de", delta: { honor: -3, fear: 1 }, result: "Gitmedin. Adam göçtü; helalleşmenin cevabı sende kaldı — vermesi artık mümkün değil, taşıması senin." },
    ],
  },
  {
    id: "yarim_ekmek", icon: "bread", title: "Yarım Ekmek",
    text: "Fırın kapanırken son ekmeği sen kaptın; arkandaki ırgat elleri boş kaldı. 'Evde dört boğaz var' dedi, sesi yorgundu.",
    when: (p) => p.age >= 20,
    choices: [
      { label: "Ekmeği ikiye böl", delta: { honor: 3, reputation: 1, health: -1 }, result: "Yarım ekmek ikram değil ortaklıktı; ırgat ertesi gün tezgâhına bir avuç leblebi bıraktı. Yarımın bereketi bütünden çok tuttu." },
      { label: "Kendi hakkın, yürü", delta: { honor: -2, fear: 1, health: 1 }, result: "Ekmek sıcaktı, yol kısaydı; ama fırın önündeki bakış sofrana kadar geldi. O akşam kimse afiyet olsun demedi." },
    ],
  },
  {
    id: "eski_rakip", icon: "coins", title: "Eski Rakip",
    text: "Gençliğinde seni pazarda aldatan eski rakibin kapında; eli titriyor: 'Oğlum hasta, kimsem kalmadı. Borç istemeye yüzüm yok ama geldim.'",
    when: (p) => p.age >= 50,
    choices: [
      { label: "Eskiyi anma, borç ver (−60)", delta: { money: -60, honor: 3 }, result: "Keseyi uzatırken 'faizi yok, vadesi yok' dedin. Adam kapıdan çıkarken otuz yıllık yük de omzundan indi — seninki de." },
      { label: "Kapıyı yüzüne kapa", delta: { honor: -2, fear: 1 }, result: "Kapı kapandı; içerisi ısınmadı. Gece boyunca kapının ardındaki ayak sesini dinledin — gitmişti, ama sesi kalmıştı." },
    ],
  },
  {
    id: "dusen_kese", icon: "coins", title: "Düşen Kese",
    text: "Handa bir yolcu kalkarken kuşağından kesesi düştü; kimse görmedi — senden başka. Yolcu kapıya yürüyor.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Koşup keseyi ver", delta: { honor: 3, reputation: 2 }, result: "Yolcu keseyi göğsüne bastırdı: 'Bu para bir yetimin çeyiziydi.' Adını sordu; vermedin. O gece han senin hikâyenle uyudu." },
      { label: "Ayağınla üstüne bas, bekle", delta: { money: 40, honor: -3 }, result: "Yolcu gitti, kese kaldı. Akçe keseden çıktı ama kesenin kokusu üstüne sindi; handa biri seni görmüş meğer." },
    ],
  },
  {
    id: "bag_cocugu", icon: "leaf", title: "Bağdaki Çocuk",
    text: "Kuytudaki bağda bir çocuk yakaladın: koynunda iki salkım, gözünde korku. 'Anam hasta, canı üzüm istedi' diyor.",
    when: (p) => p.age >= 35,
    choices: [
      { label: "Bir salkım da sen kes, yolla", delta: { honor: 3, reputation: 1 }, result: "Çocuğun koynuna bir salkım daha koydun: 'Anana selam söyle.' Ertesi hafta kapında bir çömlek turşu duruyordu — kimin bıraktığı belliydi." },
      { label: "Kulağından tutup babasına götür", delta: { fear: 2, reputation: -1 }, result: "Baba çocuğu payladı, sana diş gösterdi. Bağdan artık kimse üzüm çalmıyor; ama selamını alan da azaldı." },
    ],
  },
  {
    id: "kuyu_sirasi", icon: "house", title: "Kuyu Sırası",
    text: "Kurak yazda mahalle kuyusu sırayla çekiliyor; senin gece sıranı zengin komşu satın almak istiyor — bahçesi susuz kalmasın diye.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "Sırayı sat", delta: { money: 15, honor: -2 }, result: "Akçe cebe, kova komşuya. Onun gülleri açtı, senin testin yarım kaldı; çeşme başında kimse bir şey demedi ama herkes biliyordu." },
      { label: "Sıra herkesin sırası", delta: { honor: 3 }, result: "Komşu dudak büktü, kese kapandı. Ama kuraklık bitene dek çeşme başında sana selam ilk verildi." },
    ],
  },
  {
    id: "tuz_yolu", icon: "coins", title: "Tuz Yolu",
    text: "Tuz kervanı kestirme diye tarlanın içinden geçmek istiyor; kervanbaşı bedel sayıyor ama tekerler ekini çiğneyecek.",
    when: (p) => p.age >= 35,
    choices: [
      { label: "Geçit ver, bedeli al", delta: { money: 30, reputation: -2 }, result: "Kervan geçti, kese doldu; ardında iki iz kaldı — biri tarlada, biri komşuların dilinde." },
      { label: "Yolu sınırdan dolandır", delta: { reputation: 2, honor: 2 }, result: "Kervanbaşı homurdanıp saptı; ekin ayakta kaldı. Hasatta o kervanbaşı tuzun hasını önce senin kapına indirdi." },
    ],
  },
  {
    id: "iki_yetim", icon: "scroll-open", title: "İki Yetim",
    text: "İki yetim kardeş, dedelerinin bağ tapusu için kapında — belge sende emanet. Okuryazar olan ağabey, defteri kendine okutmak için bahşiş fısıldıyor.",
    when: (p) => p.age >= 58,
    choices: [
      { label: "Belgeyi ikisine de açıkla", delta: { honor: 3, reputation: 2 }, result: "Tapu yüksek sesle okundu, bağ ikiye bölündü. Küçük kardeş kapıdan çıkarken elini öptü; bahşişten kıymetli." },
      { label: "Bahşişi al, defteri ağabeye oku", delta: { money: 20, honor: -3 }, result: "Defter fısıltıyla okundu, bağın iyi yarısı ağabeye yazıldı. Küçüğün payına taşlık düştü; sana da uykusuz bir iki gece." },
    ],
  },
  {
    id: "genc_seyyar", icon: "coins", title: "Seyyarın Sandığı",
    text: "Bir seyyar, kervandan 'düşmüş' malları yarı fiyatına fısıldıyor. Kâr kapıda — menşei sorma, diyor.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "Ucuza kap, aynı gün sat", delta: { money: 10, honor: -3, nam: { zalim: 1 } }, result: "Mal elden ele, kâr kesene. Ama çarşıda biri malı tanıdı; adın 'sorgusuz alan' diye anıldı bir süre." },
      { label: "Uzak dur", delta: { honor: 3 }, result: "Sandık kapandı, seyyar yürüdü. Ertesi hafta zaptiye aynı sandığı ararken senin kapına uğramadı bile." },
    ],
  },
  {
    id: "orta_cirak_hata", icon: "anvil", title: "Çırağın Hatası",
    text: "Komşu dükkânın çırağı ağır bir bileziği eğmiş; ustası görürse kovulacak. Senden iki şey istiyor: ödünç akçe ve sükût.",
    when: (p) => p.age >= 25,
    choices: [
      { label: "Gizlice yardım et", delta: { money: -25, reputation: 1, nam: { comert: 2 } }, result: "Bilezik gece onarıldı, usta hiç bilmedi. Çırak borcunu taksitle getirdi; gözlerindeki minnet faizden kıymetli." },
      { label: "Ustaya söyle", delta: { honor: 2, fear: 1 }, result: "Usta önce köpürdü, sonra bileziği birlikte düzelttiler: 'Zanaat hatadan öğrenilir.' Çırak sana bir daha aynı gözle bakmadı." },
    ],
  },
  {
    id: "gec_kutuk", icon: "house", title: "Kütük Payı",
    text: "Meydanda devrilen koca çınarın kütüğünü mahalle paylaşamıyor; ihtiyar heyeti hakemliği sana bıraktı: 'Sen böl, biz susalım.'",
    when: (p) => p.age >= 55,
    choices: [
      { label: "Marangoza ver, meydana sedir olsun", delta: { reputation: 3, fame: 1 }, result: "Kütük rendelendi, meydana üç kollu bir sedir kuruldu. Şimdi herkes çınarın gölgesinde değil, tahtında oturuyor — hakemin adı sedirle anılıyor." },
      { label: "Yoksullara kışlık odun dağıt", delta: { money: -10, honor: 2, nam: { comert: 2 } }, result: "Baltalar indi, çınar kırk haneye kış oldu. Meydan boş kaldı ama kırk bacada duman tütüyor; dualar hakemin." },
    ],
  },
  // ── Orta yaş / yaşlılık / ekonomik kriz ikilemleri (Vercel life_events_v2 boşluğu) ──
  {
    id: "gec_cesme", icon: "house", title: "Adsız Çeşme",
    text: "Loncan, meydanda senin adını taşıyacak bir çeşme yaptırmak istiyor; taşın yarısı senin kesenden. Ad mı kalsın, su mu?",
    when: (p) => p.age >= 55,
    choices: [
      { label: "Adını ver, keseni aç", delta: { money: -40, fame: 4, nam: { comert: 2 } }, result: "Çeşme yükseldi; mermerine adın kazındı. Su içen herkes adını okuyor — kimi dua ediyor, kimi 'gösteriş' diyor." },
      { label: "Adsız kalsın", delta: { honor: 5, nam: { dindar: 2 } }, result: "Su aktı, ad kalmadı. Yalnız taşçı biliyor kimin yaptırdığını — bir de sen. Bazı hayırlar sessiz akar." },
    ],
  },
  {
    id: "gec_hesap", icon: "scroll", title: "Eski Hesap",
    text: "Gençken haksızlık ettiğin birinin oğlu kapında: babası ölmüş, defterinde senin adın yazılıymış. Ne gençsin ne de o mesele taze — ama kapıda duruyor.",
    when: (p) => p.age >= 60,
    choices: [
      { label: "Helallik dile", delta: { money: -20, honor: 6, reputation: 2 }, result: "Başını eğdin, hakkı teslim ettin; oğlan keseden çok sözüne baktı. Kapıdan giderken 'babam duysaydı yeterdi' dedi." },
      { label: "Geçmişi göm", delta: { fear: 2, nam: { zalim: 1 } }, result: "Kapıyı yavaşça kapadın; mesele dışarıda kaldı. Ama o defter bir yerde durdukça, kapı da arada bir çalınacak." },
    ],
  },
  {
    id: "orta_borc", icon: "coins", title: "Borç Tuzağı",
    text: "İşler kötü; bir tefeci ağır faizle borç öneriyor. Kese şişer ama zincir de gelir.",
    when: (p) => p.age >= 25,
    choices: [
      { label: "Borcu al", delta: { money: 40, fear: 2, nam: { capkin: 1 } }, result: "Keseyi aldın; şimdilik rahatladın ama tefecinin gözü artık üstünde." },
      { label: "Dişini sık", delta: { honor: 4 }, result: "Borca bulaşmadın; karın aç ama boynun dik kaldı." },
    ],
  },
  {
    id: "orta_tefeci", icon: "skull", title: "Tefecinin Yolu",
    text: "Eline geçen parayı faizle işletmen öneriliyor. Kazanç tatlı, ama lanet de ağır.",
    when: (p) => p.age >= 28,
    choices: [
      { label: "Faizle işlet", delta: { money: 35, reputation: -6, nam: { zalim: 6 } }, result: "Paran para doğurdu; ama mahallede adın 'kan emici'ye çıktı." },
      { label: "Helalinden kazan", delta: { honor: 6, nam: { dindar: 3 } }, result: "Doğru yoldan şaşmadın; kesen ince, vicdanın temiz." },
    ],
  },
  {
    id: "orta_vergi", icon: "scroll", title: "Vergi Tahsildarı",
    text: "Tahsildar kapına dayandı; hesapta olmayan bir vergi istiyor. Rüşvetle de kapatılır.",
    when: (p) => p.age >= 25,
    choices: [
      { label: "Avucuna sıkıştır", delta: { money: -25, reputation: 2 }, result: "Birkaç akçeyle meseleyi kapattın; tahsildar güler yüzle gitti." },
      { label: "Diren", delta: { fear: 4, honor: 5, reputation: -2 }, result: "Boyun eğmedin; tahsildar diş gıcırdatarak çekildi, ama defterine yazdı." },
    ],
  },
  {
    id: "orta_usta", icon: "anvil", title: "Ustanın Azarı",
    text: "Bir büyüğün, herkesin içinde seni haksız yere azarladı. Kan beynine sıçradı.",
    when: (p) => p.age >= 16 && p.age < 50,
    choices: [
      { label: "Sus, geç", delta: { honor: 3, nam: { mert: 2 } }, result: "Dilini tuttun; olgunluğun konuştu, içindeki fırtınayı yuttun." },
      { label: "Dik dur", delta: { fear: 5, reputation: -3, honor: 2 }, result: "Karşılık verdin; kimi 'küstah' dedi, kimi 'yürekli' — ama kimse unutmadı." },
    ],
  },
  {
    id: "orta_miras", icon: "scroll-open", title: "Miras Kavgası",
    text: "Bir akrabanın ardından miras paylaşımı kızıştı. Hakkını istersen aile dağılabilir.",
    when: (p) => p.age >= 45,
    choices: [
      { label: "Hakkını al", delta: { money: 60, reputation: -4 }, result: "Payını söke söke aldın; kesen doldu ama sofranda birkaç yüz eksildi." },
      { label: "Feragat et", delta: { honor: 10, nam: { comert: 5 } }, result: "Hakkından vazgeçtin; 'gönlü zengin' diye anıldın, akraban minnettar kaldı." },
    ],
  },
  {
    id: "kriz_kitlik", icon: "healing", title: "Kıtlık Kapıda",
    text: "Hasat tutmadı, kıtlık söylentileri dolaşıyor. Elindeki erzakı saklayıp vurgun yapabilirsin.",
    when: (p) => p.age >= 18,
    choices: [
      { label: "Stokla, pahalı sat", delta: { money: 45, reputation: -8, nam: { zalim: 5 } }, result: "Aç günlerde erzakı katmerli sattın; kasan doldu, halkın lanetini aldın." },
      { label: "Komşunla paylaş", delta: { money: -15, honor: 8, reputation: 6, nam: { comert: 6 } }, result: "Ekmeğini böldün; o kış kimse senin kapından aç dönmedi." },
    ],
  },
  // ── Yaşam evresi çeşitliliği (çocukluk/gençlik/yetişkinlik/yaşlılık) ──
  {
    id: "cocuk_kus", icon: "healing", title: "Yaralı Kuş",
    text: "Kanadı kırık bir kuş yuvadan düşmüş, çırpınıyor.",
    when: (p) => p.age < 13,
    choices: [
      { label: "Bağrına bas, iyileştir", delta: { honor: 4, hunger: -5, nam: { dindar: 2 } }, result: "Günlerce besledin; kanadı tutunca gökyüzüne saldın." },
      { label: "Doğaya bırak", delta: {}, result: "Kaderine bıraktın; tabiatın işine karışmadın." },
    ],
  },
  {
    id: "cocuk_yalan", icon: "scroll", title: "Küçük Bir Yalan",
    text: "Kırdığın testiyi soruyorlar; suç başkasına atılabilir.",
    when: (p) => p.age >= 7 && p.age < 13,
    choices: [
      { label: "Doğruyu söyle", delta: { honor: 6, reputation: 2 }, result: "Azar işittin ama dürüstlüğün konuşuldu." },
      { label: "Sus, üstüne atma", delta: { honor: -3, nam: { zalim: 1 } }, result: "Kurtuldun; ama içinde küçük bir leke kaldı." },
    ],
  },
  {
    id: "genc_ilkask", icon: "ring", title: "İlk Sevda",
    text: "Gönlün birine kaydı; çarşıda her gün yolunu gözlüyorsun.",
    when: (p) => p.age >= 14 && p.age < 22 && !p.married,
    choices: [
      { label: "İçini dök", delta: { nam: { capkin: 4 } }, result: "Yüreğini açtın; kabul de gelse ret de, delikanlılığın damga vurdu." },
      { label: "İçine at", delta: { honor: 2 }, result: "Sözü yuttun; sevda içinde bir türkü gibi kaldı." },
    ],
  },
  {
    id: "genc_meydan", icon: "crossed-swords", title: "Meydan Okuma",
    text: "Mahallenin kabadayısı seni er meydanına çağırıyor; herkes bakıyor.",
    when: (p) => p.age >= 15 && p.age < 26,
    choices: [
      { label: "Meydanı kabul et", delta: { health: -6, honor: 8, fear: 3 }, result: "Yumruk yedin yumruk attın; kazan ya da kaybet, korkak demediler." },
      { label: "Geç, oyununa gelme", delta: { honor: -2 }, result: "Bilgece geçtin; kimi 'akıllı' dedi, kimi yan baktı." },
    ],
  },
  {
    id: "yetiskin_ortaklik", icon: "coins", title: "Ortaklık Teklifi",
    text: "Bir tüccar seni ortaklığa çağırıyor; kâr da var, batma riski de.",
    when: (p) => p.age >= 22 && p.age < 55,
    choices: [
      { label: "Ortak ol", delta: { money: 30, fear: 1 }, result: "Sermayeni kattın; talih yâr olursa kazanırsın." },
      { label: "Tek başına yürü", delta: { honor: 2 }, result: "Riske girmedin; kendi yağınla kavruldun." },
    ],
  },
  {
    id: "yasli_vasiyet", icon: "scroll-open", title: "Vasiyet Vakti",
    text: "Yaşın ilerledi; biriktirdiğini ne yapacağını düşünüyorsun.",
    when: (p) => p.age >= 55,
    choices: [
      { label: "Bir kısmını hayra ver", delta: { money: -25, honor: 10, nam: { comert: 6, dindar: 3 } }, result: "Yoksulun duasını aldın; adın hayırla anılacak." },
      { label: "Hepsini vârise sakla", delta: { money: 10 }, result: "Her akçeyi soyuna sakladın; bereketi onlara kalsın." },
    ],
  },
  // ── Yol/yolcu karşılaşmaları (Vercel travel_rework yolcu profilleri) — çok-seçimli ──
  {
    id: "yol_dervis", icon: "prayer-beads", title: "Yolda Bir Derviş",
    text: "Tozlu yolda bir derviş yanına ilişti; gözleri derin, sözü az.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Sohbetine kulak ver", delta: { honor: 4, nam: { dindar: 3 } }, result: "Birkaç hikmet sözü gönlüne işledi; içine bir huzur doldu." },
      { label: "Yoluna devam et", delta: { money: 4 }, result: "Selam verip geçtin; aklın işindeydi." },
    ],
  },
  {
    id: "yol_kacak", icon: "coins", title: "Kaçak Tüccar",
    text: "Bir kaçak tüccar, gümrüksüz malı yarı fiyatına fısıldıyor.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "Ucuza kap", delta: { money: 20, fear: 1, nam: { zalim: 2 } }, result: "Kelepir malı aldın; ama bu işin ucu yanabilir." },
      { label: "Bulaşma", delta: { honor: 3 }, result: "Temiz kaldın; kese ince ama vicdan rahat." },
    ],
  },
  {
    id: "yol_asker", icon: "crossed-swords", title: "Yaşlı Bir Gazi",
    text: "Yol kenarında bir gazi, eski seferlerini anlatıyor.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Anlattıklarını dinle", delta: { stat_points: 1 }, result: "Savaş hilelerini dinledin; bir şeyler öğrendin (özellik puanı)." },
      { label: "Vaktin yok", delta: { money: 4 }, result: "Başınla selam verip geçtin." },
    ],
  },
  {
    id: "yol_haydut", icon: "skull", title: "Yol Kesen",
    text: "Daracık geçitte bir haydut yolunu kesti: 'Geçiş parası!'",
    when: (p) => p.age >= 15,
    choices: [
      { label: "Bahşişi ver", delta: { money: -15 }, result: "Birkaç akçeyle başını derde sokmadan geçtin." },
      { label: "Diren", delta: { health: -8, honor: 6, fear: 3 }, result: "Diretip yumruk salladın; hırpalandın ama boyun eğmedin." },
    ],
  },
  // ── Yaşam olayı genişlemesi (Vercel life_events/life_events_v2 ruhu): zayıf katmanlar ──
  {
    id: "cocuk_kavga", icon: "crossed-swords", title: "Mektepte Kavga",
    text: "Çelimsiz bir sıra arkadaşını iri bir çocuk itip kakıyor; gözleri sana çevrildi.",
    when: (p) => p.age >= 7 && p.age < 13,
    choices: [
      { label: "Zayıfı savun", delta: { health: -5, honor: 8, reputation: 3 }, result: "Önüne dikildin; biraz hırpalandın ama o çocuk seni hiç unutmayacak." },
      { label: "Karışma", delta: { honor: -3 }, result: "Başını önüne eğip geçtin; içinde bir burukluk kaldı." },
    ],
  },
  {
    id: "cocuk_kese", icon: "coins", title: "Çamurda Bir Kese",
    text: "Çamurun içinde küçük bir kese buldun. Uzaktan bir adam sana bakıyor gibi.",
    when: (p) => p.age < 13,
    choices: [
      { label: "Cebe at", delta: { money: 12, honor: -6, reputation: -2 }, result: "Keseyi sakladın; o bakışlar aklından çıkmadı." },
      { label: "Sahibini ara", delta: { honor: 8, reputation: 4 }, result: "Keseyi sahibine ulaştırdın; 'dürüst çocuk' diye anıldın." },
    ],
  },
  {
    id: "cocuk_cirak", icon: "anvil", title: "Ustanın Teklifi",
    text: "Mahallenin ustası sana çıraklık öneriyor — ama oyun zamanından olacaksın.",
    when: (p) => p.age >= 9 && p.age < 13,
    choices: [
      { label: "Çıraklığı kap", delta: { stat_points: 1, honor: 2 }, result: "Küçük yaşta el emeğine giriştin; akranların oynarken sen öğrendin." },
      { label: "Çocukluğunu yaşa", delta: { health: 2 }, result: "Şimdilik oyunu seçtin; çocukluk bir kez yaşanır." },
    ],
  },
  {
    id: "yetiskin_kumar", icon: "coins", title: "Hanın Arka Odası",
    text: "Hanın arka odasındaki zar masasına davet edildin. Kazanç da var, rezalet de.",
    when: (p) => p.age >= 16,
    choices: [
      { label: "Masaya otur", delta: { money: 18, fear: 1, nam: { capkin: 2 } }, result: "Zarlar senden yana döndü bu gece; ama masanın sahibi yüzünü belledi." },
      { label: "Kalkıp git", delta: { honor: 3 }, result: "Kumara bulaşmadın; kesen ince ama vicdanın rahat." },
    ],
  },
  {
    id: "yetiskin_yangin", icon: "healing", title: "Komşunun Yangını",
    text: "Komşunun ahırı tutuşmuş; alevler yükseliyor, herkes donakalmış.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Kova taşı", delta: { health: -8, honor: 10, reputation: 6 }, result: "Ateşe daldın, kova taşıdın; köy o geceyi hâlâ anlatıyor." },
      { label: "Uzaktan seyret", delta: { honor: -5, reputation: -3 }, result: "Kıpırdamadın. O gece duran biri olarak hatırlanacaksın." },
    ],
  },
  {
    id: "yasli_hac", icon: "prayer-beads", title: "Hac Kervanı",
    text: "Bir kervan hac yoluna düşüyor. Katılmak ister misin? Yol uzun ve zahmetli.",
    when: (p) => p.age >= 45,
    choices: [
      { label: "Yola düş", delta: { money: -40, honor: 8, nam: { dindar: 6 } }, result: "Zahmetli yolu göze aldın; döndüğünde adın 'hacı' diye anıldı." },
      { label: "Şimdilik kalma", delta: {}, result: "Yol bir başka bahara kaldı; niyetin kalbinde duruyor." },
    ],
  },
  {
    id: "yasli_torun", icon: "scroll-open", title: "Torunun Merakı",
    text: "Torunun dizine oturmuş geçmişini soruyor: 'Sen gençken nasıldın?'",
    when: (p, s) => p.age >= 50 && yasayanTorunSayisi(p, s) > 0,
    choices: [
      { label: "Hikâyeni anlat", delta: { honor: 4, reputation: 2 }, result: "Geçmişini anlattın; gözleri parladı, adın bir kuşak daha yaşayacak." },
      { label: "Geçiştir", delta: { health: 2 }, result: "'Çok şey yaşadım' deyip geçtin; kimi sır mezara gider." },
    ],
  },
  {
    id: "yasli_miras", icon: "coins", title: "Mirasın Gölgesi",
    text: "Evlatların, sen henüz hayattayken mirası konuşmaya başladı. Kulağına geldi.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Adilce paylaştır", delta: { honor: 6, reputation: 3 }, result: "Herkese hakkını açıkça söyledin; ocakta huzur kaldı." },
      { label: "Sırrını koru", delta: { fear: 4, nam: { zalim: 2 } }, result: "Ağzını sıkı tuttun; belirsizlik onları hizada tutuyor." },
    ],
  },
  // ── Fraksiyon haftalık sahneleri (Vercel faction_surface ensure_weekly_scene) — yalnız lonca üyesine ──
  {
    id: "frak_gorev", icon: "scroll-open", title: "Loncadan Gizli Bir İş",
    text: "Loncan senden el altından bir iş istiyor: rakip bir tezgâhın defterine göz atıp haber getir.",
    when: (p) => p.faction != null && p.age >= 13,
    choices: [
      { label: "Üstlen", delta: { standing: 12, reputation: -2, money: 14 }, result: "İşi sessizce hallettin; loncada sözün biraz daha geçer oldu." },
      { label: "Geri çevir", delta: { standing: -4, honor: 3 }, result: "Bu işe bulaşmadın; loncadakiler hafif somurttu ama vicdanın rahat." },
    ],
  },
  {
    id: "frak_cekisme", icon: "crossed-swords", title: "Lonca İçinde Çekişme",
    text: "İki kıdemli üye loncanın yönü için çekişiyor; ikisi de senden destek bekliyor.",
    when: (p) => p.faction != null && p.age >= 13,
    choices: [
      { label: "Güçlüden yana ol", delta: { standing: 10, honor: -4 }, result: "Kazanan tarafa yaslandın; mevkin yükseldi ama bazı gözler sana soğudu." },
      { label: "Tarafsız kal", delta: { reputation: 2 }, result: "İki tarafı da idare ettin; kimseyi küstürmeden sıyrıldın." },
    ],
  },
  {
    id: "frak_dedikodu", icon: "speaker", title: "Lonca Sırrı",
    text: "Bir lonca kardeşi sana rakip loncanın zayıf anını fısıldıyor. Bu bilgi koz olabilir.",
    when: (p) => p.faction != null && p.age >= 13,
    choices: [
      { label: "Bilgiyi kullan", delta: { money: 22, standing: 6, honor: -3 }, result: "Sırrı kendi çıkarına çevirdin; kesen şişti, ama ağzın da bağlı kalmalı." },
      { label: "Sırrı sakla", delta: { honor: 6, standing: 3 }, result: "Lafı kendine sakladın; lonca kardeşin güvenini kazandın." },
    ],
  },
  {
    id: "dilenci", icon: "prayer-beads", title: "Yol Kenarında Bir Dilenci",
    text: "Titreyen elini sana uzatan yaşlı bir dilenci, bir lokma ekmek diliyor.",
    choices: [
      { label: "Sadaka ver (−5 akçe)", delta: { money: -5, honor: 6, reputation: 2 }, result: "Dilenciye sadaka verdin; içinden bir ferahlık geçti." },
      { label: "Yanından geç", delta: { honor: -3 }, result: "Başını çevirip geçtin. Bakışları arkandan geldi." },
    ],
  },
  {
    id: "kese", icon: "coins", title: "Yerde Bir Kese",
    text: "Çamurun içinde, ağzı akçeyle dolu bir kese buldun. Sahibi görünürde yok.",
    choices: [
      { label: "Cebe at", delta: { money: 30, honor: -8, reputation: -4 }, result: "Keseyi cebe attın. Akçe akçedir; ama vicdanın bir an sızladı." },
      { label: "Sahibini ara", delta: { honor: 10, reputation: 6 }, result: "Keseyi sahibine ulaştırdın. Dürüstlüğün diyarda konuşuldu." },
    ],
  },
  {
    id: "hasta", icon: "healing", title: "Hasta Bir Yolcu",
    text: "Yol kenarında ateşler içinde yatan bir yolcu yardım istiyor. Hastalık bulaşabilir.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Yardım et", delta: { health: -8, honor: 9, reputation: 4 }, result: "Yolcuya baktın; biraz halsiz düştün ama vicdanın rahat." },
      { label: "Uzak dur", delta: { honor: -2 }, result: "Riske girmedin, yoluna devam ettin." },
    ],
  },
  {
    id: "haydut", icon: "crossed-swords", title: "Yol Kesen Haydut",
    text: "Pusudan çıkan bir haydut, geçiş için akçe istiyor.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Akçeyi ver (−20)", delta: { money: -20, fear: -2 }, result: "İstediğini verip kurtuldun. Cebin hafifledi." },
      { label: "Karşı koy", delta: { health: -18, fear: 8, fame: 4 }, result: "Haydutla boğuştun; yara aldın ama adın korkusuz diye anıldı." },
    ],
  },
  {
    id: "tuccar", icon: "scales", title: "Tüccarın Teklifi",
    text: "Bir tüccar, kervana ortak olursan kârı katlayacağını söylüyor. Ya da batarsın.",
    when: (p) => p.age >= 16 && p.money >= 40,
    choices: [
      { label: "Yatırım yap (−40)", delta: { money: 25, reputation: 3 }, risk: { taban: 45, ticaret: 4, zeka: 1, kayip: { money: -40 }, metin: "Kervan yolda eşkıyaya uğradı; yatırdığın 40 akçe kumda kaldı. Tüccar boynunu büktü, sen kesene baktın." }, result: "Kervan sağ döndü; yatırdığın 40 akçe geri geldi, üstüne kâr ve itibar." },
      { label: "Riske girme", delta: {}, result: "Teklifi geri çevirdin. Belki de doğrusu buydu." },
    ],
  },
  {
    id: "dervis", icon: "scroll-open", title: "Gezgin Bir Derviş",
    text: "Yorgun bir derviş, bir gece konukluk karşılığında hikmetli sözler vaat ediyor.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Konuk et", delta: { stat_points: 1, honor: 4, money: -6 }, result: "Dervişin sohbetinden bir şeyler öğrendin (özellik puanı kazandın)." },
      { label: "Geri çevir", delta: {}, result: "Kapını açmadın; derviş sessizce uzaklaştı." },
    ],
  },
  {
    id: "kavga", icon: "fist", title: "Meydanda Kavga",
    text: "Çarşıda iki adam kavgaya tutuştu, kalabalık büyüyor.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Araya gir", delta: { health: -6, reputation: 6, honor: 4 }, result: "Kavgayı ayırdın; birkaç yumruk yedin ama saygı kazandın." },
      { label: "Uzaktan izle", delta: {}, result: "Karışmadın, olanları izlemekle yetindin." },
    ],
  },
  {
    id: "sifa_otu", icon: "herbs", title: "Şifacının Hediyesi",
    text: "Yardım ettiğin bir şifacı, sana bir tutam şifalı ot bırakıyor.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Teşekkürle al", delta: { addItem: "sifa", honor: 2 }, result: "Şifalı otu heybene koydun. Bir gün lazım olur." },
      { label: "Handaki hasta yolcuya götür", delta: { money: -5, reputation: 2 }, result: "Otu handa yatan yolcuya götürdün, yol parası senden. Yolcu ayağa kalkınca adını her konakta andı." },
    ],
  },
  {
    id: "kayip_cocuk", icon: "family", title: "Kaybolmuş Çocuk",
    text: "Pazarda ağlayan bir çocuk annesini arıyor. Kalabalık aldırmıyor.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Annesini bul", delta: { honor: 8, reputation: 4 }, result: "Çocuğu ailesine kavuşturdun; dualarını aldın." },
      { label: "Görmezden gel", delta: { honor: -3, money: 4 }, result: "Acelen vardı, yoluna devam ettin." },
    ],
  },
  {
    id: "kumar", icon: "coins", title: "Han Köşesinde Kumar",
    text: "Hanın loş köşesinde zar atılıyor. Talihini denemek ister misin?",
    when: (p) => p.age >= 16 && p.money >= 20,
    choices: [
      { label: "Oyna (−20 akçe)", delta: { money: 15 }, risk: { taban: 40, kayip: { money: -20 }, metin: "Zar bu kez yüzüne gülmedi; ortaya koyduğun 20 akçe başkasının kesesine girdi." }, result: "Zar senden yana döndü; ortaya koyduğun parayı kurtardın, üstüne biraz kâr." },
      { label: "Uzak dur", delta: {}, result: "Kumarın sonu hüsran, dedin ve geçtin." },
    ],
  },
  {
    id: "borc", icon: "scales", title: "Dostun Borç İstiyor",
    text: "Eski bir dostun zor durumda; senden borç istiyor.",
    when: (p) => p.age >= 16 && p.money >= 30,
    choices: [
      { label: "Borç ver (−25)", delta: { money: -25, honor: 6, reputation: 3 }, result: "Dostuna el uzattın; mertliğin konuşuldu." },
      { label: "Reddet", delta: { honor: -2 }, result: "Kesen sıkıydı; geri çevirdin." },
    ],
  },
  {
    id: "vaiz", icon: "prayer-beads", title: "Meydanda Vaiz",
    text: "Bir vaiz halkı dine davet ediyor, bağış topluyor.",
    when: (p) => p.age >= 13,
    choices: [
      { label: "Bağış yap (−8)", delta: { money: -8, honor: 4 }, result: "Bağışını verdin; içine huzur doldu." },
      { label: "Dinle ve geç", delta: {}, result: "Vaazı dinledin ama kesene dokunmadın." },
    ],
  },
  {
    id: "usta_teklif", icon: "anvil", title: "Ustadan Teklif",
    text: "Yaşlı bir usta çırağı olmanı, zanaatını öğretmeyi teklif ediyor.",
    when: (p) => p.age >= 13 && p.age < 30,
    choices: [
      { label: "Kabul et", delta: { stat_points: 1 }, result: "Ustanın yanında çok şey öğrendin." },
      { label: "Kendi yolum var", delta: { nam: { mert: 2 } }, result: "Nazikçe reddettin." },
    ],
  },
  {
    id: "at_pazari", icon: "map", title: "At Pazarı",
    text: "Bir at cambazı, sağlam görünen bir atı ucuza satıyor. Ama gözü kaçamak.",
    when: (p) => p.age >= 16 && p.money >= 25,
    choices: [
      { label: "Satın al (−25)", delta: { money: -5, reputation: 2 }, result: "At iyi çıktı; kısa sürede masrafını çıkardı." },
      { label: "Şüphelen, alma", delta: {}, result: "İçin rahat etmedi, vazgeçtin." },
    ],
  },
  {
    id: "yetim", icon: "baby", title: "Kapındaki Yetim",
    text: "Soğuk bir gecede kapına bir yetim sığındı.",
    when: (p) => p.age >= 18,
    choices: [
      { label: "İçeri al, doyur", delta: { honor: 10, reputation: 5, money: -8 }, result: "Yetimi koruyup kolladın; vicdanın aydınlandı." },
      { label: "Geri çevir", delta: { honor: -6 }, result: "Kapını açmadın; o gece uykun kaçtı." },
    ],
  },

  // ── Kimliğe tepki veren olaylar: dünya artık seni TANIYOR ──
  {
    id: "harac", icon: "skull", title: "Korkulan Adın Yankısı", identity: true,
    text: "Pazarın esnafı, 'senin gibi birine kimse dokunamaz' diyerek kapına bir kese bırakıyor — koruma karşılığı haraç.",
    when: (p) => p.age >= 14 && (p.fear >= 35 || (p.nam?.zalim || 0) >= 35),
    choices: [
      { label: "Keseyi al (+25 akçe)", delta: { money: 25, fear: 5, reputation: -6, nam: { zalim: 4 } }, result: "Keseyi aldın; korkun para getirdi ama adın biraz daha karardı." },
      { label: "Geri çevir", delta: { honor: 5, reputation: 4, fear: -3 }, result: "Haraca tenezzül etmedin; esnafın sana bakışı yumuşadı." },
    ],
  },
  {
    id: "aracilik", icon: "scales", title: "Saygın Söze İhtiyaç", identity: true,
    text: "İki aile bir tarla yüzünden bıçak çekecek; adil bilindiğini duymuşlar, araya girmeni istiyorlar.",
    when: (p) => p.age >= 18 && (p.reputation >= 35 || p.honor >= 45),
    choices: [
      { label: "Arabuluculuk yap", delta: { reputation: 6, honor: 6, fame: 3, health: -3 }, result: "İki tarafı uzlaştırdın; sözün diyarda ağırlık kazandı." },
      { label: "Karışmam", delta: { reputation: -4 }, result: "Geri durdun; 'demek o kadar da saygın değilmiş' dediler." },
    ],
  },
  {
    id: "kaside", icon: "lyre", title: "Adına Kaside", identity: true,
    text: "Gezgin bir şair, namını her şehre yaymak için yanına katılmak istiyor — karşılığında bir kese.",
    when: (p) => p.age >= 16 && p.fame >= 45,
    choices: [
      { label: "Hâmiliğini üstlen (−20)", delta: { money: -20, fame: 8, reputation: 2 }, result: "Şairin dilinde adın daha da büyüdü." },
      { label: "İhtiyacım yok", delta: {}, result: "Şairi gönderdin; namın kendi başına yeter, dedin." },
    ],
  },
  {
    id: "comert_yuku", icon: "coins", title: "Eli Açık Olmanın Bedeli", identity: true,
    text: "Kapına yine bir kalabalık birikti; cömertliğini duyan herkes bir şeyler umuyor.",
    when: (p) => p.age >= 16 && (p.nam?.comert || 0) >= 45,
    choices: [
      { label: "Hepsine dağıt (−30)", delta: { money: -30, honor: 6, reputation: 3, nam: { comert: 3 } }, result: "Kesen boşaldı ama dualar üstüne yağdı." },
      { label: "Bu sefer olmaz", delta: { reputation: -4, nam: { comert: -3 } }, result: "Kapını kapadın; 'demek o eski cömert değil' diye söylendiler." },
    ],
  },
  {
    id: "golge_davet", icon: "hood", title: "Gölgeden Bir Davet", identity: true,
    text: "Karanlık işlerin adamları ününü duymuş; bir 'iş' için seni masaya çağırıyorlar.",
    when: (p) => p.age >= 16 && (p.fear >= 40 || (p.nam?.zalim || 0) >= 40) && p.honor < 40,
    choices: [
      { label: "Masaya otur", delta: { money: 35, fear: 6, reputation: -5, nam: { zalim: 5 } }, result: "Tehlikeli bir iş çevirdin; kesen doldu, adın daha da ürkütücü oldu." },
      { label: "Bu yola girmem", delta: { honor: 4 }, result: "Teklifi reddettin; bazı kapıların kapalı kalması iyidir." },
    ],
  },
  {
    id: "lekeli_ad", icon: "tombstone", title: "Lekeli Ad", identity: true,
    text: "Girdiğin handa fısıltılar kesiliyor; kötü ünün önünden gidiyor. Biri seni sınamak istiyor.",
    when: (p) => p.age >= 16 && p.reputation <= -20,
    choices: [
      { label: "Efendiliğini göster", delta: { reputation: 8, honor: 4 }, result: "Beklenmedik bir olgunluk gösterdin; ön yargılar biraz kırıldı." },
      { label: "Ününe yaraşır davran", delta: { fear: 6, reputation: -3, nam: { zalim: 3 } }, result: "Korkuttun; ününe ün kattın ama yalnızlığın derinleşti." },
    ],
  },

  // ── ÇOCUKLUK (yaşam evresi: 7–12) ──
  {
    id: "cocuk_oyun", icon: "family", title: "Mahalle Oyunu",
    text: "Çocuklar meydanda topaç çeviriyor, seni de çağırıyorlar.",
    when: (p) => p.age < 13,
    choices: [
      { label: "Oyuna katıl", delta: { honor: 1, hunger: -6 }, result: "Doyasıya oynadın; akşama dek gülüşün eksilmedi." },
      { label: "Kenarda izle", delta: {}, result: "Uzaktan izlemekle yetindin; içinde bir buruğluk kaldı." },
    ],
  },
  {
    id: "cocuk_kabadayi", icon: "fist", title: "Mahallenin Kabadayısı",
    text: "İri bir çocuk küçükleri sıkıştırıyor, sıra sana geldi.",
    when: (p) => p.age >= 8 && p.age < 13,
    choices: [
      { label: "Karşı dur", delta: { health: -3, fear: 3, fame: 2 }, result: "Korkmadan dikildin; burnun kanadı ama kimse seni hafife alamadı." },
      { label: "Büyüklere söyle", delta: { honor: 2 }, result: "Akıllıca davrandın; kabadayı azar işitti." },
    ],
  },
  {
    id: "cocuk_kitap", icon: "book", title: "Tozlu Bir Kitap",
    text: "Mahalle imamı sana eski bir kitap uzatıyor.",
    when: (p) => p.age >= 9 && p.age < 13,
    choices: [
      { label: "Hevesle oku", delta: { stat_points: 1, nam: { dindar: 3 } }, result: "Harfleri söktün; önünde yeni bir dünya açıldı." },
      { label: "İlgilenme", delta: { health: 2 }, result: "Kitabı geri verdin; oyun aklındaydı." },
    ],
  },

  // ── EVLİLİK & OCAK (married) ──
  {
    id: "es_dargin", icon: "ring", title: "Eşinle Dargınlık",
    text: "Küçük bir mesele büyüdü; eşinle aranıza soğukluk girdi.",
    when: (p) => p.married,
    choices: [
      { label: "Gönlünü al", delta: { money: -5, honor: 4, reputation: 2 }, result: "Bir tatlı söz, bir küçük armağan — buzlar çözüldü." },
      { label: "İnat et", delta: { honor: -3 }, result: "Sustun, küstün; ocağın bir süre sessiz kaldı." },
    ],
  },
  {
    id: "es_hastalik", icon: "healing", title: "Eşin Hasta",
    text: "Eşin ateşler içinde yatıyor; hekim pahalı ama umut orada.",
    when: (p) => p.married && p.money >= 20,
    choices: [
      { label: "Hekim çağır (−20)", delta: { money: -20, honor: 6, reputation: 3 }, result: "Hekim eşini ayağa kaldırdı; minnet gözlerinden okundu." },
      { label: "Şifalı ota güven", delta: { honor: -2 }, result: "Otlarla idare ettin; eşin zar zor toparlandı." },
    ],
  },

  // ── EVLAT (children > 0) ──
  {
    id: "evlat_dert", icon: "baby", title: "Evladının Derdi",
    text: "Evladın bir hata yaptı ve sana çekinerek geldi.",
    when: (p, s) => yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Şefkatle yol göster", delta: { honor: 5, nam: { comert: 3 } }, result: "Azarlamadan anlattın; evladının gözünde büyüdün." },
      { label: "Sert ceza ver", delta: { fear: 4, honor: -2 }, result: "Korkuyla terbiye ettin; itaat etti ama mesafe açıldı." },
    ],
  },
  {
    id: "evlat_dugun", icon: "ring", title: "Evladına Talip",
    text: "Evladına bir talip çıktı; köklü ama soğuk bir aile.",
    when: (p, s) => yasayanEvlatSayisi(p, s) > 0 && p.age >= 35,
    choices: [
      { label: "Gönlüne bak, sor", delta: { honor: 4, reputation: 2 }, result: "Evladının rızasını gözettin; ocağın huzuru korundu." },
      { label: "Çıkar için onayla", delta: { money: 50, reputation: -3, nam: { comert: -2 } }, result: "Servet geldi ama evladının bakışı bir başka oldu." },
    ],
  },

  // ── YAŞLILIK (yaşam evresi: 58+) ──
  {
    id: "yasli_ocakbasi", icon: "family", title: "Ocak Başında Hikâye",
    text: "Soğuk bir gece; gençler etrafına toplanmış, bir hikâye bekliyor.",
    when: (p) => p.age >= 58,
    choices: [
      { label: "Ömründen anlat", delta: { fame: 3, honor: 3 }, result: "Yaşadıklarını anlattın; sözlerin gençlerin hafızasına kazındı." },
      { label: "Yorgunum, başka zaman", delta: { health: 2 }, result: "Gözlerin ağırdı; ocağın başında dalıp gittin." },
    ],
  },
  {
    id: "yasli_vakif", icon: "prayer-beads", title: "Geriye Kalan",
    text: "Ömrünün akşamında, ardında ne bırakacağını düşünüyorsun. Bir hayrat kurabilirsin.",
    when: (p) => p.age >= 58 && p.money >= 60,
    choices: [
      { label: "Çeşme/hayrat yaptır (−60)", delta: { money: -60, fame: 12, honor: 12, nam: { comert: 6 } }, result: "Adına bir hayrat yaptırdın; su aktıkça adın anılacak." },
      { label: "Serveti vârise sakla", delta: {}, result: "Birikimini olduğu gibi bıraktın; karar vârisin olsun dedin." },
    ],
  },
  {
    id: "yasli_hekim", icon: "healing", title: "Hekimin Öğüdü",
    text: "Hekim, yaşına dikkat etmeni, dinlenmeni söylüyor. Ama işler bekliyor.",
    when: (p) => p.age >= 58,
    choices: [
      { label: "Dinlen, kendine bak", delta: { health: 10 }, result: "Bir süre dinlendin; bedenin biraz toparlandı." },
      { label: "Çalışmaya devam", delta: { money: 15, health: -6 }, result: "Yaşına aldırmadın; kese doldu ama bedenin yoruldu." },
    ],
  },

  // ── GENEL HAYAT & FELAKET ──
  {
    id: "carsi_yangin", icon: "fist", title: "Çarşıda Yangın",
    text: "Bir dükkândan çıkan alev çarşıyı sarıyor; içeride mahsur kalanlar var.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Söndürmeye koş", delta: { health: -10, honor: 10, reputation: 8, fame: 5 }, result: "Aleve aldırmadan daldın; yandın ama kahraman diye anıldın." },
      { label: "Kaç, canını kurtar", delta: { honor: -3 }, result: "Geri çekildin; alevler arkanda yükseldi." },
    ],
  },
  {
    id: "sel_baskini", icon: "herbs", title: "Sel Bastı",
    text: "Dere taştı, evler su altında; komşular el bekliyor.",
    when: (p) => p.age >= 14,
    choices: [
      { label: "Kurtarmaya yardım et", delta: { health: -6, reputation: 6, honor: 6, nam: { comert: 4 } }, result: "Sırılsıklam oldun ama nice canı suya kaptırmadın." },
      { label: "Kendi evine bak", delta: {}, result: "Önce kendi eşiğini korudun; kimse bir şey demedi ama..." },
    ],
  },
  {
    id: "hac_daveti", icon: "prayer-beads", title: "Hac Yolu", identity: true,
    text: "Bir kafile yola çıkıyor; dindarlığın bilindiği için seni de çağırıyorlar.",
    when: (p) => p.age >= 25 && (p.nam?.dindar || 0) >= 25 && p.money >= 40,
    choices: [
      { label: "Yola çık (−40)", delta: { money: -40, honor: 12, fame: 8, nam: { dindar: 8 } }, result: "Zorlu bir yolculuktan döndün; gönlün huzurla, adın 'Hacı' diye doldu." },
      { label: "Bu sene olmaz", delta: {}, result: "Niyetini sakladın; belki seneye, dedin." },
    ],
  },
  {
    id: "kervan_ortak", icon: "scales", title: "Kervana Ortaklık", identity: true,
    text: "Bir kervanbaşı, ticaret aklına güvenip seni ortaklığa çağırıyor — büyük kâr, büyük risk.",
    when: (p) => p.age >= 18 && p.money >= 60 && (p.skills?.trade || 0) >= 2,
    choices: [
      { label: "Ortak ol (−60)", delta: { money: 45, fame: 5, reputation: 4 }, risk: { taban: 38, ticaret: 4, zeka: 1, kayip: { money: -60 }, metin: "Kervan çölde yolunu şaşırdı, develerin yarısı döndü; koyduğun 60 akçeden geriye bir şey kalmadı." }, result: "Kervan kârla döndü; koyduğun 60 akçe geri geldi, üstüne kâr, şöhret ve itibar." },
      { label: "Riske girme", delta: {}, result: "Temkinli davrandın; fırsat geçti ama kesen yerinde." },
    ],
  },
  {
    id: "haydut_teklif", icon: "skull", title: "Eşkıya Çağrısı", identity: true,
    text: "Dağdaki eşkıyalar, korkusuzluğunu duymuş; çeteye katılmanı istiyorlar.",
    when: (p) => p.age >= 16 && (p.fear >= 25 || (p.nam?.zalim || 0) >= 25) && p.reputation < 30,
    choices: [
      { label: "Bir vurgun yap", delta: { money: 45, fear: 8, reputation: -8, nam: { zalim: 6 } }, result: "Bir kervanı bastınız; kese doldu, adın dağlara korku saldı." },
      { label: "Reddet, namusunu koru", delta: { honor: 5 }, result: "Dağ yolunu reddettin; ekmek helal olsun dedin." },
    ],
  },
  {
    id: "yetim_cirak", icon: "anvil", title: "Kimsesiz Çırak",
    text: "Aç bir yetim, kapında çıraklık ve bir tas çorba diliyor.",
    when: (p) => p.age >= 22 && p.profession !== "işsiz",
    choices: [
      { label: "Yanına al, öğret", delta: { honor: 8, reputation: 5, money: -10, nam: { comert: 5 } }, result: "Çırağına sanatını öğrettin; hem ona hem adına hayır oldu." },
      { label: "Geri çevir", delta: { honor: -3 }, result: "Kapını açmadın; çocuk başını önüne eğip gitti." },
    ],
  },

  // ── Portlanan sistemlere tepki veren olaylar ──
  {
    id: "vali_vergi", icon: "scales", title: "Vali Olarak Vergi Kararı", identity: true,
    text: "Valisi olduğun şehirde hazine zayıf. Vergiyi artırabilir ya da halkı kollayabilirsin.",
    when: (p) => (p.governorships?.length || 0) > 0,
    choices: [
      { label: "Vergiyi artır (+akçe)", delta: { money: 40, reputation: -6, fear: 4 }, result: "Kese doldu ama halk homurdandı." },
      { label: "Halkı kolla", delta: { reputation: 8, honor: 5, nam: { comert: 3 } }, result: "Vergiyi hafiflettin; halk seni bağrına bastı." },
    ],
  },
  {
    id: "beylik_sadakat", icon: "crown", title: "Beyin Çağrısı", identity: true,
    text: "Beyliğinin beyi sadakatini sınıyor; bir armağan ve biat bekliyor.",
    when: (p) => p.age >= 16 && p.reputation >= 10,
    choices: [
      { label: "Biat et, armağan sun (−25)", delta: { money: -25, reputation: 8, fame: 4 }, result: "Beyin gözüne girdin; kapılar aralandı." },
      { label: "Onurunla geri dur", delta: { honor: 5, reputation: -3, nam: { mert: 3 } }, result: "Boyun eğmedin; kimi mert dedi, kimi küstah." },
    ],
  },
  {
    id: "spekulasyon", icon: "coins", title: "Pazar Söylentisi", identity: true,
    text: "Bir tüccar, fiyatların yakında fırlayacağını fısıldıyor — şimdi alırsan vurur musun?",
    when: (p) => p.age >= 16 && p.money >= 40 && (p.skills?.trade || 0) >= 1,
    choices: [
      { label: "Stok yap, riske gir (−35)", delta: { money: 30, reputation: 2 }, risk: { taban: 40, ticaret: 3, zeka: 2, kayip: { money: -35 }, metin: "Söylenti boş çıktı; aldığın mal ambarda kaldı, 35 akçe yok pahasına elden çıktı." }, result: "Söylenti doğru çıktı; harcadığın 35 akçe geri geldi, üstüne kâr." },
      { label: "Güvenme, geç", delta: {}, result: "Temkinli kaldın; söylenti bu kez boş çıktı, iyi ki girmedin." },
    ],
  },
  {
    id: "lonca_sadakat", icon: "scales", title: "Loncanın İsteği", identity: true,
    text: "Loncan zor bir görev için seni çağırıyor; reddedersen itibarın sarsılır.",
    when: (p) => !!p.faction && p.age >= 14,
    choices: [
      { label: "Görevi üstlen", delta: { reputation: 5, honor: 3, health: -4 }, result: "Lonca için yoruldun ama saygın arttı." },
      { label: "Bu sefer olmaz", delta: { reputation: -5 }, result: "Geri çevirdin; loncadaki itibarın biraz zedelendi." },
    ],
  },
  // ── Yeni sistemlere tepki veren ikilemler (işçi/kalite/zanaat/dostluk) ──
  {
    id: "isci_zammi", icon: "coins", title: "Bir İşçinin Talebi",
    text: "Mülkündeki işçilerden biri huzuruna çıkıp zam istiyor: \"Alın terim daha fazlasını hak ediyor efendim.\"",
    when: (p) => p.properties.some((pr) => (pr.workers || []).length > 0),
    choices: [
      { label: "Zammı ver (cömert)", delta: { money: -8, reputation: 4, nam: { comert: 3 } }, result: "İşçinin yüzü güldü; adın eli açık bir efendi olarak anıldı." },
      { label: "Sertçe geri çevir", delta: { money: 3, reputation: -3, fear: 2, nam: { zalim: 2 } }, result: "İşçi başını eğip çekildi; kapında çalışanlar senden çekinir oldu." },
    ],
  },
  {
    id: "kusurlu_sikayet", icon: "anvil", title: "Kusurlu Mal Şikâyeti",
    text: "Bir müşteri öfkeyle geri döndü: \"Senden aldığım mal ilk kullanışta elimde paramparça oldu! Bunun hesabını ver.\"",
    when: (p) => Object.values(p.inv_q || {}).some((q) => (q.kusurlu || 0) > 0),
    choices: [
      { label: "Parasını iade et", delta: { money: -10, reputation: 5, honor: 4 }, result: "Zararını karşıladın; dürüstlüğün çarşıda konuşuldu." },
      { label: "Suçu ona at", delta: { reputation: -6, fear: 2, nam: { zalim: 2 } }, result: "Adamı kapı dışarı ettin; ama dedikodun kötü yayıldı." },
    ],
  },
  {
    id: "usta_siparis", icon: "anvil", title: "Usta İşi Sipariş",
    text: "Varlıklı bir bey kapına geldi: yalnız usta ellerden çıkacak, ince işçilik isteyen bir sipariş için seni arıyor.",
    when: (p) => p.skills.crafting >= 5,
    choices: [
      { label: "Siparişi al (zahmetli)", delta: { money: 35, reputation: 5, honor: 3, health: -4 }, result: "Geceni gündüzüne kattın; ortaya çıkan eser beyi mest etti, adın ustalıkla anıldı." },
      { label: "Vaktim yok", delta: {}, result: "Bey omuz silkip başka kapı aradı." },
    ],
  },
  {
    id: "dost_rakip", icon: "family", title: "İki Arada",
    text: "Bir dostunun eski rakibi sana yanaşıp kulağına fısıldıyor: \"Onun yerine benim safımda dur, kazançlı çıkarsın.\"",
    when: (p) => p.age >= 15,
    choices: [
      { label: "Dostuna sadık kal", delta: { honor: 6, reputation: 3, nam: { mert: 3 } }, result: "Sözünden dönmedin; sadakatin dostunun gönlünde taht kurdu." },
      { label: "Çıkarına bak", delta: { money: 12, honor: -5, reputation: -2 }, result: "Cebin doldu ama vefasızlığın el altından konuşuldu." },
    ],
  },
  // ── Yeni yaşam dilimleri: evlilik, ebeveynlik, at/yol, ihtiyarlık, lonca, çocukluk, valilik ──
  {
    id: "es_kusluk", icon: "family", title: "Ocakta Soğukluk",
    text: "Eşinle küçük bir mesele büyüdü; iki gündür evde sözler kısa, bakışlar uzak.",
    when: (p) => p.married,
    choices: [
      { label: "İlk adımı at", delta: { honor: 3, nam: { mert: 2 } }, result: "Gururu bir yana koydun; sofra yeniden ısındı, evin içi aydınlandı." },
      { label: "İnat et", delta: { fear: 2, honor: -2 }, result: "Sen sustun, o sustu; soğukluk günlerce evin içinde dolaştı." },
    ],
  },
  {
    id: "es_hediye", icon: "gems", title: "Unutulan Gün",
    text: "Evlendiğiniz günün yıl dönümü yaklaşıyor. Kesende bir hediyelik akçe var ama ay sonu da yakın.",
    when: (p) => p.married && p.money >= 25,
    choices: [
      { label: "Hediye al", delta: { money: -20, reputation: 3, nam: { comert: 3 } }, result: "Küçük bir armağan, büyük bir tebessüm; komşular bile bahsetti." },
      { label: "Bu yıl olmasın", delta: { honor: -2 }, result: "Gün sessiz geçti; kimse bir şey demedi ama bir şey eksikti." },
    ],
  },
  {
    id: "evlat_yalan", icon: "baby", title: "Küçük Yalan",
    text: "Evladının komşunun bahçesinden meyve aşırdığını öğrendin; üstelik sorulunca inkâr etti.",
    when: (p, s) => yasayanEvlatSayisi(p, s) >= 1,
    choices: [
      { label: "Karşısına otur, konuş", delta: { honor: 4, nam: { dindar: 2 } }, result: "Bağırmadan anlattın; çocuk hem utandı hem anladı. Komşuya da helallik dilendi." },
      { label: "Üstünü ört", delta: { honor: -3, fear: 1 }, result: "Meseleyi kapattın; ama çocuk yanlışın bedelsiz olduğunu da öğrendi." },
    ],
  },
  {
    id: "cocuk_hayal", icon: "star", title: "Evladının Hayali",
    text: "Evladın gözleri parlayarak bir hayalini açtı; hevesini beslemek biraz akçe ister.",
    when: (p, s) => yasayanEvlatSayisi(p, s) >= 1 && p.money >= 20,
    choices: [
      { label: "Hevesini destekle", delta: { money: -15, reputation: 2, nam: { comert: 2 } }, result: "Küçük bir masrafla büyük bir sevinç aldın; evladın bunu hiç unutmayacak." },
      { label: "Ayakları yere bassın", delta: { honor: 1 }, result: "Hayal başka, hayat başka dedin; çocuk sustu ama gözlerindeki ışık biraz söndü." },
    ],
  },
  {
    id: "at_nal", icon: "camel", title: "Nalsız Yol",
    text: "Atın nalını attı; nalbant ücret istiyor ama yol da seni bekliyor.",
    when: (p) => !!p.horse && p.money >= 15,
    choices: [
      { label: "Nalbanta uğra", delta: { money: -12 }, result: "Atın sağlam nallarla yola koyuldu; yol boyu içinden 'iyi ki' dedin." },
      { label: "Böyle de gider", delta: { health: -5 }, result: "Yarı yolda at aksadı; düşe kalka vardın, her yanın ağrıyor." },
    ],
  },
  {
    id: "yasli_nasihat", icon: "prayer-beads", title: "Nasihat İsteyen Genç",
    text: "Mahalleden bir genç, hayat yolunu sormak için kapına geldi; gözünde saygı, elinde küçük bir armağan.",
    when: (p) => p.age >= 55,
    choices: [
      { label: "Bildiğini paylaş", delta: { reputation: 4, nam: { dindar: 2 } }, result: "Bir ömrün dersini bir akşamda anlattın; genç, elini öpüp ayrıldı." },
      { label: "Bedava akıl olmaz", delta: { money: 10, reputation: -3 }, result: "Nasihatin ücretini aldın; genç teşekkür etti ama mahallede tuhaf karşılandı." },
    ],
  },
  {
    id: "yasli_eskidost", icon: "coins", title: "Eski Defter",
    text: "Yıllar önce borç verdiğin eski bir dost kapına geldi; unuttuğun alacağı ödemeye gelmiş.",
    when: (p) => p.age >= 60,
    choices: [
      { label: "Helal olsun de", delta: { honor: 8, nam: { comert: 4 } }, result: "Defteri gönlünle kapattın; dostun gözleri doldu, hakkını helal etti." },
      { label: "Faiziyle al", delta: { money: 30, reputation: -4, nam: { zalim: 3 } }, result: "Eski hesabı diniyle günüyle tahsil ettin; dostluk defteri de kapandı." },
    ],
  },
  {
    id: "lonca_oy", icon: "crown", title: "Loncada Oylama",
    text: "Loncanda başa kimin geçeceği oylanıyor: yaşlı usta mı, ateşli genç mi? Sözün geçiyor.",
    when: (p) => !!p.faction,
    choices: [
      { label: "Ustadan yana dur", delta: { standing: 8, honor: 2 }, result: "Tecrübeye oy verdin; ocakta ağırbaşlılığınla anıldın." },
      { label: "Genci destekle", delta: { standing: -4, fear: 3, fame: 2 }, result: "Değişimden yana durdun; kimi alkışladı, eskiler ise not aldı." },
    ],
  },
  {
    id: "cirak_hata", icon: "anvil", title: "Çırağın Hatası",
    text: "Yanında çalışan çırak pahalı bir malzemeyi ziyan etti; suçu üstlenmekten korkup titriyor.",
    when: (p) => p.skills.crafting >= 3 && p.money >= 20,
    choices: [
      { label: "Zararı sen üstlen", delta: { money: -15, honor: 5, nam: { comert: 3 } }, result: "Zarar senin kesenden çıktı ama çırağın gözünde bir dağ kadar büyüdün." },
      { label: "Çıraktan kes", delta: { fear: 3, reputation: -2, nam: { zalim: 2 } }, result: "Bedelini ona ödettin; iş öğrendi belki ama sevgi öğrenmedi." },
    ],
  },
  {
    id: "cocukluk_kus", icon: "leaf", title: "Kanadı Kırık Kuş",
    text: "Dere kenarında kanadı kırık bir kuş buldun; arkadaşların sapan taşı için toplanmış bakıyor.",
    when: (p) => p.age < 13,
    choices: [
      { label: "Kuşa bak", delta: { honor: 2, nam: { comert: 2 } }, result: "Kuşu sarıp sarmaladın; günler sonra pencereden uçup gitti, içinde tatlı bir sızı kaldı." },
      { label: "Sapanı kap", delta: { fear: 1, nam: { zalim: 2 } }, result: "Taş attın, kuş kaçtı; arkadaşlar güldü ama içinde bir yer buruştu." },
    ],
  },
  {
    id: "cocukluk_kese", icon: "coins", title: "Düşen Kese",
    text: "Pazar kalabalığında bir tüccarın kesesi düştü; kimse görmedi, sen gördün.",
    when: (p) => p.age < 13,
    choices: [
      { label: "Koş, yetiştir", delta: { money: 2, honor: 4, reputation: 2 }, result: "Keseyi sahibine ulaştırdın; tüccar başını okşayıp eline birkaç akçe sıkıştırdı." },
      { label: "Cebe at", delta: { money: 8, honor: -4 }, result: "Kese cebinde eridi; kimse görmedi ama sen biliyorsun." },
    ],
  },
  {
    id: "vali_dilek", icon: "scroll", title: "Kapıdaki Köylü",
    text: "Yönettiğin şehirden yaşlı bir köylü, koca bir yol tepip derdini anlatmaya kapına gelmiş.",
    when: (p) => (p.governorships || []).length >= 1,
    choices: [
      { label: "İçeri al, dinle", delta: { money: -10, reputation: 4, honor: 3 }, result: "Derdini dinleyip elinden tuttun; köyüne 'vali bizi görüyor' diye döndü." },
      { label: "Kapıdan çevir", delta: { fear: 2, reputation: -3 }, result: "Vaktin yok dedin; köylü boynu bükük döndü, kapındaki nöbetçi bile üzüldü." },
    ],
  },
  {
    id: "cocuk_kus_kuscu", icon: "leaf", title: "Kanadı Kırık Kuş",
    text: "Dere kenarında kanadı kırık bir kuş buldun; kuşçu 'üç akçe veririm' diyor.",
    when: (p) => p.age >= 7 && p.age < 13,
    choices: [
      { label: "Sar, sağalt, uçur", delta: { honor: 3, nam: { mert: 1 } }, result: "Haftalarca besledin; bir sabah avucundan havalandı." },
      { label: "Kuşçuya sat", delta: { money: 3 }, result: "Üç akçe kesende şıngırdadı; kafesin önünden geçerken gözlerini kaçırdın." },
    ],
  },
  {
    id: "genc_muhurlu_mektup", icon: "scroll", title: "Mühürlü Mektup",
    text: "Kadıya mühürlü bir mektup götürüyorsun; handa bir yabancı 'içindekini söyle, kese senin' diye fısıldıyor.",
    when: (p) => p.age >= 15 && p.age < 25,
    choices: [
      { label: "Mühre dokunmadan teslim et", delta: { honor: 5, nam: { mert: 2 } }, result: "Mektup mühürlü ulaştı; kadı yüzüne bakıp 'emin adammışsın' dedi. Bazı keseler alınmaz, taşınır." },
      { label: "Buharda aç, sat", delta: { money: 25, honor: -6, fear: 1, nam: { zalim: 2 } }, result: "Kese doldu ama mühür bir daha eskisi gibi oturmadı; kadının kâtibi sana uzun uzun baktı." },
    ],
  },
  {
    id: "orta_yangin_iki_kapi", icon: "flame", title: "Yangında İki Kapı",
    text: "Çarşıda yangın! Alev bir yanda senin tezgâhını, öbür yanda yaşlı hasırcının dükkânını yalıyor. İkisine birden yetişemezsin.",
    when: (p) => p.age >= 30,
    choices: [
      { label: "Yaşlının dükkânına koş", delta: { honor: 6, money: -20, reputation: 5, nam: { mert: 3 } }, result: "Hasırcının ocağını söndürdün; kendi tezgâhından geriye is kaldı. Çarşı o günü unutmadı: zarar senin, ad senin." },
      { label: "Kendi tezgâhını kurtar", delta: { money: 15 }, result: "Malını alevden çekip aldın. Hasırcı küllerin başında sessizce oturuyordu; kimse bir şey demedi, demesine gerek de yoktu." },
    ],
  },
  {
    id: "yasli_sandik", icon: "amphora", title: "Sandıktaki Mektuplar",
    text: "Tavan arasındaki sandıktan gençliğinde yazıp gönderemediğin mektuplar çıktı; torunlar merakla bakıyor.",
    when: (p) => p.age >= 60,
    choices: [
      { label: "Ocak başında oku", delta: { reputation: 2, health: 1 }, result: "Mektuplar ocak başında bir bir okundu; gülen de oldu, gözü dolan da. O gece sandık değil, yürek boşaldı." },
      { label: "Ateşe ver, geçmiş geçmişte kalsın", delta: { health: 2 }, result: "Kâğıtlar alevde kıvrıldı; kokusu bir an gençliğini getirdi, sonra duman oldu. Bazı sözler sahibiyle gider." },
    ],
  },
  {
    id: "cocuk_firtina", icon: "sheep", title: "Fırtına Gecesi",
    text: "Fırtınada komşunun kuzusu dışarıda kalmış, meliyor. Büyükler uyuyor.",
    when: (p) => p.age >= 7 && p.age < 13,
    choices: [
      { label: "Gizlice çık, kuzuyu kurtar", delta: { honor: 4, health: -3, nam: { mert: 2 } }, result: "Sırılsıklam döndün, kuzu kucağındaydı; adın 'yürekli' kaldı." },
      { label: "Yorganın altında kal", delta: { health: 1 }, result: "Sabah kuzuyu saçak altında buldular; üşümüş ama sağdı." },
    ],
  },
  {
    id: "genc_suclama", icon: "scales", title: "Suçu Yüklenen",
    text: "Çarşıda devrilen küfeler senin dikkatsizliğindi; ama suçu yanındaki arkadaşın üstlendi. Esnaf ondan tazminat istiyor.",
    when: (p) => p.age >= 14 && p.age < 22,
    choices: [
      { label: "Öne çık, doğruyu söyle", delta: { honor: 8, reputation: -4, nam: { mert: 3 } }, result: "Bedelini sen ödedin; kimi güldü, kimi şapka çıkardı. Arkadaşın o günden sonra yanından ayrılmadı." },
      { label: "Sus, bırak o ödesin", delta: { fear: 2, honor: -5 }, result: "Sustun. Arkadaşın borcunu ödedi, sana bir şey demedi — ama bakışı eskisi gibi değil." },
    ],
  },
  {
    id: "yetiskin_kuyu", icon: "bucket", title: "Ortak Kuyu",
    text: "Kurak yazda sınırdaki kuyu tartışma çıkardı: komşu, suyun çoğunu senin çektiğini söylüyor. Kethüda ikinizi de dinliyor.",
    when: (p) => p.age >= 22 && p.age < 55,
    choices: [
      { label: "Nöbet düzeni öner, ilk hakkı ona ver", delta: { reputation: 6, honor: 3, money: -10 }, result: "Kuyuya nöbet çizelgesi asıldı; ilk kova onun. Kethüda 'akıl bunda' dedi; komşuluk kurtuldu." },
      { label: "Kuyu benim tarafımda, diren", delta: { money: 8, reputation: -5, fear: 2 }, result: "Sınır taşı senden yana çıktı; su senin. Ama komşunun selamı kesildi, kapısı sana kapandı." },
    ],
  },
  {
    id: "yetiskin_gurbetci", icon: "backpack", title: "Gurbetten Dönen",
    text: "Çocukluk arkadaşın gurbetten eli boş döndü; utana sıkıla bir sermaye istiyor: 'Bir tezgâh kurayım, ödeyeceğim.'",
    when: (p) => p.age >= 25 && p.age < 60,
    choices: [
      { label: "Sermayeyi ver", delta: { money: -35, reputation: 3, nam: { comert: 3 } }, result: "Keseyi uzattın; gözleri doldu. 'Bu iyiliği unutmam' dedi — gurbet görmüş adamın sözü ağırdır." },
      { label: "Kibarca geri çevir", delta: { honor: -2 }, result: "Elin varmadı ama kesen de el vermedi. Arkadaşın anlayışla başını salladı; içinde ufak bir burukluk kaldı." },
    ],
  },
  {
    id: "orta_sirdas", icon: "hood", title: "Sırdaş",
    text: "Yakın dostun sana açıldı: sevdiğiyle başka diyara kaçacaklar; ailesi kızı zorla başkasına verecekmiş. 'Kimseye söyleme' dedi.",
    when: (p) => p.age >= 28 && p.age < 55,
    choices: [
      { label: "Sırrı tut", delta: { honor: 3, fear: 2, nam: { mert: 2 } }, result: "Bir sabah ikisi de yoktu. Aileler kapını aşındırdı; sen sustun. Sözün senettir artık — ama gözler üstünde." },
      { label: "Kızın ailesine haber ver", delta: { reputation: 4, honor: -4 }, result: "Kaçış son gece bozuldu. Aile sana dua etti, kasaba 'sağduyulu' dedi — dostun ise bir daha yüzüne bakmadı." },
    ],
  },
  {
    id: "yasli_cinar", icon: "leaf", title: "Meydandaki Çınar",
    text: "Gençliğinde diktiğin çınar meydanı gölgeliyor; ama kökleri çeşmenin yolunu tıkamış. Kasaba keselim diyor — ustalar 'kökü çevirmek pahalı' diyor.",
    when: (p) => p.age >= 55,
    choices: [
      { label: "Ustaların parasını öde, çınarı kurtar", delta: { money: -30, reputation: 5, fame: 3 }, result: "Kökler taş olukla çevrildi; su yeniden aktı, çınar yerinde kaldı. Gölgesinde oturanlar adını anıyor." },
      { label: "Bırak kessinler, odunu payına düşsün", delta: { money: 12 }, result: "Balta sesleri bir gün sürdü. Kışlık odunun çıktı; ama meydan artık yazın gölgesiz." },
    ],
  },
  {
    id: "genc_at_yarisi", icon: "compass", title: "Beyzadenin Atı",
    text: "Beyzade, panayır yarışında kendi atını sürmen için seni seçti: 'Kaybedersen adını unuturum, kazanırsan herkes öğrenir.'",
    when: (p) => p.age >= 14 && p.age < 22,
    choices: [
      { label: "Eyere atla, yarışa gir", delta: { health: -3, fame: 4, nam: { mert: 2 } }, result: "Toza karışıp uçtun; kazanamasan da düşmeden bitirdin, meydan adını aldı. Beyzade eyer kayışını sana bıraktı." },
      { label: "Atı tımarla, yarışı ona bırak", delta: { money: 8, reputation: 2 }, result: "Atı sen hazırladın, yarışı o kazandı; kesesinden payını ayırdı. Herkes bilir: at kazanır, seyis yetiştirir." },
    ],
  },
  {
    id: "genc_usta_sirri", icon: "anvil", title: "Ustanın Sırrı",
    text: "Rakip dükkânın kalfası seni kuytuda buldu: ustanın meşhur işinin sırrını satarsan kese dolusu akçe senin.",
    when: (p) => p.age >= 15 && p.age < 24 && p.profession !== "işsiz",
    choices: [
      { label: "Reddet, ustana söyle", delta: { honor: 6, reputation: 3, nam: { mert: 2 } }, result: "Ustan dinledi, uzun uzun sustu; sonra tezgâhın anahtarını sana uzattı: 'Sır zaten sendeymiş.'" },
      { label: "Sırrı sat, keseyi al", delta: { money: 20, honor: -6, fear: 1 }, result: "Akçe cebe girdi ama çarşıda iki dükkân aynı işi yapar oldu; ustanın bakışlarından kaçar oldun." },
    ],
  },
  {
    id: "orta_terazi", icon: "scales", title: "Eksik Tartan Terazi",
    text: "Pazarda zahire aldığın tüccarın terazisinin hileli olduğunu fark ettin — herkesten eksik tartıyor. Adam senin de eski alacaklın.",
    when: (p) => p.age >= 28 && p.age < 50,
    choices: [
      { label: "Kadıya bildir, çarşıyı koru", delta: { reputation: 5, honor: 4, nam: { mert: 2 } }, result: "Terazi meydanda kırıldı, esnaf sana dua etti. Alacağın yandı ama adın 'doğru insan' diye anılır oldu." },
      { label: "Sus, alacağına say", delta: { money: 12, honor: -4 }, result: "Adam alacağını fazlasıyla kapattı; terazi eksik tartmaya devam etti. Kazandın ama pazar kaybetti." },
    ],
  },
  {
    id: "orta_komsu_duvar", icon: "house", title: "Komşunun Duvarı",
    text: "Komşun avlu duvarını yenilerken iki karış senin tarafına taşırdı. Kadıya gitsen kazanırsın; ama adam kışın çocuğuna kaftanını sermiş biri.",
    when: (p) => p.age >= 30 && p.age < 55 && p.properties.length >= 1,
    choices: [
      { label: "Tatlı dille konuş, sınırı düzelttir", delta: { reputation: 4, honor: 3 }, result: "Adam kızardı, güldü, duvarı kendi eliyle geri aldı. Bozanız o akşam onun avlusunda içildi." },
      { label: "İki karışı hediye say", delta: { money: -15, reputation: 6, nam: { comert: 2 } }, result: "'Duvar senin olsun, gölgesi bize yeter' dedin. Söz mahallede dolaştı; iki karış toprak, iki kat hayır dua getirdi." },
    ],
  },
  // ── Mülk ve yaşlılık: tapunun ve ak saçın getirdiği ikilemler ──
  {
    id: "mulk_kiraci_dert", icon: "house", title: "Kiracının Derdi",
    text: "Evindeki kiracı kapında, elinde boş kese: çocuğu sıtmaya tutulmuş, bu ayın kirası hekime gitmiş. «Hasatta öderim» diyor, gözü yerde.",
    when: (p) => p.age >= 18 && p.properties.some((pr) => pr.type === "ev" && !!pr.tenant),
    choices: [
      { label: "Bu ayın kirasını helal et", delta: { money: -10, honor: 3, nam: { comert: 2 } }, result: "Adam eşikte elini öpmeye davrandı. Çocuk iyileşti; o güz evin damı senden istenmeden aktarıldı." },
      { label: "Kirayı iste; söz sözdür", delta: { money: 6, reputation: -2, nam: { zalim: 1 } }, result: "Kiracı yorganını rehin bıraktı. Kese doğru saydı ama mahallede bir süre «kirayı hastadan alan» diye anıldın." },
    ],
  },
  {
    id: "yasli_cesme", icon: "coins", title: "Yol Kenarında Çeşme",
    text: "Saçların ağardı. Köy ihtiyarları diyor ki: kervan yoluna bir çeşme yaptırsan, su aktıkça adın anılır. Taş ustası yüz akçeye razı.",
    when: (p) => p.age >= 58 && p.money >= 200,
    choices: [
      { label: "Çeşmeyi yaptır, kitabesine adın yazılsın", delta: { money: -100, fame: 3, honor: 2, nam: { dindar: 2 } }, result: "Taş oyuldu, lüle takıldı, su aktı. Kervancılar matarasını doldururken kitabeyi okuyup dua ediyor." },
      { label: "Akçeyi evlatların yarınına sakla", delta: { reputation: 1 }, result: "Sandık kapandı. Ev halkı bir şey demedi; ama sofrada gelinler daha bir rahat güldü." },
    ],
  },
  // ── Yoldaşlara tepki veren ikilemler: köpeği/kedisi olanın kapısını dünya başka çalar ──
  {
    id: "tavuk_davasi", icon: "scales", title: "Tavuk Davası",
    text: "Komşu kapıda, kucağında boynu bükük bir tavuk: sabah senin köpeğin kümese dalmış. Köpeğin avlunun köşesinde suçlu suçlu kuyruk sallıyor; komşunun gözü sende.",
    when: (p) => !!p.dog && p.age >= 14,
    choices: [
      { label: "Bedelini öde, gönlünü al", delta: { money: -8, honor: 3, reputation: 1 }, result: "Tavuğun bedelini saydın, üstüne bir özür koydun. Komşu akşam kapıya bir sepet yumurta bıraktı: kavga tavuktan çıkar, dostluk insandan." },
      { label: "Kanıt yok — inkâr et", delta: { honor: -3, reputation: -2 }, result: "Gören yok deyip kapıyı kapadın. Komşu bir daha selam vermedi; o akşam köpeğin kapıda, sen içerideydin — ikinizin de kulakları düşüktü." },
    ],
  },
  {
    id: "iki_evin_kedisi", icon: "house", title: "İki Evin Kedisi",
    text: "Mahalleden bir çocuk ağlayarak geldi: senin diye sevdiğin kedi onlarınmış; meğer aylardır iki evde birden yaşıyormuş. Kedi ikinizin ortasına oturmuş, umursamaz, patisini yalıyor.",
    when: (p) => !!p.pet,
    choices: [
      { label: "Kediyi çocuğa bırak", delta: { honor: 2, reputation: 1 }, result: "Çocuk kediyi kucaklayıp gitti; üç gün sonra kedi pencerende belirdi. Kediler sahibini kendi seçer — artık iki evi, iki tası var; çocukla da kapıda selamınız." },
      { label: "Bu ev onun evi, de", delta: { honor: -1, health: 1 }, result: "Çocuk dudağı titreyerek gitti. Kedi o gece yine kayboldu; iki gün sonra bıyıkları tuzlu döndü. Kimseye sormadan iki evi birden idare ediyor; sen bilmiyormuş gibi yapıyorsun." },
    ],
  },
  // ── İnsan ilişkisi ikilemleri ──
  {
    id: "kefil_imzasi", icon: "scroll", title: "Kefil İmzası",
    text: "Çocukluk arkadaşın soluk soluğa geldi: bir tüccara borçlanmış, kefil olmazsan zindanı boylayacak. Gözlerinde eski günlerin sıcaklığı, sesinde yeni bir titreme var. Kâğıt ve kalem masada.",
    when: (p) => p.age >= 18 && p.age < 45,
    choices: [
      { label: "İmzala, dostuna güven", delta: { honor: 3, reputation: 1 }, risk: { taban: 65, kayip: { money: -30, honor: 3 }, metin: "Mührünü bastın. Arkadaşın işinde battı; alacaklılar kapını çaldı ve borcun bir kısmını sen ödedin. Dostluk yerinde, kese hafif." }, result: "Mührünü bastın. Arkadaşın iki yıl dişini sıktı, kuruşu kuruşuna ödedi; borcun son günü kapına bir sini baklava ile geldi. Kimi dostluk faiziyle geri döner." },
      { label: "Sarıl ama imzalama", delta: { honor: -1, money: -5 }, result: "'Kesemi açarım ama mührümü basamam' dedin, eline birkaç akçe sıkıştırdın. Arkadaşın anladı ama gözü doldu; o günden sonra selamınız var, sohbetiniz eskisi gibi değil." },
    ],
  },
  {
    id: "usta_sirri_d493", icon: "anvil", title: "Ustanın Vasiyeti",
    text: "Yıllarca yanında çalıştığın usta ölüm döşeğinde seni çağırttı: kimseye vermediği bir yöntemin sırrını sana fısıldadı. 'Sat da geçin' diyenler var; oysa usta 'lonca öğrensin, zanaat yaşasın' demişti son nefesinde.",
    when: (p) => p.age >= 30 && p.age < 60,
    choices: [
      { label: "Sırrı loncaya aç", delta: { reputation: 5, honor: 4, nam: { mert: 2 } }, result: "Yöntemi lonca defterine yazdırdın; ustanın adı başına kondu. Tezgâhların hepsi biraz senin elinden geçmiş sayılır artık — kazanmadın ama kaldın." },
      { label: "Sırrı kendine sakla", delta: { money: 40, reputation: -2 }, result: "Yöntem yalnız senin elinde; işlerin ayrı bir itibar gördü, kesen doldu. Ama bazen örsün başında ustanın son sözü kulağında çınlıyor: 'zanaat yaşasın' demişti." },
    ],
  },
  // ── Taze ahlak ikilemleri ──
  {
    id: "bulunan_kese", icon: "coins", title: "Bulunan Kese",
    text: "Çarşı dönüşü ayağın bir şeye takıldı: ağzı bağlı, dolu bir kese. Etrafta arayan telaşlı kimse yok; içindeki akçe bir aylık geçimine bedel. Cebine mi, tellala mı?",
    when: (p) => p.age >= 15 && p.age < 55,
    choices: [
      { label: "Tellala ver, sahibini bul", delta: { honor: 4, reputation: 2, nam: { mert: 1 } }, result: "Keseyi tellala teslim ettin; üç gün sonra sahibi çıkageldi, gözleri dolu. İçinden bir avuç akçe çıkarıp uzattı: 'Helal olsun.' Aldığın az, adın çok kazandı." },
      { label: "Kimse görmedi — cebine at", delta: { money: 30, honor: -3 }, result: "Keseyi cebe indirdin; bir aylık dert bir günde kalktı. Ama çarşıdan her geçişte içinden biri 'ya sahibi de senin gibi dar gündeyse' diye soruyor." },
    ],
  },
  {
    id: "yalanci_sahit", icon: "scales", title: "Yalancı Şahit",
    text: "Nüfuzlu bir tüccar seni kenara çekti: bir davada lehine şahitlik edersen kesen dolacak. Oysa gördüğün, onun anlattığının tam tersi. Kadı yarın seni çağıracak.",
    when: (p) => p.age >= 20 && p.age < 60,
    choices: [
      { label: "Doğruyu söyle, rüşveti reddet", delta: { honor: 5, reputation: 3, nam: { mert: 2 } }, result: "Kadı huzurunda gördüğünü olduğu gibi söyledin; tüccar kıpkırmızı oldu. Kesen dolmadı ama sözün bir mühür değerinde artık — çarşıda 'onun şahitliği senettir' diyorlar." },
      { label: "Para al, dediğini söyle", delta: { money: 35, honor: -5, fear: 1 }, result: "İstediği gibi konuştun; kese ağırdı. Ama dava biteli aylar oldu, hâlâ o adamın gözünde bir borçlu gibisin — yalanın bedeli akçeyle bitmiyor." },
    ],
  },
  // ── Şöhret ikilemleri: adın senden önce yürüyünce ──
  {
    id: "adini_tasiyan", icon: "star", title: "Adını Taşıyan Çocuk",
    text: "Uzak bir köyden bir aile kapına geldi; kucaklarında bir bebek. 'Adını sana borçluyuz' diyorlar — meğer bir kıtlık yılında senin bir iyiliğin dilden dile onlara ulaşmış, oğullarına senin adını vermişler. Şimdi de bir dua, bir hayır bekliyorlar.",
    when: (p) => p.fame >= 40 && p.age >= 25,
    identity: true,
    choices: [
      { label: "Adaşına bir kese bağla", delta: { money: -12, reputation: 3, honor: 2, nam: { comert: 1 } }, result: "Bebeğin beşiğine bir kese koydun; 'büyüyünce mektebe' dedin. Aile ağlayarak döndü. Adın artık bir çocuğun içinde de yaşıyor — en uzun miras." },
      { label: "Dua et, yükünü artırma", delta: { honor: 1, nam: { dindar: 1 } }, result: "Elini bebeğin başına koydun, bir dua okudun; kese açmadın. Aile yine memnun döndü — bazen bir avuç dua, bir kese akçeden ağır tartar." },
    ],
  },
  {
    id: "nami_satan", icon: "scroll", title: "Namını Satan Sahtekâr",
    text: "Çarşıda soluğu kesilen bir tüccar geldi: biri senin adını kullanarak mal toplamış, borç yapmış, sonra sırra kadem basmış. 'Sen kefilsin sandık' diyor kalabalık; oysa senin bundan haberin bile yok. Adın kirlenmek üzere.",
    when: (p) => p.fame >= 50 && p.age >= 28,
    identity: true,
    choices: [
      { label: "Zararı üstlen, adını temizle", delta: { money: -30, reputation: 6, honor: 5, nam: { mert: 2 } }, result: "Sahtekârın borcunu kendi kesenden kapadın; 'benim adım benim namusum' dedin. Çarşı bir ağızdan seni andı — kaybettiğin akçe, kazandığın adın yanında hiç kaldı." },
      { label: "Kadıya ver, ödemeyi reddet", delta: { reputation: -2, fear: 1 }, result: "'Benim imzam yok, ödemem' deyip işi kadıya bıraktın. Haklıydın, kimse bir şey diyemedi; ama o gün çarşıda birkaç baş senden yana değil, kesesinden yana eğildi." },
    ],
  },
];

// ── Şenlikler: yılın nabzı — sabit aylarda dönen mevsim sahneleri. ──
// Takvim (calendar.ts): turn % 12 → 0=Ocak … 11=Aralık. Nevruz = Mart (2), Hasat Şenliği = Ağustos (7), Kış Meclisi = Aralık (11).
// Her şenliğin çocuk (<16) ve yetişkin (16+) varyantı var — 7 yaşındaki sofra kurmaz, ateşten atlar.
// Ödüller küçük ve yılda bir (festival_turn kilidi applyDilemma'da) — farm edilemez.
export const FESTIVALS: { month: number; variants: Dilemma[] }[] = [
  {
    month: 2,
    variants: [
      {
        id: "fest_nevruz_c", icon: "flame", title: "Nevruz Ateşi",
        text: "Bahar geldi; meydanda Nevruz ateşi yandı. Büyük çocuklar birer birer üstünden atlıyor.",
        when: (p) => p.age < 16,
        choices: [
          { label: "Ateşin üstünden atla", delta: { health: -2, fame: 2, nam: { mert: 2 } }, result: "Alev eteğini yaladı ama atladın; meydan alkışladı, adın cesura çıktı." },
          { label: "Kenardan seyret", delta: { hunger: 4 }, result: "Ateşi uzaktan izledin; dağıtılan lokmadan payını alıp gecenin tadını çıkardın." },
        ],
      },
      {
        id: "fest_nevruz_c2", icon: "party", title: "Nevruz Boyaları",
        text: "Meydanda yumurta boyanıyor, tokuşturma yarışı başlıyor. Senin yumurtan sapasağlam — herkes tokuşmak istiyor.",
        when: (p) => p.age < 16,
        choices: [
          { label: "Yarışa gir, hepsini tokuştur", delta: { hunger: 6, nam: { capkin: 1 } }, result: "Yumurtan üç meydan gezdi kırılmadı; kazandığın boyalı yumurtalarla eve döndün, dillere destan oldun." },
          { label: "Yumurtanı küçük kardeşe ver", delta: { honor: 2, nam: { comert: 2 } }, result: "Küçüğün gözleri parladı; senin yumurtanla yarışı o kazandı. Zaferi onundu, sevabı senin." },
        ],
      },
      {
        id: "fest_nevruz", icon: "flame", title: "Nevruz",
        text: "Yeni yılın ateşi yandı; komşular meydanda. Böyle günde el açık, gönül ferah gerek derler.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Sofra kur, konu komşuyu doyur", delta: { money: -30, reputation: 5, nam: { comert: 4 } }, result: "Kapını açtın, kazanın kaynadı; mahalle senin sofranda yeni yıla girdi." },
          { label: "Ocağının başında dua et", delta: { honor: 4, nam: { dindar: 3 } }, result: "Kalabalığa karışmadın; ocağının başında geçen yıla şükredip yenisine niyet ettin." },
        ],
      },
      {
        id: "fest_nevruz_2", icon: "crossed-swords", title: "Nevruz Güreşleri",
        text: "Meydanda er meydanı kuruldu; davul vuruyor, pehlivanlar yağlanıyor. Tellal seni de çağırıyor: 'Var mısın?'",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Soyun, er meydanına çık", delta: { health: -3, fame: 3, nam: { mert: 2 } }, result: "Sırtın yere gelse de gelmese de meydan seni alkışladı; Nevruz'da güreşen unutulmaz." },
          { label: "Davul ekibine katıl, coştur", delta: { reputation: 2, nam: { capkin: 1 } }, result: "Tokmak elinde akşama dek vurdun; güreşten çok davulun konuşuldu, gülen gözler seni buldu." },
        ],
      },
      {
        id: "fest_nevruz_3", icon: "flame", title: "Ateşten Atlayış",
        text: "Nevruz ateşi dizildi; delikanlılar sıra sıra atlıyor. 'Dert ateşte kalır' diye bağırıyor ihtiyarlar. Sıra sende.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Ateşten atla", delta: { health: -2, fame: 2, nam: { mert: 1 } }, result: "Alev eteğini yaladı ama öte yakaya gülerek indin; 'dertlerin ateşte kaldı' diye bağrıştı meydan." },
          { label: "Köz başında kestane dağıt", delta: { money: -10, reputation: 3, nam: { comert: 2 } }, result: "Atlamayanlara köz kestanesi dağıttın; avuçlar ısındı, adın tatlı anıldı." },
        ],
      },
      {
        id: "fest_nevruz_4", icon: "party", title: "Yumurta Tokuşu",
        text: "Nevruz sabahı boyalı yumurtalar tokuşuyor; kasabanın yenilmezi ortada, elinde geçen yılın şampiyonu. Sıra sende.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Tokuştur", delta: { fame: 2, nam: { mert: 1 } }, result: "Ustaca bir vuruşla yenilmezin yumurtası çatladı; meydan güldü, adın bir bahar boyu anıldı." },
          { label: "Sıranı çocuğa ver", delta: { reputation: 2, nam: { comert: 1 } }, result: "Sıranı küçük bir çocuğa verdin; yumurta çatladığında sanki sen kazanmış gibi sevindin." },
        ],
      },
      {
        id: "fest_nevruz_5", icon: "party", title: "Bahar Salıncağı",
        text: "Nevruz'da meydandaki ulu dala urgan atılmış, salıncak kurulmuş; büyük küçük sıraya girmiş, urganı çekecek güçlü kol aranıyor.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Urganı sen çek", delta: { reputation: 2, nam: { comert: 1 } }, result: "Akşama dek salıncak salladın; çocuk kahkahaları meydanı doldurdu, kolun düştü ama gönlün şen." },
          { label: "Sıraya gir, doyasıya sallan", delta: { fame: 1 }, result: "Göğe değecek gibi sallandın; bir an her şey hafifledi — Nevruz dediğin bu." },
        ],
      },
    ],
  },
  {
    month: 7,
    variants: [
      {
        id: "fest_hasat_c", icon: "wheat", title: "Harman Şenliği",
        text: "Harman kalktı, köy meydanında şenlik var. Çocuklar başak toplama yarışına diziliyor.",
        when: (p) => p.age < 16,
        choices: [
          { label: "Yarışa katıl", delta: { money: 6, hunger: -4 }, result: "Ter döktün ama kucağın başak doldu; harman ağası avucuna birkaç akçe sıkıştırdı." },
          { label: "Davulcunun peşine takıl", delta: { hunger: 6, fame: 1 }, result: "Gün boyu davulun peşinde teptin; pilavdan payını kaptın, herkes seni tanıdı." },
        ],
      },
      {
        id: "fest_hasat_c2", icon: "sheep", title: "Harman Atlaması",
        text: "Saman yığınları dağ gibi; büyük çocuklar en tepeden atlıyor. Sıra sana geldi, aşağıda herkes bakıyor.",
        when: (p) => p.age < 16,
        choices: [
          { label: "En tepeden atla", delta: { health: -2, fame: 2, nam: { mert: 1 } }, result: "Havada bir an asılı kaldın; samana gömüldüğünde meydan alkıştan yıkılıyordu. Dizin sıyrıldı, adın büyüdü." },
          { label: "Aşağıda gözleme kuyruğuna gir", delta: { hunger: 5 }, result: "Sıcak gözleme, taze kaymak; atlayanlar acıkınca sana imrendi. Herkesin şenliği kendine." },
        ],
      },
      {
        id: "fest_hasat", icon: "wheat", title: "Hasat Şenliği",
        text: "Harman sonu şenliği kuruldu: yağlı güreş, kazan kazan pilav. Er meydanı seni de çağırıyor.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Güreşe çık", delta: { health: -5, fame: 4, nam: { mert: 3 } }, result: "Er meydanında ter döktün; sırtın yere gelse de gelmese de, yiğitliğin dillere düştü." },
          { label: "Kese aç, davul kirala", delta: { money: -25, fame: 3, nam: { comert: 3 } }, result: "Şenliğin davulu senin akçenle gümledi; köylü o geceyi senin adınla andı." },
        ],
      },
      {
        id: "fest_hasat_2", icon: "coins", title: "Harman Pazarı",
        text: "Harman sonrası pazar taştı; kervanlar erken mal kapatıyor. Bir yanda tezgâh fırsatı, bir yanda imeceye çağıran komşular.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Tezgâh aç, kervanlara sat", delta: { money: 18, nam: { capkin: 1 } }, result: "Gün batmadan tezgâh boşaldı; kesen şenlik akşamına dolu girdi." },
          { label: "İmeceye omuz ver", delta: { reputation: 5, nam: { comert: 3 }, hunger: 4 }, result: "Dul kadının harmanı senin kolunla kalktı; akşam sofrasında baş köşe senindi." },
        ],
      },
      {
        id: "fest_hasat_3", icon: "wheat", title: "Son Demet",
        text: "Tarladaki son demeti biçme şerefi kavga konusu oldu; iki delikanlı birbirine girmek üzere. Orakçılar sana bakıyor.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Demeti ikiye böl, ikisine de ver", delta: { reputation: 3, honor: 2 }, result: "Orağı alıp demeti ortadan böldün; iki eve de bereket girdi, kavga gülüşmeye döndü. 'Aklıselim' dediler." },
          { label: "Yarıştır: kim önce varırsa onun", delta: { fame: 2, nam: { capkin: 1 } }, result: "İki delikanlıyı tarla başına dizdin; koşu şenliğe döndü, kazanan demeti havaya kaldırdı. Gülen kazandı, küsen kalmadı." },
        ],
      },
      {
        id: "fest_hasat_4", icon: "wheat", title: "İmece Sofrası",
        text: "Harman sonu imece sofrası kuruluyor; kazanlar kaynıyor, kepçe başı boş, el eksik.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Kepçe başına geç", delta: { reputation: 2, nam: { comert: 1 } }, result: "Akşama kadar kepçe salladın; herkes doyunca sofranın bereketi senin adınla anıldı." },
          { label: "Sofraya kuzu bağışla", delta: { money: -15, fame: 2, nam: { comert: 2 } }, result: "Kazana kuzu düştü; imece sofrası bayram sofrasına döndü, dualar peş peşe geldi." },
        ],
      },
      {
        id: "fest_hasat_5", icon: "wheat", title: "Son Araba",
        text: "Harmandan dönen son araba yolda dingilini kırdı; akşam iniyor, saplar yolda kalmış.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Omuz ver, arabayı kurtar", delta: { reputation: 2, health: -2, nam: { mert: 1 } }, result: "Dingil bağlandı, saplar ambara girdi; arabacı hakkını helal etti, harman tam kapandı." },
          { label: "Köye haber sal", delta: { reputation: 1 }, result: "Köyden el geldi, yük paylaşıldı; sen koşturan ayak oldun, adın anıldı." },
        ],
      },
    ],
  },
  {
    month: 11,
    variants: [
      {
        id: "fest_kis_c", icon: "book", title: "Kış Gecesi",
        text: "Kar kapıyı kapattı; ocak başında uzun gece. Yaşlılar masal anlatıyor, dışarıda kartopu savaşı var.",
        when: (p) => p.age < 16,
        choices: [
          { label: "Masal dinle", delta: { honor: 2 }, result: "Dizinin dibinde masal dinledin; dedenin sesi yüreğine, masalın hikmeti aklına işledi." },
          { label: "Kartopu savaşına koş", delta: { health: -1, hunger: -5, fame: 1 }, result: "Yanakların kızarana dek koştun; eve buz gibi ama kahkahayla döndün." },
        ],
      },
      {
        id: "fest_kis_c2", icon: "star", title: "Bilmece Gecesi",
        text: "Kış meclisinde bilmece sırası çocuklara geldi; kazanana ihtiyar dedenin kesesinden gümüş bir düğme var.",
        when: (p) => p.age < 16,
        choices: [
          { label: "Kafanı yor, bilmeceleri çöz", delta: { stat_points: 1 }, result: "Üç bilmeceyi üst üste çözdün; dede düğmeyi avucuna bastırıp 'bu kafa boşa gitmesin' dedi." },
          { label: "Kestane koşusuna geç", delta: { hunger: 5, nam: { comert: 1 } }, result: "Ocaktan patlayan kestaneleri kapıp meclise dağıttın; bilmeceyi bilemedin ama geceyi sen tatlandırdın." },
        ],
      },
      {
        id: "fest_kis", icon: "book", title: "Kış Meclisi",
        text: "Uzun kış gecesi; ocak başı meclisi kuruldu. Söz sırayla dolaşıyor — dinleyen çok, anlatan az.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Sen anlat", delta: { fame: 3, reputation: 2 }, result: "Söz sende döndü; başından geçeni öyle anlattın ki meclis dağılana dek adın anıldı." },
          { label: "Ocağına misafir al", delta: { money: -15, reputation: 4, nam: { comert: 2 } }, result: "Yolda kalmışı ocağına buyur ettin; çorbanı bölüştün, duasını aldın." },
        ],
      },
      {
        id: "fest_kis_2", icon: "book", title: "Meddah Gecesi",
        text: "Kış meclisine gezgin bir meddah düştü; ocak başında hikâye hikâyeye ekleniyor. Sıra sana gelince meclis sustu.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "Kendi başından geçeni anlat", delta: { fame: 4, nam: { capkin: 1 } }, result: "Hikâyen meddahı bile sarstı; 'bunu ben anlatacağım diyar diyar' dedi. Adın kış yollarına çıktı." },
          { label: "Sözü gençlere bırak", delta: { honor: 3, reputation: 2 }, result: "Utangaç bir çırak senin bakışınla cesaret buldu, meclisi güldürdü. Büyüklük bazen susmaktır." },
        ],
      },
      {
        id: "fest_kis_3", icon: "house", title: "Karda Kalan Yolcu",
        text: "Kış meclisi dağılırken kapına karla kaplı bir yolcu vurdu; hanlar dolu, tipi bastırıyor.",
        when: (p) => p.age >= 16,
        choices: [
          { label: "İçeri al, sofranı paylaş", delta: { money: -8, honor: 3, nam: { comert: 2, dindar: 1 } }, result: "Yolcu ocağının başında çözüldü; bir kâse çorbaya bir gece hikâye anlattı, sabah dualarla yola düştü." },
          { label: "Ahırı göster, battaniye ver", delta: { reputation: 1 }, result: "Samanlığa yer, sırtına battaniye verdin; kapı arası da olsa tipide dam damdır. Yolcu minnetle uyudu." },
        ],
      },
      {
        id: "fest_kis_4", icon: "flame", title: "Helva Gecesi",
        text: "Kış meclisinin helva gecesi: kazan ateşte, tahta kaşık elden ele geziyor, sıra sana geliyor.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Helvayı sen kavur", delta: { reputation: 2 }, result: "Kaşığı devrettiğinde helva kokusu sokağa taşmıştı; eline sağlık sesleri geceyi ısıttı." },
          { label: "Kavrulurken hikâye anlat", delta: { fame: 2 }, result: "Helva dönerken sen de bir hikâye döndürdün; kaşık durdu, kulaklar sende kaldı." },
        ],
      },
      {
        id: "fest_kis_5", icon: "flame", title: "Kar Feneri",
        text: "Kış meclisine gelenler için yol zifiri karanlık; ihtiyarlar mescit yolunda fener eksikliğinden yakınıyor.",
        when: (p) => p.age >= 14,
        choices: [
          { label: "Fenerini yol boyuna as", delta: { money: -6, honor: 2, nam: { dindar: 1 } }, result: "Fenerin geceyi böldü; meclise gelen her ihtiyar kapıda sana dua etti." },
          { label: "Kapı kapı fenerci topla", delta: { reputation: 2 }, result: "Beş kapıdan beş fener çıktı; yol ışıl ışıl, meclis her zamankinden kalabalıktı." },
        ],
      },
    ],
  },
];
// Bu ayın şenliğini döndür (varsa ve henüz çözülmediyse). Sabit ay → yılda bir; kilit applyDilemma'da kurulur.
// Şenlik ayı ama kart bu yıl öbür şenliğe düştü: kronikte tek satırlık ortam (Hissiyat 1: yılda üç kart yerine bir).
function senlikSessiz(s: GameState): boolean {
  const f = FESTIVALS.find((x) => x.month === s.turn % 12);
  return !!f && !s.player.dead && s.player.festival_turn !== s.turn; // buraya gelindiyse bu ay şenlik kartı çıkmadı
}
const SENLIK_ARA = 240; // aynı şenlik kartı yirmi yıl dönmez; taze kart yoksa şenlik akışta tek satırdır
export function pickFestival(s: GameState, random: () => number = Math.random): Dilemma | null {
  const p = s.player;
  if (p.dead) return null;
  if (p.festival_turn === s.turn) return null; // bu ayın şenliği çözüldü
  const f = FESTIVALS.find((x) => x.month === s.turn % 12);
  if (!f) return null;
  if (Math.floor(s.turn / 12) % FESTIVALS.length !== FESTIVALS.indexOf(f)) return null; // yılda tek şenlik kartı, sırayla (öbür şenlikler akışta tek satır)
  const uygun = enTaze(f.variants.filter((d) => (!d.when || d.when(p, s)) && kartTaze(s, d.id, SENLIK_ARA)), s, (d) => d.id);
  return uygun.length ? uygun[Math.floor(random() * uygun.length)] : null;
}

// Çocukluğun birbirine benzeyen kartları: gruptan bir çocuklukta en çok bir kart çıkar. Deste dar olduğundan tekrar eden kart da
// en az görülmüşler arasından seçilir (aynı metin sıklaşmaz). 13 yaşından sonra iki kural da işlemez.
const COCUK_GRUP: Record<string, string> = { cocuk_kus: "kus", cocukluk_kus: "kus", cocuk_kus_kuscu: "kus", kese: "kese", cocuk_kese: "kese", cocukluk_kese: "kese" };
// İkiz kartlar: aynı durumu başka sözle soran kartlar. Biri çıktıysa öbürleri on beş yıl bekler; başka kart kalmadıysa yine gelir.
const IKIZ: Record<string, string> = Object.fromEntries(`kese dusen_kese bulunan_kese|haydut yol_haydut|kumar yetiskin_kumar son_kumar|tuccar yetiskin_ortaklik kervan_ortak spekulasyon
genc_seyyar yol_kacak|dervis yol_dervis|yetim yetim_cirak|borc yetiskin_gurbetci eski_rakip kefil_imzasi|es_dargin es_kusluk es_yabanci|kuyu_sirasi yetiskin_kuyu|yasli_hac hac_daveti
gec_cesme yasli_cesme yasli_vakif son_vakif|yasli_vasiyet yasli_miras son_vasiyet|orta_cirak_hata cirak_hata|carsi_yangin orta_yangin_iki_kapi yetiskin_yangin|yasli_ocakbasi yasli_torun|son_soz gec_hesap`
  .split(/[|\n]/).flatMap((g) => { const l = g.split(" "); return l.map((id) => [id, l[0]] as [string, string]); }));
export function ikizsiz(deste: Dilemma[], s: GameState): Dilemma[] {
  const son = new Set(Object.entries(s.kart_gor || {}).filter(([id, t]) => IKIZ[id] && t >= 0 && s.turn - t < 180).map(([id]) => IKIZ[id]));
  const l = deste.filter((d) => !son.has(IKIZ[d.id])); return l.length ? l : deste;
}
function destedenSec(deste: Dilemma[], s: GameState): Dilemma[] {
  if (s.player.age >= 13) return enTaze(ikizsiz(deste, s), s, (d) => d.id);
  const grup = new Set(Object.entries(s.kart_gor || {}).filter(([id, t]) => t >= 0 && COCUK_GRUP[id]).map(([id]) => COCUK_GRUP[id])); // bu çocuklukta çıkmış gruplar (atanınki sayılmaz)
  return enTaze(deste.filter((d) => !grup.has(COCUK_GRUP[d.id])), s, (d) => d.id);
}
// Tura göre bir ikilem seç (deterministik değil; çağıran olasılıkla tetikler).
export function pickDilemma(s: GameState, random: () => number = Math.random): Dilemma | null {
  const p = s.player;
  if (p.dead) return null;
  // Tekrar koruması: son görülen ikilemler (ring 6) havuz dışı — havuz tümüyle tükenirse yoksayılır (kilitlenme yok).
  const pool = destedenSec(DILEMMAS.filter((d) => !d.when || d.when(p, s)), s);
  if (pool.length === 0) return null;
  // Kimliğe tepki veren olaylar daha ağırlıklı: dünyanın seni tanıdığı hissi.
  const weighted: Dilemma[] = [];
  for (const d of pool) { const w = d.identity ? 3 : 1; for (let i = 0; i < w; i++) weighted.push(d); }
  return riskiCoz(p, weighted[Math.floor(random() * weighted.length)], random);
}
// Çocukluk kartı (yayın öncesi ilk 10 dakika): yalnız çocukluğa özgü ikilemler (koşulu 25 yaşında tutmayanlar) — ilk ayın garantili anı.
const cocuklugaOzgu = (d: Dilemma, p: Player, s: GameState) => !!d.when && d.when(p, s) && !d.when({ ...p, age: 25 }, s);
export function cocuklukKarti(s: GameState, random: () => number = Math.random): Dilemma | null {
  const p = s.player; if (p.dead || p.age >= 13) return null;
  const pool = destedenSec(DILEMMAS.filter((d) => cocuklugaOzgu(d, p, s)), s);
  return pool.length ? riskiCoz(p, pool[Math.floor(random() * pool.length)], random) : null;
}
// Çocukluğun takvimi: altı yıla yayılmış, birbirinden farklı sahneler (yaş → mevsim → aday kartlar). Mektep kartları, yol kararı
// ve usta kapısı motorun kendi takviminden gelir; burada yazmayan mevsim sessiz geçer. Adaylardan hiç görülmemiş olan öne geçer.
const COCUK_TAKVIM: Record<string, string[]> = {
  "7.0": ["cocuk_kus", "cocukluk_kus", "cocuk_kus_kuscu"], "7.1": ["cocuk_oyun"], "7.2": ["gures_1"], "7.3": ["cocuk_kese", "cocukluk_kese"],
  "8.3": ["cocuk_yalan"], "9.1": ["cocuk_kabadayi", "cocuk_kavga"], "10.1": ["firsat"], "10.3": ["cocuk_firtina"], "11.1": ["cocuk_kitap"], "12.2": ["cocuk_cirak"],
};
function cocuklukSahnesi(s: GameState, random: () => number): Dilemma | "firsat" | null {
  const p = s.player, ay = COCUK_TAKVIM[p.age + "." + Math.floor((s.turn % 12) / MEVSIM_AY)];
  if (s.turn === 0) return ay && ay[0] !== "firsat" && cocuklukSec(s, ay, random) || cocuklukKarti(s, random); // hayat bir anıyla açılır
  if (!ay || s.turn % MEVSIM_AY) return null;
  return ay[0] === "firsat" ? "firsat" : cocuklukSec(s, ay, random);
}
function cocuklukSec(s: GameState, ay: string[], random: () => number): Dilemma | null {
  if (ay[0] === "gures_1") return guresKarti(s, "gures_1", random);
  const gor = s.kart_gor || {}, havuz = enTaze(DILEMMAS.filter((d) => ay.includes(d.id) && (!d.when || d.when(s.player, s)) && !(gor[d.id] >= 0)), s, (d) => d.id);
  return havuz.length ? riskiCoz(s.player, havuz[Math.floor(random() * havuz.length)], random) : null;
}
// Akran güreşinin kartı: her hamlenin şansı ortak zardan; zar kart açılırken atılır, tutmayan hamle `rk` taşır.
export const GURES_YAZI: Record<string, { x: string; c: string[] }> = {
  gures_1: { x: "Meydanda bir akranın önüne dikildi. İki hamleyi alan kazanır.", c: ["Belinden kavra", "Çelme tak", "Güldür, gardı düşsün"] },
  gures_2a: { x: "Sendeledi ama düşmedi. Üstünlük sende.", c: ["Kündeye al", "Bekle, yorulsun", "Sağa bak, soldan dal"] },
  gures_2b: { x: "Dizin tozlandı, akranlar gülüyor.", c: ["Kündeye al", "Bekle, yorulsun", "Sağa bak, soldan dal"] },
  gures_3: { x: "Bir o, bir sen. Son tutuş.", c: ["Var gücünle yüklen", "Ayakta kal", "Yana kaç, boşa düşür"] },
};
function esirKarti(s: GameState, random: () => number): Dilemma {
  const sans = kacisSansi(s), kacti = random() * 100 < sans, fidye = s.player.tutsak!.fidye;
  return { id: "esir", icon: "prisoner", title: "", text: "", choices: esirYollari(s).map(y => ({ label: y, result: "", delta: y === "fidye" ? { money: -fidye } : y === "hane" ? { reputation: -1 } : {}, ...(y === "kac" ? { sans, ...(kacti ? {} : { rk: "dil.esir.yakalandi" }) } : {}) })) };
}
export function guresKarti(s: GameState, id: string, random: () => number = Math.random): Dilemma {
  const y = GURES_YAZI[id];
  return { id, icon: "fist", title: "Akran Güreşi", text: y.x, choices: GURES_KART[id].map((h) => {
    const sans = Math.round(guresSansi(s, h.stat) * 100), ok = random() * 100 < sans;
    return { label: y.c[h.i], delta: {}, sans, result: "", ...(ok ? {} : { rk: "dil.gures.kac" + h.i }) };
  }) };
}
// Riskli seçenek (ölü karar olmasın): şans kartta görünür, zar kart açılırken atılır. Kartın etki izi iki ihtimali birlikte gösterir
// (sonucu ele vermesin); tutmazsa kayıp deltası ve kendi sonuç metni (dil.<id>.r<i>x) uygulanır.
export function riskiCoz(p: Player, d: Dilemma, random: () => number = Math.random): Dilemma {
  if (!d.choices.some((c) => c.risk)) return d;
  return { ...d, choices: d.choices.map((c, i) => {
    const r = c.risk; if (!r) return c;
    const sans = Math.max(10, Math.min(90, Math.round(r.taban + (r.ticaret || 0) * statEtki(p.skills?.trade || 0) + (r.zeka || 0) * effEtki(p, "intelligence"))));
    const ok = random() * 100 < sans;
    const goster = { ...c.delta } as Record<string, unknown>;
    for (const [k, v] of Object.entries(r.kayip)) if (typeof v === "number" && Math.abs(v) > Math.abs((goster[k] as number) || 0)) goster[k] = v;
    return { ...c, sans, delta: goster as Delta, gercek: ok ? c.delta : r.kayip, rk: ok ? undefined : "dil." + d.id + ".r" + i + "x", result: ok ? c.result : r.metin };
  }) };
}

// ── Orta yaş soruları (çığır tasarımı Sütun 3): 30–55 yaş arasında hayat yeni bir soru sorar. Kart Reigns kısalığında:
// en çok iki cümle, iki-üç seçenek. Bazı cevaplar görünür bir kader ipi bırakır (game.ts DILEMMA_IPLERI).
export const ORTA_YAS: Dilemma[] = [
  {
    id: "orta_kalfa", icon: "anvil", title: "Kalfanın Eli",
    text: "Kalfan artık senden iyi iş çıkarıyor; müşteri onu soruyor. Dükkânı ona mı açarsın, onunla mı yarışırsın?",
    when: (p) => p.profession !== "işsiz",
    choices: [
      { label: "Tezgâhı ona aç, ortak ol", delta: { reputation: 3, money: -20 }, result: "Kalfanın adını tabelaya yazdırdın; çarşı 'usta, usta yetiştirdi' dedi. Kazanç bölündü, ad büyüdü." },
      { label: "Yarış: çarşı ikimize de yeter", delta: { money: 25, honor: -2 }, result: "Kalfan karşı sokağa kendi tezgâhını kurdu. İlk ay müşterin sende kaldı; ama çarşı ikinizi kıyaslamaya başladı." },
      { label: "Başka şehre usta diye yolla", delta: { reputation: 1, honor: 2, money: -10 }, result: "Mektubunu yazıp yol azığını verdin; kalfan gözleri dolu gitti. Senin adınla bir usta daha yola çıktı." },
    ],
  },
  {
    id: "orta_goc", icon: "walk", title: "Eşinin Sözü",
    text: "Eşin bir akşam pencereden bakarak söyledi: 'Bu kasabada yaşlanmak istemiyorum.'",
    when: (p) => p.married && !p.widowed,
    choices: [
      { label: "Hasattan sonra konuşalım de", delta: { honor: 2 }, result: "Söz verdin; eşin başını omzuna koydu. Sözün altında kalmak da bir yüktür." },
      { label: "Kökümüz burada de", delta: { reputation: 2, honor: -2 }, result: "Komşular kalacağınıza sevindi; sofrada bir sandalye bir süre biraz uzak durdu." },
    ],
  },
  {
    id: "orta_evlat", icon: "family", title: "Kendi Yolu",
    text: "Büyük evladın 'senin işini yapmayacağım' dedi; kendi yolunu çizmek istiyor.",
    when: (p, s) => yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Yolunu aç, keseden destek ver", delta: { money: -30, honor: 2 }, result: "Kesenin ağzını açtın; evladın önce şaşırdı, sonra sarıldı. Ocağın işi bekler, evladın yolu beklemez." },
      { label: "Önce ocağın işi de", delta: { money: 10, honor: -2 }, result: "Evladın tezgâhın başında kaldı; eli hızlı, gözü yolda. Kazanç arttı, sofrada sohbet azaldı." },
    ],
  },
  {
    id: "orta_hayal", icon: "star", title: "Eski Hayal",
    text: "Gençliğinde bir hayalin vardı. Bir sabah tezgâhın başında aklına düştü: hâlâ vakit var mı?",
    choices: [
      { label: "Bir mevsim ona ayır", delta: { stat_points: 1, money: -40 }, result: "Bir mevsim işini yarıya indirip hayalinin peşine düştün. Kese hafifledi; içindeki bir şey yerine oturdu." },
      { label: "Hayal gençlere kalsın", delta: { money: 15 }, result: "Tezgâhın başında kaldın; ay sonunda kese doluydu. Hayal rafın en üstünde: tozlu ama yerinde." },
    ],
  },
  {
    id: "orta_dost", icon: "family", title: "Batan Dost",
    text: "Çocukluk arkadaşın iflas etmiş; kimse kapısını çalmıyor. Sen de çalmadın, henüz.",
    choices: [
      { label: "Git, kapısını çal (−40)", delta: { money: -40, honor: 3, reputation: 1 }, result: "Kapısını çaldın, keseyi masaya bıraktın. Arkadaşın önce utandı, sonra güldü: 'Çocukken de böyleydin.'" },
      { label: "Ayağa kalkınca ararım", delta: { honor: -2 }, result: "Aramadın. Bir yıl sonra onu pazarda gördün; selam verdi ama durmadı." },
    ],
  },
  {
    id: "orta_beden", icon: "healing", title: "Tutulan Bel",
    text: "Sabah kalkarken belin tutuldu. Hekim 'yükü azalt' diyor; dükkân 'yük bekler' diyor.",
    choices: [
      { label: "İşi hafiflet, beden önce", delta: { health: 6, money: -25 }, result: "Ağır işi çırağa bıraktın; bel düzeldi, kese biraz zayıfladı. Hekim 'bu yaşta akıl budur' dedi." },
      { label: "Daha vakit var, sürdür", delta: { money: 20, health: -4 }, result: "Dişini sıktın, işi bırakmadın. Kese doldu; akşamları merdiven bir basamak uzadı." },
    ],
  },
  {
    id: "orta_ana", icon: "family", title: "Yaşlanan Ana",
    text: "Annen yaşlandı; artık tek başına kalamıyor. Evine mi alırsın, başka bir yol mu bulursun?",
    when: (p) => !p.mother_dead,
    choices: [
      { label: "Evine al", delta: { honor: 3, reputation: 1, health: -2 }, result: "Annenin yatağı ocağın yanına kuruldu. Ev kalabalıklaştı; akşamları eski masallar yeniden anlatılır oldu." },
      { label: "Komşu kadına emanet et, masrafını öde", delta: { money: -10, honor: 1 }, result: "Komşu kadın annene bakıyor; sen her cuma uğruyorsun. Annen memnun, ama kapıda hep seni bekliyor." },
      { label: "Yanına bir bakıcı tut (−50)", delta: { money: -50, reputation: 2 }, result: "Bakıcı tuttun; mahalle 'evladı eli açık' dedi. Annen iyi bakılıyor; sesini daha az duyuyorsun." },
    ],
  },
  {
    id: "orta_mektep", icon: "book", title: "Mahalle Mektebi",
    text: "Mahalle mektebine hoca lazım; ihtiyar imam seni önerdi. Haftada bir gün, karşılıksız.",
    choices: [
      { label: "Haftada bir ders ver", delta: { reputation: 3, health: -2 }, result: "Cuma sabahları mektepte oldun; çocuklar adını yanlış söylese de sözünü doğru tuttu." },
      { label: "Vaktim yok de", delta: { money: 10, honor: -1 }, result: "Tezgâhında kaldın; imam başka birini buldu. Mektebin önünden geçerken çocuk sesleri bir an seni durdurdu." },
    ],
  },
  {
    id: "orta_dukkan", icon: "house", title: "Komşunun Teklifi",
    text: "Komşu dükkânın sahibi ortaklık istiyor: sermayeni koyarsan iki tezgâh, koymazsan rahat uyku.",
    choices: [
      { label: "Ortak ol (sermaye koy)", delta: { money: 40, reputation: 2 }, result: "Ortaklık tuttu: iki tezgâh bir oldu, kâr bölüşüldü. Çarşı artık adınızı birlikte anıyor.", risk: { taban: 50, ticaret: 3, kayip: { money: -60 }, metin: "Ortaklık ilk kışta battı; sermaye gitti, ders kaldı." } },
      { label: "Rahat uyku", delta: { health: 4 }, result: "Teklifi kibarca geri çevirdin. Komşun başka ortak buldu; sen akşamları erken kepenk indirdin." },
    ],
  },
  {
    id: "orta_sir", icon: "scroll", title: "Babanın Defteri",
    text: "Babanın eski defterinde, adını hiç duymadığın bir kardeşin adı yazılı.",
    choices: [
      { label: "Peşine düş (−25)", delta: { money: -25, honor: 2 }, result: "Defterdeki adın peşine bir ulak yolladın. Cevabı yolda; içinde ne olduğunu kimse bilmiyor." },
      { label: "Defteri kapat", delta: { health: 2, honor: -1 }, result: "Defteri sandığın dibine koydun. Bazı adlar okunmadan da insanı uyutmaz." },
    ],
  },
];

// Geç oyun (çığır Sütun 5: asabiye ve veraset): 50 yaşından sonra servet kararları kolaylaştırmaz, soruyu değiştirir —
// kime, ne kadar, ne zaman? Orta yaş nöbetçisi 50+ yaşta bu desteyi de çeker. asabiye: hane birliği (ekranda sayı yok,
// vâris ekranında tek cümle) · rift: kardeş kırgınlığı · veraset: vasiyetin satırı. Her kartta hayır/vakıf/paylaşma çıkışı var.
export const SON_YAS: Dilemma[] = [
  {
    id: "son_kahya", icon: "scroll", title: "Kâhyanın Defteri",
    text: "Kâhyanın tuttuğu hesap üç yıldır tutmuyor; açık, bir mülkün yıllık getirisi kadar.",
    when: (p) => p.age >= 50 && (p.properties.length > 0 || p.money >= 500),
    choices: [
      { label: "Hesabı mecliste aç", delta: { reputation: 2, honor: 2, asabiye: 4 }, result: "Kâhya herkesin önünde kızardı; açık kapandı. Hane düzeni sertleşti ama sağlamlaştı." },
      { label: "Bir keseyle sessizce yolla", delta: { money: -30, asabiye: -3, nam: { comert: 3 } }, result: "Söylenti çıkmadı; ama evlatlar hanenin gevşediğini kendi aralarında konuştu." },
      { label: "Defteri büyük evlada devret", delta: { money: -10, asabiye: 5 }, result: "Hesap defterini büyük evlada verdin; ilk gece mum sabaha dek yandı." },
    ],
  },
  {
    id: "son_kumar", icon: "coins", title: "Gece Gelen Borç",
    text: "Evlatlarından biri gece kapıyı çaldı: zarda büyük bir borç, alacaklı sabah gelecek.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Borcu öde, sonra konuş", delta: { money: -60, asabiye: -4 }, result: "Borç kapandı; evladın yere baktı. Ama hane bildi ki kese her seferinde açılır." },
      { label: "Borcu evladın emeği ödesin", delta: { reputation: -1, asabiye: 4 }, result: "Evladın bir yıl tezgâhta çalışıp alacaklıya hafta hafta ödedi; yorgun ama dik döndü." },
      { label: "Alacaklıyla pazarlığa otur", delta: { money: -30, honor: -1, asabiye: 1 }, result: "Borç yarıya indi; alacaklı homurdandı, evladın sözünü kesti, sen de sustun." },
    ],
  },
  {
    id: "son_iltizam", icon: "coins", title: "Beyin Teklifi",
    text: "Bey, vergi iltizamını hanene vermek istiyor: kese dolar, ama köylünün gözü de üstüne döner.",
    when: (p) => p.age >= 50 && p.money >= 400,
    choices: [
      { label: "Al: hane büyüsün", delta: { money: 80, reputation: -4, asabiye: -3 }, result: "İltizam hanene geçti; kese doldu. Köyde selamlar kısaldı, evlatlar bolluğa alıştı." },
      { label: "Geri çevir", delta: { honor: 3, asabiye: 2 }, result: "Beyin kaşı kalktı; ama köyde adın hakkı yemeyen diye geçti." },
    ],
  },
  {
    id: "son_olmeden", icon: "family", title: "Ölmeden Miras",
    text: "Evlatların bir akşam sofrada, sen hayattayken paylarını istedi.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) >= 2,
    choices: [
      { label: "Payları şimdi böl", delta: { money: -80, asabiye: 3, rift: -20 }, result: "Kese bölündü; herkes payını aldı. Sofra hafifledi, sen biraz yalnızlaştın." },
      { label: "Ben ölmeden olmaz", delta: { honor: 1, asabiye: -2, rift: 10 }, result: "Söz kesildi. Evlatlar sustu; sustukları yerde bir kırgınlık filizlendi." },
      { label: "Payı emeğe bağla", delta: { reputation: 1, asabiye: 4 }, result: "Kim ocağa ne katarsa onu alacak dedin. İtiraz eden de oldu, kolları sıvayan da." },
    ],
  },
  {
    id: "son_vasiyet", icon: "scales", title: "Vasiyetin Satırı",
    text: "Kadı vasiyetin taslağını getirdi. Bir satır boş: ocak kimin elinde kalacak?",
    when: (p, s) => p.age >= 52 && yasayanEvlatSayisi(p, s) >= 2,
    choices: [
      { label: "İlk doğana", delta: { honor: 2, veraset: "ilk" }, result: "Töre yolunu seçtin; büyük evlat başını eğdi, küçükler sustu." },
      { label: "Ocağa en çok emek verene", delta: { reputation: 1, asabiye: 2, veraset: "gozde" }, result: "Eli en çok ocağa değene yazdın; meşru ama tartışmalı bir karar." },
      { label: "Eşit paylara", delta: { asabiye: -1, veraset: "esit" }, result: "Ocağı paylara böldün; kavga çıkmadı, ama ocak da küçüldü." },
    ],
  },
  {
    id: "son_vakif", icon: "house", title: "Vakıf Taşı",
    text: "Bir vakıf kurmayı düşünüyorsun: çeşme mi, aşevi mi? Kese azalır, ad kalır.",
    when: (p) => p.age >= 50 && p.money >= 300,
    choices: [
      { label: "Çeşme yaptır", delta: { money: -120, reputation: 6, asabiye: 3 }, result: "Çeşmenin taşına hanenin adı kazındı; su akarken evlatlar da durup okudu." },
      { label: "Aşevi aç", delta: { money: -150, reputation: 8, honor: 2 }, result: "Aşevi kapısını açtı; o kış kasabada aç yatan olmadı." },
      { label: "Taş bir başka bahara", delta: { honor: -1, money: 10 }, result: "Ustaya kaparoyu geri aldırdın; taş avluda, yosun tutarak bekliyor." },
    ],
  },
  {
    id: "son_rahat", icon: "crown", title: "Yokluğu Bilmeyenler",
    text: "Torunlar ipek giyiyor, hiç aç kalmadılar. Bir ihtiyar: 'Bu ocak yokluğu unuttu' dedi.",
    when: (p, s) => p.age >= 50 && p.money >= 800 && yasayanTorunSayisi(p, s) > 0,
    choices: [
      { label: "Torunları bir yaz tarlaya yolla", delta: { health: -2, asabiye: 5 }, result: "Bir yaz boyu orak salladılar; avuçları nasır tuttu, gözleri başka bakmaya başladı." },
      { label: "Keyiflerini sürsünler", delta: { reputation: 1, asabiye: -4 }, result: "Torunlar güldü; ihtiyar başını salladı ve sustu." },
    ],
  },
  {
    id: "son_kardes", icon: "fist", title: "Kardeş Küslüğü",
    text: "İki evladın bir tarla sınırı yüzünden birbirine küs; sofraya ayrı ayrı geliyorlar.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) >= 2,
    choices: [
      { label: "İkisini bir sofraya oturt", delta: { honor: 1, asabiye: 4, rift: -10 }, result: "Bir akşam üçünüz aynı sofradaydınız; konuşan az oldu, ama ekmek bölüşüldü." },
      { label: "Haklıyı açıkça söyle", delta: { honor: 3, asabiye: -2, rift: 8 }, result: "Haklıyı söyledin; biri teşekkür etti, öbürü kapıyı çarptı." },
      { label: "Kadıya bırak", delta: { money: -20, asabiye: -1 }, result: "Kadı sınırı çizdi; kavga bitti, kardeşlik sustu." },
    ],
  },
  {
    id: "son_sefer", icon: "crossed-swords", title: "Sefer Hissesi",
    text: "Sefere çıkan beylik hanelerden hisse istiyor: ya kese ya er.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Kese ver", delta: { money: -80, reputation: 3 }, result: "Hisse ödendi; hanenin adı seferin defterine yazıldı." },
      { label: "Evlatlardan biri gitsin", delta: { health: -3, asabiye: 5 }, result: "Evladın yola çıktı; hane bir yıl duayla yaşadı. Dönünce ocağa başka gözle baktı." },
      { label: "Hisse verme", delta: { reputation: -3, money: 10 }, result: "Beyin kâtibi adını not etti; kasaba buna kimi zaman ihtiyat, kimi zaman korku dedi." },
    ],
  },
  {
    id: "son_dost", icon: "walk", title: "Eski Dostun Döşeği",
    text: "Gençlik arkadaşın ölüm döşeğinde; seni çağırmış. Yol uzun, iş de bekliyor.",
    when: (p) => p.age >= 52,
    choices: [
      { label: "Hemen yola çık", delta: { money: -20, honor: 3 }, result: "Elini tuttun; eski bir türküyü yarıda kesip güldünüz. Ertesi gün göçtü." },
      { label: "Uzun bir mektup yaz", delta: { money: 5, honor: -1 }, result: "Mektup vaktinde vardı mı, bilinmez; cevabı gelmedi." },
    ],
  },
  {
    id: "son_meclis", icon: "family", title: "Hane Meclisi",
    text: "Yıllardır ilk kez bütün hane bir arada: evlatlar, gelinler, torunlar. Söz sende.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Ocağın geçmişini anlat", delta: { honor: 1, asabiye: 5 }, result: "Ataları ve yokluk yıllarını anlattın; torunlar ilk kez sessizce dinledi." },
      { label: "Hesapları konuş", delta: { money: 20, asabiye: 2 }, result: "Kim ne alır, kim ne verir; sert ama dürüst bir gece oldu." },
      { label: "Bayram gibi geçsin", delta: { money: -15, reputation: 1, asabiye: 1 }, result: "Sofra kuruldu, türküler söylendi; kimse kimseye hesap sormadı." },
    ],
  },
  {
    id: "son_gelin", icon: "ring", title: "Yeni Düzen",
    text: "Eve yeni gelen gelin, hanenin eski düzenini değiştirmek istiyor.",
    when: (p, s) => p.age >= 50 && yasayanEvlatSayisi(p, s) > 0,
    choices: [
      { label: "Düzen eskisi gibi kalsın", delta: { reputation: -1, asabiye: 2 }, result: "Gelin sustu; ama mutfakta kapılar biraz sert kapandı." },
      { label: "Yeni düzene yer aç", delta: { honor: 1, asabiye: 3, money: -10 }, result: "Gelinin getirdiği yeni tatlar sofraya girdi; ocak biraz gençleşti." },
    ],
  },
];


// Kapıyı çalan kararlar: atanın ağır iki kararı (vârisin ilk yılı) ve üç yıl ihmal edilen eş. Rastgele destede yer almaz.
// Ata kartının metnine atanın adı ve kararın adı ay sahnesinde işlenir (month-scene.ts, "ata.x").
export const KAPI_KART: Dilemma[] = [
  { id: "ata_comert", icon: "family", title: "Atanın İyiliği", text: "Atanın el uzattığı aileden biri kapında, elinde bir kese var.", choices: [
    { label: "Keseyi kabul et", delta: { money: 12 }, result: "Kese kapandı; borç da hesap da bitti." },
    { label: "Sende kalsın", delta: { honor: 3, reputation: 3 }, result: "Keseyi geri çevirdin; adın atanınkinin yanına yazıldı." } ] },
  { id: "ata_hirs", icon: "coins", title: "Atanın Hesabı", text: "Atanın yüzünden zarar gören bir esnaf hakkını istiyor.", choices: [
    { label: "Hakkını öde", delta: { money: -12, honor: 4, reputation: 3 }, result: "Kese el değiştirdi; esnaf ilk kez elini sıktı." },
    { label: "O hesap benim değil", delta: { reputation: -4 }, result: "Esnaf sustu ama çarşı duydu." } ] },
  { id: "ata_durust", icon: "scroll", title: "Eski Emanet", text: "Bir ihtiyar, atanın sözüne güvenip bıraktığı emaneti soruyor.", choices: [
    { label: "Emaneti teslim et", delta: { honor: 3, reputation: 3 }, result: "Emanet sahibini buldu; söz bu hanede hâlâ geçiyor." },
    { label: "Bilmiyorum, de", delta: { money: 14, honor: -5 }, result: "Emanet sende kaldı; ihtiyarın bakışı da." } ] },
  { id: "ata_hile", icon: "hood", title: "Atanın Gölgesi", text: "Atanın aldattığı bir adam eşikte; gözü sende.", choices: [
    { label: "Zararını karşıla", delta: { money: -12, honor: 4, reputation: 2 }, result: "Adam keseyi saydı ve başıyla selam verdi." },
    { label: "Kapıyı kapat", delta: { fear: 2, reputation: -4 }, result: "Kapı kapandı; gölge eşikte kaldı." } ] },
  { id: "ata_cesur", icon: "fist", title: "Yiğidin Soyu", text: "Meydandaki gençler atanın yürekliliğini anlatıp sana bakıyor.", choices: [
    { label: "Meydana çık", delta: { fame: 3, health: -3 }, result: "Bir el güreştin; dizin sıyrıldı, adın dillendi." },
    { label: "Hikâyesini anlat", delta: { reputation: 3 }, result: "Sen anlattın, onlar sustu; atan o akşam yine yaşadı." } ] },
  { id: "ata_temkin", icon: "coins", title: "Atanın Sandığı", text: "Duvardan atanın kara gün için sakladığı bir kese çıktı.", choices: [
    { label: "Kara güne sakla", delta: { money: 10 }, result: "Keseyi yerine koydun; yeri artık bir tek sen biliyorsun." },
    { label: "Komşularla paylaş", delta: { reputation: 4, honor: 1 }, result: "Kese o kış üç evin ocağını yaktı." } ] },
  { id: "es_yabanci", icon: "ring", title: "İki Yabancı", text: "Eşinle aynı çatı altında iki yabancı gibisiniz. Sofra yine sessiz.", choices: [
    { label: "Bu akşam baş başa kal", delta: { honor: 1, money: -5 }, result: "Geç saate dek konuştunuz; ocak yeniden ısındı." },
    { label: "İşine dön", delta: { money: 10, reputation: -1 }, result: "İş bitti; eve döndüğünde kandil sönmüştü." } ] },
];
// ── Ayın sahnesi (Yönetmen 2.0, çığır tasarımı Sütun 3): ay kartını arayüzdeki zar değil motor seçer. Hayat evresinin hedef
// eğrisine (çocuklukta merak, gençlikte sınav, orta yaşta soru, yaşlılıkta miras), açık iplere ve son 12 ayın kart türlerine
// göre puan verir. Nöbetçi: aynı türden kart art arda en çok 3 kez; 30–55 yaş arasında her 18 ayda en az bir orta yaş sorusu.
// Arayüz yalnız sonucu gösterir (index.tsx); oynanis.cjs aynı işlevi çağırır — ölçülen sıra oyuncunun gördüğü sıradır.
export type SahneTur = "senlik" | "ikilem" | "orta" | "firsat" | "kapi" | "bos" | "kirilma" | "mektep" | "husumet" | "kanca";
export interface AySahnesi { ata?: { ad: string; kart: string }; s: GameState; tur: SahneTur; dilemma?: Dilemma; opp?: Opportunity; kir?: { tip: KirSahne; kisi?: string }; mek?: { id: string }; hus?: { a: string; b: string }; kan?: { id: KancaId; h?: string } }
export const ORTA_ARA = 18; // ay: orta yaşta iki soru arasındaki en uzun ara
const SINIF: Record<string, string> = { ikilem: "ikilem", orta: "orta", firsat: "firsat", kapi: "kapi", senlik: "senlik" }; // orta yaş sorusu kendi destesidir
// Son gösterilen kartlar (boş aylar atlanır) aynı sınıftan art arda kaç tane?
export function ayniTurSerisi(izi: string[], sinif: string): number {
  let n = 0;
  for (let i = izi.length - 1; i >= 0; i--) { const t = izi[i]; if (t === "bos") continue; if (SINIF[t] === sinif) n++; else break; }
  return n;
}
// Sahne izi: son 12 kart (boş aylar araya girer ama kartı silmez; en çok 40 kayıt) — seri boş aylarla gizlenmesin.
function izKirp(a: string[]): string[] { const o = [...a]; while (o.length > 40 || o.filter((x) => x !== "bos").length > 12) o.shift(); return o; }
export function ayinSahnesi(prev: GameState, sonSeq?: number, random: () => number = Math.random): AySahnesi {
  const p = prev.player; const izi = prev.sahne_izi || [];
  const orta = p.age >= 30; // orta yaş + geç oyun: 50 yaşından sonra soru SON_YAS destesinden de gelir
  let ortaSon = prev.orta_son;
  if (orta && ortaSon == null) ortaSon = prev.turn; // saat orta yaşa girince başlar
  const hapis = inJail(p);
  if (orta && hapis && ortaSon != null) ortaSon += 1; // zindanda saat durur (hücreye orta yaş sorusu gelmez)
  const yaz = (tur: SahneTur, s0: GameState = prev, extra?: Partial<AySahnesi>): AySahnesi => {
    const s = { ...s0, sahne_izi: izKirp([...izi, tur]), orta_son: tur === "orta" ? prev.turn : ortaSon };
    const gor = extra?.dilemma?.id || (extra?.opp && "opp." + extra.opp.key) || (extra?.mek && "mek." + extra.mek.id) || (extra?.kan && "kan." + extra.kan.id) || (tur === "kapi" && s.npcTeklif && kapiKartId(s.npcTeklif)) || "";
    if (gor) kartGoruldu(s, gor); // kart belleği (hayat boyu + vâris)
    return { s, tur, ...extra };
  };
  const ortaGecen = orta && ortaSon != null ? prev.turn - ortaSon : 0;
  if (prev.npcTeklif?.turn === prev.turn) { prev = { ...prev }; kartGoruldu(prev, kapiKartId(prev.npcTeklif!)); }
  if (!p.dead && !hapis && prev.player.tutsak && !prev.player.tutsak.soz) return yaz("ikilem", prev, { dilemma: esirKarti(prev, random) }); // esaret bekletilmez; kart metnini month-scene oyunun diliyle yazar
  const kararVar = buAyKarar(prev); // ayda en çok bir karar
  if (p.dead || hapis || (kararVar && ortaGecen < ORTA_ARA)) return { s: ortaSon !== prev.orta_son ? { ...prev, orta_son: ortaSon } : prev, tur: "bos" };
  // Kader kırılması (radikal sonuçlar, aşama 3): vadesi gelen kırılma anı her karttan önce gelir; teklif ayında başka karar yoksa.
  if (!kararVar) { const kir = kirilmaSahnesi(prev, random); if (kir) return yaz("kirilma", prev, { kir }); }
  // F3 mektep: 12 yaş yol kararı, 17 yaş kılıç icazeti, sıbyanda yılda en çok iki seçimli kart (takvimli, tekrar etmez)
  if (!kararVar) { const mk = mektepSahnesi(prev, random); if (mk) return yaz("mektep", prev, { mek: { id: mk } }); }
  if (!kararVar) { const hus = husumetSahnesi(prev); if (hus) return yaz("husumet", prev, { hus }); } // F6a: yakın çevrede husumet — taraf/arabuluculuk kartı
  if (!kararVar) { const kan = kancaSahnesi(prev, random); if (kan) return yaz("kanca", prev, { kan }); } // F6b: tehlike telafisi (eşikte) ya da taçsız siyaset kartı
  if (!kararVar) { // atanın kararı kapıda (ilk yıl) · ihmal edilen eş
    const iz = ataKapisi(prev), b = iz && izBaslik(iz), d = KAPI_KART.find((x) => x.id === (iz ? "ata_" + iz.et : esYabanci(prev) ? "es_yabanci" : ""));
    if (d) return yaz("ikilem", iz ? ataKapisiGoruldu(prev, iz.n) : prev, { dilemma: d, ...(iz && b && typeof b === "object" && "sfx" in b ? { ata: { ad: iz.ata!, kart: b.sfx } } : {}) });
  }
  if (p.age < 13) { // çocukluk takvimi: rastgele kart ve şenlik kartı yok; aradaki mevsimler akar
    if (kararVar) return { s: prev, tur: "bos" };
    if (senlikSessiz(prev)) prev = senlikAni(prev, prev.turn % 12);
    const c = cocuklukSahnesi(prev, random);
    if (c === "firsat") { const l = opportunitiesFor(prev); if (l.length) return yaz("firsat", prev, { opp: l[Math.floor(random() * l.length)] }); }
    else if (c) return yaz("ikilem", prev, { dilemma: c });
    return yaz("bos");
  }
  const ortaKart = (): AySahnesi | null => {
    const recent = prev.recent_dilemmas || [];
    const son = SON_YAS.filter((d) => (!d.when || d.when(p, prev)) && !recent.includes(d.id));
    const agir = DILEMMAS.filter((d) => /^(orta|gec|yasli)_/.test(d.id)); // ağır ikilemler de bu desteye girer: on soru otuz yıla dar geliyordu
    const deste = p.age >= 50 && son.length && (p.age >= 56 || random() < 0.5) ? [...SON_YAS, ...agir] : p.age > 55 ? [...SON_YAS, ...ORTA_YAS, ...agir] : [...ORTA_YAS, ...agir];
    let havuz = deste.filter((d) => (!d.when || d.when(p, prev)) && !recent.includes(d.id));
    if (!havuz.length) havuz = deste.filter((d) => !d.when || d.when(p, prev));
    if (!havuz.length) return null;
    havuz = enTaze(ikizsiz(havuz, prev), prev, (d) => d.id);
    return yaz("orta", prev, { dilemma: riskiCoz(p, havuz[Math.floor(random() * havuz.length)], random) });
  };
  if (kararVar) { const o = ortaKart(); return o || { s: prev, tur: "bos" }; } // 18 ay doldu: teklif ayında bile soru gelir (tek istisna)
  if (orta && ortaGecen >= ORTA_ARA) { const o = ortaKart(); if (o) return o; } // nöbetçinin son ayı: şenlikten de önce
  const fest = ayniTurSerisi(izi, "senlik") >= 3 ? null : pickFestival(prev, random); // (şenlik ayları arka arkaya boş geçerse dördüncüsü bir yıl bekler)
  if (fest) return yaz("senlik", prev, { dilemma: fest });
  if (senlikSessiz(prev)) prev = senlikAni(prev, prev.turn % 12); // kartı bu yıla düşmeyen şenlik: ortam satırı, ekran durmaz
  const buyukAn = sonSeq != null ? prev.history.some((e) => (e.q ?? 0) > sonSeq && donumAni(e)) : prev.history.some((e) => e.day === prev.turn && donumAni(e));
  if (orta && ortaGecen >= ORTA_ARA - 1) { const o = ortaKart(); if (o) return o; } // nöbetçi: orta yaşın sorusu gecikmez
  if (buyukAn) return yaz("bos"); // bu ayın sahnesi zaten var (dönüm noktası)
  if (orta && ortaGecen >= ORTA_ARA - 6) { const o = ortaKart(); if (o) return o; }
  // Evre eğrisi + son 12 ayın çeşitliliği + açık ipler
  const w: Record<string, number> = { ikilem: 0.28, firsat: 0.22, kapi: 0.25, bos: 0.46, orta: 0 }; // Hissiyat 1: az ama ağır kart (mikro anlar kart olmaktan çıkınca 0.6'dan indi: boş ay artmasın)
  if (p.age < 30) { w.firsat *= 1.2; } // gençlik: sınav
  else if (p.age <= 55) { w.ikilem *= 1.1; w.bos *= 0.7; w.orta = 0.06; } // orta yaş: soru
  else { w.kapi *= 1.25; w.bos *= 0.9; w.orta = 0.07; } // yaşlılık: miras, veraset ve helalleşme
  if (acikIpler(prev).length >= 2) w.bos += 0.05; // çok ip açıkken nefes payı
  for (const k of ["ikilem", "firsat", "kapi", "orta"]) { const n = izi.slice(-12).filter((x) => SINIF[x] === SINIF[k]).length; w[k] *= Math.max(0.4, 1 - 0.08 * n); }
  for (const k of ["ikilem", "firsat", "kapi", "orta"]) if (ayniTurSerisi(izi, SINIF[k]) >= 3) w[k] = 0; // nöbetçi: aynı tür art arda en çok 3
  let r = random() * Object.values(w).reduce((a, b) => a + b, 0); let tur: SahneTur = "bos";
  for (const k of ["ikilem", "orta", "firsat", "kapi", "bos"] as SahneTur[]) { r -= w[k]; if (r <= 0) { tur = k; break; } }
  // Seçilen tür boş çıkarsa (kapıda taze söz yok, deste tükendi) ay boşa düşmez: sıradaki tür denenir, seri kuralı bozulmaz.
  if (tur === "bos") return yaz("bos");
  for (const k of [tur, "kapi", "ikilem", "firsat", "orta"].filter((x, i, a) => a.indexOf(x) === i && (x === tur || w[x] > 0))) { const a = dene(k); if (a) return a; }
  return yaz("bos");
  function dene(tur: string): AySahnesi | null {
  if (tur === "orta") return ortaKart();
  if (tur === "ikilem") { const d = pickDilemma(prev, random); return d ? yaz("ikilem", prev, { dilemma: d }) : null; }
  if (tur === "firsat") { const l = opportunitiesFor(prev); return l.length ? yaz("firsat", prev, { opp: l[Math.floor(random() * l.length)] }) : null; }
  if (tur === "kapi") { const s2 = kapiyaGelen(prev); return s2.npcTeklif && s2.npcTeklif.turn === prev.turn && s2.npcTeklif !== prev.npcTeklif ? yaz("kapi", s2) : null; } // boş ay: kasabadan gerçek biri bir kararla kapına gelir
  return null;
  }
}
