// Canlı meydanın görünen yüzü: benzetimdeki birlikleri tek tek askerlere açar. Yalnız görüntü; sonucu değiştirmez.
// JS tarafı saniyede 10 kare üretir (adımla birlikte), arayüz iş parçacığı iki kare arasını doldurur (kareCiz).
import { ADIM, kaciyor, NITELIK, sudaMi, type Birlik, type Sim, type Tur, type Yer } from "./meydan-sim";
import { YAPRAK_OLCEK } from "./meydan-sahne";

interface Figur { b: number; yuva: number; x: number; y: number; vx: number; vy: number; dusman: number; diri: boolean; r1: number; r2: number; alfa: number }
export interface Kare { t: number; f: number[]; sira: number[]; s: number[] }
export const F_BOY = 5, S_BOY = 8; // figür: x,y,yön,durum,saydamlık · birlik: x,y,moral,er oranı,saydamlık,durum,bakış x,bakış y
export interface Sahnem { sim: Sim; fig: Figur[]; cins: number[]; etki: number[]; yerde: number[]; sars: [number, number, number, number]; sancak: number[]; tohum: number; gor: number[] }
export const E_BOY = 8; // etki: tür,x0,y0,x1,y1,başlangıç adımı,ömür,boy

const SIRA: Record<Tur, number> = { mizrak: 3, azap: 3, okcu: 2, atliokcu: 2, agiratli: 2, sancak: 2 };
const kis = (n: number, lo: number, hi: number) => n < lo ? lo : n > hi ? hi : n;
function zar(s: Sahnem) { s.tohum = Math.imul(s.tohum ^ s.tohum >>> 15, 2246822519) + 0x6d2b79f5 | 0; let x = s.tohum; x ^= x >>> 13; x = Math.imul(x, 3266489917); return ((x ^ x >>> 16) >>> 0) / 4294967296; }
/** Yuvanın birlik içindeki yeri: yan ve geri (metre). */
function yuvaYeri(b: Birlik, yuva: number, n: number): [number, number] {
  const at = NITELIK[b.tur].at, sira = SIRA[b.tur], en = Math.max(2, Math.ceil(n / sira)), s = Math.floor(yuva / en), bu = Math.min(en, n - s * en);
  return [(yuva % en - (bu - 1) / 2) * (at ? 1.75 : 1.42) + (s % 2 ? 0.35 : 0), s * (at ? 2.7 : 1.7) - (sira - 1) * (at ? 1.35 : 0.85)];
}
export function sahneAc(sim: Sim): Sahnem {
  const s: Sahnem = { sim, fig: [], cins: [], etki: [], yerde: [], sars: [-999, 0, 0, 0], sancak: sim.b.map(() => 1), tohum: sim.k.tohum | 1, gor: sim.b.map(b => b.yan === 0 || b.gorunur ? 1 : 0) };
  for (const b of sim.b) {
    const n = kis(Math.round(b.er0 / 9), 5, 20);
    for (let i = 0; i < n; i++) { const [a, g] = yuvaYeri(b, i, n); s.fig.push({ b: b.i, yuva: i, x: b.x + b.fy * a - b.fx * g, y: b.y - b.fx * a - b.fy * g, vx: 0, vy: 0, dusman: -1, diri: true, r1: zar(s) * 2 - 1, r2: zar(s) * 2 - 1, alfa: 1 }); s.cins.push((b.yan ? 8 : 0) + (NITELIK[b.tur].at ? 0 : b.tur === "okcu" ? 2 : 1)); }
  }
  return s;
}
const etkiKoy = (s: Sahnem, ...e: number[]) => { if (s.etki.length < E_BOY * 170) s.etki.push(...e); };

/** Benzetim bir adım ilerledikten sonra çağrılır. */
export function sahneAdim(s: Sahnem) {
  const { sim } = s, t = sim.t, say = sim.b.map(() => 0);
  for (const f of s.fig) if (f.diri) say[f.b]++;
  // Düşenler: birlik eridikçe önce dövüşenler eksilir; arkadaki boş yeri doldurur
  for (const b of sim.b) {
    const uye = s.fig.filter(f => f.b === b.i && f.diri), hedef = b.er <= 0 ? 0 : Math.ceil(b.er / b.er0 * s.fig.filter(f => f.b === b.i).length);
    s.gor[b.i] += kis((b.yan === 0 || b.gorunur || sim.son ? 1 : 0) - s.gor[b.i], -0.12, 0.12);
    for (let k = uye.length - hedef; k > 0 && uye.length; k--) {
      const on = uye.filter(f => f.dusman >= 0), aday = on.length ? on : uye, o = aday[Math.floor(zar(s) * aday.length)]; uye.splice(uye.indexOf(o), 1); o.diri = false; say[b.i]--;
      if (s.gor[b.i] > 0.3) s.yerde.push(o.x, o.y, (b.yan ? 3 : 0) + (NITELIK[b.tur].at ? 2 : Math.floor(zar(s) * 2)), t);
      const son = uye.reduce((m, f) => f.yuva > m.yuva ? f : m, uye[0]); if (son && son.yuva > o.yuva) son.yuva = o.yuva;
    }
  }
  if (s.yerde.length > 4 * 150) s.yerde.splice(0, s.yerde.length - 4 * 150);
  for (const o of sim.olay) {
    if (o.k === "ok") {
      const a = sim.b[o.b], h = sim.b[o.h], atan = s.fig.filter(f => f.b === a.i && f.diri), d = Math.hypot(h.x - a.x, h.y - a.y), sure = 6 + d * 0.32, n = Math.min(9, atan.length); if (s.gor[a.i] < 0.3 && s.gor[h.i] < 0.3) continue;
      for (let i = 0; i < n; i++) { const f = atan[Math.floor(zar(s) * atan.length)], w = zar(s) * 9 - 4.5, g = zar(s) * 4 - 2; etkiKoy(s, 6, f.x, f.y, h.x + h.fy * w - h.fx * g, h.y - h.fx * w - h.fy * g, t + zar(s) * 4, sure, 3 + d * 0.17); }
    } else if (o.k === "carp") {
      const a = sim.b[o.b], h = sim.b[o.h], x = (a.x + h.x) / 2, y = (a.y + h.y) / 2; if (s.gor[a.i] < 0.3 && s.gor[h.i] < 0.3) continue;
      if (o.g > 0.55) s.sars = [t, Math.min(1.4, o.g), x, y];
      for (let i = 0; i < (o.g > 0.5 ? 9 : 4); i++) toz(s, x + h.fy * (zar(s) * 8 - 4), y - h.fx * (zar(s) * 8 - 4), 1.5 + zar(s) * 0.9, 9 + zar(s) * 5);
      for (let i = 0; i < 4; i++) etkiKoy(s, 5, x + h.fy * (zar(s) * 7 - 3.5), y - h.fx * (zar(s) * 7 - 3.5), 0, 0, t + i, 3, 1.5);
    } else if (o.k === "kac") { s.sancak[o.b] = 0; const b = sim.b[o.b]; if (s.gor[o.b] > 0.3) s.yerde.push(b.x, b.y, b.yan ? -2 : -1, t); }
    else if (o.k === "topla") s.sancak[o.b] = 1;
  }
  // Askerler
  for (let i = 0; i < s.fig.length; i++) {
    const f = s.fig[i]; if (!f.diri) continue; const b = sim.b[f.b], at = NITELIK[b.tur].at, kac = kaciyor(b), n = say[b.i];
    const [a, g] = yuvaYeri(b, f.yuva, n), dag = (100 - b.duzen) / 100, yay = kac ? 3.2 : 0.18 + dag * 1.1;
    let hx = b.x + b.fy * a - b.fx * g + f.r1 * yay * (kac ? 1.6 : 1), hy = b.y - b.fx * a - b.fy * g + f.r2 * yay;
    if (b.temas > 0 && !kac) {
      if ((t + i) % 4 === 0 || f.dusman >= 0 && !s.fig[f.dusman].diri) {
        f.dusman = -1; let m = at ? 5.2 : 4.4; m *= m;
        for (let j = 0; j < s.fig.length; j++) { const e = s.fig[j]; if (!e.diri || sim.b[e.b].yan === b.yan) continue; const dx = e.x - f.x, dy = e.y - f.y, d = dx * dx + dy * dy; if (d < m) { m = d; f.dusman = j; } }
      }
      if (f.dusman >= 0) { const e = s.fig[f.dusman], dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, r = (at ? 1.7 : 1.15) + 0.32 * Math.sin(t * 0.7 + f.r1 * 9); const px = e.x + dx / d * r, py = e.y + dy / d * r; hx = hx * 0.3 + px * 0.7; hy = hy * 0.3 + py * 0.7; }
      else { hx += b.fx * 0.7; hy += b.fy * 0.7; }
    } else f.dusman = -1;
    const enCok = (b.hal === "kirik" ? 7 : b.hiz * 1.3 + (at ? 2.6 : 1.7)) / ADIM;
    if (b.hal === "kirik") { hy = f.y - (b.yan ? -1 : 1) * 6; hx = f.x + f.r1 * 2; f.alfa = Math.max(0, f.alfa - 0.05); }
    let vx = (hx - f.x) * 0.34, vy = (hy - f.y) * 0.34; const v = Math.hypot(vx, vy); if (v > enCok) { vx *= enCok / v; vy *= enCok / v; }
    f.vx += (vx - f.vx) * 0.45; f.vy += (vy - f.vy) * 0.45; f.x += f.vx; f.y += f.vy;
  }
  // Toz: koşan at ve yürüyen saf
  for (const b of sim.b) {
    if (b.hal === "kirik" || s.gor[b.i] < 0.4) continue; const at = NITELIK[b.tur].at, hizli = b.hiz > (at ? 2.5 : 2.2);
    if (b.hiz > 0.8 && (hizli ? t % (at ? 1 : 3) === 0 : (t + b.i) % 6 === 0)) toz(s, b.x - b.fx * 2 + b.fy * (zar(s) * 8 - 4), b.y - b.fy * 2 - b.fx * (zar(s) * 8 - 4), hizli ? 1 + zar(s) * 0.6 : 0.7, hizli ? 9 : 7);
    if (b.temas && (t + b.i) % 5 === 0) { const x = b.x + b.fx * 1.8 + b.fy * (zar(s) * 7 - 3.5), y = b.y + b.fy * 1.8 - b.fx * (zar(s) * 7 - 3.5); etkiKoy(s, 5, x, y, 0, 0, t, 2.5, 1.1); if (zar(s) < 0.5) toz(s, x, y - 0.6, 1.1, 10); }
  }
  // Süresi dolan etkiler (saplanan ok bir süre yerde durur)
  let j = 0; for (let i = 0; i < s.etki.length; i += E_BOY) if (t < s.etki[i + 5] + s.etki[i + 6] * (s.etki[i] === 6 ? 1 : 1) + (s.etki[i] === 6 ? 60 : 0)) { for (let k = 0; k < E_BOY; k++) s.etki[j + k] = s.etki[i + k]; j += E_BOY; } s.etki.length = j;
}
function toz(s: Sahnem, x: number, y: number, boy: number, omur: number) { etkiKoy(s, sudaMi(s.sim.k, x, y) ? 3 : 0, x, y, 0, 0, s.sim.t, omur, boy); }

const DURUM = { bekle: 0, yuru: 1, kos: 2, vurus: 3, atis: 4, kac: 5, kirik: 6 } as const;
/** Arayüze giden kare: düz sayılar. Kimlik sırası sabittir ki iki kare arası doldurulabilsin. */
export function kareAl(s: Sahnem): Kare {
  const { sim } = s, f: number[] = [], say: number[] = [];
  s.fig.forEach((x, i) => {
    const b = sim.b[x.b], hiz = Math.hypot(x.vx, x.vy) * ADIM, e = x.dusman >= 0 ? s.fig[x.dusman] : null;
    const dx = hiz > 1.1 && !e ? x.vx : e ? e.x - x.x : b.fx, dy = hiz > 1.1 && !e ? x.vy : e ? e.y - x.y : b.fy;
    const durum = e ? 3 : hiz > 0.9 ? 1 : b.hal === "atis" ? 4 : b.tur === "mizrak" && b.durdu > 12 && !NITELIK[b.tur].at ? 5 : 0;
    f.push(Math.round(x.x * 100) / 100, Math.round(x.y * 100) / 100, (Math.round(Math.atan2(dx, dy) / 0.785398) + 8) % 8, durum + (hiz > 3.6 ? 10 : 0), x.diri ? x.alfa * s.gor[x.b] : 0);
    if (x.diri && x.alfa > 0 && s.gor[x.b] > 0) say.push(i);
  });
  for (const b of sim.b) if (s.sancak[b.i] && s.gor[b.i] > 0 && b.er > 0) say.push(1000 + b.i);
  const y = (i: number) => i >= 1000 ? sim.b[i - 1000].y - 0.3 : f[i * F_BOY + 1]; say.sort((a, b) => y(b) - y(a));
  return { t: sim.t, f, sira: say, s: sim.b.flatMap(b => [b.x, b.y, b.moral, b.er / b.er0, s.gor[b.i] * (b.er > 0 && b.hal !== "kirik" ? 1 : 0), DURUM[b.hal], b.fx, b.fy]) };
}

// ── Zemin ── var olan kare resimlerin meydandaki yeri: en (metre) ve merkezinin y'si
export const ZEMIN_YER: Record<Yer, readonly [number, number]> = { ova: [78, 0], tepe: [94, -20], dere: [76, 0], orman: [78, 0] };
export const EGIK = 0.6947; // kameranın yatıklığı: derinlik bu oranda kısalır
const EN_COK = 640, BUY = 1.42;

/** Bir kareyi `cik`e yazar (parça başına 9 sayı: kaynak x,y,en,boy · scos,ssin,tx,ty · saydamlık). Parça sayısını döndürür. */
export function kareCiz(a: Kare, b: Kare, an: number, saat: number, cins: number[], yan: number[], secili: number[], etki: number[], yerde: number[], kx: number, ky: number, kz: number, en: number, boy: number, cik: number[]): number {
  "worklet";
  const u = b.t > a.t ? Math.max(0, Math.min(1, (an - a.t) / (b.t - a.t))) : 1, z = kz, zy = kz * 0.6947, mx = en / 2 - kx * z, my = boy / 2 + ky * zy; let n = 0;
  const yaz = (hx: number, hy: number, hw: number, hh: number, ax: number, ay: number, x: number, y: number, olc: number, c: number, si: number, alfa: number) => {
    "worklet";
    if (n >= EN_COK || alfa <= 0.02) return; const X = mx + x * z, Y = my - y * zy; if (X < -90 || X > en + 90 || Y < -60 || Y > boy + 130) return;
    const o = n * 9, K = YAPRAK_OLCEK, k = olc * z / 27 / K, cc = c * k, ss = si * k;
    cik[o] = hx * K; cik[o + 1] = hy * K; cik[o + 2] = hw * K; cik[o + 3] = hh * K; cik[o + 4] = cc; cik[o + 5] = ss; cik[o + 6] = X - (cc * ax - ss * ay) * K; cik[o + 7] = Y - (ss * ax + cc * ay) * K; cik[o + 8] = alfa; n++;
  };
  for (let i = 0; i < yerde.length; i += 4) { const c = yerde[i + 2], g = Math.max(0, Math.min(1, (an - yerde[i + 3]) / 5)); if (c < 0) yaz(1024 + (-c - 1) * 128, 1120, 128, 128, 64, 70, yerde[i], yerde[i + 1], 1.35, 1, 0, 0.95 * g); else { const e = (1 - g) * (i % 8 ? 0.9 : -0.9); yaz(c * 96, 1024, 96, 96, 48, 52, yerde[i], yerde[i + 1], BUY, Math.cos(e), Math.sin(e), 0.35 + 0.45 * g); } }
  for (let i = 0; i < etki.length; i += 8) if (etki[i] === 6) { const f = an - etki[i + 5] - etki[i + 6]; if (f >= 0) yaz(560, 1120, 32, 64, 18, 57, etki[i + 3], etki[i + 4], 0.95, 1, 0, Math.min(1, (60 - f) / 20)); }
  for (let i = 0; i < secili.length; i++) { const o = secili[i] * 8; yaz(768, 1120, 256, 128, 128, 62, a.s[o] + (b.s[o] - a.s[o]) * u, a.s[o + 1] + (b.s[o + 1] - a.s[o + 1]) * u, 1.05 + 0.03 * Math.sin(saat * 3), 1, 0, 0.95 * b.s[o + 4]); }
  const adimSaat = an * 0.1;
  for (let j = 0; j < b.sira.length; j++) {
    const i = b.sira[j];
    if (i >= 1000) { const g = i - 1000, o = g * 8, x = a.s[o] + (b.s[o] - a.s[o]) * u, y = a.s[o + 1] + (b.s[o + 1] - a.s[o + 1]) * u, vur = b.s[o + 5] === 3 ? 0.13 * Math.sin(saat * 9 + g) : 0.03 * Math.sin(saat * 1.7 + g); yaz(((yan[g] === 2 ? 0 : yan[g] === 0 ? 4 : 8) + (Math.floor(saat * 7) + g) % 4) * 128, 896, 128, 128, 64, 122, x, y - 0.3, yan[g] === 2 ? 1.6 : 1.25, Math.cos(vur), Math.sin(vur), b.s[o + 4]); continue; }
    const o = i * 5, x = a.f[o] + (b.f[o] - a.f[o]) * u, y = a.f[o + 1] + (b.f[o + 1] - a.f[o + 1]) * u, yon = b.f[o + 2], kos = b.f[o + 3] >= 10, d = b.f[o + 3] % 10, alfa = a.f[o + 4] + (b.f[o + 4] - a.f[o + 4]) * u, c = cins[i] % 8, t = cins[i] >= 8 ? 1 : 0, adim = Math.floor(adimSaat * (kos ? 12 : 7) + i * 0.37), vur = d === 3 && (adim + i % 3) % 3 !== 0;
    if (c === 0) { const sat = d === 1 ? 1 + adim % 4 : vur ? 5 : d === 3 ? 1 + adim % 4 : 0; yaz((yon + 8 * t) * 96, sat * 96, 96, 96, 48, 74, x, y + (kos && adim % 4 === 1 ? 0.12 : 0), BUY, 1, 0, alfa); }
    else { const y4 = ((yon + (i % 2)) >> 1) % 4, poz = d === 1 ? 1 + adim % 2 : d === 4 || vur ? 3 : d === 5 && c === 1 ? 4 : 0, hc = t * 36 + (c === 2 ? 20 : 0) + (c === 2 && poz === 4 ? 0 : poz) * 4 + y4; yaz(hc % 19 * 80, 576 + Math.floor(hc / 19) * 80, 80, 80, 40, 64, x, y, BUY, 1, 0, alfa); }
  }
  for (let i = 0; i < etki.length; i += 8) {
    const tr = etki[i], f = (an - etki[i + 5]) / etki[i + 6]; if (f <= 0 || f >= 1) continue; const x0 = etki[i + 1], y0 = etki[i + 2], H = etki[i + 7];
    if (tr === 6) { const x1 = etki[i + 3], y1 = etki[i + 4], vx = (x1 - x0) * z, vy = -(y1 - y0) * zy - H * 4 * (1 - 2 * f) * z * 0.72, l = Math.sqrt(vx * vx + vy * vy) || 1; yaz(480, 1120, 80, 40, 40, 20, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + H * 4 * f * (1 - f) * 1.036, 1.05, vx / l, vy / l, 1); }
    else if (tr === 5) yaz(672, 1120, 64, 64, 32, 32, x0, y0 + 1.4, H * (0.5 + f), Math.cos(f + i), Math.sin(f + i), 1 - f);
    else if (tr === 3) yaz(384, 1120, 96, 96, 48, 74, x0, y0, H * (0.6 + f * 0.7), 1, 0, 1 - f);
    else yaz(tr * 128, 1120, 128, 128, 64, 80, x0, y0 + f * 1.1, H * (0.55 + 0.75 * f), Math.cos(i * 1.7 + f * 0.5), Math.sin(i * 1.7 + f * 0.5), (f < 0.2 ? f * 5 : 1 - (f - 0.2) / 0.8) * 0.55);
  }
  return n;
}
