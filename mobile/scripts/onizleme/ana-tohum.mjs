// Çevrimiçi ana sayfanın önizleme hâlleri (yalnız design-preview): `oana=yeni|oturmus|donus|acil`.
//  yeni    : dünyaya bugün gelmiş oyuncu (öğrenme günü 1, defterde yalnız kasaba haberi)
//  oturmus : 3 aylık geçmiş, öğrenme dönemi bitmiş, art arda işler
//  donus   : 3 gün yokluktan dönen (dönüş özeti, okunmamış satırlar)
//  acil    : evsiz, takati bitmiş, süresi dolan teklifi olan
const q = new URLSearchParams(location.search), hal = q.get("oana");
const GUN = 86_400_000;
const ref = (d, id) => { const k = [...d.ben.tanidiklar, ...d.ben.hane, ...d.harita.flatMap((m) => m.kisiler)].find((x) => x.id === id); return { id, ad: k?.ad ?? "?" }; };
let olaylar = null, sonD = null;

function kur(d) {
  const ay = d.saat.oyunAyi, ben = d.ben.id, npc = d.ben.tanidiklar.filter((x) => !x.oyuncu).map((x) => x.id), [a, b, c] = npc;
  const l = []; let s = 40;
  const e = (geri, k, kim, hedef, p, onem = 3, ozel = false) => l.push({ sira: ++s, ay: ay - geri, tur: "x", kim, hedef, gorunurluk: ozel ? "ozel" : "herkes", onem, ozet: { k, p } });
  const R = (id) => ref(d, id), koy = d.harita.flatMap((m) => m.kisiler).filter((x) => !x.oyuncu && !npc.includes(x.id)).slice(0, 14).map((x) => x.id);
  const haber = (geri, i) => { e(geri, "olay.gundem", koy[i], null, { kisi: R(koy[i]), gundem: "gecim" }, 2); e(geri, "olay.dostluk", koy[i + 1], koy[i + 2], { a: R(koy[i + 1]), b: R(koy[i + 2]) }, 1); e(geri, "olay.isBuldu", koy[i + 3], null, { kisi: R(koy[i + 3]), meslek: "çoban" }, 2); };
  if (hal === "yeni") {
    e(1, "olay.evlilik", koy[0], koy[1], { a: R(koy[0]), b: R(koy[1]) }, 4); haber(0, 2);
    e(0, "olay.yeniSakin", ben, null, { kisi: R(ben) });
    return l;
  }
  haber(6, 0); e(6, "olay.olum", koy[4], null, { kisi: R(koy[4]), yas: 74 }, 3);
  e(5, "olay.eylem.yardim", ben, a, { kisi: R(ben), hedef: R(a) }, 2); e(5, "olay.hamle.corba", a, ben, { kisi: R(a), sebep: "gorus.ani.yardim" }, 5, true);
  haber(4, 5); e(4, "olay.siparis.acildi", koy[6], null, { isteyen: R(koy[6]), adet: 4, mal: "ekmek", odul: 12 }, 3);
  e(3, "olay.dostluk.istek", "o1", ben, { kisi: R("o1") }, 6, true); e(3, "olay.evlilik", koy[8], koy[9], { a: R(koy[8]), b: R(koy[9]) }, 4); haber(3, 8);
  e(2, "olay.hamle.laf", c, ben, { kisi: R(c), sebep: "gorus.kibir" }, 6, true); e(2, "olay.gundem.yeni", b, ben, { kisi: R(b), gundem: "gecim" }, 4, true); haber(2, 3);
  e(1, "olay.teklif.geldi.ortak", "o2", ben, { kisi: R("o2") }, 6, true); e(1, "olay.kasaba.kitlik", null, null, { sure: 3, sebep: "kuraklik" }, 6);
  e(0, "olay.goc", koy[10], null, { kisi: R(koy[10]), sayi: 4 }, 3); haber(0, 6);
  return l;
}

export function anaDurum(d) {
  if (!hal || !d?.ben) return d;
  if (!olaylar) olaylar = kur(d);
  const og = d.ben.ogrenme, simdi = d.saat.simdi, son = olaylar[olaylar.length - 1].sira;
  const benim = olaylar.filter((o) => o.gorunurluk === "ozel");
  let ben = d.ben, ek = {};
  if (hal === "yeni") ben = { ...ben, takat: { ...ben.takat, kalan: ben.takat.kalan }, tanidiklar: [], ogrenme: { ...og, gun: 1, gunler: og.gunler.map((g) => ({ ...g, acik: (g.ac ?? g.gun) <= 1, tamam: false, ilerleme: 0 })) } };
  else ben = { ...ben, ogrenme: { ...og, gun: 6, suruyor: false } };
  if (hal === "donus") ek = { donusEkrani: { baslik: "donus.baslik.1", yokluk: { baslangic: simdi - 3 * GUN, ms: 3 * GUN, uyku: false }, barinma: { acik: true, durum: "misafir", konaklama: null, gunluk: [], zincir: null }, hal: null, olaylar: [], secenekler: [] } };
  if (hal === "acil") {
    ben = { ...ben, takat: { ...ben.takat, kalan: 0 } };
    ek = { barinma: { acik: true, durum: "evsiz", unvan: "evsiz", konaklama: null, gunluk: [], zincir: { baslangic: simdi - 40 * 3_600_000, asama: "evsiz", sonraki: null, etkiler: { kondisyonAylik: -20, gonulAylik: -10, canAylik: 0, canTaban: 10, olum: false }, esikler: { evsizMs: GUN, canKaybiMs: 4 * GUN } } } };
  }
  sonD = { ...d, ben, donusKarti: hal === "yeni" ? [] : benim, imlec: Math.max(son, d.imlec ?? 0), oneriler: hal === "yeni" ? [] : d.oneriler, ...ek };
  return sonD;
}
/** Sahte kasabanın kendi yeni olayları (31+) akışa eklenmeye devam eder; geçmişi buradaki defter verir. */
export function anaOlaylar(r, imlec) {
  if (!hal || !olaylar) return r;
  const l = olaylar.filter((o) => o.sira > imlec);
  return { ...r, olaylar: l, imlec: olaylar[olaylar.length - 1].sira, dahaVar: false };
}
/** Geçmiş ayların "yaptıkların" izi: ürünün kendi izDus'u, uydurma yanıtlarla. */
export function anaIz(m, d) {
  if (!hal || hal === "yeni" || !d) return;
  const ay = d.saat.oyunAyi, npc = d.ben.tanidiklar.filter((x) => !x.oyuncu), [a, b] = npc, asil = { hesap: "gelistirici", kalici: false, y: d.yerlesim.id, donum: Infinity, ad: (id) => npc.find((x) => x.id === id)?.ad };
  let para = 9, takat = 18, n = 0;
  const bag = (geri, sira) => m.izBaglami({ ...asil, ay: ay - geri, sira, para, takat });
  const dus = (yol, govde, y) => { para = y.para ?? para + (y.degisim?.para ?? 0); m.izDus(yol, { ...govde, istekNo: "onizleme-" + ++n }, y); };
  const eylem = (tur, kisi, gorus, p = 0, basari = true) => dus("/v1/eylem", {}, { tur, hedef: kisi?.id, hedefAd: kisi?.ad, basari, sonuc: { k: `sonuc.${tur}.${basari ? "iyi" : "kotu"}`, p: {} }, degisim: { gorus, para: p }, takat: { kalan: (takat -= 1), tavan: 18 } });
  bag(5, 48); dus("/v1/temel-is", { is: "odun" }, { is: "odun", mal: "odun", adet: 3, para, takat: (takat -= 2) }); dus("/v1/sat", {}, { mal: "odun", adet: 3, tutar: 6, para: para + 6, takat });
  bag(4, 52); eylem("sohbet", b, 4); eylem("sohbet", b, 3); 
  bag(2, 65); dus("/v1/barinma/kira", {}, { kira: { oda: "oda", fiyat: 6 }, para: para - 6, takat });
  if (hal === "donus") { bag(0, 60); return; }
  bag(0, 200); dus("/v1/temel-is", { is: "odun" }, { is: "odun", mal: "odun", adet: 3, para, takat: (takat -= 2) }); dus("/v1/temel-is", { is: "odun" }, { is: "odun", mal: "odun", adet: 3, para, takat: (takat -= 2) });
  eylem("yardim", a, 8); dus("/v1/siparis/teslim", {}, { mal: "ekmek", adet: 4, odul: 12, gorus: { n1: 5 }, para: para + 12, takat });
}
