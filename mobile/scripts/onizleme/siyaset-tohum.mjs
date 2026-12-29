// Yalnız tasarım önizlemesi: Divan ekranını sunucunun GERÇEK siyaset motoruyla (online-server/src/siyaset) besler.
// Uygulama paketine ve tsc'ye girmez (.mjs); design-preview.cjs `osiyaset=` parametresi varken istemcinin yerine takar.
// osiyaset: sade (makamsız, oy/adaylık açık) · bey (şehir beyi, azil+onay+darbe daveti) · vali (yetkiler, hazırlık) ·
// darbe (ilan edilmiş, savunan, ateşkes teklifi) · darbeson (sonuç ve kendi kaybı) · devlet (bağımsız beyliğin beyi, ittifaklar) · devletuye (vali, vergisi beyde) · divan (divan dileği).
import { bolgeAyi, bolgeEylem, bolgeGorunumu, bolgeKur } from "@sunucu/siyaset/bolge.ts";
import { koltukBul, oyuncuTutucu } from "@sunucu/siyaset/makam.ts";
import { darbeDestekle, darbeHazirla, darbeSavunmaYaz } from "@sunucu/siyaset/darbe.ts";
import { sultanlikKur, sultanlikOzeti } from "@sunucu/siyaset/sultanlik.ts";

const SIMDI = 1_800_000_000_000, YER = "develi", BOLGE = "demirhan";
const kimlik = (o, ad, e, ek = {}) =>
  ({ kisi: `${YER}/${o}`, hesap: `hesap-${o}`, ad, yerlesim: YER, bolge: BOLGE, yas: 34, e, olu: false, nam: 120, teveccuh: 5, haklar: ["bolgeMakami", "kasabaMakami"], ...ek });

export function siyasetTohumu(tur) {
  const ben = kimlik("o1", "Mehmet Çelebi", 1), a = kimlik("o2", "Ayşe Hatun", 2), b = kimlik("o3", "Kerim Usta", 3), c = kimlik("o4", "Yaroslav Orlov", 4);
  const d = bolgeKur(BOLGE, 0);
  const sultan = sultanlikKur(0);
  const ozet = { ...sultanlikOzeti(sultan), ay: 1 };
  const yap = (k, g) => { const r = bolgeEylem(d, k, g, SIMDI); if (!r.ok) console.warn("tohum", JSON.stringify(g), r.hata); };
  const otur = (id, k) => { const x = koltukBul(d, id); x.s = oyuncuTutucu(k, 40, SIMDI); x.dn = d.ay + 12; delete x.secim; return x; };
  const ay = () => { bolgeAyi(d, d.ay + 1, SIMDI, { ...ozet, ay: d.ay + 1 }); };
  ay();
  if (tur === "sade" || tur === "bey") {
    yap(a, { islem: "aday", makam: `kasabaAgasi:${YER}` }); yap(b, { islem: "aday", makam: `kasabaAgasi:${YER}` });
    yap(a, { islem: "aday", makam: `vali:${BOLGE}` });
    if (tur === "bey") otur(`sehirBeyi:${BOLGE}`, ben);
    ay();
  }
  if (tur === "bey") {
    otur(`ahiBasi:${YER}`, c);
    d.aziller.push({ n: 1, ay: d.ay, koltuk: `kasabaAgasi:${YER}`, eski: oyuncuTutucu(ben, 40, SIMDI), gerekce: "yolsuzluk", dogrulandi: false, itiraz: "yok" });
    darbeHazirla(d, kimlik("o5", "Turgut Bey", 5), d.ay);
  }
  if (tur === "vali") {
    otur(`vali:${BOLGE}`, ben); otur(`sehirBeyi:${BOLGE}`, a); otur(`ahiBasi:${YER}`, b); d.kasa += 640; d.giren += 640;
    darbeHazirla(d, ben, d.ay); darbeDestekle(d, b, `ahiBasi:${YER}`, "ikmal", d.ay);
    yap(ben, { islem: "yetki", makam: `vali:${BOLGE}`, yetki: "vergiOrani", deger: 3 });
  }
  if (tur === "darbe") {
    otur(`sehirBeyi:${BOLGE}`, ben); otur(`vali:${BOLGE}`, a); otur(`ahiBasi:${YER}`, b);
    darbeHazirla(d, a, d.ay); darbeDestekle(d, b, `ahiBasi:${YER}`, "ikmal", d.ay);
    Object.assign(d.darbe, { mod: "acik", durum: "ilan", ilanAy: d.ay, cozumAy: d.ay + 2 });
    darbeSavunmaYaz(d, ben, `sehirBeyi:${BOLGE}`, "garnizon", d.ay);
    d.darbe.barisTeklifi = { taraf: "saldiran", kisi: a.kisi, hesap: a.hesap, istekId: "onizleme-1", ay: d.ay, durum: "bekliyor" };
  }
  if (tur === "darbeson") { // sonuçlanmış darbe: oyuncu kaybeden tarafta, kesesinden pay gitmiş
    otur(`sehirBeyi:${BOLGE}`, ben); otur(`vali:${BOLGE}`, a); darbeHazirla(d, a, d.ay); darbeSavunmaYaz(d, ben, `sehirBeyi:${BOLGE}`, "garnizon", d.ay);
    Object.assign(d.darbe, { mod: "acik", durum: "basarili", ilanAy: d.ay, cozumAy: d.ay, sonuc: { tur: "basarili", saldiran: 118, savunan: 74, ay: d.ay }, savunma: [{ kisi: ben.kisi, hesap: ben.hesap, ad: ben.ad, rol: "garnizon" }], paylar: { [ben.hesap]: -46 } });
  }
  if (tur === "divan") { otur(`divanTemsilcisi:${BOLGE}`, ben); d.kasa += 320; d.giren += 320; }
  if (tur === "devlet" || tur === "devletuye") {
    const bey = tur === "devlet" ? ben : a;
    otur(`vali:${BOLGE}`, bey); if (tur === "devletuye") otur(`vali:${BOLGE}`, ben);
    d.devlet = { v: 1, ad: "Mehmet Çelebi Beyliği", kurulusAy: d.ay, beyKisi: bey.kisi, beyHesap: bey.hesap, beyAd: bey.ad, vergiOrani: 2, divan: [{ kisi: b.kisi, hesap: b.hesap, ad: b.ad }], mogol: "harac", sultan: "bagimsiz", taninma: "taninmadi", yeminler: {},
      ittifaklar: { karesi: { durum: "aktif", baslangicAy: 1, sonAy: 13, ad: "Karesi Beyliği", istekId: "x1" } }, ittifakGelen: { germiyan: { istekId: "x2", ay: 1, ad: "Germiyan Beyliği", yanitlandi: false } }, taninmaGelen: { karaman: { istekId: "x3", ay: 1, ad: "Karaman Beyliği", yanitlandi: false } } };
  }
  d.sultanlik = d.sultanlik ?? ozet;
  // Protokoldeki gibi JSON'dan geçer (undefined alanlar düşer).
  const gor = () => JSON.parse(JSON.stringify(bolgeGorunumu(d, SIMDI, ben)));
  return {
    yukle: async () => ({ ok: true, deger: gor() }),
    yaz: async (g) => { const r = bolgeEylem(d, ben, g, SIMDI); return r.ok ? { ok: true, deger: { gorunum: gor() } } : { ok: false, hata: r.hata, ham: r.hata }; },
  };
}
