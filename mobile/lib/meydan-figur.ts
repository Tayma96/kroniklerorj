// Canlı meydanın görünen yüzü: benzetimdeki birlikleri tek tek askerlere, izlere ve araziye açar. Yalnız görüntü; sonucu değiştirmez.
// JS tarafı saniyede 10 kare üretir (adımla birlikte), arayüz iş parçacığı iki kare arasını doldurur (kareCiz).
import { ADIM, dereY, kaciyor, NITELIK, sudaMi, type Birlik, type Sim, type Tur, type Yer } from "./meydan-sim";
import { BAS_OLCEK, BAS_YERI, GOLGE_OLCEK, YAPRAK, YAPRAK_BAS as B0 } from "./meydan-yaprak";

interface Figur { b: number; yuva: number; x: number; y: number; vx: number; vy: number; dusman: number; diri: boolean; r1: number; r2: number; alfa: number; bak: number }
export interface Kare { t: number; f: number[]; sira: number[]; s: number[]; /** Oyuncunun kendisi (er; −1 yok) ve sırtında yaralı var mı. */ er: number; tasi: boolean }
export const F_BOY = 5, S_BOY = 13; // figür: x,y,yön,durum,saydamlık · birlik: x,y,moral,er oranı,saydamlık,durum,bakış x,bakış y,emir türü,emir x,emir y,emir hedefi,sancak (0 dik · 0–1 devriliyor · 2 yok)
export type Mevsim = "bahar" | "yaz" | "kis";
export interface Sahnem {
  sim: Sim; mevsim: Mevsim; fig: Figur[]; cins: number[]; tur: number[]; doga: number[]; etki: number[]; yerde: number[]; sars: [number, number, number, number]; sancak: number[]; tohum: number; gor: number[]; ben: number; coskun: number[]; er: number;
  asil: Sim; zafer: number; bosat: { x: number; y: number; vx: number; vy: number; alfa: number }[]; // son andan sonraki görüntü `sim`in kopyasında akar, kayda karışmaz · süvarisini yitiren atlar
}
export const E_BOY = 8; // etki: tür,x0,y0,x1,y1,başlangıç adımı,ömür,boy
export const Y_BOY = 7; // iz: hücre,x,y,adım,savrulma x,savrulma y,tür (0 düşen · 1 kırık sancak · 2 saplı ok · 3 çiğnenmiş toprak)
const D_BOY = 6; // doğa: hücre,gölge hücresi (−1 yok),x,y,ölçek,ton

const BOS_AT = 5; // aynı anda en çok bu kadar boş at koşar
const SIRA: Record<Tur, number> = { mizrak: 3, azap: 3, okcu: 2, atliokcu: 2, agiratli: 2, sancak: 2 };
export const TUR_NO: Record<Tur, number> = { mizrak: 0, azap: 1, okcu: 2, atliokcu: 3, agiratli: 4, sancak: 5 };
/** Figür türü: 0 ağır atlı · 1 atlı okçu · 2 mızraklı · 3 azap · 4 okçu · 5 bey; +8 düşman */
const CINS: Record<Tur, number> = { agiratli: 0, sancak: 0, atliokcu: 1, mizrak: 2, azap: 3, okcu: 4 };
const kis = (n: number, lo: number, hi: number) => n < lo ? lo : n > hi ? hi : n;
function zar(s: { tohum: number }) { s.tohum = Math.imul(s.tohum ^ s.tohum >>> 15, 2246822519) + 0x6d2b79f5 | 0; let x = s.tohum; x ^= x >>> 13; x = Math.imul(x, 3266489917); return ((x ^ x >>> 16) >>> 0) / 4294967296; }

// ── Kamera ve arazi ── gerçek perspektif: uzak küçülür, geri açılınca ufuk görünür
export const EGIK = 0.6947, DIK = 0.72, PER = 1 / 74; // bakış yatıklığı · boyun ekrandaki payı · metre başına küçülme
/** Arazinin yüksekliği (metre): sırt, dere yatağı, ufka doğru yükselen tepeler. yer: 0 ova · 1 tepe · 2 dere · 3 orman */
export function yukseklik(yer: number, x: number, y: number): number {
  "worklet";
  let h = 0.35 * Math.sin(x * 0.13 + y * 0.07) + 0.3 * Math.sin(y * 0.17 - x * 0.05);
  if (yer === 1) { const k = Math.max(0, 1 - Math.abs(y + 1.2 * Math.sin(x * 0.09)) / 10.5); h += 6.4 * k * k * (3 - 2 * k); }
  const u = Math.max(0, y - 50) / 60, a = Math.max(0, Math.abs(x) - 44) / 30;
  return h + u * u * 7 + (u > 0 ? Math.min(1, u) * 5 * (0.6 + Math.sin(x * 0.055 + 1.3) + 0.5 * Math.sin(x * 0.12 + y * 0.03)) : 0) + a * a * 3;
}
export const YER_NO: Record<Yer, number> = { ova: 0, tepe: 1, dere: 2, orman: 3 };
/** Ekrandan toprağa (dokunma için; arazi yüksekliği küçük olduğundan yok sayılır). */
export function toprakta(X: number, Y: number, kx: number, ky: number, kz: number, en: number, oy: number): [number, number] {
  "worklet";
  const d = kz * EGIK / PER, s = Math.max(kz * 0.12, kz * (Y - oy + d) / d); return [kx + (X - en / 2) / s, ky + (kz / s - 1) / PER];
}
export function ekranda(x: number, y: number, h: number, kx: number, ky: number, kz: number, en: number, oy: number): [number, number, number] {
  "worklet";
  const s = kz / Math.max(0.3, 1 + PER * (y - ky)), d = kz * EGIK / PER; return [en / 2 + (x - kx) * s, oy - d + d * s / kz - h * s * DIK, s];
}

/** Yuvanın birlik içindeki yeri: yan ve geri (metre). */
function yuvaYeri(b: Birlik, yuva: number, n: number): [number, number] {
  const at = NITELIK[b.tur].at, sira = SIRA[b.tur], en = Math.max(2, Math.ceil(n / sira)), s = Math.floor(yuva / en), bu = Math.min(en, n - s * en);
  return [(yuva % en - (bu - 1) / 2) * (at ? 1.95 : 1.36) + (s % 2 ? 0.4 : 0), s * (at ? 2.9 : 1.75) - (sira - 1) * (at ? 1.45 : 0.87)];
}
const onSaf = (b: Birlik, yuva: number, n: number) => yuva < Math.max(2, Math.ceil(n / SIRA[b.tur]));

/** Meydanın ağacı, çalısı, kayası, otu ve ufuktaki çadırlar: tohumdan, her kuruluşta aynı yerde. */
function dogaKur(sim: Sim, mevsim: Mevsim, alinan = 0): number[] {
  const z = { tohum: sim.k.tohum ^ 0x5bd1 }, yer = sim.k.yer, l: number[] = [], bas = B0[`doga.${mevsim}`]; // agac0 agac1 servi cali0 cali1 kaya0 kaya1 | gölgeleri | ot0-2
  const koy = (i: number, x: number, y: number, o: number) => { if (yer === "dere" && Math.abs(y - dereY(x)) < 4.4 && i < 7) return; l.push(bas + (i < 7 ? i : i + 7), i < 7 ? bas + 7 + i : -1, x, y, o * (0.85 + zar(z) * 0.35), Math.floor(zar(z) * 3)); };
  const yan = () => zar(z) * 2 - 1;
  for (let i = 0; i < 130; i++) { const x = yan() * 40, y = -40 + zar(z) * 90; koy(7 + Math.floor(zar(z) * 3), x, y, 1.15); }
  for (let i = 0; i < 16; i++) { const s = yan(); koy(3 + Math.floor(zar(z) * 2), Math.sign(s) * (17 + Math.abs(s) * 22), -38 + zar(z) * 84, 1.2); }
  for (let i = 0; i < 9; i++) koy(5 + Math.floor(zar(z) * 2), yan() * 34, -36 + zar(z) * 80, 1);
  if (yer === "orman") for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1; koy(zar(z) < 0.3 ? 2 : Math.floor(zar(z) * 2), s * (27 + zar(z) * 17), -42 + zar(z) * 92, 1.15); }
  else for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; koy(Math.floor(zar(z) * 2), s * (33 + zar(z) * 12), -40 + zar(z) * 92, 1.1); }
  if (yer === "tepe") for (let i = 0; i < 13; i++) koy(5 + Math.floor(zar(z) * 2), yan() * 36, yan() * 3, 1.35);
  if (yer === "dere") for (let i = 0; i < 60; i++) { const x = yan() * 42, s = zar(z) < 0.5 ? 1 : -1; koy(7 + Math.floor(zar(z) * 3), x, dereY(x) + s * (3.5 + zar(z) * 1.3), 1.5); }
  for (let i = 0; i < 40; i++) { const x = yan() * 80, y = 56 + zar(z) * 90; koy(zar(z) < 0.45 ? 2 : Math.floor(zar(z) * 2), x, y, 1.15); } // köyün ağaçları
  // Önceki savaşlarda alınan düşman sancakları bizim beyin ardında dikili durur (en çok üçü)
  const bey = sim.b.find(b => b.yan === 0 && b.tur === "sancak"); if (bey) for (let i = 0; i < Math.min(3, alinan); i++) l.push(B0.sancak + 8, -1, bey.x + [0, -4.2, 4.2][i], bey.y - 6.5 - (i ? 1.2 : 0), 0.95, 0);
  // Ordugâhlar: ortada otağ; çadırlar yer buldukça kurulmuş, boyu ve baktığı yön birbirini tutmaz
  for (const s of [0, 1]) {
    const c = B0.cadir + s * 4, g = s ? 1 : -1, kon: [number, number][] = [[yan() * 1.6, 3]]; l.push(c + 1, c + 9, kon[0][0], g * 48.5, 1.45, 0);
    for (let i = 0; i < 10; i++) for (let d = 0; d < 14; d++) {
      const x = (i % 2 ? 1 : -1) * (3 + zar(z) * (i < 6 ? 11 : 21)), y = -1 + zar(z) * 9.5, tr = Math.floor(zar(z) * 3); if (kon.some(([a, b], n) => Math.hypot(a - x, (b - y) * 1.15) < (n ? 3.6 : 5.6))) continue;
      kon.push([x, y]); l.push(c + (tr ? tr + 1 : 0), c + (tr ? tr + 9 : 8), x, g * (45.5 + y), 1.02 + zar(z) * 0.4, 0); break;
    }
  }
  return l;
}

export function sahneAc(sim: Sim, mevsim: Mevsim = "yaz", ben = -1, alinan = 0): Sahnem {
  const s: Sahnem = { sim, mevsim, fig: [], cins: [], tur: sim.b.map(b => TUR_NO[b.tur]), doga: dogaKur(sim, mevsim, alinan), etki: [], yerde: [], sars: [-999, 0, 0, 0], sancak: sim.b.map(() => 1), tohum: sim.k.tohum | 1, gor: sim.b.map(b => b.yan === 0 || b.gorunur ? 1 : 0), ben, coskun: sim.b.map(() => -99), er: -1, asil: sim, zafer: 0, bosat: [] };
  for (const b of sim.b) {
    const n = kis(Math.round(b.er0 / 8.5), NITELIK[b.tur].at ? 8 : 10, 21);
    for (let i = 0; i < n; i++) { const [a, g] = yuvaYeri(b, i, n); s.fig.push({ b: b.i, yuva: i, x: b.x + b.fy * a - b.fx * g, y: b.y - b.fx * a - b.fy * g, vx: 0, vy: 0, dusman: -1, diri: true, r1: zar(s) * 2 - 1, r2: zar(s) * 2 - 1, alfa: 1, bak: b.yan ? 4 : 0 });
      s.cins.push((b.yan ? 8 : 0) + (b.i === ben && i === Math.floor(Math.ceil(n / SIRA[b.tur]) / 2) && NITELIK[b.tur].at ? 5 : CINS[b.tur])); }
  }
  for (let i = 0; i < BOS_AT; i++) s.cins.push(6);
  if (sim.manga) { const l = s.fig.filter(f => f.b === sim.manga!.b), en = Math.ceil(l.length / SIRA[sim.b[sim.manga.b].tur]); s.er = s.fig.indexOf(l[en >> 1]); }
  return s;
}
const etkiKoy = (s: Sahnem, ...e: number[]) => { if (s.etki.length < E_BOY * 190) s.etki.push(...e); };
const izKoy = (s: Sahnem, ...e: number[]) => { s.yerde.push(...e); };

/** Meydanda kalanların yeri: ganimet düştüğü yerden toplanır, dönmeyenlerin kandili düştükleri yerde yanar. */
export function dusenYerler(s: Sahnem) {
  const q = { er: [] as [number, number][], at: [] as [number, number][], sancak: [] as [number, number][], biz: [] as [number, number][] };
  for (let i = 0; i < s.yerde.length; i += Y_BOY) { const h = s.yerde[i], p: [number, number] = [s.yerde[i + 1], s.yerde[i + 2]]; if (s.yerde[i + 6] === 1) { if (h === B0.kirik + 1) q.sancak.push(p); } else if (s.yerde[i + 6] === 0) { const k = h - B0.yer; if (k >= 0 && k < 4) q.biz.push(p); else if (k < 8) (k === 7 ? q.at : q.er).push(p); } }
  return q;
}
/** Muharebe bitince birkaç saniye daha: yenilen kaçar, sancakları devrilir; yenen durur, kılıçlar havaya kalkar. Hesap değişmez. */
export function sahneSon(s: Sahnem): boolean {
  const son = s.asil.son; if (!son || son.galip === "yok") return false; const yenen = son.galip === "biz" ? 0 : 1;
  if (!s.zafer) {
    s.zafer = s.asil.t; s.sim = { ...s.asil, b: s.asil.b.map(b => ({ ...b, temas: 0 })), olay: [] };
    for (const b of s.sim.b) { if (kaciyor(b)) continue; if (b.yan === yenen) { b.hal = "bekle"; b.emir = "serbest"; b.hiz = 0; } else if (son.sebep === "boru") { b.hal = "yuru"; b.emir = "serbest"; } else { b.hal = "kac"; if (s.sancak[b.i] === 1) s.sim.olay.push({ k: "kac", b: b.i }); } }
  } else s.sim.olay.length = 0;
  if (s.sim.t - s.zafer > 60) return false; s.sim.t++;
  for (const b of s.sim.b) if (b.yan !== yenen && b.hal !== "kirik" && b.hal !== "bekle") { const yon = b.yan ? 1 : -1; b.hiz = b.hal === "yuru" ? 1.3 : NITELIK[b.tur].at ? 5 : 3.4; b.fx = 0; b.fy = yon; b.y += yon * b.hiz / ADIM; }
  return true;
}
/** Benzetim bir adım ilerledikten sonra çağrılır. */
export function sahneAdim(s: Sahnem) {
  const { sim } = s, t = sim.t, say = sim.b.map(() => 0), itis: [number, number, number, number][] = [];
  for (const f of s.fig) if (f.diri) say[f.b]++;
  for (const o of sim.olay) if (o.k === "carp" && o.g > 0.5) { const a = sim.b[o.b], h = sim.b[o.h], d = Math.hypot(h.x - a.x, h.y - a.y) || 1; itis[o.h] = [(h.x - a.x) / d, (h.y - a.y) / d, o.g, a.i]; }
  // Düşenler: birlik eridikçe önce dövüşenler eksilir; arkadaki boş yeri doldurur
  for (const b of sim.b) {
    const uye = s.fig.filter(f => f.b === b.i && f.diri), hedef = b.er <= 0 ? 0 : Math.ceil(b.er / b.er0 * s.fig.filter(f => f.b === b.i).length), it = itis[b.i];
    s.gor[b.i] += kis((b.yan === 0 || b.gorunur || sim.son ? 1 : 0) - s.gor[b.i], -0.12, 0.12);
    for (let k = uye.length - hedef; k > 0 && uye.length; k--) {
      const ol = uye.length > 1 && s.er >= 0 ? uye.filter(f => f !== s.fig[s.er]) : uye, on = ol.filter(f => f.dusman >= 0 && s.cins[s.fig.indexOf(f)] % 8 !== 5), aday = on.length ? on : ol, o = aday[Math.floor(zar(s) * aday.length)]; uye.splice(uye.indexOf(o), 1); o.diri = false; say[b.i]--;
      const bos = NITELIK[b.tur].at && s.bosat.length < BOS_AT && s.gor[b.i] > 0.3 && zar(s) < 0.45; if (bos) s.bosat.push({ x: o.x, y: o.y, vx: (o.x < 0 ? -1 : 1) * (0.5 + zar(s) * 0.12), vy: (b.yan ? 1 : -1) * (0.1 + zar(s) * 0.12), alfa: 1 });
      if (s.gor[b.i] > 0.3) { const sv = it ? 1.6 + zar(s) * 1.6 : 0.5; const dx = it ? it[0] * sv : -b.fx * sv, dy = it ? it[1] * sv : -b.fy * sv; izKoy(s, B0.yer + b.yan * 4 + (!bos && NITELIK[b.tur].at && zar(s) < 0.75 ? 3 : b.tur === "okcu" || b.tur === "atliokcu" ? 2 : b.tur === "azap" ? 1 : 0), o.x + dx, o.y + dy, t, dx, dy, 0); }
      const son = uye.reduce((m, f) => f.yuva > m.yuva ? f : m, uye[0]); if (son && son.yuva > o.yuva) { if (s.er >= 0 && son === s.fig[s.er]) continue; son.yuva = o.yuva; }
    }
    if (it) for (const f of uye) if (onSaf(b, f.yuva, uye.length)) { const g = it[2] * (0.1 + zar(s) * 0.16); f.vx += it[0] * g; f.vy += it[1] * g; }
  }
  for (const o of sim.olay) {
    if (o.k === "ok") {
      const a = sim.b[o.b], h = sim.b[o.h], atan = s.fig.filter(f => f.b === a.i && f.diri), d = Math.hypot(h.x - a.x, h.y - a.y), sure = 7 + d * 0.36, n = Math.min(11, atan.length); if (s.gor[a.i] < 0.3 && s.gor[h.i] < 0.3) continue;
      etkiKoy(s, 8, a.x, a.y, h.x, h.y, t + 1, sure + 2, 3.4); // ok bulutunun yerdeki gölgesi
      for (let i = 0; i < n; i++) { const f = atan[Math.floor(zar(s) * atan.length)], w = zar(s) * 10 - 5, g = zar(s) * 5 - 2.5; etkiKoy(s, 6, f.x, f.y, h.x + h.fy * w - h.fx * g, h.y - h.fx * w - h.fy * g, t + zar(s) * 4, sure, 3 + d * 0.2); }
    } else if (o.k === "carp") {
      const a = sim.b[o.b], h = sim.b[o.h], x = (a.x + h.x) / 2, y = (a.y + h.y) / 2; if (s.gor[a.i] < 0.3 && s.gor[h.i] < 0.3) continue;
      if (o.g > 0.55) s.sars = [t, Math.min(1.4, o.g), x, y];
      for (let i = 0; i < (o.g > 0.5 ? 12 : 4); i++) toz(s, x + h.fy * (zar(s) * 9 - 4.5), y - h.fx * (zar(s) * 9 - 4.5), 1.7 + zar(s) * 1.2, 11 + zar(s) * 7);
      for (let i = 0; i < 6; i++) etkiKoy(s, i % 2 ? 7 : 5, x + h.fy * (zar(s) * 8 - 4), y - h.fx * (zar(s) * 8 - 4), 0, 0, t + i * 0.7, 4, 1.5);
    } else if (o.k === "kac") { s.sancak[o.b] = -t; for (const d of sim.b) if (d.yan !== sim.b[o.b].yan && !kaciyor(d) && Math.hypot(d.x - sim.b[o.b].x, d.y - sim.b[o.b].y) < 16) s.coskun[d.i] = t; }
    else if (o.k === "topla") s.sancak[o.b] = 1;
  }
  // Bozulan birliğin sancağı devrilir, düştüğü yerde kalır
  for (const b of sim.b) if (s.sancak[b.i] < 0 && t + s.sancak[b.i] >= 8) { s.sancak[b.i] = 0; if (s.gor[b.i] > 0.3) izKoy(s, B0.kirik + b.yan, b.x + (b.yan ? 0 : 0), b.y, t - 9, 0, 0, 1); }
  // Askerler
  for (let i = 0; i < s.fig.length; i++) {
    const f = s.fig[i]; if (!f.diri) continue; const b = sim.b[f.b], at = NITELIK[b.tur].at, kac = kaciyor(b), n = say[b.i];
    const [a, g] = yuvaYeri(b, f.yuva, n), dag = (100 - b.duzen) / 100, yay = kac ? 3.4 : 0.2 + dag * 0.8;
    let hx = b.x + b.fy * a - b.fx * g + f.r1 * yay * (kac ? 1.6 : 1), hy = b.y - b.fx * a - b.fy * g + f.r2 * yay;
    if (b.temas > 0 && !kac && (onSaf(b, f.yuva, n) || f.r1 > 0.45)) { // yalnız ön saf karışır; arka saf düzenini korur, birliğin sınırı okunur
      if ((t + i) % 4 === 0 || f.dusman >= 0 && !s.fig[f.dusman].diri) {
        f.dusman = -1; let m = at ? 5.6 : 4.2; m *= m;
        for (let j = 0; j < s.fig.length; j++) { const e = s.fig[j]; if (!e.diri || sim.b[e.b].yan === b.yan) continue; const dx = e.x - f.x, dy = e.y - f.y, d = dx * dx + dy * dy; if (d < m) { m = d; f.dusman = j; } }
      }
      if (f.dusman >= 0) { const e = s.fig[f.dusman], dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, r = (at ? 2 : 1.45) + 0.4 * Math.sin(t * 0.55 + f.r1 * 9); hx = hx * 0.45 + (e.x + dx / d * r) * 0.55; hy = hy * 0.45 + (e.y + dy / d * r) * 0.55; }
      else { hx += b.fx * 0.9; hy += b.fy * 0.9; }
    } else f.dusman = -1;
    const el = manga(s, i); if (el) { // erin mangası kendi hamlesini yapar: öne atılır, yarayı geriye taşır
      const [h, q] = el, ileri = h === 1 ? 3.4 * Math.sin(Math.min(1, q / 20) * 3.14) : h === 2 && i === s.er ? -9 * Math.min(1, (q < 24 ? q : 48 - q) / 16) : h === 3 && i === s.er ? -11 : 0; hx += b.fx * ileri; hy += b.fy * ileri; if (ileri < 0) f.dusman = -1;
    }
    const enCok = (b.hal === "kirik" ? 7 : b.hiz * 1.3 + (at ? 2.8 : 1.9)) / ADIM;
    if (b.hal === "kirik") { hy = f.y - (b.yan ? -1 : 1) * 6; hx = f.x + f.r1 * 2; f.alfa = Math.max(0, f.alfa - 0.05); }
    let vx = (hx - f.x) * 0.34, vy = (hy - f.y) * 0.34; const v = Math.hypot(vx, vy); if (v > enCok) { vx *= enCok / v; vy *= enCok / v; }
    f.vx += (vx - f.vx) * 0.42; f.vy += (vy - f.vy) * 0.42; f.x += f.vx; f.y += f.vy;
  }
  s.bosat = s.bosat.filter(a => { a.x += a.vx; a.y += a.vy + 0.05 * Math.sin(t * 0.3); if (Math.abs(a.x) > 42) a.alfa -= 0.08; if (t % 3 === 0) toz(s, a.x - a.vx * 3, a.y, 1.1, 9); return a.alfa > 0; });
  // Toz: dörtnalın ardında sütun, yürüyen safta ince; dövüşen hat toprağı kalıcı çiğner
  for (const b of sim.b) {
    if (b.hal === "kirik" || s.gor[b.i] < 0.4) continue; const at = NITELIK[b.tur].at, hizli = b.hiz > (at ? 2.5 : 2.2), yanda = () => zar(s) * 8 - 4;
    if (b.hiz > 0.8 && (hizli ? t % (at ? 1 : 3) === 0 : (t + b.i) % 6 === 0)) { const q = yanda(), r = yanda(); toz(s, b.x - b.fx * 2.6 + b.fy * q, b.y - b.fy * 2.6 - b.fx * q, hizli ? at ? 1.3 + zar(s) * 1.1 : 0.9 : 0.7, hizli ? at ? 16 : 10 : 7); if (at && hizli && t % 3 === 0) etkiKoy(s, 7, b.x - b.fx + b.fy * r, b.y - b.fy - b.fx * r, 0, 0, t, 5, 0.9); }
    if (b.temas && !kaciyor(b)) {
      const q = yanda(), x = b.x + b.fx * 2.1 + b.fy * q, y = b.y + b.fy * 2.1 - b.fx * q;
      if ((t + b.i) % 5 === 0) { etkiKoy(s, 5, x, y, 0, 0, t, 2.5, 1.1); if (zar(s) < 0.6) toz(s, x, y - 0.6, 1.2, 12); }
      if ((t + b.i * 5) % 45 === 0) izKoy(s, B0.etki + 9, x, y, t, 0, 0, 3);
    } else if (at && hizli && (t + b.i) % 9 === 0) izKoy(s, B0.etki + 9, b.x, b.y, t, 0, 0, 3);
  }
  // Süresi dolan etkiler; hedefe varan ok saplanıp kalır
  let j = 0; for (let i = 0; i < s.etki.length; i += E_BOY) {
    if (t < s.etki[i + 5] + s.etki[i + 6]) { for (let k = 0; k < E_BOY; k++) s.etki[j + k] = s.etki[i + k]; j += E_BOY; }
    else if (s.etki[i] === 6 && zar(s) < 0.42) izKoy(s, B0.etki + 6, s.etki[i + 3], s.etki[i + 4], t, 0, 0, 2);
  } s.etki.length = j;
  for (const [tur, cok] of [[2, 130], [3, 70], [0, 150]]) { let n = 0; for (let i = 6; i < s.yerde.length; i += Y_BOY) if (s.yerde[i] === tur) n++; for (let i = 0; n > cok && i < s.yerde.length;) if (s.yerde[i + 6] === tur) { s.yerde.splice(i, Y_BOY); n--; } else i += Y_BOY; }
}
/** Bu asker oyuncunun mangasındaysa sürmekte olan hamle ve kaçıncı adımı (3: sedyede). */
function manga(s: Sahnem, i: number): [number, number] | null {
  const m = s.sim.manga; if (!m || s.er < 0 || i < s.er - 1 || i > s.er + 2 || kaciyor(s.sim.b[m.b])) return null; if (m.yara >= 60) return [3, 0];
  const q = s.sim.t - m.son, h = m.hamle; return h >= 0 && q < (h === 2 ? 48 : h === 1 ? 20 : 30) ? [h, q] : null;
}
function toz(s: Sahnem, x: number, y: number, boy: number, omur: number) { const su = sudaMi(s.sim.k, x, y); if (su && zar(s) < 0.6) return; etkiKoy(s, su ? 3 : s.mevsim === "kis" ? 2 : zar(s) < 0.5 ? 0 : 1, x, y, 0, 0, s.sim.t, omur, boy); }

const HAL = { bekle: 0, yuru: 1, kos: 2, vurus: 3, atis: 4, kac: 5, kirik: 6 } as const, EMIR = { git: 1, saldir: 2, tut: 3, atis: 4, cekil: 5, serbest: 0, manga: 0 } as const;
/** Arayüze giden kare: düz sayılar. Kimlik sırası sabittir ki iki kare arası doldurulabilsin.
 *  Durum: 0 durur · 1 yürür · 2 koşar · 3 dövüşür · 4 yayı gergin · 5 mızrak duvarı · 6 silah inik yürüyüş/hücum · 7 oku bıraktı · 8 zafer narası */
export function kareAl(s: Sahnem): Kare {
  const { sim } = s, f: number[] = [], say: number[] = [], yv = (v: number) => Math.round(v * 100) / 100;
  s.fig.forEach((x, i) => {
    const b = sim.b[x.b], hiz = Math.hypot(x.vx, x.vy) * ADIM, e = x.dusman >= 0 ? s.fig[x.dusman] : null, at = NITELIK[b.tur].at, kac = kaciyor(b);
    const dx = hiz > 1.1 && !e ? x.vx : e ? e.x - x.x : b.fx, dy = hiz > 1.1 && !e ? x.vy : e ? e.y - x.y : b.fy, zf = s.zafer > 0 && !kac && b.yan === (s.asil.son!.galip === "biz" ? 0 : 1), yon = zf && hiz < 1.1 ? [4, 3, 4, 5][i % 4] : (Math.round(Math.atan2(dx, dy) / 0.785398) + 8) % 8; // yenen asker sancağa, oyuncuya döner
    if (yon !== x.bak) { const fark = (yon - x.bak + 8) % 8; x.bak = fark > 1 && fark < 7 && !kac ? (x.bak + (fark < 4 ? 1 : 7)) % 8 : yon; } // atlar ve adamlar yerinde takla atmaz, döner
    const hucum = b.emir === "saldir" && b.hal === "kos" && !kac, ev = (sim.t + b.i * 7) % (at ? 28 : 32), ger = at ? 17 : 13;
    const mh = s.er >= 0 ? manga(s, i) : null, durum = zf ? sim.t - s.zafer > (i * 13) % 18 && (x.yuva + (sim.t >> 4)) % 5 ? 8 : 0 : mh && mh[0] === 0 ? 5 : mh && mh[0] === 1 && mh[1] < 8 ? 6 : e ? 3 : hiz > 0.9 ? hucum || b.tur === "mizrak" && b.emir === "saldir" ? 6 : hiz > 3.4 || kac ? 2 : 1 : b.hal === "atis" ? ev < 4 ? 7 : ev > ger ? 4 : 0 : sim.t - s.coskun[b.i] < 22 && (x.yuva + (sim.t >> 3)) % 3 ? 8 : b.tur === "mizrak" && (b.durdu > 12 && b.emir === "tut" || b.temas > 0) ? 5 : 0;
    f.push(yv(x.x), yv(x.y), x.bak, durum, x.diri ? x.alfa * s.gor[x.b] : 0);
    if (x.diri && x.alfa > 0 && s.gor[x.b] > 0) say.push(i);
  });
  for (let k = 0; k < BOS_AT; k++) { const a = s.bosat[k]; if (a) { say.push(s.fig.length + k); f.push(yv(a.x), yv(a.y), a.vx > 0 ? 0 : 1, 2, a.alfa); } else f.push(0, 0, 0, 0, 0); }
  for (let i = 0; i < s.doga.length / D_BOY; i++) say.push(2000 + i);
  const y = (i: number) => i >= 2000 ? s.doga[(i - 2000) * D_BOY + 3] : f[i * F_BOY + 1]; say.sort((a, b) => y(b) - y(a));
  const tm = s.er >= 0 ? manga(s, s.er) : null;
  return { t: sim.t, f, sira: say, er: s.er, tasi: !!tm && tm[0] === 2 && tm[1] < 26, s: sim.b.flatMap(b => { const h = b.emir === "saldir" && b.hedef >= 0 ? sim.b[b.hedef] : null; return [b.x, b.y, b.moral, b.er / b.er0, s.gor[b.i] * (b.er > 0 && b.hal !== "kirik" ? 1 : 0), HAL[b.hal], b.fx, b.fy, b.oyuncu && !b.subay && !kaciyor(b) ? EMIR[b.emir] : 0, h ? h.x : b.hx, h ? h.y : b.hy, h ? h.i : -1, s.sancak[b.i] === 1 ? 0 : s.sancak[b.i] < 0 ? Math.min(1, (sim.t + s.sancak[b.i]) / 8) : 2]; }) };
}

const BOY_FARK = 0.055; // safta kimi uzun kimi kısa
const EN_COK = 1700, BUY = 1.34, K_BOY = 10;
const FIG_BAS = [B0["0.at.agir"], B0["0.at.okcu"], B0["0.ya.mizrak"], B0["0.ya.azap"], B0["0.ya.okcu"], B0.bey, B0.bosat, 0, B0["1.at.agir"], B0["1.at.okcu"], B0["1.ya.mizrak"], B0["1.ya.azap"], B0["1.ya.okcu"], B0.bey];
// Atlı üst üste iki parçadır: at (don başına ayrı) ve binicisi; her neferin başı da ayrı konur, safta kimse kimseye benzemez
const AT_POZ = [[0, 1, 2, 3, 4, 3, 1, 5], [0, 1, 2, 3, 4, 0, 3], [], [], [], [0, 1, 2, 3, 4, 5]], DONLAR = [0, 2, 1, 0, 3, 0, 2, 1], BAS_BAS = [4, 3, 0, 1, 2, 10];
const G_KAY = B0["g.0.at.agir"] - B0["0.at.agir"], ETKI = B0.etki, YARALI = B0.yer + 1, SANCAK = B0.sancak, IM = B0.im;
/** Figürün o anki duruş karesi. */
function poz(c: number, d: number, k: number, faz: number): number {
  "worklet";
  const dort = Math.floor(k) % 4;
  if (c === 0) return d === 3 ? faz < 0.5 ? 7 : faz < 0.75 ? 5 : 0 : d === 6 ? 5 + dort % 2 : d === 1 || d === 2 ? 1 + dort : d === 8 ? 7 : 0;
  if (c === 1) return d === 4 || d === 7 ? 5 : d === 6 ? 6 : d === 1 || d === 2 ? 1 + dort : d === 3 ? faz < 0.5 ? 1 : 5 : 0;
  if (c === 5) return d === 3 || d === 8 ? faz < 0.55 ? 5 : 0 : d === 1 || d === 2 || d === 6 ? 1 + dort : 0;
  if (c === 6) return dort % 2;
  const ad = dort === 0 ? 1 : dort === 2 ? 2 : 0;
  if (c === 2) return d === 3 ? faz < 0.45 ? 5 : faz < 0.7 ? 6 : 7 : d === 6 ? dort === 0 ? 3 : dort === 2 ? 4 : 5 : d === 5 ? 5 : d === 1 || d === 2 ? ad : d === 8 ? 6 : 0;
  if (c === 3) return d === 3 ? faz < 0.3 ? 0 : faz < 0.6 ? 3 : 4 : d === 8 ? 3 : d === 1 || d === 2 || d === 6 ? ad : 0;
  return d === 4 ? 3 : d === 7 ? 4 : d === 3 ? faz < 0.5 ? 1 : 4 : d === 1 || d === 2 || d === 6 ? ad : 0;
}
export interface Bakis { kx: number; ky: number; kz: number; en: number; boy: number; oy: number; yer: number; an: number; saat: number; golge: boolean }
/** Bir kareyi `cik`e yazar (parça başına 10 sayı: kaynak x,y,en,boy · scos,ssin,tx,ty · saydamlık · ton). [dünya parçası, güneş alan toz, toplam parça] döner; sondakiler sancaklardır. */
export function kareCiz(a: Kare, b: Kare, g: Bakis, cins: number[], tur: number[], yan: number[], secili: number[], doga: number[], etki: number[], yerde: number[], dus: number[], cik: number[], isaret: number[]): [number, number, number] {
  "worklet";
  const { kx, ky, kz, en, boy, oy, yer, an, saat } = g, u = b.t > a.t ? Math.max(0, Math.min(1, (an - a.t) / (b.t - a.t))) : 1, d0 = kz * EGIK / PER; let n = 0;
  const hucre = (h: number, X: number, Y: number, k: number, c: number, si: number, alfa: number, ton: number) => {
    "worklet";
    const q = h * 6, w = YAPRAK[q + 2], hh = YAPRAK[q + 3]; if (n >= EN_COK || alfa <= 0.02 || X < -w * k || X > en + w * k || Y < -20 || Y > boy + hh * k) return;
    const o = n * K_BOY, cc = c * k, ss = si * k, ax = YAPRAK[q + 4], ay = YAPRAK[q + 5];
    cik[o] = YAPRAK[q]; cik[o + 1] = YAPRAK[q + 1]; cik[o + 2] = w; cik[o + 3] = hh; cik[o + 4] = cc; cik[o + 5] = ss; cik[o + 6] = X - (cc * ax - ss * ay); cik[o + 7] = Y - (ss * ax + cc * ay); cik[o + 8] = alfa; cik[o + 9] = ton; n++;
  };
  // yere basan parça: (x, y) toprakta, h metre havada
  const yaz = (h: number, x: number, y: number, hv: number, olc: number, c: number, si: number, alfa: number, ton: number) => {
    "worklet";
    const s = kz / Math.max(0.3, 1 + PER * (y - ky)); hucre(h, en / 2 + (x - kx) * s, oy - d0 + d0 * s / kz - (yukseklik(yer, x, y) + hv) * s * DIK, olc * s / 36, c, si, alfa, ton);
  };
  // 1) İzler: çiğnenmiş toprak, düşenler, saplı oklar, kırık sancaklar
  for (const kat of [3, 0]) for (let i = 0; i < yerde.length; i += 7) {
    const t = yerde[i + 6]; if (kat === 3 ? t !== 3 : t === 3) continue; const f = Math.max(0, Math.min(1, (an - yerde[i + 3]) / (t === 0 ? 6 : 4))), e = 1 - (1 - f) * (1 - f);
    if (t === 3) yaz(yerde[i], yerde[i + 1], yerde[i + 2], 0, 2.1 + (i % 5) * 0.22, Math.cos(i), Math.sin(i), 0.34 * f, 0);
    else if (t === 0) { const dn = (1 - e) * (i % 2 ? 0.9 : -0.9); yaz(yerde[i], yerde[i + 1] - yerde[i + 4] * (1 - e), yerde[i + 2] - yerde[i + 5] * (1 - e), 1.6 * (1 - e) * e * 4 * (yerde[i + 4] * yerde[i + 4] + yerde[i + 5] * yerde[i + 5] > 1.5 ? 1 : 0.2), BUY, Math.cos(dn), Math.sin(dn), 0.4 + 0.6 * f, 3); }
    else yaz(yerde[i], yerde[i + 1], yerde[i + 2], 0, t === 1 ? 1.5 : 0.95, 1, 0, f, 0);
  }
  // 2) Uzun gölgeler: hepsi figürlerin altında kalır
  const adimSaat = an * 0.1, sira = b.sira, sn = sira.length;
  const f1 = a.f, f2 = b.f, hz: number[] = dus; // figürün bu karedeki hücresi (gölge ve gövde aynı duruşu kullanır)
  for (let j = 0; j < sn; j++) {
    const i = sira[j];
    if (i >= 2000) { const q = (i - 2000) * 6; if (doga[q + 1] >= 0) yaz(doga[q + 1], doga[q + 2], doga[q + 3], 0, doga[q + 4] / GOLGE_OLCEK, 1, 0, 0.42, 0); continue; }
    const o = i * 5, c = cins[i] % 8, d = f2[o + 3], hizK = d === 2 || d === 6 ? 11 : 6.5, k = adimSaat * (c < 2 || c === 5 ? hizK * 1.05 : hizK) + i * 0.618, fz = adimSaat * (0.75 + (i % 5) * 0.09) + i * 0.377, p = poz(c, d, k, fz - Math.floor(fz));
    hz[i] = FIG_BAS[cins[i]] + p * (c === 6 ? 2 : 8) + f2[o + 2]; const boy = 1 + BOY_FARK * ((i * 7919 % 13) / 6 - 1);
    if (g.golge) yaz(hz[i] + (c === 6 ? 4 : G_KAY), f1[o] + (f2[o] - f1[o]) * u, f1[o + 1] + (f2[o + 1] - f1[o + 1]) * u, 0, BUY * boy / GOLGE_OLCEK, 1, 0, 0.46 * f2[o + 4], 0);
  }
  for (let i = 0; i < etki.length; i += 8) if (etki[i] === 8) { const f = (an - etki[i + 5]) / etki[i + 6]; if (f > 0 && f < 1) yaz(ETKI + 11, etki[i + 1] + (etki[i + 3] - etki[i + 1]) * f, etki[i + 2] + (etki[i + 4] - etki[i + 2]) * f, 0, etki[i + 7] * (0.8 + f * 0.7), 1, 0, 0.55 * Math.sin(Math.min(1, f * 1.3) * 2.4), 0); }
  // 3) Askerler ve doğa, uzaktan yakına
  for (let j = 0; j < sn; j++) {
    const i = sira[j];
    if (i >= 2000) { const q = (i - 2000) * 6, sal = 0.012 + 0.02 * Math.sin(saat * 1.4 - doga[q + 2] * 0.16); yaz(doga[q] + (doga[q] === SANCAK + 8 ? (Math.floor(saat * 7) + i) % 4 : 0), doga[q + 2], doga[q + 3], 0, doga[q + 4], 1, sal, 1, doga[q + 5]); continue; }
    const o = i * 5, d = f2[o + 3], kos = d === 2 || d === 6, zip = kos && cins[i] % 8 < 2 ? 0.04 * Math.abs(Math.sin(adimSaat * 11 + i)) : d === 8 ? 0.34 * Math.abs(Math.sin(saat * 5 + i)) : 0;
    // Kimse kalıptan çıkmış gibi durmaz: boy ve duruş farkı, bekleyende ağırlık aktarma, dövüşende yüklenme
    const eg = ((i * 104729 % 17) / 8 - 1) * 0.035 + (d === 3 ? 0.07 * Math.sin(adimSaat * 5.2 + i * 2.4) : d < 1 || d === 5 ? 0.014 * Math.sin(saat * 1.1 + i * 1.7) : 0);
    const c = cins[i] % 8, x = f1[o] + (f2[o] - f1[o]) * u, y = f1[o + 1] + (f2[o + 1] - f1[o + 1]) * u, ol = (c === 5 ? BUY * 1.12 : i === b.er ? BUY * 1.08 : BUY) * (1 + BOY_FARK * ((i * 7919 % 13) / 6 - 1)), si = i === b.er ? 0 : eg, al = f1[o + 4] + (f2[o + 4] - f1[o + 4]) * u, tn = i === b.er ? 0 : i % 3, yon = f2[o + 2];
    if (c < 2 || c === 5) yaz(B0.at + (c === 5 ? 4 : DONLAR[(i * 5 + (i >> 3) * 3) % 8]) * 48 + AT_POZ[c][(hz[i] - FIG_BAS[cins[i]]) >> 3] * 8 + yon, x, y, zip, ol, 1, si, al, tn);
    yaz(hz[i], x, y, zip, ol, 1, si, al, tn);
    if (c !== 6) {
      const s = kz / Math.max(0.3, 1 + PER * (y - ky)), k = ol * s / 36, bx = BAS_YERI[hz[i] * 2] * k, byy = BAS_YERI[hz[i] * 2 + 1] * k;
      hucre(B0.bas + (c === 5 ? 320 : (cins[i] >= 8 ? 160 : 0) + BAS_BAS[c] * 32 + ((i * 3 + (i >> 2)) % 4) * 8) + yon, en / 2 + (x - kx) * s + bx - byy * si, oy - d0 + d0 * s / kz - (yukseklik(yer, x, y) + zip) * s * DIK + bx * si + byy, k / BAS_OLCEK, 1, si, al, tn);
    }
    if (i === b.er && b.tasi) yaz(YARALI, f1[o] + (f2[o] - f1[o]) * u + 0.5, f1[o + 1] + (f2[o + 1] - f1[o + 1]) * u - 0.3, 1.1, BUY * 0.95, 0.97, 0.24, 1, 0);
  }
  // 4) Ok, çakım, toprak, su, toz
  for (let i = 0; i < etki.length; i += 8) {
    const tr = etki[i], f = (an - etki[i + 5]) / etki[i + 6]; if (f <= 0 || f >= 1 || tr === 8) continue; const x0 = etki[i + 1], y0 = etki[i + 2], H = etki[i + 7];
    if (tr === 6) {
      const x1 = etki[i + 3], y1 = etki[i + 4], f3 = f + 0.03, A = ekranda(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, H * 4 * f * (1 - f) + 1.4 * (1 - f), kx, ky, kz, en, oy), B = ekranda(x0 + (x1 - x0) * f3, y0 + (y1 - y0) * f3, H * 4 * f3 * (1 - f3) + 1.4 * (1 - f3), kx, ky, kz, en, oy), vx = B[0] - A[0], vy = B[1] - A[1], l = Math.sqrt(vx * vx + vy * vy) || 1;
      hucre(ETKI + 5, A[0], A[1] - yukseklik(yer, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f) * A[2] * DIK, 1.05 * A[2] / 36, vx / l, vy / l, 1, 0);
    } else if (tr === 5) yaz(ETKI + 8, x0, y0, 1.5, H * (0.5 + f), Math.cos(f + i), Math.sin(f + i), 1 - f, 0);
    else if (tr === 7) yaz(ETKI + 7, x0, y0, 0.2 + 1.6 * f * (1 - f), H * (0.6 + f * 0.9), 1, 0, 1 - f, 0);
    else if (tr === 3) yaz(ETKI + 4, x0, y0, 0, Math.min(1.1, H) * (0.5 + f * 0.6), 1, 0, 0.75 * (1 - f), 0);
    else yaz(ETKI + tr, x0 + f * 2.1, y0, f * 1.5, H * (0.7 + 1.1 * f), Math.cos(i * 1.7 + f * 0.5), Math.sin(i * 1.7 + f * 0.5), (f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85) * 0.6, 0);
  }
  const dunya = n;
  // Alçak güneş tozun bir yanını yakar: aynı bulutun güneşe bakan yüzü, ışık olarak eklenir
  for (let i = 0; i < etki.length; i += 8) {
    const tr = etki[i], f = (an - etki[i + 5]) / etki[i + 6]; if (tr > 2 || f <= 0 || f >= 1) continue; const H = etki[i + 7] * (0.7 + 1.1 * f);
    yaz(ETKI + tr, etki[i + 1] + f * 2.1 - H * 0.2, etki[i + 2], f * 1.5 + H * 0.32, H * 0.72, Math.cos(i * 1.7 + f * 0.5), Math.sin(i * 1.7 + f * 0.5), (f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85) * 0.15, 4);
  }
  const isikli = n;
  // 5) Sancaklar: ekranda sabit boyda, üst üste binmez; üstündeki işaret birliğin türüdür
  const m = yan.length, uz = Math.max(0.8, Math.min(1.15, kz / 11));
  for (let i = 0; i < m; i++) {
    const o = i * 13, x = a.s[o] + (b.s[o] - a.s[o]) * u, y = a.s[o + 1] + (b.s[o + 1] - a.s[o + 1]) * u, e = ekranda(x - b.s[o + 6] * 0.6, y - b.s[o + 7] * 0.6, yukseklik(yer, x, y), kx, ky, kz, en, oy);
    isaret[i * 4] = e[0] + (b.er >= 0 && yan[i] === 2 ? e[2] * 2.6 : 0); isaret[i * 4 + 1] = e[1] - e[2] * 0.9 * (1 - Math.min(1, b.s[o + 12])); isaret[i * 4 + 2] = b.s[o + 12] > 1 ? 0 : b.s[o + 4]; isaret[i * 4 + 3] = (secili.indexOf(i) >= 0 ? 0.62 : 0.5) * uz;
  }
  // Kalabalıkta sancaklar küçülür; seçili birlik ve oyuncunun kendisi hep öne çıkar
  const sik: number[] = []; for (let i = 0; i < m; i++) { let y = 0; for (let j = 0; j < m; j++) if (j !== i) y += isaret[j * 4 + 2] * Math.max(0, 1 - Math.hypot(isaret[j * 4] - isaret[i * 4], (isaret[j * 4 + 1] - isaret[i * 4 + 1]) * 1.2) / 92); sik.push(y); }
  for (let i = 0; i < m; i++) isaret[i * 4 + 3] *= 1 - Math.min(1, Math.max(0, sik[i] - 0.5) / 1.8) * (secili.indexOf(i) >= 0 ? 0 : yan[i] === 2 ? 0.12 : 0.36);
  for (let tur2 = 0; tur2 < 6; tur2++) for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const p = i * 4, q = j * 4; if (isaret[p + 2] < 0.2 || isaret[q + 2] < 0.2) continue; const dx = isaret[q] - isaret[p], dy = isaret[q + 1] - isaret[p + 1], kk = isaret[p + 3] + isaret[q + 3], gx = 38 * kk - Math.abs(dx), gy = 33 * kk - Math.abs(dy); if (gx <= 0 || gy <= 0) continue;
    if (gx < gy) { const k = (dx < 0 ? -gx : gx) * 0.5; isaret[p] -= k; isaret[q] += k; } else { const k = (dy < 0 ? -gy : gy) * 0.5; isaret[p + 1] -= k; isaret[q + 1] += k; }
  }
  for (let i = 0; i < m; i++) {
    const o = i * 13, hal = b.s[o + 5], al = isaret[i * 4 + 2], dus1 = b.s[o + 12]; if (dus1 > 1) continue;
    const altin = yan[i] === 2, k = isaret[i * 4 + 3], sal = hal === 3 ? 0.09 * Math.sin(saat * 8 + i) : 0.03 + 0.03 * Math.sin(saat * 1.7 - isaret[i * 4] * 0.02), dy1 = a.s[o + 12] + (dus1 - a.s[o + 12]) * u, dv = dy1 * dy1 * 1.45 * (i % 2 ? 1 : -1), c = Math.cos(sal + dv), si = Math.sin(sal + dv), X = isaret[i * 4], Y = isaret[i * 4 + 1];
    hucre(SANCAK + (altin ? 0 : yan[i] === 1 ? 8 : 4) + (Math.floor(saat * 7) + i) % 4, X, Y, k, c, si, al, 0);
    const gx = 34 * k, gy = -76 * k, wy = Math.sin(3.1 - (Math.floor(saat * 7) + i) % 4 * 1.57) * 2.2 * k; hucre(IM + (altin ? 6 : 0) + tur[i], X + gx * c - (gy + wy) * si, Y + gx * si + (gy + wy) * c, k * 1.02, c, si, al, 0);
  }
  return [dunya, isikli, n];
}
