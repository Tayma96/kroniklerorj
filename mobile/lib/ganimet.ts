// Meydanın ganimeti ve payı. Sayılar meydanda olandan çıkar: düşen birliğin türü, kırılan birliğin eri, ayakta kalan atlımız,
// devrilen sancak, girilen ordugâh. Saf ve tohumlu: aynı gün aynı ganimeti, aynı payı verir; kaydı yeniden açmak zarı yenilemez.
import type { MeydanSon, Rol } from "./meydan";
import { NITELIK, sagMi, type Birlik, type Sim, type Tur } from "./meydan-sim";
import { ITEMS } from "./world";

export interface Ganimet { silah: number; zirh: number; at: number; esir: number; ordugah: number; sancak?: true }
/** akce: oyuncunun payı (hükümdarda beşte bir) · esya: payın eşya parçası · at: atı olmayan atlı komutana bir at. */
export interface Pay { akce: number; esya?: string; at?: true }
export type PayKarari = "al" | "aile" | "besli" | "asker" | "hazine";
export const PAY_KARARLARI: Record<Rol, PayKarari[]> = { manga: ["al", "aile"], birlik: ["al", "aile"], kol: ["al", "aile"], ordu: ["besli", "asker", "hazine"] };
/** Payın bütüne oranı. Beşte bir hükümdarındır; kalanı ordu bölüşür, komuta büyüdükçe pay büyür. */
export const PAY_ORANI: Record<Rol, number> = { manga: 0.05, birlik: 0.11, kol: 0.16, ordu: 0.2 };
export const HAZINE_KATI = 2; // askerin payını kısan hükümdar beşte iki alır
const kis01 = (n: number) => Math.max(0, Math.min(1, n));
const DEGER = { silah: 1, zirh: 2.2, at: 5, esir: 1.6 };

/** Kazanılan meydanda ne kaldı. `er`: iki ordunun savaştan önceki eri, `ikmal`: karşı ordunun kileri (0–100). */
export function ganimetTopla(s: Sim, son: Pick<MeydanSon, "galip" | "bozgun" | "dkayip">, dusman: { troops: number; supplies: number }): Ganimet | undefined {
  if (son.galip !== "biz") return undefined;
  const top = s.b.reduce((n, b) => n + (b.yan ? b.er0 : 0), 0), er = dusman.troops / Math.max(1, top); // benzetimdeki bir er kaç kişidir
  const agir = s.b.reduce((n, b) => n + (b.yan ? b.er0 - b.er : 0), 0), dus = agir > 0 ? dusman.troops * son.dkayip / agir : 0; // düşenlerin toplamı orduya işlenen kayıptır
  const biz = s.b.filter(b => !b.yan && sagMi(b)), yakin = (b: Birlik, f: (u: number, a: boolean) => number) => biz.reduce((m, a) => Math.max(m, f(Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2), NITELIK[a.tur].at)), 0);
  let silah = 0, zirh = 0, at = 0, esir = 0;
  for (const b of s.b) if (b.yan) {
    const n = (b.er0 - b.er) * dus, kacan = sagMi(b) ? 0 : b.er * er, binekli = NITELIK[b.tur].at;
    // Kaçana yetişen birlik esir alır; atlı uzaktan yetişir, yaya ancak burnunun dibindekini. Yetişen yoksa dağılıp giderler.
    const tut = yakin(b, (u, atli) => Math.max(0, atli ? 0.34 * (1 - u / 34) : 0.2 * (1 - u / 15))) * (binekli ? 0.35 : 1);
    silah += n * 0.7 + kacan * (0.04 + tut); // kaçan ağırlığını atar, yakalanan silahını verir
    zirh += n * (b.tur === "agiratli" || b.tur === "sancak" ? 0.8 : b.tur === "mizrak" ? 0.25 : 0.05) + kacan * tut * 0.2;
    if (binekli) at += n * 0.4 + kacan * tut * 0.6;
    esir += kacan * tut;
  }
  // Ordugâh karşı hattın ardındadır: oraya kadar yürüyen her birlik payını artırır.
  const varan = biz.reduce((n, b) => n + kis01((b.y - 4) / 22), 0) / 5, bey = s.b.find(b => b.yan === 1 && b.tur === "sancak");
  const y = Math.round, sancak = !!bey && son.bozgun && (!sagMi(bey) || yakin(bey, (u, atli) => u < (atli ? 11 : 9.5) ? 1 : 0) > 0); // bozgunda sancağa yetişen birlik onu alır
  return { silah: y(silah), zirh: y(zirh), at: y(at), esir: y(esir), ordugah: son.bozgun ? y(dusman.troops * (0.06 + dusman.supplies * 0.0024) * Math.min(1, varan)) : 0, ...(sancak ? { sancak: true as const } : {}) };
}
/** Bütün ganimetin taban akçesi (çağın parasına çevrilmeden). */
export const ganimetDegeri = (g: Ganimet) => Math.round(g.silah * DEGER.silah + g.zirh * DEGER.zirh + g.at * DEGER.at + g.esir * DEGER.esir + g.ordugah);
/** Karşı beyin hazinesinden çıkan kısım: ordugâhın kesesi ve esirlerin fidyesi. Silah, zırh ve at düşenlerindir. */
export const hazinedenCikan = (g: Ganimet) => Math.round(g.ordugah + g.esir * DEGER.esir);

const PARCA: Record<Tur, string[]> = {
  mizrak: ["kalkan", "mizrak", "deri_baslik"], azap: ["deri_zirh", "kilic", "savas_balta"], okcu: ["yay", "hancer", "deri_eldiven"],
  atliokcu: ["yay", "deri_baslik", "deri_zirh"], agiratli: ["demir_migfer", "zincir_zirh", "celik_kilic"], sancak: ["zincir_eldiven", "tolga", "yatagan"],
};
const EN_PAHALI: Record<Rol, number> = { manga: 28, birlik: 48, kol: 84, ordu: 0 }; // parçanın satış değeri rütbeyi aşmaz
/** Oyuncunun payı. `sahip`: elinde olan eşya yeniden verilmez; uygunu yoksa payın tamamı akçedir. */
export function payHesapla(s: Sim, g: Ganimet, rol: Rol, sahip: (id: string) => boolean, atsiz: boolean, para: number): Pay {
  const akce = Math.max(1, Math.round(ganimetDegeri(g) * PAY_ORANI[rol] * para)), atVar = atsiz && g.at > 0 && (rol === "birlik" || rol === "kol" || rol === "ordu");
  if (rol === "ordu" || atVar) return { akce, ...(atVar ? { at: true as const } : {}) };
  // Parça, düşmanın çok kırıldığı türlerden birinden çıkar.
  const tur: Partial<Record<Tur, number>> = {}; for (const b of s.b) if (b.yan) tur[b.tur] = (tur[b.tur] || 0) + b.er0 - b.er;
  const cok = Math.max(1, ...Object.values(tur)), l = (Object.keys(PARCA) as Tur[]).filter(k => (tur[k] || 0) >= cok * 0.3).flatMap(k => PARCA[k]).filter((id, i, h) => h.indexOf(id) === i && ITEMS[id].sell <= EN_PAHALI[rol] && !sahip(id));
  if (l.length) return { akce, esya: l[(s.k.tohum >>> 3) % l.length] };
  return { akce };
}
/** Bozgunun kişisel bedeli: yalnız oyuncunun kendi birliği dağılırsa (hükümdarda ordu bozulursa). Düzenli çekilende yoktur; ihtimal savaştan önce ekranda yazar. */
export const BOZGUN_ESYA = 30, BOZGUN_ESIR = 10; // yüzde
export const FIDYE: Record<Rol, number> = { manga: 40, birlik: 80, kol: 140, ordu: 0 }; // taban akçe; hükümdarı muhafızları çıkarır
export interface Bedel { at?: string; esya?: string; esir?: true }
export type EsirYolu = "fidye" | "emek" | "hane" | "kac";
/** Günün tohumundan iki yüzde: kaydı yeniden açmak zarı değiştirmez. */
export function bozgunZari(tohum: number): [number, number, number] { const u = (n: number) => { let x = (tohum ^ Math.imul(n, 0x9e3779b1)) | 1; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x = Math.imul(x, 0x2545f491); return ((x ^ x >>> 15) >>> 0) % 100; }; return [u(1), u(2), u(3)]; }
export function repairBedel(b: unknown): Bedel | undefined {
  const x = b as Bedel; if (!x || typeof x !== "object") return undefined; const r: Bedel = { ...(typeof x.at === "string" && x.at.length <= 40 ? { at: x.at } : {}), ...(typeof x.esya === "string" && Object.prototype.hasOwnProperty.call(ITEMS, x.esya) ? { esya: x.esya } : {}), ...(x.esir === true ? { esir: true as const } : {}) };
  return Object.keys(r).length ? r : undefined;
}
const tam = (x: unknown, hi: number): x is number => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= hi;
/** Bozuk ganimet ya da pay kaydı düşer; savaşın sonucu etkilenmez. */
export function repairGanimet(g: unknown): Ganimet | undefined {
  const x = g as Ganimet; if (!x || typeof x !== "object" || ![x.silah, x.zirh, x.at, x.esir, x.ordugah].every(n => tam(n, 20000))) return undefined;
  return { silah: x.silah, zirh: x.zirh, at: x.at, esir: x.esir, ordugah: x.ordugah, ...(x.sancak === true ? { sancak: true as const } : {}) };
}
export function repairPay(p: unknown): Pay | undefined {
  const x = p as Pay; if (!x || typeof x !== "object" || !tam(x.akce, 1e6)) return undefined;
  return { akce: x.akce, ...(typeof x.esya === "string" && Object.prototype.hasOwnProperty.call(ITEMS, x.esya) ? { esya: x.esya } : {}), ...(x.at === true ? { at: true as const } : {}) };
}
