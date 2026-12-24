// Canlı meydanın tuvali ve oynatma döngüsü. Benzetim JS'te saniyede 10 adım yürür; çizim arayüz iş parçacığında akar.
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { BlendMode, Canvas, ClipOp, FilterMode, MipmapMode, Picture, Skia, useImage, type SkHostRect, type SkPaint, type SkRSXform } from "@shopify/react-native-skia";
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming, cancelAnimation, type SharedValue } from "react-native-reanimated";
import { ADIM, simAdim, type Sim } from "./meydan-sim";
import { EGIK, kareAl, kareCiz, sahneAc, sahneAdim, ZEMIN_YER, type Kare, type Sahnem } from "./meydan-figur";
import { C } from "./theme";

export const ZEMIN = {
  ova: { bahar: require("../assets/meydan/ova-bahar.webp"), yaz: require("../assets/meydan/ova-yaz.webp"), kis: require("../assets/meydan/ova-kis.webp") },
  tepe: { bahar: require("../assets/meydan/tepe-bahar.webp"), yaz: require("../assets/meydan/tepe-yaz.webp"), kis: require("../assets/meydan/tepe-kis.webp") },
  dere: { bahar: require("../assets/meydan/dere-bahar.webp"), yaz: require("../assets/meydan/dere-yaz.webp"), kis: require("../assets/meydan/dere-kis.webp") },
  orman: { bahar: require("../assets/meydan/orman-bahar.webp"), yaz: require("../assets/meydan/orman-yaz.webp"), kis: require("../assets/meydan/orman-kis.webp") },
};
export const BIZ = "#3E93A3";
export interface Kamera { x: SharedValue<number>; y: SharedValue<number>; z: SharedValue<number> }
export interface Akis {
  kare: SharedValue<Kare>[]; an: SharedValue<number>; saat: SharedValue<number>; etki: SharedValue<number[]>; yerde: SharedValue<number[]>; sars: SharedValue<number[]>; secili: SharedValue<number[]>;
}

/** Muharebeyi yürütür. `adim` her benzetim adımından sonra JS'te çağrılır (ses, arayüz, kamera). */
export function useMuharebe(sim: Sim, { hiz, duruyor, sade, adim }: { hiz: number; duruyor: boolean; sade: boolean; adim: (s: Sim) => void }) {
  const sahne = useRef<Sahnem | null>(null); if (!sahne.current || sahne.current.sim !== sim) sahne.current = sahneAc(sim);
  const ilk = useMemo(() => kareAl(sahne.current!), [sim]); // eslint-disable-line react-hooks/exhaustive-deps
  const k0 = useSharedValue(ilk), k1 = useSharedValue(ilk), k2 = useSharedValue(ilk), k3 = useSharedValue(ilk);
  const an = useSharedValue(sim.t), saat = useSharedValue(0), etki = useSharedValue<number[]>([]), yerde = useSharedValue<number[]>([]), sars = useSharedValue([-999, 0, 0, 0]), secili = useSharedValue<number[]>([]);
  const akis = useMemo<Akis>(() => ({ kare: [k0, k1, k2, k3], an, saat, etki, yerde, sars, secili }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const son = useRef(adim); son.current = adim;
  const ilerle = useCallback((ms: number) => {
    const s = sahne.current!; if (sim.son) return false;
    simAdim(sim); sahneAdim(s); akis.kare[sim.t % 4].value = kareAl(s); akis.etki.value = s.etki.slice(); if (akis.yerde.value.length !== s.yerde.length || sim.t % 10 === 0) akis.yerde.value = s.yerde.slice(); if (s.sars[0] === sim.t) akis.sars.value = s.sars.slice();
    akis.an.value = ms > 0 ? withTiming(sim.t, { duration: ms * 2, easing: Easing.linear }) : sim.t; // iki adım geriden, duraksamadan akar
    son.current(sim); return true;
  }, [sim, akis]);
  useEffect(() => {
    if (sade) return; saat.value = withRepeat(withTiming(600, { duration: 600000, easing: Easing.linear }), -1, false); return () => cancelAnimation(saat);
  }, [sade, saat]);
  useEffect(() => {
    if (duruyor) return; const ms = 1000 / ADIM / hiz; let t0 = Date.now(), n = 0;
    const iv = setInterval(() => { let k = 0; while (n < (Date.now() - t0) / ms && k++ < 4) { n++; if (!ilerle(ms)) { clearInterval(iv); return; } } if (k > 4) { t0 = Date.now(); n = 0; } }, ms / 2);
    return () => clearInterval(iv);
  }, [duruyor, hiz, ilerle]);
  return { akis, sahne: sahne.current };
}

interface Havuz { kare: number[]; src: SkHostRect[]; dst: SkRSXform[]; renk: Float32Array[]; boya: SkPaint[] }
function havuz(): Havuz {
  "worklet";
  const g = globalThis as unknown as { __meydanHavuz2?: Havuz };
  if (!g.__meydanHavuz2) {
    const renk: Float32Array[] = []; for (let i = 0; i <= 20; i++) renk.push(Skia.Color(`rgba(255,255,255,${i / 20})`));
    const boya = ["rgba(10,7,4,0.72)", "rgba(74,176,195,1)", "rgba(236,104,62,1)", "rgba(244,205,110,1)", "rgba(190,40,32,1)", "rgba(255,255,255,1)"].map((c) => { const p = Skia.Paint(); p.setColor(Skia.Color(c)); return p; });
    g.__meydanHavuz2 = { kare: [], src: [], dst: [], renk, boya };
  }
  return g.__meydanHavuz2;
}

export const MeydanTuvali = memo(function MeydanTuvali({ sahne, akis, kamera, mevsim, yan, en, boy }: { sahne: Sahnem; akis: Akis; kamera: Kamera; mevsim: "bahar" | "yaz" | "kis"; yan: number[]; en: number; boy: number }) {
  const yaprak = useImage(require("../assets/meydan/birlik.webp")), yer = sahne.sim.k.yer, zemin = useImage(ZEMIN[yer][mevsim]);
  const cins = sahne.cins, [zEn, zY] = ZEMIN_YER[yer], [k0, k1, k2, k3] = akis.kare, { an, saat, etki, yerde, sars, secili } = akis, bayrak = useDerivedValue(() => Math.floor(saat.value * 12) / 12);
  const resim = useDerivedValue(() => {
    const kayit = Skia.PictureRecorder(), t = kayit.beginRecording(Skia.XYWHRect(0, 0, en, boy)), h = havuz();
    if (yaprak && zemin) {
      const a = an.value, l = [k0.value, k1.value, k2.value, k3.value]; let A = l[0], B = l[0]; // a'yı saran iki kare
      for (let i = 0; i < 4; i++) { if (l[i].t <= a + 1e-6 && (A.t > a + 1e-6 || l[i].t > A.t)) A = l[i]; }
      B = A; for (let i = 0; i < 4; i++) if (l[i].t > A.t && (B === A || l[i].t < B.t)) B = l[i];
      const s = sars.value, sf = (a - s[0]) / 7, sg = sf > 0 && sf < 1 ? (1 - sf) * s[1] * kamera.z.value * 0.14 : 0, z = kamera.z.value * (1 + (sf > 0 && sf < 1 ? 0.035 * s[1] * (1 - sf) * Math.min(1, sf * 5) : 0));
      const kx = kamera.x.value + sg * Math.sin(a * 5.1) / z, ky = kamera.y.value + sg * Math.cos(a * 6.3) / z, zb = zEn * z;
      const zx = en / 2 - kx * z - zb / 2, zy = boy / 2 + (ky - zY) * z * EGIK - zb / 2, kaynak = Skia.XYWHRect(0, 0, zemin.width(), zemin.height());
      t.drawImageRectOptions(zemin, kaynak, Skia.XYWHRect(zx, zy, zb, zb), FilterMode.Linear, MipmapMode.None, h.boya[5]);
      // Uzun ekranda meydanın altı ve üstü aynı toprağın aynasıyla sürer; ek yeri görünmez
      for (const ek of [zy + zb, zy]) if (ek > 0 && ek < boy) { t.save(); t.translate(0, 2 * ek); t.scale(1, -1); t.clipRect(ek > zy + 1 ? Skia.XYWHRect(0, ek - zb, en, zb) : Skia.XYWHRect(0, ek, en, zb), ClipOp.Intersect, false); t.drawImageRectOptions(zemin, kaynak, Skia.XYWHRect(zx, zy, zb, zb), FilterMode.Linear, MipmapMode.None, h.boya[5]); t.restore(); }
      const n = kareCiz(A, B, a, bayrak.value, cins, yan, secili.value, etki.value, yerde.value, kx, ky, z, en, boy, h.kare), k = h.kare;
      while (h.src.length < n) { h.src.push(Skia.XYWHRect(0, 0, 1, 1)); h.dst.push(Skia.RSXform(1, 0, 0, 0)); }
      const renk: Float32Array[] = [];
      for (let i = 0; i < n; i++) { const o = i * 9; h.src[i].setXYWH(k[o], k[o + 1], k[o + 2], k[o + 3]); h.dst[i].set(k[o + 4], k[o + 5], k[o + 6], k[o + 7]); renk.push(h.renk[Math.max(0, Math.min(20, Math.round(k[o + 8] * 20)))]); }
      if (n) t.drawAtlas(yaprak, h.src.slice(0, n), h.dst.slice(0, n), h.boya[5], BlendMode.Modulate, renk);
      // Moral çubuğu: birliğin ayağının altında; düşünce kızarır
      const u = B.t > A.t ? Math.max(0, Math.min(1, (a - A.t) / (B.t - A.t))) : 1;
      for (let i = 0; i < yan.length; i++) {
        const o = i * 8; if (B.s[o + 4] < 0.6 || B.s[o + 5] >= 5) continue;
        const x = en / 2 + (A.s[o] + (B.s[o] - A.s[o]) * u - kx) * z, y = boy / 2 - (A.s[o + 1] + (B.s[o + 1] - A.s[o + 1]) * u - ky) * z * EGIK + (yan[i] === 1 ? -4.6 : 2.5) * z * EGIK - (yan[i] === 1 ? 1.2 * z : 0), w = Math.max(20, 3.1 * z), m = Math.max(0, Math.min(1, B.s[o + 2] / 90));
        t.drawRect(Skia.XYWHRect(x - w / 2 - 1, y - 1, w + 2, 4), h.boya[0]); t.drawRect(Skia.XYWHRect(x - w / 2, y, w * m, 2), h.boya[m < 0.28 ? 4 : yan[i] === 2 ? 3 : yan[i] === 0 ? 1 : 2]);
      }
    }
    return kayit.finishRecordingAsPicture();
  }, [yaprak, zemin, sahne, en, boy, yan]);
  return <Canvas style={{ position: "absolute", left: 0, top: 0, width: en, height: boy, backgroundColor: C.bg }} pointerEvents="none"><Picture picture={resim} /></Canvas>;
});
