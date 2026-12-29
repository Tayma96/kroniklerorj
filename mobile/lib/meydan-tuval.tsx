// Canlı meydanın tuvali ve oynatma döngüsü. Benzetim JS'te saniyede 10 adım yürür; çizim arayüz iş parçacığında akar.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "expo-router";
import { BlendMode, Canvas, FilterMode, MipmapMode, PaintStyle, Picture, Skia, StrokeCap, TileMode, useImage, VertexMode, type SkCanvas, type SkHostRect, type SkImage, type SkPaint, type SkPath, type SkRSXform, type SkVertices } from "@shopify/react-native-skia";
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming, cancelAnimation, type SharedValue } from "react-native-reanimated";
import { ADIM, GECE, NITELIK, simAdim, type Sim } from "./meydan-sim";
import { EGIK, ekranda, kareAl, kareCiz, PER, sahneAc, sahneAdim, sahneSon, S_BOY, YER_NO, yukseklik, type Kare, type Mevsim, type Sahnem } from "./meydan-figur";
import { C } from "./theme";

const YER_RESIM = {
  ova: { bahar: require("../assets/meydan/yer-ova-bahar.webp"), yaz: require("../assets/meydan/yer-ova-yaz.webp"), kis: require("../assets/meydan/yer-ova-kis.webp") },
  tepe: { bahar: require("../assets/meydan/yer-tepe-bahar.webp"), yaz: require("../assets/meydan/yer-tepe-yaz.webp"), kis: require("../assets/meydan/yer-tepe-kis.webp") },
  dere: { bahar: require("../assets/meydan/yer-dere-bahar.webp"), yaz: require("../assets/meydan/yer-dere-yaz.webp"), kis: require("../assets/meydan/yer-dere-kis.webp") },
  orman: { bahar: require("../assets/meydan/yer-orman-bahar.webp"), yaz: require("../assets/meydan/yer-orman-yaz.webp"), kis: require("../assets/meydan/yer-orman-kis.webp") },
};
export interface Kamera { x: SharedValue<number>; y: SharedValue<number>; z: SharedValue<number> }
export interface Akis {
  kare: SharedValue<Kare>[]; an: SharedValue<number>; saat: SharedValue<number>; etki: SharedValue<number[]>; yerde: SharedValue<number[]>; sars: SharedValue<number[]>;
  secili: SharedValue<number[]>;
  /** Sürüklenen emir: [var mı, uç x, uç y, 0 yürü · 1 saldır] (meydan metresi) */
  taslak: SharedValue<number[]>;
}

/** Muharebeyi yürütür. `adim` her benzetim adımından sonra JS'te çağrılır (ses, arayüz, kamera, kayıt). */
export function useMuharebe(sim: Sim, { hiz, duruyor, sade, mevsim, ben, alinan = 0, adim }: { hiz: number; duruyor: boolean; sade: boolean; mevsim: Mevsim; ben: number; alinan?: number; adim: (s: Sim) => void }) {
  const sahne = useRef<Sahnem | null>(null); if (!sahne.current || sahne.current.asil !== sim) sahne.current = sahneAc(sim, mevsim, ben, alinan);
  const ilk = useMemo(() => kareAl(sahne.current!), [sim]); // eslint-disable-line react-hooks/exhaustive-deps
  const k0 = useSharedValue(ilk), k1 = useSharedValue(ilk), k2 = useSharedValue(ilk), k3 = useSharedValue(ilk);
  const an = useSharedValue(sim.t), saat = useSharedValue(0), etki = useSharedValue<number[]>([]), yerde = useSharedValue<number[]>([]), sars = useSharedValue([-999, 0, 0, 0]), secili = useSharedValue<number[]>([]), taslak = useSharedValue([0, 0, 0, 0]);
  const akis = useMemo<Akis>(() => ({ kare: [k0, k1, k2, k3], an, saat, etki, yerde, sars, secili, taslak }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const son = useRef(adim); son.current = adim;
  // Ekran arkadayken ya da uygulama arka plandayken ne savaş yürür ne sancak dalgalanır
  const odak = useIsFocused(), [onde, setOnde] = useState(AppState.currentState !== "background"), canli = !sade && odak && onde;
  useEffect(() => { const a = AppState.addEventListener("change", st => setOnde(st === "active")); return () => a.remove(); }, []);
  /** Dururken verilen emir de hemen görünsün: son kare yeniden yazılır. */
  const tazele = useCallback(() => { akis.kare[sim.t % 4].value = kareAl(sahne.current!); }, [sim, akis]);
  const ilerle = useCallback((ms: number) => {
    const s = sahne.current!, bitti = !!sim.son; if (bitti) { if (!sahneSon(s)) return false; } else simAdim(sim);
    sahneAdim(s); const t = s.sim.t; akis.kare[t % 4].value = kareAl(s); akis.etki.value = s.etki.slice(); if (akis.yerde.value.length !== s.yerde.length || t % 10 === 0) akis.yerde.value = s.yerde.slice(); if (s.sars[0] === t) akis.sars.value = s.sars.slice();
    akis.an.value = ms > 0 ? withTiming(t, { duration: ms * 2, easing: Easing.linear }) : t; // iki adım geriden, duraksamadan akar
    if (!bitti) son.current(sim); return true;
  }, [sim, akis]);
  useEffect(() => {
    if (!canli) return; saat.value = 0; saat.value = withRepeat(withTiming(600, { duration: 600000, easing: Easing.linear }), -1, false); return () => cancelAnimation(saat);
  }, [canli, saat]);
  useEffect(() => {
    if (duruyor || !canli) return; const ms = 1000 / ADIM / hiz; let t0 = Date.now(), n = 0;
    const iv = setInterval(() => { let k = 0; while (n < (Date.now() - t0) / ms && k++ < 4) { n++; if (!ilerle(ms)) { clearInterval(iv); return; } } if (k > 4) { t0 = Date.now(); n = 0; } }, ms / 2);
    return () => clearInterval(iv);
  }, [duruyor, canli, hiz, ilerle]);
  const atla = useCallback((n: number) => { for (let i = 0; i < n && ilerle(0); i++); }, [ilerle]);
  return { akis, sahne: sahne.current, tazele, atla };
}

// ── Arazi ağı ── satırlar uzaklaştıkça seyrekleşir; renk yamaç ışığını taşır (alçak güneş soldan)
const SATIR = [-140, -112, -92, -76, -64, -46, -34, -25, -18, -13, -9.5, -7, -5, -3, -1, 1, 3, 5, 7, 9.5, 13, 18, 25, 34, 44, 54, 66, 82, 104, 134, 176], SUTUN = [-120, -78, -56, -44, -34, -25, -17, -8.5, 0, 8.5, 17, 25, 34, 44, 56, 78, 120];
interface Ag { doku: { x: number; y: number }[]; renk: Float32Array[]; dizin: number[]; boya: SkPaint }
interface Havuz { kare: number[]; dus: number[]; isaret: number[]; src: SkHostRect[]; dst: SkRSXform[]; ton: Float32Array[][]; boya: SkPaint[]; ag?: Ag & { anahtar: string; ver?: SkVertices; kam: number[] }; gok?: { anahtar: string; gok: SkPaint; pus: SkPaint; gunes: SkPaint; kose: SkPaint; sirt: SkPath[]; bulut: SkPaint; hare: SkPaint } }
function havuz(): Havuz {
  "worklet";
  const g = globalThis as unknown as { __meydanHavuz4?: Havuz };
  if (!g.__meydanHavuz4) {
    const ton: Float32Array[][] = [[255, 255, 255], [232, 226, 220], [255, 247, 232], [176, 164, 152], [255, 222, 172]].map((c) => { const l: Float32Array[] = []; for (let i = 0; i <= 20; i++) l.push(Skia.Color(`rgba(${c[0]},${c[1]},${c[2]},${i / 20})`)); return l; });
    // 0 karartı · 1 biz · 2 düşman · 3 altın · 4 kan · 5 düz beyaz · 6 kiraz vurgu
    const boya = ["rgba(10,7,4,0.78)", "rgba(96,196,212,1)", "rgba(236,104,62,1)", "rgba(248,210,116,1)", "rgba(222,48,36,1)", "rgba(255,255,255,1)", "rgba(255,120,72,1)"].map((c) => { const p = Skia.Paint(); p.setColor(Skia.Color(c)); p.setAntiAlias(true); return p; });
    const isik = Skia.Paint(); isik.setBlendMode(BlendMode.Plus); boya.push(isik); // 7 toza vuran güneş
    g.__meydanHavuz4 = { kare: [], dus: [], isaret: [], src: [], dst: [], ton, boya };
  }
  return g.__meydanHavuz4;
}
function agKur(yer: number, zemin: SkImage, dose: SkImage, kar: boolean): Ag {
  "worklet";
  const doku: Ag["doku"] = [], renk: Float32Array[] = [], dizin: number[] = [], n = SUTUN.length;
  for (const y of SATIR) for (const x of SUTUN) {
    doku.push({ x, y: -y }); const e = 1.2, gx = (yukseklik(yer, x + e, y) - yukseklik(yer, x - e, y)) / (2 * e), gy = (yukseklik(yer, x, y + e) - yukseklik(yer, x, y - e)) / (2 * e), u = 1 / Math.sqrt(gx * gx + gy * gy + 1);
    const isik = Math.max(0.55, Math.min(1.22, 0.34 + 0.95 * (gx * 0.62 - gy * 0.6 + 0.7) * u)), k = isik * (kar ? 0.92 : 0.98); renk.push(Skia.Color(`rgb(${Math.round(Math.min(1, k * 1.06) * 255)},${Math.round(Math.min(1, k * 0.97) * 255)},${Math.round(Math.min(1, k * (kar ? 0.98 : 0.86)) * 255)})`));
  }
  for (let j = 0; j < SATIR.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; dizin.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  // Uzakta renk haritası, yakında ot ve taş dokusu: ikisi tek boyada birleşir, ikinci geçiş yok
  const mz = Skia.Matrix(); mz.translate(-65, -80); mz.scale(130 / zemin.width(), 130 / zemin.height()); const buyuk = zemin.makeShaderOptions(TileMode.Mirror, TileMode.Mirror, FilterMode.Linear, MipmapMode.Linear, mz);
  const m1 = Skia.Matrix(); m1.scale(15 / dose.width(), 19 / dose.height()); const ot = dose.makeShaderOptions(TileMode.Repeat, TileMode.Repeat, FilterMode.Linear, MipmapMode.Linear, m1);
  const m2 = Skia.Matrix(); m2.rotate(0.5); m2.scale(47 / dose.width(), 53 / dose.height()); const ot2 = dose.makeShaderOptions(TileMode.Repeat, TileMode.Repeat, FilterMode.Linear, MipmapMode.Linear, m2);
  const boya = Skia.Paint(); boya.setShader(Skia.Shader.MakeBlend(BlendMode.SoftLight, Skia.Shader.MakeBlend(BlendMode.Overlay, buyuk, ot), ot2)); return { doku, renk, dizin, boya };
}
/** Arazi ile sıradağ arasındaki uzak sırt: ağaç kümeleri ve (öndekinde) ufukta bekleyen ordunun mızrakları, sancakları. */
function sirtKur(tohum: number, ordu: boolean): SkPath {
  "worklet";
  const p = Skia.Path.Make(), W = 1500, tepe = (x: number) => { "worklet"; return 7 * Math.sin(x * 0.011 + tohum) + 4 * Math.sin(x * 0.027 + tohum * 2.1) + 1.6 * Math.sin(x * 0.083 + tohum * 5); }; let z = tohum * 7919;
  const zr = () => { "worklet"; z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
  p.moveTo(-W / 2, 260); for (let x = -W / 2; x <= W / 2; x += 10) p.lineTo(x, tepe(x)); p.lineTo(W / 2, 260); p.close();
  for (let i = 0; i < 90; i++) { const o = (zr() - 0.5) * W, n = 1 + Math.floor(zr() * 4); for (let k = 0; k < n; k++) { const x = o + k * 4.5, b = 2.2 + zr() * 2.6, y = tepe(x); if (zr() < 0.3) p.addOval(Skia.XYWHRect(x - 1.1, y - b * 2.4, 2.2, b * 2.6)); else p.addOval(Skia.XYWHRect(x - b, y - b * 1.5, b * 2, b * 1.8)); } }
  if (ordu) for (let g = -2; g <= 2; g++) { const o = g * 92 + 26 * Math.sin(g * 3 + tohum); for (let i = 0; i < 17; i++) { const x = o + i * 2.6, y = tepe(x); p.addRect(Skia.XYWHRect(x - 0.35, y - 7.5 - zr() * 2.5, 0.7, 9)); p.addOval(Skia.XYWHRect(x - 1.2, y - 3.6, 2.4, 4.4)); } const x = o + 22, y = tepe(x); p.addRect(Skia.XYWHRect(x, y - 15, 0.9, 15)); p.addRect(Skia.XYWHRect(x, y - 15, 7, 4)); }
  return p;
}
const kesik = (t: SkCanvas, p: SkPaint, x0: number, y0: number, x1: number, y1: number, faz: number) => {
  "worklet";
  const dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy); if (l < 4) return; const ux = dx / l, uy = dy / l;
  for (let q = (faz * 16) % 16 - 16; q < l - 6; q += 16) { const a = Math.max(0, q), b = Math.min(l - 6, q + 9); if (b > a) t.drawLine(x0 + ux * a, y0 + uy * a, x0 + ux * b, y0 + uy * b, p); }
};

export const MeydanTuvali = memo(function MeydanTuvali({ sahne, akis, kamera, yan, komuta, en, boy, odak, golge = true, bitti = false }: { sahne: Sahnem; akis: Akis; kamera: Kamera; yan: number[]; komuta: number[]; en: number; boy: number; odak: number; golge?: boolean; bitti?: boolean }) {
  const yer = sahne.sim.k.yer, mevsim = sahne.mevsim, yaprak = useImage(require("../assets/meydan/ordu.webp")), zemin = useImage(YER_RESIM[yer][mevsim]), dose = useImage(mevsim === "kis" ? require("../assets/meydan/dose-kar.webp") : require("../assets/meydan/dose-ot.webp")), ufuk = useImage(require("../assets/meydan/ufuk.webp"));
  const { cins, tur, doga } = sahne, yn = YER_NO[yer], kar = mevsim === "kis", [k0, k1, k2, k3] = akis.kare, { an, saat, etki, yerde, sars, secili, taslak } = akis, bayrak = useDerivedValue(() => Math.floor(saat.value * 20) / 20);
  const olcu = useMemo(() => sahne.sim.b.map(b => [NITELIK[b.tur].en + 0.6, NITELIK[b.tur].boy + 0.9]), [sahne]);
  const resim = useDerivedValue(() => {
    const kayit = Skia.PictureRecorder(), t = kayit.beginRecording(Skia.XYWHRect(0, 0, en, boy)), h = havuz();
    if (yaprak && zemin && dose && ufuk) {
      const a = an.value, l = [k0.value, k1.value, k2.value, k3.value]; let A = l[0], B = l[0]; // a'yı saran iki kare
      for (let i = 0; i < 4; i++) { if (l[i].t <= a + 1e-6 && (A.t > a + 1e-6 || l[i].t > A.t)) A = l[i]; }
      B = A; for (let i = 0; i < 4; i++) if (l[i].t > A.t && (B === A || l[i].t < B.t)) B = l[i];
      const s = sars.value, sf = (a - s[0]) / 9, sg = sf > 0 && sf < 1 ? (1 - sf) * (1 - sf) * s[1] : 0, kz = kamera.z.value * (1 + 0.03 * sg), oy = odak + sg * 5 * Math.cos(a * 6.3), kx = kamera.x.value + sg * 0.35 * Math.sin(a * 5.1), ky = kamera.y.value, d0 = kz * EGIK / PER, ufY = oy - d0, dem = Math.max(0, a / GECE - 0.15) / 0.85;
      // ── Gök, güneş, sıradağ ──
      const gokAn = `${en}|${boy}|${kar}`; if (!h.gok || h.gok.anahtar !== gokAn) {
        const cz = (y0: number, y1: number, rk: string[], dr: number[]) => { "worklet"; const p = Skia.Paint(); p.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: y0 }, { x: 0, y: y1 }, rk.map(c => Skia.Color(c)), dr, TileMode.Clamp)); return p; };
        const yuv = (rk: string[], isik = false) => { "worklet"; const p = Skia.Paint(); p.setShader(Skia.Shader.MakeRadialGradient({ x: 0, y: 0 }, 1, rk.map(c => Skia.Color(c)), [0, 0.5, 1], TileMode.Clamp)); if (isik) p.setBlendMode(BlendMode.Plus); return p; };
        const gun = Skia.Paint(); gun.setShader(Skia.Shader.MakeRadialGradient({ x: en * 0.2, y: -10 }, en * 0.75, ["rgba(255,226,160,0.95)", "rgba(255,190,110,0.42)", "rgba(255,160,90,0)"].map(c => Skia.Color(c)), [0, 0.22, 1], TileMode.Clamp));
        const ks = Skia.Paint(); ks.setShader(Skia.Shader.MakeRadialGradient({ x: en / 2, y: boy * 0.5 }, boy * 0.62, ["rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(14,7,3,0.5)"].map(c => Skia.Color(c)), [0, 0.62, 1], TileMode.Clamp));
        h.gok = { anahtar: gokAn, gok: cz(-260, 30, kar ? ["#5E6E86", "#A9A9AE", "#EAC9A0"] : ["#4C6480", "#B49A8A", "#F3C98C"], [0, 0.6, 1]), pus: cz(-90, 250, kar ? ["rgba(236,216,196,0)", "rgba(232,214,198,0.5)", "rgba(222,210,202,0.55)", "rgba(214,204,200,0.22)", "rgba(210,200,196,0)"] : ["rgba(244,208,154,0)", "rgba(240,204,150,0.5)", "rgba(230,190,136,0.5)", "rgba(222,180,126,0.2)", "rgba(214,170,116,0)"], [0, 0.27, 0.42, 0.66, 1]), sirt: kar ? [sirtKur(3, false), sirtKur(8, true)] : [sirtKur(5, false), sirtKur(11, true)], gunes: gun, kose: ks, bulut: yuv(["rgba(24,26,52,0.2)", "rgba(24,26,52,0.1)", "rgba(24,26,52,0)"]), hare: yuv(kar ? ["rgba(255,214,170,0.2)", "rgba(255,206,160,0.1)", "rgba(255,200,150,0)"] : ["rgba(255,206,120,0.2)", "rgba(255,196,110,0.1)", "rgba(255,190,100,0)"], true) };
      }
      if (ufY > -20) { t.save(); t.translate(0, ufY); t.drawRect(Skia.XYWHRect(0, -ufY - 2, en, ufY + 40), h.gok.gok); t.drawRect(Skia.XYWHRect(0, -ufY - 2, en, ufY + 60), h.gok.gunes); const uw = Math.max(en * 1.5, 760), uh = uw * 0.136; t.drawImageRectOptions(ufuk, Skia.XYWHRect(0, 0, ufuk.width(), ufuk.height()), Skia.XYWHRect((en - uw) / 2 - kx * 1.6, -uh * 0.78, uw, uh), FilterMode.Linear, MipmapMode.None, h.boya[5]); t.restore(); }
      if (ufY > -160) for (let i = 0; i < 2; i++) { // uzak sırtlar pusun içinde erir
        const k = d0 / 205, p = h.boya[5]; t.save(); t.translate(en / 2 - kx * (i ? 2.4 : 1.9), ufY + d0 * (i ? 0.088 : 0.03)); t.scale(k, k); p.setColor(Skia.Color(kar ? i ? "#A9A3A6" : "#C3B4AE" : i ? "#9A8358" : "#BE9A70")); t.drawPath(h.gok.sirt[i], p); p.setColor(Skia.Color("white")); t.restore();
      }
      // ── Arazi ── ağ yalnız kamera oynayınca yeniden dizilir
      const agAn = `${yn}|${kar}|${zemin.width()}`; if (!h.ag || h.ag.anahtar !== agAn) h.ag = { ...agKur(yn, zemin, dose, kar), anahtar: agAn, kam: [] };
      const kam = h.ag.kam; if (!h.ag.ver || kam[0] !== kx || kam[1] !== ky || kam[2] !== kz || kam[3] !== oy || kam[4] !== en) {
        const p: { x: number; y: number }[] = []; for (const y of SATIR) { const s1 = kz / Math.max(0.16, 1 + PER * (y - ky)), Y = ufY + d0 * s1 / kz; for (const x of SUTUN) p.push({ x: en / 2 + (x - kx) * s1, y: Y - yukseklik(yn, x, y) * s1 * 0.72 }); }
        h.ag.ver = Skia.MakeVertices(VertexMode.Triangles, p, h.ag.doku, h.ag.renk, h.ag.dizin); h.ag.kam = [kx, ky, kz, oy, en];
      }
      t.drawVertices(h.ag.ver, BlendMode.Modulate, h.ag.boya);
      // ── Birliklerin yerdeki sınırı ve emirleri ── yalnız oyuncunun yönettikleri
      const u = B.t > A.t ? Math.max(0, Math.min(1, (a - A.t) / (B.t - A.t))) : 1, sc = secili.value, ta = taslak.value; let er: number[] = [];
      const kon = (i: number): [number, number, number, number] => { "worklet"; const o = i * S_BOY; return [A.s[o] + (B.s[o] - A.s[o]) * u, A.s[o + 1] + (B.s[o + 1] - A.s[o + 1]) * u, B.s[o + 6], B.s[o + 7]]; };
      const nk = (x: number, y: number) => { "worklet"; return ekranda(x, y, yukseklik(yn, x, y), kx, ky, kz, en, oy); };
      const cerceve = (i: number, r: number, al: number, dolu: number, kal: number) => {
        "worklet"; const [x, y, fx, fy] = kon(i), g = olcu[i][0], d = olcu[i][1], yol = Skia.Path.Make();
        for (let q = 0; q < 20; q++) { const w = q / 20 * 6.2832, c = Math.cos(w), z = Math.sin(w), ux = Math.sign(c) * Math.sqrt(Math.abs(c)) * g, uy = Math.sign(z) * Math.sqrt(Math.abs(z)) * d, e = nk(x + fy * ux + fx * uy, y - fx * ux + fy * uy); if (q) yol.lineTo(e[0], e[1]); else yol.moveTo(e[0], e[1]); } yol.close();
        const p = h.boya[r]; if (dolu > 0) { p.setStyle(PaintStyle.Fill); p.setAlphaf(dolu); t.drawPath(yol, p); } p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(kal); p.setAlphaf(al); t.drawPath(yol, p); p.setStyle(PaintStyle.Fill); p.setAlphaf(1);
      };
      if (!bitti) for (const i of komuta) if (B.s[i * S_BOY + 5] < 5) { const se = sc.indexOf(i) >= 0; cerceve(i, se || yan[i] === 2 ? 3 : 1, se ? 0.95 : 0.5, se ? 0.16 : 0.07, se ? 2.4 : 1.3); }
      for (const i of komuta) {
        const o = i * S_BOY, e = B.s[o + 8], se = sc.indexOf(i) >= 0; if (!e || e === 3 || e === 4 || B.s[o + 5] >= 5) continue; const [x, y] = kon(i), p0 = nk(x, y), p1 = nk(B.s[o + 9], B.s[o + 10]), p = h.boya[e === 2 ? 6 : 3];
        p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(se ? 3 : 2); p.setStrokeCap(StrokeCap.Round); p.setAlphaf(se ? 0.9 : 0.4); kesik(t, p, p0[0], p0[1], p1[0], p1[1], bayrak.value * 1.4); if (e !== 2) t.drawCircle(p1[0], p1[1], 5, p); p.setStyle(PaintStyle.Fill); p.setAlphaf(1);
        if (e === 2 && B.s[o + 11] >= 0 && se) cerceve(B.s[o + 11], 6, 0.8, 0.1, 2);
      }
      if (B.er >= 0) { // erin kendisi: ayağının altında altın halka
        const q = B.er * 5, x = A.f[q] + (B.f[q] - A.f[q]) * u, y = A.f[q + 1] + (B.f[q + 1] - A.f[q + 1]) * u, e = nk(x, y), r = e[2] * (1 + 0.06 * Math.sin(bayrak.value * 4)), p = h.boya[3]; er = [e[0], e[1], e[2]];
        p.setAlphaf(0.3); t.drawOval(Skia.XYWHRect(e[0] - r, e[1] - r * 0.62, r * 2, r * 1.24), p); p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(2.4); p.setAlphaf(1); t.drawOval(Skia.XYWHRect(e[0] - r, e[1] - r * 0.62, r * 2, r * 1.24), p); p.setStyle(PaintStyle.Fill);
      }
      // ── Askerler, doğa, izler ──
      const [n, isikli, tum] = kareCiz(A, B, { kx, ky, kz, en, boy, oy, yer: yn, an: a, saat: bayrak.value, golge }, cins, tur, yan, sc, doga, etki.value, yerde.value, h.dus, h.kare, h.isaret), k = h.kare;
      while (h.src.length < tum) { h.src.push(Skia.XYWHRect(0, 0, 1, 1)); h.dst.push(Skia.RSXform(1, 0, 0, 0)); }
      const renk: Float32Array[] = [];
      for (let i = 0; i < tum; i++) { const o = i * 10; h.src[i].setXYWH(k[o], k[o + 1], k[o + 2], k[o + 3]); h.dst[i].set(k[o + 4], k[o + 5], k[o + 6], k[o + 7]); renk.push(h.ton[k[o + 9]][Math.max(0, Math.min(20, Math.round(k[o + 8] * 20)))]); }
      // ── Bulut gölgesi ── yalnız toprağa düşer, birlikler hep okunur; rüzgârla sancakların estiği yöne geçer, araları güneş alır
      for (let i = 0; i < 6; i++) {
        const q = i >> 1, isik = i % 2 === 1, gx = ((q * 83 + 20 + saat.value * 2.1 + (isik ? 46 : 0)) % 249) - 118, gy = [-16, 20, 66][q], sy = kz / Math.max(0.3, 1 + PER * (gy - ky)), e = nk(gx, gy), w = 34 * sy, b = 15 * sy * sy / kz * EGIK; if (e[0] + w < 0 || e[0] - w > en) continue;
        t.save(); t.translate(e[0], e[1]); t.scale(w, b); t.drawRect(Skia.XYWHRect(-1, -1, 2, 2), isik ? h.gok.hare : h.gok.bulut); t.restore();
      }
      if (n) t.drawAtlas(yaprak, h.src.slice(0, n), h.dst.slice(0, n), h.boya[5], BlendMode.Modulate, renk.slice(0, n), { filter: FilterMode.Linear, mipmap: MipmapMode.Linear });
      if (isikli > n) t.drawAtlas(yaprak, h.src.slice(n, isikli), h.dst.slice(n, isikli), h.boya[7], BlendMode.Modulate, renk.slice(n, isikli), { filter: FilterMode.Linear, mipmap: MipmapMode.Linear });
      // ── Hava ── ufka doğru pus; gün ilerledikçe ışık kızarır ve söner
      t.save(); t.translate(0, ufY); t.drawRect(Skia.XYWHRect(0, -90, en, 340), h.gok.pus); t.restore();
      if (dem > 0) { const p = h.boya[5]; p.setColor(Skia.Color(`rgb(${Math.round(255 - 62 * dem)},${Math.round(255 - 112 * dem)},${Math.round(255 - 96 * dem)})`)); p.setBlendMode(BlendMode.Modulate); t.drawRect(Skia.XYWHRect(0, 0, en, boy), p); p.setBlendMode(BlendMode.SrcOver); p.setColor(Skia.Color("white")); }
      t.drawRect(Skia.XYWHRect(0, 0, en, boy), h.gok.kose);
      if (tum > isikli) t.drawAtlas(yaprak, h.src.slice(isikli, tum), h.dst.slice(isikli, tum), h.boya[5], BlendMode.Modulate, renk.slice(isikli, tum), { filter: FilterMode.Linear, mipmap: MipmapMode.Linear });
      // Kalabalığın üstünde: parmağın çizdiği emir ve erin baş işareti
      if (ta[0] > 0) for (const i of sc) {
        const [x, y] = kon(i), p0 = nk(x, y), p1 = nk(ta[1], ta[2]), p = h.boya[ta[3] ? 6 : 3], dx = p1[0] - p0[0], dy = p1[1] - p0[1], uz = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / uz, uy = dy / uz, yol = Skia.Path.Make();
        p.setStyle(PaintStyle.Stroke); p.setStrokeCap(StrokeCap.Round); p.setStrokeWidth(9); p.setAlphaf(0.25); t.drawLine(p0[0], p0[1], p1[0], p1[1], p); p.setStrokeWidth(4); p.setAlphaf(1); t.drawLine(p0[0], p0[1], p1[0] - ux * 12, p1[1] - uy * 12, p); p.setStyle(PaintStyle.Fill);
        yol.moveTo(p1[0], p1[1]); yol.lineTo(p1[0] - ux * 18 - uy * 10, p1[1] - uy * 18 + ux * 10); yol.lineTo(p1[0] - ux * 18 + uy * 10, p1[1] - uy * 18 - ux * 10); yol.close(); t.drawPath(yol, p);
      }
      if (er.length) { const X = er[0], Y = er[1] - er[2] * 2.15 - 2 * Math.sin(bayrak.value * 4), yol = Skia.Path.Make(); yol.moveTo(X, Y); yol.lineTo(X - 7, Y - 10); yol.lineTo(X + 7, Y - 10); yol.close(); const p = h.boya[0]; p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(3); t.drawPath(yol, p); p.setStyle(PaintStyle.Fill); t.drawPath(yol, h.boya[3]); }
      // Moral çubuğu yalnız gerektiğinde: seçili, sarsılan ya da dövüşen oyuncu birliği
      if (!bitti) for (let i = 0; i < yan.length; i++) {
        const o = i * S_BOY, m = Math.max(0, Math.min(1, B.s[o + 2] / 90)); if (B.s[o + 4] < 0.6 || B.s[o + 12] > 0 || !(sc.indexOf(i) >= 0 || m < 0.42)) continue; const kk = h.isaret[i * 4 + 3], x = h.isaret[i * 4] + 3 * kk, y = h.isaret[i * 4 + 1] - 109 * kk, w = 60 * kk;
        t.drawRect(Skia.XYWHRect(x - 1.5, y - 1.5, w + 3, 6.5), h.boya[0]); t.drawRect(Skia.XYWHRect(x, y, w * m, 3.5), h.boya[m < 0.28 ? 4 : yan[i] === 2 ? 3 : yan[i] === 0 ? 1 : 2]);
      }
    }
    return kayit.finishRecordingAsPicture();
  }, [yaprak, zemin, dose, ufuk, sahne, en, boy, odak, yan, komuta, golge, bitti]);
  return <Canvas style={{ position: "absolute", left: 0, top: 0, width: en, height: boy, backgroundColor: C.bg }} pointerEvents="none"><Picture picture={resim} /></Canvas>;
});
