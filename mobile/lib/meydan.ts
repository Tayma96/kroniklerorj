// Meydan günü: savaşın tek muharebesinin kaydı ve orduya işleyişi. Muharebenin kendisi lib/meydan-sim.ts'te yürür; kayıt yalnız
// kuruluş (tohum) + emir günlüğü + son adımdır: kapatıp açmak aynı günü aynı yerden sürdürür, zarı yenilemez.
import type { ArmyWar } from "./army";
import { PAY_KARARLARI, repairBedel, repairGanimet, repairPay, type Bedel, type Ganimet, type Pay, type PayKarari } from "./ganimet";
import { boruCal, emirVer, GECE, HUYLAR, komutaBirlikleri, komutaVer, simAdim, simKur, sagMi, TURLER, type Komut, type Kurulus, type Sim, type Tur, type Yer } from "./meydan-sim";

/** er: yalnız mangası · birlik: sipahinin bölüğü · kol: beyin güvendiği komutan · ordu: hükümdar. */
export type Rol = "manga" | "birlik" | "kol" | "ordu";
export const ROLLER: Rol[] = ["manga", "birlik", "kol", "ordu"];
export interface MeydanSon {
  galip: "biz" | "dusman" | "yok"; bozgun: boolean;
  kayip: number; dkayip: number; // ordunun yitirdiği pay (0–1)
  sebep?: "bozgun" | "boru" | "gece"; dusen?: [number, number]; // düşen asker: biz, düşman
  enIyi?: Tur; bey?: [number, number]; inisiyatif?: boolean; kirik?: boolean; // günün en iyi birliği · beyin yerine gelen/toplam emri · oyuncunun birliği bozuldu
  manga?: [number, number, number, number]; // doğru hamle, boru, taşınan yoldaş, can kaybı
}
export interface Meydan {
  v: 2; tur: number; nesil: number; taraf: "a" | "b"; rol: Rol;
  k?: Kurulus; gunluk: Komut[]; t: number; // gün bitince kuruluş ve günlük silinir
  yoldas?: string; yoldasHal?: "yanda" | "kurtuldu" | "yarali";
  son?: MeydanSon;
  gan?: Ganimet; pay?: Pay; karar?: PayKarari; bedel?: Bedel; // zaferin ganimeti, oyuncuya düşen pay ve verdiği karar; karar yazılınca pay bir daha ödenmez · bedel: bozgunda yitirilen at, silah ya da özgürlük
}
export const EN_COK_EMIR = 600;

// Arazi savaşın kimliğinden gelir: muharebeden önce söylenen neyse meydandaki de odur.
const ARAZILER: Yer[] = ["ova", "tepe", "dere", "orman"];
function ozet(id: string): number { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const meydanArazi = (w: Pick<ArmyWar, "id">): Yer => ARAZILER[(ozet(w.id) >>> 5) % ARAZILER.length];

/** Günü kayıttaki adımına kadar yürütür; ekran ve ay dönümü aynı yoldan geçer. */
export function meydanYurut(m: Pick<Meydan, "k" | "gunluk" | "t">, hedef = m.t): Sim {
  const s = simKur(m.k!); komutaVer(s, komutaBirlikleri(s), true);
  let j = 0; while (!s.son) { while (j < m.gunluk.length && m.gunluk[j].t <= s.t) emirVer(s, m.gunluk[j++]); if (s.t >= hedef) break; simAdim(s); }
  return s;
}
/** Oyuncunun birliklerini subaylara verir ve günü akşama kadar yürütür. */
export function subaylaraBirak(s: Sim): Sim { if (!s.son) { emirVer(s, { t: s.t, b: s.b.filter(b => b.oyuncu).map(b => b.i), e: "serbest" }); while (!s.son && s.t <= GECE) simAdim(s); if (!s.son) boruCal(s); } return s; }

const kis = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
// Saf dışı kalanın çoğu dağılan ve hafif yaralanandır: ordudan eksilen, meydanda düşenin bu kadarıdır.
const KAYIP_PAYI = 0.4;
/** Biten günün kayda geçen özeti. koruma/beceri: erin zırhı ve ustalığı yarasını hafifletir. */
export function meydanOzet(s: Sim, w: ArmyWar, taraf: "a" | "b", koruma = 0, beceri = 0): MeydanSon {
  const r = s.son!, pay = (x: number) => Math.round(kis(x * KAYIP_PAYI, 0.01, 0.4) * 1000) / 1000, kayip = pay(r.kayip), dkayip = pay(r.dkayip), ben = s.ben >= 0 ? s.b[s.ben] : undefined;
  return { galip: r.galip, sebep: r.sebep, bozgun: r.sebep === "bozgun", kayip, dkayip, dusen: [Math.round(w[taraf].troops * kayip), Math.round(w[taraf === "a" ? "b" : "a"].troops * dkayip)], enIyi: s.b[r.enIyi].tur,
    ...(r.bey ? { bey: r.bey } : {}), ...(r.inisiyatif ? { inisiyatif: true } : {}), ...(ben && !sagMi(ben) ? { kirik: true } : {}),
    ...(r.manga ? { manga: [r.manga[0], r.manga[1], r.manga[2], Math.round(r.manga[3] * 0.5 * (1 - kis(koruma, 0, 10) * 0.035 - kis(beceri, 0, 10) * 0.015))] as [number, number, number, number] } : {}) };
}
/** Silah arkadaşının hâli: taşındıysa kurtulur, bölük çok kan verdiyse yaralı döner. Ölmez. */
export function yoldasSonu(m: Meydan, s: Sim): Meydan["yoldasHal"] {
  if (!m.yoldas) return undefined; if ((s.son?.manga?.[2] || 0) > 0) return "kurtuldu"; const b = s.b[Math.max(0, s.ben)]; return b.er < b.er0 * 0.62 || !sagMi(b) ? "yarali" : "yanda";
}
/** Gün sonu iki orduya bir kez işler: kayıp, yaralı, moral, ikmal. Günlük artık gerekmez. */
export function meydanUygula(w: ArmyWar) {
  const m = w.meydan!, son = m.son!, biz = w[m.taraf], on = w[m.taraf === "a" ? "b" : "a"];
  const isle = (o: ArmyWar["a"], pay: number, moral: number) => {
    const n = Math.min(o.troops, Math.round(o.troops * pay));
    o.troops -= n; o.wounded = (o.wounded || 0) + Math.round(n * 0.6); o.morale = kis(o.morale + moral); o.supplies = kis(o.supplies - 10);
  };
  isle(biz, son.kayip, son.galip === "biz" ? 12 : son.galip === "dusman" ? -18 : -5); isle(on, son.dkayip, son.galip === "dusman" ? 12 : son.galip === "biz" ? -18 : -5);
  delete m.k; m.gunluk = []; m.t = 0;
}
/** Ay dönerken yarım kalmış gün subayların emriyle kapanır; kapatmak yenilgiden kaçış değildir. */
export function meydanTamamla(w: ArmyWar): boolean {
  const m = w.meydan; if (!m || m.son) return false;
  if (!m.k) { m.son = { galip: "yok", bozgun: false, kayip: 0, dkayip: 0 }; return false; }
  const s = subaylaraBirak(meydanYurut(m)); m.son = meydanOzet(s, w, m.taraf); m.yoldasHal = yoldasSonu(m, s); meydanUygula(w);
  return true;
}
/** Vâris geçişi: atanın günü kapanır. Sonucu belli olan muharebe savaşı bağlamayı sürdürür, yarım kalan yeniden açılmaz. */
export function meydanMiras(w: ArmyWar, tur: number): ArmyWar["meydan"] {
  const m = w.meydan; if (!m) return undefined;
  return { v: 2, tur: m.tur - tur, nesil: m.nesil, taraf: m.taraf, rol: m.rol, gunluk: [], t: 0, son: m.son ?? { galip: "yok", bozgun: false, kayip: 0, dkayip: 0 } };
}

const sayi = (x: unknown, lo: number, hi: number): x is number => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
const ikili = (x: unknown, lo: number, hi: number) => Array.isArray(x) && x.length === 2 && x.every(n => sayi(n, lo, hi));
const EMIRLER = ["git", "saldir", "tut", "atis", "cekil", "serbest", "manga"];
const kurSaglam = (k: Kurulus) => !!k && sayi(k.tohum, 0, 0xffffffff) && ARAZILER.includes(k.yer) && ikili(k.er, 1, 1e6) && ikili(k.moral, 0, 100) && ikili(k.ikmal, 0, 100) && Array.isArray(k.huy) && k.huy.length === 2 && k.huy.every(h => HUYLAR.includes(h)) && sayi(k.kesif, 0, 2) && (k.saldiran === 0 || k.saldiran === 1) && [...ROLLER, "yok"].includes(k.oyuncu);
/** Bozuk kayıt muharebeyi düşürür, savaşı düşürmez. Eski safhalı muharebenin sonucu korunur; yarım kalmışı yeni meydanda baştan açılır (`kur`). */
export function repairMeydan(raw: unknown, turn: number, kur: (taraf: "a" | "b", rol: Rol, tohum: number) => Kurulus | undefined): Meydan | undefined {
  const m = raw as Meydan & { rng_state?: number }; if (!m || typeof m !== "object") return undefined;
  const eskiRol = m.rol as string, rol: Rol = eskiRol === "er" ? "manga" : eskiRol === "komutan" ? "birlik" : m.rol;
  if (!sayi(m.tur, -1e6, turn) || !sayi(m.nesil, 0, 1e6) || !["a", "b"].includes(m.taraf) || !ROLLER.includes(rol)) return undefined;
  const s = m.son; if (s && (!["biz", "dusman", "yok"].includes(s.galip) || !sayi(s.kayip, 0, 1) || !sayi(s.dkayip, 0, 1))) return undefined;
  if (s) { // özetin süs alanları bozuksa yalnız o alan düşer
    if (s.dusen && !ikili(s.dusen, 0, 1e6)) delete s.dusen; if (s.bey && !ikili(s.bey, 0, 9)) delete s.bey; if (s.enIyi && !TURLER.includes(s.enIyi)) delete s.enIyi; if (s.manga && !(Array.isArray(s.manga) && s.manga.length === 4 && s.manga.every(n => sayi(n, 0, 999)))) delete s.manga;
  }
  const ortak = { v: 2 as const, tur: m.tur, nesil: m.nesil, taraf: m.taraf, rol, ...(typeof m.yoldas === "string" ? { yoldas: m.yoldas, ...(["yanda", "kurtuldu", "yarali"].includes(m.yoldasHal as string) ? { yoldasHal: m.yoldasHal } : {}) } : {}) };
  if (s) { const gan = repairGanimet(m.gan), pay = gan && repairPay(m.pay), karar = PAY_KARARLARI[rol].includes(m.karar as PayKarari) ? m.karar : undefined; return { ...ortak, gunluk: [], t: 0, son: s, ...(gan ? { gan } : {}), ...(pay ? { pay } : {}), ...(karar ? { karar } : {}), ...(repairBedel(m.bedel) ? { bedel: repairBedel(m.bedel) } : {}) }; }
  if (m.v !== 2) { const k = sayi(m.rng_state, 1, 0xffffffff) ? kur(m.taraf, rol, m.rng_state) : undefined; return k ? { ...ortak, rol: k.oyuncu as Rol, k, gunluk: [], t: 0 } : undefined; }
  if (!kurSaglam(m.k!) || !sayi(m.t, 0, GECE + 1) || !Array.isArray(m.gunluk) || m.gunluk.length > EN_COK_EMIR) return undefined;
  if (!m.gunluk.every(e => e && sayi(e.t, 0, m.t) && Array.isArray(e.b) && e.b.length <= 20 && e.b.every(n => sayi(n, 0, 40)) && EMIRLER.includes(e.e) && [e.x, e.y, e.h].every(n => n === undefined || sayi(n, -100, 100)))) return undefined;
  return { ...ortak, k: m.k, gunluk: m.gunluk, t: m.t };
}
