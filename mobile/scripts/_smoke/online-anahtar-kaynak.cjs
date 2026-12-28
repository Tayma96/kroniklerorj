// Değişkenle kurulan çevrimiçi anahtarların (`t("onl.mal." + x)`) olası değerlerinin KAYNAĞI. i18n-icon-check.cjs okur:
// anahtarın bütün değerleri 6 dilde aranır. Tabloda olmayan yeni önek HATA sayılır (sessizce geçilmez).
//  "dosya:Ad"        → online-server/src/dosya içindeki birleşim türü, sabit dizi/tablo ya da arayüz alanı (Ad.alan)
//  ["a", "b"]        → sabit liste (kaynağı yorumda)
//  { kos: "…" }      → sunucu verisinden çalışma anında (S: sunucu modülü yükleyici)
//  { cagri: ["dosya:işlev", n], ek? } → o işlevin bütün çağrılarında n. argümanın değerleri
//  { ozet: "neden" } → {k, p} metni: online-metin-check.cjs sunucu anahtarlarının tamamını zaten basıyor
const GUNDEM = { kos: async (S) => (await S("yerlesim/tipler.ts")).GUNDEM_ADI.filter(Boolean) };
const MEKAN = ["carsi", "cami", "kahvehane", "meydan", "han", "degirmen", "mektep"]; // cizelge.ts ORTAK_MEKANLAR + yerleşime göre altıncı mekân
const SISTEM = { kos: async (S) => (await S("yerlesim/ogrenme.ts")).OGRENME_GUNLERI.map((x) => x.sistem) };
const DUGUM = { kos: async (S) => (await S("icerik/agaclar/index.ts")).TUM_DUGUMLER.map((x) => x.id) };
const HUNER_KANAL = "mulk/tezgah-kurallar.ts:KANCA_TAVAN";
const SATISTA = (k) => Object.entries(k.KATALOG).filter(([, u]) => !u.gizli); // satışta görünen Debdebe ürünleri
const EVET_HAYIR = ["evet", "hayir"];
const HIZMET = async (S) => (await S("yerlesim/hizmet-tarif.ts")).HIZMET_TARIFLERI;
// Arka Sokak (suc-ui.tsx `ad(t, küme, değer)`): iki değişkenli anahtarlar sunucu sabitlerinden tam açılır.
const SUC = async (S) => {
  const d = await S("yerlesim/suc-dosya.ts"), a = await S("yerlesim/suc-agac.ts"), k = await S("yerlesim/suc-karar.ts");
  const dugum = Object.values(a.SUC_DALLARI).flatMap((x) => [x.kok, ...x.catal, x.doruk]);
  const kume = {
    is: d.SUC_ISLERI, isNe: d.SUC_ISLERI, d: d.SUC_ISLERI, plan: d.SUC_PLANLARI, usul: ["yok", ...d.USULLER], iz: d.TAHTA, soru: d.TAHTA,
    c: Object.values(d.IZ_CEVAPLARI).flat(), k: k.KARARLAR, kd: ["soguk", "ilik", "sicak", "kor"], gd: ["isiniyor", "soguyor", "ayni"],
    derece: ["0", "1", "2", "3"], son: ["mechul", "iade"], dal: Object.keys(a.SUC_DALLARI), dg: dugum, da: dugum, "ag.hal": ["alindi", "puan", "once", "kapali"],
  };
  return Object.entries(kume).flatMap(([on, l]) => l.map((x) => `onl.sc.${on}.${x}`));
};
const SUC_SONUC = ["oldu", "bosa", "cekildi", "izSil", "yerineKoy", "gozdagi", "siyrildi", "tutuldu", "teslim", "cozuldu", "uydurma", "elendi", "delil", "kurguTam", "davet"]; // sonucMetni m(...)
module.exports = {
  "onl.sc.*.*": { kos: SUC, tam: true },
  "onl.sc.kn.*": { kos: async (S) => (await S("yerlesim/suc-karar.ts")).KARARLAR },
  "onl.sc.r.*": [...SUC_SONUC, "sus", "itiraf"], "onl.sc.r.*.n": SUC_SONUC,
  "onl.sc.neden.*": ["is", "tesebbus", "hukum", "iade"], // Suc.as nedenleri
  "onl.ug.teklif.*": "yerlesim/bilgi.ts:KISKIRT_TEKLIFLERI",
  "onl.ug.bedel.*": "yerlesim/bilgi.ts:ARACI_BEDELLERI",
  "onl.ug.hamle.*": "yerlesim/ucgen.ts:KATIL_HAMLE",
  "onl.ug.casusNeden.*": ["sure", "birakti", "farkedildi", "kapida"], // casus.ts bitti(...)
  "onl.ug.talepSonuc.*": ["bitti", "ret", "dustu", "geri", "baris", "sartli", "ateskes", "gerekYok"], // AraciTalebi.d (kapanmış) + AraciSonucu
  "onl.ug.sonuc.arabulucu.*": ["baris", "sartli", "ateskes", "ret", "gerekYok"],
  "onl.ug.sonuc.kiskirt.*": ["basari", "ret", "retHaber"],
  "onl.ug.sonuc.katil.*": EVET_HAYIR,
  // Bu türler sonuç taşımaz; anahtar soneksiz yazılır.
  "onl.ug.sonuc.sozBoz.*": [], "onl.ug.sonuc.araciIste.*": [], "onl.ug.sonuc.araciKapat.*": [], "onl.ug.sonuc.sartOde.*": [], "onl.ug.sonuc.casus.*": [],
  "onl.mekan.*": MEKAN, "onl.mh.d.*": MEKAN,
  "onl.br.oda.*": "yerlesim/oda.ts:ODALAR",
  "onl.br.tesis.*": ["imaret", "zaviye"], // barinma.ts SOSYAL_TESIS
  "onl.br.konaklama.*": "yerlesim/barinma.ts:KonaklamaTuru",
  "onl.br.mod.*": "yerlesim/barinma.ts:OTOMATIK_MODLAR",
  "onl.ba.*": DUGUM, "onl.ba.*.a": DUGUM,
  "onl.ba.*.s*": { kos: async (S) => (await S("icerik/agaclar/index.ts")).TUM_DUGUMLER.flatMap((x) => Array.from({ length: x.seviye ?? x.seviyeler?.length ?? 1 }, (_, i) => `onl.ba.${x.id}.s${i + 1}`)), tam: true },
  "onl.ba.*.s*1": { ayni: "onl.ba.*.s*" },
  "onl.unvan.*": { kos: async (S) => (await S("icerik/agaclar/index.ts")).UNVANLAR.map((x) => x.id) },
  "onl.es.lakap.*": Array.from({ length: 24 }, (_, i) => String(i)), // esya-kayit.ts lakap sayısı
  "onl.es.gecmis.*": ["yapim", "satis", "ismarlama", "miras", "devir", "el"],
  "onl.es.kisit.*": ["meslek", "emir", "ustaNadide"], // kalite.ts "kalite.tavan.*"
  "onl.es.sd.*": ["taban", "puan", "tavan"], // efsanevi.* dökümü
  "onl.topluluk.dert.*": "yerlesim/ortak-dert.ts:DERT_TURLERI",
  "onl.topluluk.senlik.*": "yerlesim/senlik.ts:SenlikId",
  "onl.topluluk.katki.*": "yerlesim/ortak-dert.ts:KATKI_TURLERI",
  "onl.topluluk.rozet.*": "yerlesim/mudavim.ts:MUDAVIM_ROZETLERI",
  "onl.topluluk.gosterge.*": "yerlesim/topluluk-kayit.ts:GOSTERGELER",
  "onl.topluluk.mesrep.uc.*": "yerlesim/mesrep.ts:MesrepUcu",
  "onl.topluluk.zaviye.sekil.*": "yerlesim/lonca-grup.ts:ARMA_SEKILLERI",
  "onl.topluluk.zaviye.renk.*": "yerlesim/lonca-grup.ts:ARMA_RENKLERI",
  "onl.topluluk.zaviye.rol.*": ["ahiBasi", "kurucu", "uye"],
  "onl.topluluk.zaviye.durum.*": ["kuruluyor", "acik"],
  "onl.k4.hak.*": { kos: async (S) => Object.keys((await S("yerlesim/ortak-dert.ts")).DERT_HAK_EKI) },
  "onl.k4.esik.*": { kos: async (S) => { const o = await S("yerlesim/ortak-dert.ts"); return [o.DERT_ONDERLIK, o.DERT_BUYRUK, o.DERT_HAZIRLIK].flatMap((x) => Object.values(x)); } },
  "onl.k4.birim.*": ["duello", "yuk", "takat", "yuzde", "gonul", "carpan"], // esya.ts etki birimleri
  "onl.k4.kanal.*": ["bakimIndirim"], "onl.k4.bag.*": ["bakimIndirim"],
  "onl.k3.kanal.*": HUNER_KANAL, "onl.k3.bag.*": HUNER_KANAL,
  "onl.k4.hz.alan.*": "yerlesim/hal.ts:Gosterge",
  "onl.k4.hz.aile.*": { kos: async (S) => [...new Set((await HIZMET(S)).flatMap((x) => x.etki ?? x.etkiler ?? []).filter((e) => e?.tur === "onarim").map((e) => e.alan))] },
  "onl.k4.hz.aracHedef.*": ["sazliSahne", "yaraDikisi"],
  "onl.gundem.*": GUNDEM, "onl.ki.gundem.*": GUNDEM, "onl.nb.g.*": GUNDEM,
  "onl.karar.*": "yerlesim/eylem.ts:KARARLAR", "onl.karar.*.d": "yerlesim/eylem.ts:KARARLAR",
  "onl.*": { ozet: "metin.ts sebep ve donus.tsx s.anahtar" }, "onl.*Kimsesiz": { ozet: "metin.ts KIMSESIZ" },
  "onl.ozellik.*": "yerlesim/karakter.ts:OZELLIKLER", "onl.beceri.*": "yerlesim/karakter.ts:BECERILER", "onl.nam.*": "yerlesim/karakter.ts:NAMLAR",
  "onl.mal.*": "icerik/mallar.ts:MAL_IDLERI",
  "onl.mes.*": "icerik/meslekler.ts:MESLEK_IDLERI", "onl.kd.*": "icerik/meslekler.ts:KADEMELER",
  "onl.tarif.*": "icerik/tarifler.ts:TARIFLER",
  "onl.hizmet.ad.*": { kos: async (S) => (await HIZMET(S)).map((x) => x.id) },
  "onl.hizmet.gorev.ad.*": "yerlesim/pazar-tahta.ts:HizmetGorevTuru",
  "onl.hayrat.ad.*": "yerlesim/topluluk-kayit.ts:HAYRATLAR",
  "onl.tp.tur.*": "yerlesim/toplum.ts:Teklif.t",
  "onl.tp.n.*": { cagri: ["yerlesim/teklif.ts:kapat", 4], ek: ["verildi", "kayit", "teslim", "yapildi", "oldu", "odendi", "arabuluculuk_baris", "arabuluculuk_sartli", "arabuluculuk_ateskes", "arabuluculuk_ret", "arabuluculuk_gerekYok"] },
  "onl.tp.arb.*": ["davet", "taslak", "imzaBekliyor", "onaylandi", "emanette", "tamam", "ret", "geri", "dustu", "iptal"],
  "onl.tp.sy.t.*": "yerlesim/toplum.ts:SOYLENTI_TURLERI",
  "onl.tp.tv.k*": ["0", "1", "2", "3", "4", "5"],
  "onl.tp.onay.engelle.*": ["engelle", "kaldir"], "onl.tp.onay.engelle.*.d": ["engelle", "kaldir"],
  "onl.tp.onay.husumet.*": ["ilan", "kaldir"], "onl.tp.onay.husumet.*.d": ["ilan", "kaldir"],
  "onl.tp.onay.dostlukBitir.*": ["bitir"], "onl.tp.onay.dostlukBitir.*.d": ["bitir"],
  "onl.han.duelloNeden.*": "yerlesim/duello.ts:DuelloKapisi",
  "onl.han.ikram.*": "han/ikram.ts:IKRAM_MENUSU", "onl.han.oge.*": ["genel", "kilic", "gulYagmuru", "ziyafet"],
  "onl.oda.sart.*": "yerlesim/oda-getiri.ts:SOZ_SARTLARI",
  "onl.ogrenme.sistem.*": SISTEM, "onl.ya.git.*": SISTEM,
  "onl.es.h.*": { ozet: "yedekli zincir: bilinmeyen kod genel hata tablosuna düşer (HATA-YOK denetimi)" }, "onl.atl.h.*": { ozet: "aynı zincir" },
  "onl.tz.neden.*": "mulk/hane-butcesi.ts:Neden",
  "onl.isl.konum.*": "mulk/isletme.ts:Konum", "onl.isl.sv.*": "mulk/kurallar.ts:SEVIYELER",
  "onl.isl.mu.*": { kos: async (S) => (await S("han/masa-ucreti.ts")).MASA_UCRETLERI.map((_, i) => String(i)) }, "onl.mo.oyun.*": { kos: async (S) => Object.keys((await S("han/oyun/cati.ts")).OYUNLAR) },
  "onl.isl.tz.*": { kos: async (S) => Object.values((await S("mulk/kurallar.ts")).TEZYIN).flatMap((x) => Object.keys(x)) },
  "onl.isl.df.*": { cagri: ["mulk/isletme.ts:defterYaz", 2] },
  "onl.atl.kk.*": ["kademe", "zanaat", "beceri", "arac", "zar", "atolye", "npcEmegi"], "onl.atl.neden.*": "mulk/uretim-emri.ts:BeklemeNedeni",
  "onl.sus.el.*": "debdebe/katalog.ts:SeviyeAdi",
  "onl.armg.ne.*": { kos: async (S) => SATISTA(await S("debdebe/katalog.ts")).filter(([, u]) => u.tur === "armagan").map(([id]) => id) },
  "onl.db.nerede.*": { kos: async (S) => [...new Set(SATISTA(await S("debdebe/katalog.ts")).map(([, u]) => u.yuva).filter(Boolean))] },
  "onl.db.urun.*": "debdebe/katalog.ts:KATALOG", "onl.db.sahne.*": "debdebe/dene.ts:DENE_SAHNELERI", "onl.db.seviye.*": "debdebe/katalog.ts:SeviyeAdi", "onl.db.yuva.*": "debdebe/katalog.ts:YUVALAR",
  "onl.df.k.*": "yerlesim/defter.ts:DEFTER_KALEMLERI",
  "onl.goc.kapi.*": "yerlesim/goc.ts:GOC_KAPI_SIRASI", "onl.goc.tasinan.*": "goc-hesap.ts:GOC_TASINANLAR", "onl.goc.kalan.*": "goc-hesap.ts:GOC_KALANLAR",
  "onl.hal.durum.*": ["saglam", "yarali", "iyi", "yorgun", "bitkin", "sen", "olagan", "kirgin"],
  "onl.rol.*": ["anne", "baba", "kardes", "buyukEbeveyn", "hane", "es", "evlat", "dost", "rakip", "oyuncu"],
  "onl.kv.kapi.*": "yerlesim/kervan.ts:KERVAN_KAPI_SIRASI",
  "onl.ms.kitlik.*": "dunya-veri.ts:YerlesimTuru", "onl.mk.tur.*": "mulk/kurallar.ts:MULK_TURLERI",
  // Dal adları istemcinin meslek-veri.ts tablosundan; sunucu eski dalları aynıdır.
  ...Object.fromEntries(["marangoz", "ciftci", "oduncu", "demirci", "dokumaci", "asci", "hanci", "sifaci", "ozan", "katip", "tuccar", "arabulucu", "asker", "divan"]
    .map((m) => [`onl.mes.${m}.*`, { kos: async (S) => (await S("icerik/agaclar/index.ts")).ESKI_DALLAR[m] }])),
  "onl.siyaset.makam.*": "siyaset/sabitler.ts:MAKAM_TURLERI",
  "onl.sy.liyakat.*": ["nam", "teveccuh", "hak", "gecmis", "gorevde"], // makam.ts liyakat.*
  "onl.sy.benimOnayim.*": EVET_HAYIR,
  "onl.sy.dilek.*": ["ihtiyac", "haracDuzenli", "haracGecikme", "tekrar"], // dilek.ts dökümü
  "onl.sy.vergi.*": ["0", "1", "2", "3", "4"], "onl.sy.pazarVergisi.*": ["0", "1", "2"], "onl.sy.esnafNizami.*": ["0", "1", "2"],
  "onl.siyaset.alarm.*": { kos: async (S) => (await S("siyaset/bolge.ts")).SIYASET_KURALLARI.alarm.seviyeler },
  "onl.siyaset.gosterge.*": "siyaset/bolge.ts:Gosterge",
  "onl.sy.gerekce.*": { kos: async (S) => (await S("siyaset/bolge.ts")).SIYASET_KURALLARI.azil.gerekceler },
  "onl.sy.ozDurum.*": "siyaset/tipler.ts:Ozerklik.durum", "onl.sy.ozKarar.*": ["kabul", "sartli", "ret"],
  "onl.sy.yokluk.*": "siyaset/sabitler.ts:YOKLUK_GUN", "onl.sy.y.*": "siyaset/sabitler.ts:YETKILER",
  "onl.sy.neden.*": { ozet: "kayıt nedenleri: kayit.bosalma/ozerklikBitti denetimi" },
  "onl.sy.harac.*": { kos: async (S) => (await S("siyaset/sabitler.ts")).HARAC.kademeler },
  "onl.sy.hakem.*": ["divan", "mogol"], "onl.siyaset.mesruiyet.*": "siyaset/sabitler.ts:MESRUIYET_KADEMELERI",
  "onl.sy.mogol.*": { kos: async (S) => (await S("siyaset/sabitler.ts")).MOGOL.tutumlar }, "onl.sy.mogolNeden.*": ["odendi", "gecikme", "eksikBolge", "zayifBolge", "ozerklik", "darbe"],
  "onl.siyaset.darbeDurum.*": "siyaset/tipler.ts:DarbeAsamasi", "onl.siyaset.taraf.*": "siyaset/tipler.ts:DarbeTarafi", "onl.siyaset.baris.*": "siyaset/tipler.ts:DarbeBarisTeklifi.durum",
  "onl.siyaset.ittifakDurum.*": ["aktif", "kabulBekliyor", "ret", "suresiDoldu", "bozuldu"],
};
