// Hanın yaşayan içi: tek resmin (han-ic.ts) üstünde canlı ışık. Ocak ve kandiller titrer, kor savrulur, duman kemere
// yükselir; gündüz pencerelerden ışık iner, kışın o ışıkta kar görünür. Çizim saniyede ~20 karedir ve yalnız ekran öndeyken
// döner; sade modda tek durağan kare kalır. Oyuncu portreleri bu sahnenin üstüne oturur (han-yer-ui.tsx).
import { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import { BlendMode, Canvas, Picture, Skia, TileMode, type SkCanvas, type SkPaint } from "@shopify/react-native-skia";
import { useDerivedValue, useFrameCallback, useSharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useCanli } from "../use-canli";
import { HAN_IC, hanHavasi, icOlcusu } from "./han-ic";
import type { Mevsim } from "./protokol";

const KARE_MS = 50;
/** Canlı ışığın çizildiği pay (resmin üst yarısı; altı sohbetin zemini). */
const PAY = 0.52;
const YAGIS: Record<string, [number, number, number]> = { kis: [0.86, 0.92, 1], ilkbahar: [1, 0.96, 0.86], yaz: [1, 0.9, 0.66], sonbahar: [1, 0.82, 0.58] };

interface Boya { ates: SkPaint; kandil: SkPaint; kor: SkPaint; duman: SkPaint; gun: SkPaint; kar: SkPaint }
/** Birim daire boyaları bir kez kurulur; karede yalnız ölçek ve saydamlık değişir. */
function boyaKur(gunRenk: [number, number, number]): Boya | null {
  try {
    const halka = (r: number, g: number, b: number, dur: number[], yer: number[], ekle = true) => {
      const p = Skia.Paint(); p.setAntiAlias(true);
      p.setShader(Skia.Shader.MakeRadialGradient({ x: 0, y: 0 }, 1, dur.map((a) => Skia.Color(`rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`)), yer, TileMode.Clamp));
      if (ekle) p.setBlendMode(BlendMode.Plus);
      return p;
    };
    const [r, g, b] = gunRenk;
    const gun = Skia.Paint(); gun.setAntiAlias(true); gun.setBlendMode(BlendMode.Plus);
    gun.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: 0, y: 1 }, [0.34, 0.13, 0].map((a) => Skia.Color(`rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`)), [0, 0.55, 1], TileMode.Clamp));
    const kar = Skia.Paint(); kar.setAntiAlias(true); kar.setColor(Skia.Color("rgba(255,255,255,0.9)"));
    return { ates: halka(1, 0.46, 0.13, [0.55, 0.2, 0], [0, 0.4, 1]), kandil: halka(1, 0.7, 0.34, [0.62, 0.17, 0], [0, 0.35, 1]), kor: halka(1, 0.62, 0.2, [1, 0.5, 0], [0, 0.3, 1]),
      duman: halka(0.72, 0.62, 0.52, [0.075, 0.035, 0], [0, 0.5, 1], false), gun, kar };
  } catch { return null; }
}

/** Kandil ve ocak titremesi: birbirine karışan üç yavaş dalga (rastgele değil, dikişsiz). */
function titre(t: number, k: number) {
  "worklet";
  return 0.80 + 0.11 * Math.sin(t * 7.1 + k * 2.3) + 0.06 * Math.sin(t * 12.7 + k * 5.1) + 0.05 * Math.sin(t * 2.3 + k);
}
function karma(n: number) {
  "worklet";
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}
function daire(c: SkCanvas, p: SkPaint, x: number, y: number, rx: number, ry: number, a: number) {
  "worklet";
  if (a <= 0.004) return;
  p.setAlphaf(Math.min(1, a));
  c.save(); c.translate(x, y); c.scale(rx, ry); c.drawCircle(0, 0, 1, p); c.restore();
}

function hanKaresi(c: SkCanvas, b: Boya, w: number, h: number, t: number, gunduz: number, kar: boolean) {
  "worklet";
  const ox = HAN_IC.ocak.x * w, oy = HAN_IC.ocak.y * h, f = titre(t, 0);
  // ocak: duvara ve halıya vuran ışık
  daire(c, b.ates, ox, oy, w * 0.5, w * 0.42, 0.42 * f);
  daire(c, b.ates, ox, oy + 0.02 * h, w * 0.13, w * 0.12, 0.75 * f);
  daire(c, b.ates, ox, oy + 0.115 * h, w * 0.30, w * 0.13, 0.30 * f);
  HAN_IC.kandil.forEach((k, i) => {
    const s = titre(t * 0.8, i + 3), sal = Math.sin(t * 0.6 + i * 1.7) * 0.0025 * w;
    daire(c, b.kandil, k.x * w + sal, k.y * h, w * k.r * 1.9, w * k.r * 1.9, 0.55 * s * (1 - gunduz * 0.45));
  });
  // kor taneleri
  for (let i = 0; i < 9; i++) {
    const s = 0.16 + karma(i + 1) * 0.12, u = (t * s + karma(i + 20)) % 1, sir = Math.floor(t * s + karma(i + 20));
    const x = ox + (karma(sir * 7 + i) - 0.5) * 0.12 * w + Math.sin(t * 2 + i) * 0.012 * w * u, y = oy + 0.012 * h - u * 0.075 * h;
    daire(c, b.kor, x, y, w * 0.0052, w * 0.0052, (1 - u) * 0.95);
  }
  // kemerin altında dolaşan duman
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.018 + i / 6) % 1, g = Math.sin(u * Math.PI);
    daire(c, b.duman, (0.5 + (karma(i + 50) - 0.5) * 0.9 + 0.12 * Math.sin(t * 0.09 + i * 2)) * w, (0.215 - u * 0.2) * h, w * (0.22 + 0.16 * u), w * (0.09 + 0.05 * u), g * 0.9);
  }
  if (gunduz > 0) HAN_IC.pencere.forEach((q, i) => {
    const x = q.x * w, y = q.y * h, yon = i ? -1 : 1;
    b.gun.setAlphaf(gunduz * (0.86 + 0.06 * Math.sin(t * 0.4 + i)));
    // pencereden halıya inen ışık: açılan dörtgen
    const p = Skia.Path.Make(), e0 = 0.018 * w, e1 = 0.085 * w, dx = yon * 0.17 * w;
    p.moveTo(-e0, 0); p.lineTo(e0, 0); p.lineTo(dx + e1, 1); p.lineTo(dx - e1, 1); p.close();
    c.save(); c.translate(x, y - 0.012 * h); c.scale(1, 0.26 * h); c.drawPath(p, b.gun); c.restore();
    daire(c, b.kandil, x, y, w * 0.07, w * 0.085, 0.5 * gunduz);
    for (let k = 0; k < 7; k++) {
      const u = (t * (kar ? 0.10 : 0.025) + karma(k + i * 9)) % 1, z = karma(k * 3 + i) - 0.5;
      b.kar.setAlphaf((kar ? 0.8 : 0.35) * Math.sin(u * Math.PI) * gunduz);
      c.drawCircle(x + dx * u + z * 2 * (e0 + (e1 - e0) * u), y + u * 0.24 * h, kar ? 1.3 : 0.8, b.kar);
    }
  });
}

/** Sayfanın arkasındaki han. `gece` cihazın saatinden gelir (çağıran verir), `mevsim` yerleşimin mevsimidir. */
export function HanMekani({ en, boy, hanNo, gece, mevsim, ozel = false, sessiz = false }: { en: number; boy: number; hanNo: number; gece: boolean; mevsim: Mevsim | undefined; ozel?: boolean; /** Sohbet boşken halı daha aydınlık görünür. */ sessiz?: boolean }) {
  const canli = useCanli(), o = icOlcusu(en, boy, ozel), hava = hanHavasi(hanNo);
  const ms = useSharedValue(1200), son = useSharedValue(0);
  useFrameCallback((k) => { if (k.timeSinceFirstFrame - son.value >= KARE_MS) { son.value = k.timeSinceFirstFrame; ms.value = 1200 + k.timeSinceFirstFrame; } }, canli);
  const boya = useMemo(() => boyaKur(YAGIS[mevsim ?? "yaz"] ?? YAGIS.yaz!), [mevsim]);
  const gunduz = gece ? 0 : 1, kar = mevsim === "kis", w = o.w, h = o.h, hc = Math.min(h * PAY, boy - o.y);
  const resim = useDerivedValue(() => {
    const p = Skia.PictureRecorder(), c = p.beginRecording(Skia.XYWHRect(0, 0, w, hc));
    if (boya) hanKaresi(c, boya, w, h, ms.value / 1000, gunduz, kar);
    return p.finishRecordingAsPicture();
  }, [boya, w, h, hc, gunduz, kar]);
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: "#0E0906" }]}>
    <Image source={HAN_IC.gorsel} fadeDuration={0} style={{ position: "absolute", left: o.x, top: o.y, width: w, height: h }} resizeMode="stretch" />
    <View style={[StyleSheet.absoluteFill, { backgroundColor: hava.ton }]} />
    {gece ? null : <LinearGradient colors={["rgba(255,238,206,0.34)", "rgba(255,228,184,0.15)", "rgba(0,0,0,0)"]} locations={[0, 0.3, 0.55]} style={StyleSheet.absoluteFill} />}
    {boya ? <Canvas style={{ position: "absolute", left: o.x, top: o.y, width: w, height: hc }}><Picture picture={resim} /></Canvas> : null}
    {/* üstte başlık, altta sohbet okunsun */}
    <LinearGradient colors={["rgba(10,6,3,0.62)", "rgba(10,6,3,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96 }} />
    <LinearGradient colors={sessiz ? ["rgba(12,8,4,0)", "rgba(12,8,4,0.38)", "rgba(12,8,4,0.88)"] : ["rgba(12,8,4,0)", "rgba(12,8,4,0.70)", "rgba(12,8,4,0.93)"]} locations={[0, 0.42, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: ozel ? o.sofraY + 60 : o.ocakY + 60 }} />
    {ozel ? <LinearGradient colors={["rgba(14,8,4,0.55)", "rgba(14,8,4,0.15)", "rgba(14,8,4,0)"]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} /> : null}
  </View>;
}
