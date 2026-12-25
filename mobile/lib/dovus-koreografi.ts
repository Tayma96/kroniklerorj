// Dövüş koreografisi (saf): son turun özeti (SonVurus) → iki tarafın klipleri, gövde hareketi, temas anları ve etkileri.
// Görüntü sonucu değiştirmez; yalnız motorun yazdığını canlandırır. Metin (cb.son.*) ile aynı kaydı okur.
// İki saat vardır: `oyun` anı (kliplerin zamanı) ve `gerçek` an (duraklama ve ağır çekim eklenmiş). Arena tek saat sürer, `oyunAni` çevirir.
import type { SonVurus } from "./combat";
import type { FigurKaydi, FigurKlibi, FigurSeti } from "./dovus-figur";

export type YonTaraf = "sol" | "sag";
/** Darbenin değdiği yer: kıvılcımı, sesi ve titreşimi ayrıdır. `bosluk`: silah havayı biçer. */
export type TemasTuru = "celik" | "kalkan" | "zirh" | "et" | "pence" | "bosluk";
export interface Adim { klip: FigurKlibi; bas: number; temas?: number; bit: number; guc: number; kal?: boolean }
/** Gövde ana karesi: `ileri` 1 = rakibe değecek kadar, `egim` derece (artı öne), `coker` 0–1. */
export interface GovdeKare { t: number; ileri: number; egim: number; coker: number; ivme?: 0 | 1 | 2 } // ivme: bu kareye varış (0 yumuşak, 1 hızlanarak, 2 yavaşlayarak)
export interface Temas { ms: number; kim: YonTaraf | "iki"; tur: TemasTuru; agir: boolean; sol: number; sag: number; dur: number } // sol/sag: bu temasta düşen can
/** Turdan tura taşınan duruş: `dusuk` 0 dinç, 1 kolları düşmüş; `coker` diz çökmeye kadar iner. */
export interface Durus { egim: number; coker: number; dusuk: number }
export const DINC: Durus = { egim: 0, coker: 0, dusuk: 0 };
/** Meydan (piksel; x meydanın sol ucundan). Yalnız görüntüdür: kimin yer kazandığını gösterir, kuralı değiştirmez. */
export interface Meydan { W: number; dunya: number; sol: number; sag: number; mesSol: number; mesSag: number; dus: number; kam: number; dSol: Durus; dSag: Durus } // kam: ekranın sol ucunun meydandaki yeri
export const DUNYA = 1.9; // meydanın eni (ekran eni katı)
export const KENAR = 0.13; // figür meydanın ucuna en çok bu kadar (ekran payı) yanaşır
export const ilkMeydan = (W: number, mesSol: number, mesSag: number, dus: number): Meydan => ({ W, dunya: W * DUNYA, sol: W * (DUNYA / 2 - 0.275), sag: W * (DUNYA / 2 + 0.275), mesSol, mesSag, dus, kam: (W * (DUNYA - 1)) / 2, dSol: DINC, dSag: DINC });
/** Kamera ortalamaz: ikisi de karede kaldıkça bekler, biri kenara yaklaşınca o kadar kayar; itilen itildiği yerde görünür. */
export const kameraYeri = (m: Meydan, sol: number, sag: number, pay = 0.2) => {
  const lo = sag - m.W * (1 - pay), hi = sol - m.W * pay;
  return Math.max(0, Math.min(m.dunya - m.W, lo <= hi ? Math.max(lo, Math.min(hi, m.kam)) : (lo + hi) / 2));
};
export interface Koreografi {
  once: Meydan; sonra: Meydan; olc: { sol: number; sag: number }; kam: [number, number]; // turun başı ve sonu; `ileri` 1 = olc piksel; kamera
  sol: Adim[]; sag: Adim[]; solGovde: GovdeKare[]; sagGovde: GovdeKare[]; temaslar: Temas[];
  zaman: { r: number; o: number }[]; toplam: number; // gerçek → oyun kırık çizgisi, gerçek süre
  odak: YonTaraf | null; yakin: number; sars: number; itis: number; cesit: number; aci: number; // kamera ve küçük farklar
  olum: YonTaraf | null; bitiris: boolean; ok: YonTaraf | null; // yere düşen · bitiriş vuruşu · ok atan taraf
}
export interface KoreografiGirdi {
  v: SonVurus; no: number; // no: tur (küçük farkların tohumu)
  solAzami: number; sagAzami: number;
  bitti?: "sol" | "sag" | null; // bu turda düşen
  sagHayvan?: boolean; sagZirhli?: boolean; solZirhli?: boolean; solYay?: boolean; sagYay?: boolean;
  meydan?: Meydan; // önceki turun bıraktığı yer ve duruş
}

const sac = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const AGIR = 0.17; // azami canın bu payından büyük darbe ağırdır
const D_HAFIF = 80, D_AGIR = 100;

export function koreografi({ v, no, solAzami, sagAzami, bitti = null, sagHayvan, sagZirhli, solZirhli, solYay, sagYay, meydan = ilkMeydan(1, 0.4, 0.4, 0.68) }: KoreografiGirdi): Koreografi {
  const hiz = 0.95 + sac(no, 1) * 0.12, aci = (sac(no, 2) - 0.5) * 10, cesit = v.kez === undefined ? Math.floor(sac(no, 3) * 2) : v.kez % 3; // aynı sonuç yinelenirse başka vuruş
  const agirSag = v.verilen >= sagAzami * AGIR, agirSol = v.alinan >= solAzami * AGIR;
  const k: Record<YonTaraf, { a: Adim[]; g: GovdeKare[] }> = { sol: { a: [], g: [{ t: 0, ileri: 0, egim: meydan.dSol.egim, coker: meydan.dSol.coker }] }, sag: { a: [], g: [{ t: 0, ileri: 0, egim: meydan.dSag.egim, coker: meydan.dSag.coker }] } };
  // Yer: vuran kazandığı yerde kalır, vurulan itildiği yerden sürdürür; kimse başlangıç çizgisine dönmez.
  const sonra = yerlesim(meydan, v, bitti, agirSol, agirSag, solAzami, sagAzami, !!solYay, !!sagYay, sac(no, 4) - 0.5);
  const ara = meydan.sag - meydan.sol, enAz = meydan.W * 0.04, olc = { sol: Math.max(enAz, ara - meydan.mesSol), sag: Math.max(enAz, ara - meydan.mesSag) };
  const dip = { sol: (sonra.sol - meydan.sol) / olc.sol, sag: (meydan.sag - sonra.sag) / olc.sag }, din = { sol: sonra.dSol, sag: sonra.dSag };
  const alt = { sol: (meydan.W * KENAR * 0.8 - meydan.sol) / olc.sol, sag: (meydan.sag - meydan.dunya + meydan.W * KENAR * 0.8) / olc.sag }; // meydanın ucu
  const pay = { sol: (meydan.W * 0.13) / olc.sol, sag: (meydan.W * 0.13) / olc.sag }; // geri çekilme payı mesafeden bağımsız
  const temaslar: Temas[] = [];
  const ms = (x: number) => Math.round(x * hiz);
  const kare = (t: YonTaraf, an: number, ileri: number, egim: number, coker: number, ivme?: 0 | 1 | 2) => { const g = k[t].g; while (g.length > 1 && g[g.length - 1].t > an) g.pop(); g.push({ t: an, ileri: Math.max(alt[t], ileri), egim, coker, ivme }); };
  const kal = (t: YonTaraf, an: number, ara?: boolean) => (ara ? kare(t, an, 0, 0, 0) : kare(t, an, dip[t], din[t].egim, din[t].coker)); // turun bıraktığı yer ve duruş (`ara`: ardından ikinci hareket var)
  // Yeni harekete bulunduğu yerden girer (önceki dönüş yarıda kesilse de sıçramaz).
  const basla = (t: YonTaraf, an: number) => { const s = govdeAni(k[t].g, an); kare(t, an, s.ileri, s.egim, s.coker); };
  const yay = { sol: !!solYay, sag: !!sagYay };
  // Saldırı: gerilir, atılır, değer, döner. Yaylı yerinde kalır (ok gider).
  const saldir = (t: YonTaraf, klip: "hamle" | "ozel", bas: number, temas: number, don: number, uzak = 1, ara?: boolean) => {
    const agir = klip === "ozel", u = yay[t] ? 0.12 : uzak;
    k[t].a.push({ klip, bas, temas, bit: don, guc: 1 });
    // biçim: 0 dosdoğru · 1 çöküp alttan · 2 geri çekilip uzaktan atılır
    basla(t, bas); kare(t, temas - (agir ? 120 : 90), (cesit === 2 ? -0.55 : agir ? -0.2 : -0.12) * pay[t], agir ? -13 : cesit === 1 ? 6 : -8, agir ? 0.34 : cesit === 1 ? 0.42 : 0.14, 2);
    kare(t, temas, u, cesit === 1 ? 21 : agir ? 17 : 12, cesit === 1 ? 0.32 : agir ? 0.2 : 0.06, 1); if (don <= temas) return; kare(t, temas + 110, u * 0.94, agir ? 20 : 11, agir ? 0.26 : 0.08, 2); kal(t, don, ara);
  };
  // Darbe: vuruşun geldiği yönden geriye savrulur; ağırsa sendeler, hafifse yalnız irkilir.
  const darbe = (t: YonTaraf, an: number, agir: boolean, guc: number) => {
    const bit = an + (agir ? ms(620) : ms(400));
    k[t].a.push({ klip: agir ? "darbe_agir" : "darbe_hafif", bas: an, bit, guc });
    basla(t, an); kare(t, an + (agir ? 110 : 70), Math.min(son(t).ileri - (agir ? 0.3 : 0.14) * guc * pay[t], dip[t] * 0.72), (cesit === 1 ? (agir ? 19 : 11) : agir ? -21 : -10) * guc, cesit === 1 ? 0.24 : agir ? 0.16 : 0.04, 2); // alttan yiyen öne katlanır
    if (agir) kare(t, an + ms(300), dip[t] * 0.97, -9 * guc, Math.max(0.24 * guc, din[t].coker));
    kal(t, bit);
    return bit;
  };
  const son = (t: YonTaraf) => k[t].g[k[t].g.length - 1];
  // Karşılama: kısa çöküş, temasta geri tepme.
  const karsila = (t: YonTaraf, bas: number, temas: number, bit: number, tepme = 0.12, ara?: boolean) => {
    k[t].a.push({ klip: "savustur", bas, temas, bit, guc: 1 });
    basla(t, bas); kare(t, temas - 30, cesit === 2 ? 0.16 : 0.06, cesit === 1 ? -9 : -4, cesit === 1 ? 0.06 : 0.2, 2); if (bit <= temas) { kare(t, temas, 0.04, -5, 0.2); return; } kare(t, temas + 60, Math.min(-tepme * pay[t], ara ? 0 : dip[t] * 0.6), -7, 0.26, 2); kal(t, bit, ara);
  };
  const degdi = (an: number, kim: YonTaraf | "iki", sol: number, sag: number, agir: boolean, tur?: TemasTuru) => {
    const nere: TemasTuru = tur ?? (kim === "sag" ? (sagZirhli ? "zirh" : "et") : sagHayvan ? "pence" : solZirhli ? "zirh" : "et");
    temaslar.push({ ms: an, kim, tur: nere, agir, sol, sag, dur: agir ? D_AGIR : nere === "bosluk" ? 0 : D_HAFIF });
  };
  const gucu = (n: number, azami: number) => Math.max(0.75, Math.min(1.35, 0.7 + (n / Math.max(1, azami)) * 2));
  const gSag = gucu(v.verilen, sagAzami), gSol = gucu(v.alinan, solAzami);
  const yor = v.nefessiz ? 110 : 0; // nefessiz vuruş geç ve ağır kalkar
  const solVur = v.mv === "ozel" ? "ozel" : "hamle", sagVur = v.em === "ozel" ? "ozel" : "hamle";
  let bitis = 0;
  // Oyuncunun aldığı darbe: kalkan tuttuysa savunma duruşunda kayar, tutmadıysa savrulur.
  const solYer = (an: number) => {
    if (v.blok) { karsila("sol", Math.max(0, an - ms(170)), an, an + ms(420), 0.26); degdi(an, "sol", v.alinan, 0, false, "kalkan"); return an + ms(420); }
    degdi(an, "sol", v.alinan, 0, agirSol); return darbe("sol", an, agirSol, gSol);
  };
  switch (v.sonuc) {
    case "isabet": { // rakip ağır vuruşu kaldırırken hamle içeri girer
      const t = ms(300) + yor; k.sag.a.push({ klip: "ozel", bas: 0, temas: t + ms(200), bit: t, guc: 1 });
      kare("sag", t, -0.16 * pay.sag, -12, 0.3, 2);
      saldir("sol", "hamle", ms(40), t, t + ms(430)); degdi(t, "sag", 0, v.verilen, agirSag); bitis = Math.max(t + ms(430), darbe("sag", t, agirSag, gSag)); break;
    }
    case "savusturma": { // çelik çeliğe değer, boşluğa karşı vuruş
      const c = ms(290), t = c + ms(cesit === 1 ? 345 : 300) + yor; saldir("sag", sagVur, 0, c, c + ms(200), 0.6, true); karsila("sol", ms(90), c, c + ms(90), 0.12, true);
      degdi(c, "sol", 0, 0, false, sagHayvan ? "bosluk" : "celik"); saldir("sol", "hamle", c + ms(90), t, t + ms(420)); degdi(t, "sag", 0, v.verilen, agirSag);
      bitis = Math.max(t + ms(420), darbe("sag", t, agirSag, gSag)); break;
    }
    case "kirma": case "bitiris": { // ağır vuruş savunmayı (bitirişte ne varsa onu) ezer
      const t = ms(v.sonuc === "bitiris" ? 480 : 430) + yor;
      saldir("sol", "ozel", 0, t, t + ms(500));
      if (v.em === "savustur") karsila("sag", ms(150), t, t); else { k.sag.a.push({ klip: "hamle", bas: ms(160), temas: t + ms(120), bit: t, guc: 1 }); kare("sag", ms(160), 0, 0, 0); kare("sag", t, 0.1, -6, 0.1); }
      degdi(t, "sag", 0, v.verilen, true, v.em === "savustur" && !sagHayvan ? "celik" : undefined); bitis = Math.max(t + ms(500), darbe("sag", t, true, Math.max(1, gSag))); break;
    }
    case "karsilikli": { // ikisi birden atılır, ikisi birden irkilir
      if (cesit === 1 && !bitti) { // vuruşa vuruş: önce biri, hemen ardından öbürü
        const t = ms(v.mv === "ozel" ? 430 : 300) + yor, t2 = t + ms(230); saldir("sag", sagVur, ms(120), t2, t2 + ms(360), 0.42); saldir("sol", solVur, 0, t, t2, 0.36, true);
        degdi(t, "sag", 0, v.verilen, agirSag); bitis = Math.max(t2 + ms(360), solYer(t2)); break;
      }
      if (cesit === 2 && !bitti) { // göğüs göğüse: silahlar kilitlenir, itişir, ayrılırken ikisi de yer
        const t = ms(v.mv === "ozel" ? 400 : 280) + yor, t2 = t + ms(420); saldir("sol", solVur, 0, t, t2, 0.4, true); saldir("sag", sagVur, yor, t, t2, 0.4, true);
        degdi(t, "iki", 0, 0, true, v.blok ? "kalkan" : sagHayvan ? "pence" : "celik");
        kare("sol", t + ms(150), 0.47, 16, 0.24); kare("sag", t + ms(150), 0.33, 6, 0.16); kare("sol", t2 - 40, 0.35, 8, 0.18); kare("sag", t2 - 40, 0.45, 17, 0.26);
        degdi(t2, "iki", v.alinan, v.verilen, agirSag || agirSol); bitis = Math.max(darbe("sol", t2, agirSol && !v.blok, gSol), darbe("sag", t2, agirSag, gSag)); break;
      }
      const t = ms(v.mv === "ozel" ? 430 : 300) + yor; saldir("sol", solVur, 0, t, t, 0.36); saldir("sag", sagVur, yor, t, t, 0.36);
      degdi(t, "iki", v.alinan, v.verilen, agirSag || agirSol, v.blok ? "kalkan" : sagHayvan ? "pence" : "celik");
      bitis = Math.max(darbe("sol", t, agirSol && !v.blok, gSol), darbe("sag", t, agirSag, gSag)); break;
    }
    case "siyirma": { // ikisi de kollar: omuz omuza sürtünüp ayrılırlar
      if (cesit && !bitti) { // temkinli dönüş (1): ikisi de açılıp kapanır · (2): uzaktan uca dokunuş
        const t = ms(cesit === 1 ? 560 : 420); for (const y of ["sol", "sag"] as const) {
          k[y].a.push({ klip: "savustur", bas: ms(60), temas: t, bit: t + ms(380), guc: 0.9 });
          kare(y, ms(60), 0, 0, 0); kare(y, t - ms(200), (cesit === 1 ? -0.7 : -0.2) * pay[y], cesit === 1 ? -9 : 7, cesit === 1 ? 0.28 : 0.1); kare(y, t, cesit === 1 ? 0.36 : 0.26, cesit === 1 ? 9 : -5, 0.14, 1); kare(y, t + ms(120), 0.1, -7, 0.1, 2); kal(y, t + ms(380));
        }
        degdi(t, "iki", v.alinan, v.verilen, false, v.blok ? "kalkan" : sagHayvan ? "pence" : "celik"); bitis = t + ms(380); break;
      }
      const t = ms(340); for (const y of ["sol", "sag"] as const) {
        k[y].a.push({ klip: "savustur", bas: ms(40), temas: t, bit: t + ms(420), guc: 0.8 });
        kare(y, ms(40), 0, 0, 0); kare(y, t, 0.34, 5, 0.12, 2); kare(y, t + ms(110), 0.16, -6, 0.1, 2); kal(y, t + ms(420));
      }
      degdi(t, "iki", v.alinan, v.verilen, false, v.blok ? "kalkan" : sagHayvan ? "pence" : "celik"); bitis = t + ms(420); break;
    }
    case "iska": { // ağır vuruş havayı biçer, rakip yana kayıp açığa vurur
      const b = ms(400) + yor, t = b + ms(250); saldir("sol", "ozel", 0, b, t, 0.86, true);
      kare("sag", b - ms(120), 0, 0, 0); kare("sag", b, (cesit === 1 ? -0.1 : cesit === 2 ? -0.7 : -0.42) * pay.sag, cesit === 1 ? 20 : -15, cesit === 1 ? 0.5 : 0.12, 2); degdi(b, "sag", 0, 0, false, "bosluk");
      k.sag.a.push({ klip: "hamle", bas: b, temas: t, bit: t + ms(420), guc: 1 }); kare("sag", t, yay.sag ? -0.2 : 0.42, 12, 0.06, 1); kare("sag", t + 110, yay.sag ? -0.2 : 0.38, 10, 0.08, 2); kal("sag", t + ms(420));
      bitis = Math.max(t + ms(420), solYer(t)); break;
    }
    case "savusturuldu": { // hamle karşılanır, açığa karşılık gelir
      const c = ms(290) + yor, t = c + ms(cesit === 1 ? 345 : 300); saldir("sol", "hamle", 0, c, t, 0.6, true); karsila("sag", ms(90) + yor, c, c + ms(90), 0.12, true);
      degdi(c, "sag", 0, 0, false, sagHayvan ? "bosluk" : "celik"); saldir("sag", "hamle", c + ms(90), t, t + ms(420), v.blok ? 0.7 : 1); bitis = Math.max(t + ms(420), solYer(t)); break;
    }
    case "kirildi": { // ağır vuruş kollayan kolu açar
      const t = ms(430); saldir("sag", "ozel", 0, t, t + ms(480), v.blok ? 0.75 : 1);
      if (v.blok) bitis = Math.max(t + ms(480), solYer(t));
      else { karsila("sol", ms(150), t, t); degdi(t, "sol", v.alinan, 0, true, sagHayvan ? "pence" : "celik"); bitis = Math.max(t + ms(480), darbe("sol", t, true, Math.max(0.85, gSol))); }
      break;
    }
    case "nefes": { // geri çekilip soluklanır; rakip boş durmaz
      const t = ms(470), b = ms(1000); saldir("sag", "hamle", ms(140), t, t + ms(420), 0.8);
      k.sol.a.push({ klip: "toparlan", bas: 0, bit: b, guc: 1 }); const g = Math.min(dip.sol, -0.2 * pay.sol); kare("sol", ms(200), g * 0.6, 10, 0.3, 2); kare("sol", t, g * 0.6, 12, 0.34); kare("sol", t + 80, g, -4, 0.28, 2); kare("sol", ms(760), g, 8, 0.24); kal("sol", b);
      degdi(t, "sol", v.alinan, 0, false); bitis = b; break;
    }
  }
  // Nefessiz kalan, vuruştan sonra dizine yaslanıp soluklanır.
  if (v.nefessiz && !bitti) { const b = son("sol").t; k.sol.a.push({ klip: "toparlan", bas: b, bit: b + ms(460), guc: 0.7 }); kare("sol", b + ms(170), dip.sol, 13, 0.4); kal("sol", b + ms(460)); bitis = Math.max(bitis, b + ms(460)); }
  const sonTemas = temaslar[temaslar.length - 1];
  if (bitti && sonTemas) { // düşen yere serilir, kalan silahını kaldırır
    const oteki: YonTaraf = bitti === "sol" ? "sag" : "sol", an = sonTemas.ms, d = k[bitti];
    d.a = d.a.filter((x) => x.bas < an); for (const x of d.a) x.bit = Math.min(x.bit, an); d.g = d.g.filter((x) => x.t <= an);
    d.a.push({ klip: "darbe_agir", bas: an, bit: an + 260, guc: 1.2 }, { klip: "dusus", bas: an + 260, bit: an + 1000, guc: 1, kal: true });
    kare(bitti, an + 200, son(bitti).ileri - 0.45 * pay[bitti], -20, 0.2, 2); kare(bitti, an + 1000, son(bitti).ileri - 0.2 * pay[bitti], 0, 0, 1);
    const z = Math.max(son(oteki).t, an + 700);
    for (const x of k[oteki].a) if (x.klip === "toparlan" && x.bas >= an) x.bit = x.bas;
    k[oteki].a.push({ klip: "zafer", bas: z, bit: z + 620, guc: 1, kal: true }); sonTemas.dur = D_AGIR; sonTemas.agir = true; bitis = z + 620;
  }
  // Gerçek zaman: her temasta kısa duraklama; son vuruşta ağır çekim (0,38 hız, 300 oyun ms'si).
  const zaman = [{ r: 0, o: 0 }]; let r = 0, o = 0;
  const git = (hedef: number, oran = 1) => { if (hedef <= o) return; r += (hedef - o) / oran; o = hedef; zaman.push({ r, o }); };
  for (const x of temaslar) {
    const dram = bitti && x === sonTemas, sert = !dram && x === sonTemas && (v.sonuc === "bitiris" || Math.max(x.sag / Math.max(1, sagAzami), x.sol / Math.max(1, solAzami)) >= 0.25);
    if (dram || sert) { git(x.ms - 70); git(x.ms, 0.5); } else git(x.ms);
    if (x.dur) { r += x.dur; zaman.push({ r, o }); }
    if (dram) git(x.ms + 300, 0.38); else if (sert) git(x.ms + 170, 0.45);
  }
  git(bitis);
  const zor = temaslar.some((x) => x.agir);
  const kisa = (a: Adim[]) => a.filter((x) => x.bit > x.bas);
  return {
    once: meydan, sonra, olc, kam: [meydan.kam, sonra.kam],
    sol: kisa(k.sol.a), sag: kisa(k.sag.a), solGovde: k.sol.g, sagGovde: k.sag.g, temaslar, zaman, toplam: Math.round(r),
    odak: sonTemas ? (sonTemas.kim === "iki" ? null : sonTemas.kim) : null, yakin: bitti ? 0.2 : v.sonuc === "bitiris" ? 0.12 : zor ? 0.05 : 0,
    sars: bitti || v.sonuc === "bitiris" ? 6 : zor ? 4.5 : temaslar.some((x) => x.dur) ? 2 : 0, itis: bitti || v.sonuc === "bitiris" ? 1 : zor ? 0.7 : temaslar.some((x) => x.sol + x.sag > 0) ? 0.35 : 0, cesit, aci, olum: bitti, bitiris: v.sonuc === "bitiris",
    ok: solYay && (v.verilen > 0) && v.sonuc !== "nefes" ? "sol" : sagYay && v.alinan > 0 ? "sag" : null,
  };
}

/** Turun bıraktığı yer: vurulan itilir, vuran üstüne yürür; meydanın ucuna gelen sıkışır, ağır darbe yiyen dizinin üstünde kalır. */
function yerlesim(m: Meydan, v: SonVurus, bitti: YonTaraf | null, agirSol: boolean, agirSag: boolean, solAz: number, sagAz: number, solYay: boolean, sagYay: boolean, sac0: number): Meydan {
  const W = m.W, uc0 = W * KENAR, uc1 = m.dunya - uc0, enAz = Math.max(m.mesSol, m.mesSag) + W * 0.075, enCok = Math.max(enAz, W * 0.58);
  const verdi = v.sonuc === "isabet" || v.sonuc === "savusturma" || v.sonuc === "kirma" || v.sonuc === "bitiris", ezdi = v.sonuc === "kirma" || v.sonuc === "bitiris" || (v.sonuc === "kirildi" && !v.blok);
  const agir = verdi ? agirSag : agirSol && !v.blok, sars = (verdi ? v.verilen / Math.max(1, sagAz) : v.alinan / Math.max(1, solAz)) >= 0.25 || ezdi;
  let sol = m.sol, sag = m.sag, dSol = DINC, dSag = DINC;
  const yikik: Durus = sars && !v.blok ? { egim: 9, coker: 0.6, dusuk: 0.85 } : agir ? { egim: -5, coker: 0.24, dusuk: 0.45 } : { egim: -3, coker: 0.08, dusuk: 0.12 }, ustun: Durus = { egim: 4, coker: 0.03, dusuk: 0 };
  if (v.sonuc === "karsilikli" || v.sonuc === "siyirma") {
    const kay = v.sonuc === "siyirma" ? sac0 * 0.1 * W : Math.max(-0.12, Math.min(0.12, (v.verilen / Math.max(1, sagAz) - v.alinan / Math.max(1, solAz)) * 0.8 + sac0 * 0.05)) * W;
    const ara = Math.max(enAz, Math.min(enCok, sag - sol + 0.03 * W)), orta = Math.max(uc0 + ara / 2, Math.min(uc1 - ara / 2, (sol + sag) / 2 + kay));
    sol = orta - ara / 2; sag = orta + ara / 2;
    const d = (a: boolean): Durus => (a ? { egim: -5, coker: 0.24, dusuk: 0.45 } : { egim: -1, coker: 0.05, dusuk: 0.05 }); dSol = d(agirSol && !v.blok); dSag = d(agirSag);
  } else {
    const it = W * (v.sonuc === "bitiris" ? 0.28 : v.sonuc === "kirma" ? 0.24 : v.sonuc === "kirildi" ? (v.blok ? 0.1 : 0.24) : v.blok ? 0.07 : agir ? 0.19 : 0.11);
    const yer = (vuran: number, vurulan: number, yon: 1 | -1, mes: number, yay: boolean) => { // yon: itme yönü
      const son = Math.max(uc0, Math.min(uc1, vurulan + yon * it)), ara = Math.max(enAz, Math.min(enCok, (son - (yay ? vuran : vurulan - yon * mes)) * yon));
      return [Math.max(uc0, Math.min(uc1, son - yon * ara)), son];
    };
    if (verdi) { [sol, sag] = yer(sol, sag, 1, m.mesSol, solYay); dSol = ustun; dSag = yikik; } else { [sag, sol] = yer(sag, sol, -1, m.mesSag, sagYay); dSag = ustun; dSol = yikik; }
  }
  if (v.nefessiz && dSol.coker < 0.3) dSol = { egim: 12, coker: 0.3, dusuk: 0.7 };
  if (sol <= uc0 + 1e-6 && dSol.coker < 0.5) dSol = { egim: dSol.egim - 5, coker: dSol.coker + 0.14, dusuk: dSol.dusuk }; // sırtı uçta
  if (sag >= uc1 - 1e-6 && dSag.coker < 0.5) dSag = { egim: dSag.egim - 5, coker: dSag.coker + 0.14, dusuk: dSag.dusuk };
  let kam = kameraYeri(m, sol, sag);
  if (bitti) { // düşen gövde baştan ayağa görünsün: kamera ayakta kalanı kenara alır, o da yerini açar
    dSol = DINC; dSag = DINC;
    if (bitti === "sol") { kam = Math.max(0, Math.min(m.dunya - W, sag - W * 0.83)); sag = Math.max(sag, kam + W * 0.83); sol = kam + m.dus; }
    else { kam = Math.max(0, Math.min(m.dunya - W, sol - W * 0.17)); sol = Math.min(sol, kam + W * 0.17); sag = kam + W - m.dus; }
  }
  return { ...m, sol, sag, dSol, dSag, kam };
}
/** Kolların düşüklüğü: önceki duruş ilk harekette toparlanır, yenisi tur biterken oturur. */
export function dusukAni(k: Koreografi, taraf: YonTaraf, t: number): number {
  "worklet";
  const bit = k.zaman[k.zaman.length - 1].o, a = taraf === "sol" ? k.once.dSol : k.once.dSag, b = taraf === "sol" ? k.sonra.dSol : k.sonra.dSag;
  const u = Math.max(0, Math.min(1, t / 180)), w = Math.max(0, Math.min(1, (t - bit + 260) / 260));
  return a.dusuk * (1 - u * u * (3 - 2 * u)) + b.dusuk * w * w * (3 - 2 * w);
}
/** Yer değiştirirken adım: ilerlemenin hızı bacakları açıp kapar, durunca söner. */
export function adimAni(k: Koreografi, taraf: YonTaraf, t: number, boy: number): number {
  "worklet";
  const son = k.temaslar.length ? k.temaslar[k.temaslar.length - 1].ms + 60 : 0; if (t < son || t > k.zaman[k.zaman.length - 1].o) return 0;
  const g = taraf === "sol" ? k.solGovde : k.sagGovde, b = taraf === "sol" ? k.olc.sol : k.olc.sag, x = govdeAni(g, t).ileri * b, hiz = Math.abs(x - govdeAni(g, t - 24).ileri * b) / Math.max(1e-6, boy);
  return Math.sin((x / Math.max(1e-6, boy)) * 22) * Math.min(1, hiz * 45) * Math.min(1, (t - son) / 80);
}

/** Klip kapısı: figürler bulundukları yerden klibin ilk karesindeki yere ve garda kısa adımla gelir (ekran payı). */
export function kapiyaGit(m: Meydan, yer: { sol: number; sag: number }, ms = 200): Koreografi {
  const kam = m.kam, sol = kam + yer.sol * m.W, sag = kam + yer.sag * m.W, olc = { sol: m.W * 0.1, sag: m.W * 0.1 };
  const yol = (d: Durus, x: number): GovdeKare[] => [{ t: 0, ileri: 0, egim: d.egim, coker: d.coker }, { t: ms, ileri: x, egim: 0, coker: 0 }];
  return { once: m, sonra: { ...m, sol, sag, dSol: DINC, dSag: DINC }, olc, kam: [kam, kam], sol: [], sag: [], solGovde: yol(m.dSol, (sol - m.sol) / olc.sol), sagGovde: yol(m.dSag, (m.sag - sag) / olc.sag), temaslar: [],
    zaman: [{ r: 0, o: 0 }, { r: ms, o: ms }], toplam: ms, odak: null, yakin: 0, sars: 0, itis: 0, cesit: 0, aci: 0, olum: null, bitiris: false, ok: null };
}
/** Klip bitince figürler klibin son karesindeki yerde bekler: aynı turun sonucu, yeri klibinki. */
export function kapidanCik(k: Koreografi, yer: { sol: number; sag: number }): Koreografi {
  const sol = k.kam[1] + yer.sol * k.once.W, sag = k.kam[1] + yer.sag * k.once.W, sonra = { ...k.sonra, sol, sag };
  const son = (g: GovdeKare[], x: number) => g.map((a, i) => (i === g.length - 1 ? { ...a, ileri: x } : a));
  return { ...k, sonra, solGovde: son(k.solGovde, (sol - k.once.sol) / k.olc.sol), sagGovde: son(k.sagGovde, (k.once.sag - sag) / k.olc.sag) };
}

// ── Çalışma anı (UI iş parçacığında da çağrılır) ──
/** Gerçek an → oyun anı (kırık çizgi). */
export function oyunAni(z: { r: number; o: number }[], r: number): number {
  "worklet";
  for (let i = 1; i < z.length; i++) if (r <= z[i].r) { const a = z[i - 1], b = z[i]; return b.r === a.r ? b.o : a.o + ((r - a.r) / (b.r - a.r)) * (b.o - a.o); }
  return z[z.length - 1].o;
}
/** Oyun anının gerçek karşılığı (temasın çalacağı an: duraklamanın başı). */
export function gercekAni(z: { r: number; o: number }[], o: number): number {
  "worklet";
  for (let i = 1; i < z.length; i++) if (o <= z[i].o) { const a = z[i - 1], b = z[i]; return b.o === a.o ? a.r : a.r + ((o - a.o) / (b.o - a.o)) * (b.r - a.r); }
  return z[z.length - 1].r;
}
/** Şu an oynayan adım (yoksa -1: gard). `kal` olan son adım bitince de sürer. */
export function adimBul(a: Adim[], t: number): number {
  "worklet";
  for (let i = a.length - 1; i >= 0; i--) if (t >= a[i].bas && (t < a[i].bit || a[i].kal)) return i;
  return -1;
}
/** Adımın evresi: 0 → 1 temasa kadar, 1 → 2 temastan sonra (temassız klipte 0 → 2). */
export function evre(a: Adim, t: number): number {
  "worklet";
  const u = Math.max(0, Math.min(1, a.temas === undefined ? (t - a.bas) / (a.bit - a.bas) : t <= a.temas ? (t - a.bas) / Math.max(1, a.temas - a.bas) : (t - a.temas) / Math.max(1, a.bit - a.temas)));
  return a.temas === undefined ? u * 2 : t <= a.temas ? u : 1 + u;
}
/** Atlas karesi: temas karesi tam temas anına düşer. */
export function klipKaresi(k: { ilk: number; adet: number; temas?: number }, e: number, bas = 0): number {
  "worklet";
  const sonK = k.adet - 1, orta = k.temas ?? sonK / 2;
  return k.ilk + Math.max(0, Math.min(sonK, Math.round(e <= 1 ? bas + (orta - bas) * e : orta + (sonK - orta) * (e - 1))));
}
export function govdeAni(g: GovdeKare[], t: number): { ileri: number; egim: number; coker: number } {
  "worklet";
  let i = g.length - 1; while (i > 0 && g[i].t > t) i--;
  const a = g[i], b = g[i + 1];
  if (!b || b.t <= a.t) return { ileri: a.ileri, egim: a.egim, coker: a.coker };
  const u0 = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const u = b.ivme === 1 ? u0 * u0 : b.ivme === 2 ? 1 - (1 - u0) * (1 - u0) : u0 * u0 * (3 - 2 * u0);
  return { ileri: a.ileri + (b.ileri - a.ileri) * u, egim: a.egim + (b.egim - a.egim) * u, coker: a.coker + (b.coker - a.coker) * u };
}

// ── Mafsallı tasvirin pozları: [omuz, dirsek, silah, öbür kol, baş, ön bacak, arka bacak] derece ──
// 0 aşağı sarkan kol; eksi öne ve yukarı. Klipler atlas klipleriyle aynı adı taşır.
export type Poz = readonly [number, number, number, number, number, number, number];
export const GARD: Poz = [-22, -74, -46, -48, 0, -13, 15];
type PozKare = readonly [number, Poz]; // [evre, poz]
const P = (e: number, ...p: [number, number, number, number, number, number, number]): PozKare => [e, p];
const KLIP: Record<Exclude<FigurKlibi, "gard">, readonly (readonly PozKare[])[]> = {
  // üç çeşit: tepeden savuruş, geriden saplama, alttan yukarı biçme; aynı hamle üst üste birebir aynı görünmez
  hamle: [
    [P(0.62, -148, -58, -58, -60, 6, -20, 24), P(0.8, -152, -60, -62, -62, 6, -22, 26), P(1, -72, -14, -2, -18, -4, -40, 34), P(1.35, -34, -16, 18, -12, -2, -38, 32)],
    [P(0.62, 34, -92, -28, -78, 4, -8, 26), P(0.8, 38, -94, -26, -80, 4, -8, 28), P(1, -84, -6, 0, -10, -6, -42, 36), P(1.35, -78, -10, 2, -14, -4, -40, 34)],
    [P(0.62, 14, -34, 46, -52, 8, -18, 24), P(0.8, 18, -30, 52, -50, 9, -20, 26), P(1, -88, -12, -8, -4, -6, -40, 36), P(1.35, -146, -26, -30, 16, -12, -36, 32)],
  ],
  ozel: [[P(0.55, -168, -48, -50, -84, 10, -6, 30), P(0.82, -176, -54, -56, -92, 12, -4, 34), P(1, -84, -6, 2, 0, -10, -46, 40), P(1.3, -14, -14, 24, 14, -8, -44, 40), P(1.55, -14, -16, 22, 8, -4, -36, 34)]],
  // tepeden gelene kalkan yukarıda, saplamaya göğüs hizasında (çeşitler saldırıyla aynı sırada)
  savustur: [
    [P(0.6, -74, -62, -36, -96, -4, -16, 24), P(1, -78, -66, -34, -102, -8, -20, 30), P(1.3, -62, -76, -30, -90, -10, -18, 28)],
    [P(0.6, -46, -84, -22, -58, 2, -16, 24), P(1, -58, -72, -14, -64, -4, -20, 30), P(1.3, -44, -82, -30, -52, -8, -18, 28)],
    [P(0.6, -10, -66, 24, -34, 6, -22, 26), P(1, -22, -54, 34, -30, 4, -28, 34), P(1.3, -30, -64, 0, -40, -6, -20, 28)],
  ],
  darbe_hafif: [[P(0.45, 4, -58, -30, -20, -16, -4, 10), P(1.1, -10, -66, -40, -36, -8, -8, 14)]],
  darbe_agir: [[P(0.35, 44, -36, 6, 40, -26, 6, -4), P(0.9, 18, -50, -16, 12, -18, -18, 26), P(1.4, -8, -64, -34, -28, -8, -14, 20)]],
  toparlan: [[P(0.4, 2, -18, 66, 6, 18, -18, 22), P(1.5, 6, -20, 64, 10, 22, -18, 22)]],
  dusus: [[P(0.8, -96, -30, 30, 60, -22, 10, -12), P(1.45, -104, -16, 24, 78, -28, 12, -11), P(2, 24, -14, -4, 58, -22, 10, -8)]],
  zafer: [[P(0.9, -160, -10, -4, -14, -8, -10, 12), P(2, -172, -4, -2, -8, -12, -8, 10)]],
};
const YAY_KLIP: Partial<Record<FigurKlibi, readonly PozKare[]>> = { // yay: ön kol uzanır, arka kol kirişi çeker
  hamle: [P(0.5, -84, -4, 0, -70, 0, -12, 16), P(0.9, -86, -2, 0, -20, -4, -12, 18), P(1, -86, -2, 0, -30, -2, -12, 18), P(1.3, -80, -6, 0, -60, 0, -12, 16)],
  ozel: [P(0.4, -88, -2, 0, -74, 0, -14, 20), P(0.92, -92, 0, 0, -4, -8, -14, 24), P(1, -90, 0, 0, -22, -4, -14, 22), P(1.4, -80, -6, 0, -60, 0, -12, 16)],
};
export function karistir(a: Poz, b: Poz, u: number): Poz {
  "worklet";
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u, a[4] + (b[4] - a[4]) * u, a[5] + (b[5] - a[5]) * u, a[6] + (b[6] - a[6]) * u];
}
/** Klibin verilen evredeki pozu: gard → anahtar pozlar → gard (`kal` ise son pozda kalır). */
export function pozAni(klip: FigurKlibi, e: number, cesit: number, guc: number, kal: boolean, yay: boolean): Poz {
  "worklet";
  if (klip === "gard") return GARD;
  const h = KLIP[klip], d = (yay && YAY_KLIP[klip]) || h[cesit % h.length];
  let once: PozKare = [0, GARD];
  for (let i = 0; i <= d.length; i++) {
    const s: PozKare = i < d.length ? d[i] : [2, kal ? d[d.length - 1][1] : GARD];
    if (e <= s[0]) {
      const u0 = s[0] === once[0] ? 1 : (e - once[0]) / (s[0] - once[0]);
      const u = s[0] === 1 && once[0] < 1 ? u0 * u0 : u0 * u0 * (3 - 2 * u0); // vuruş hızlanarak iner
      const p = karistir(once[1], s[1], u);
      return guc === 1 ? p : karistir(GARD, p, guc);
    }
    once = s;
  }
  return kal ? d[d.length - 1][1] : GARD;
}
/** Bir tarafın o andaki pozu; adım değişirken 70 ms'lik geçiş (temasta kesilen klip sıçramaz). */
export function tarafPozu(a: Adim[], t: number, cesit: number, yay: boolean): Poz {
  "worklet";
  const i = adimBul(a, t);
  const poz = (x: Adim, an: number) => pozAni(x.klip, evre(x, an), cesit, x.guc, !!x.kal, yay);
  if (i < 0) return GARD;
  const simdi = poz(a[i], t), gecen = t - a[i].bas, once = i > 0 ? a[i - 1] : null;
  if (!once || gecen >= 70 || once.bit < a[i].bas - 2) return simdi;
  return karistir(poz(once, a[i].bas), simdi, gecen / 70);
}
/** Rakibin niyeti bedeninden okunur: görünen hamlenin hazırlanma pozu (belirsizde iki poz arasında salınır). */
export function niyetPozu(gorunen: "hamle" | "savustur" | "ozel", oteki: "hamle" | "savustur" | "ozel" | null, salinim: number, yay: boolean): Poz {
  "worklet";
  const e = (m: "hamle" | "savustur" | "ozel") => pozAni(m, m === "savustur" ? 0.6 : 0.5, 0, 0.8, false, yay);
  return oteki ? karistir(e(gorunen), e(oteki), salinim) : e(gorunen);
}
/** Atlasta niyetin tutulduğu kare. */
export function niyetKaresi(k: FigurKaydi, m: "hamle" | "savustur" | "ozel"): { klip: FigurKlibi; kare: number } {
  "worklet";
  const x = k.klipler[m];
  return x ? { klip: m, kare: Math.round((x.temas ?? x.adet / 2) * 0.4) } : { klip: "gard", kare: 0 };
}
export type { FigurKaydi, FigurSeti };
