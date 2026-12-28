// Hanın yaşayan içi. Tek ana ışık ocaktır: alevi burada yanar; gücü duvara, halıya, bakıra (harlı resmin saydamlığı) ve oyuncu
// portrelerinin kenarına (han-yer-ui.tsx) aynı saatten gider, hepsi birlikte titrer. Gölgeyi gök doldurur: pencereden ince ay ya da
// gün ışığı iner, toz yalnız o ışıkta görünür, kışın kar. Ocak hanın kalabalığıyla harlanır. Çizim ~25 karedir, yalnız ekran
// öndeyken döner; sade modda tek durağan kare kalır.
import { useCallback, useEffect, useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import { BlendMode, Canvas, Picture, Skia, TileMode, type SkCanvas, type SkPaint, type SkRuntimeEffect } from "@shopify/react-native-skia";
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useCanli } from "../use-canli";
import { GURULTU, alevCiz, atesKaynagi, derle, sac, type Ates } from "../canli/cizim";
import { hanHavasi, icOlcusu, titre, type HanKadraji } from "./han-ic";
import type { Mevsim } from "./protokol";

const KARE_MS = 40;
/** Canlı ışığın çizildiği pay (resmin üst yarısı; altı sohbetin zemini). */
const PAY = 0.52;
type Uclu = [number, number, number];
const GUN: Record<string, Uclu> = { kis: [0.80, 0.89, 1], ilkbahar: [1, 0.95, 0.84], yaz: [1, 0.89, 0.66], sonbahar: [1, 0.82, 0.58] };
const AY: Uclu = [0.55, 0.72, 1];

// Ocağın ateşi: odunların üstünden dil dil yükselen, ucu kopup sönen alev; dibi ak-sarı, ucu koyu kızıl.
const OCAK = `uniform float2 uc;uniform float2 olc;uniform float t;uniform float guc;${GURULTU}
half4 main(float2 p){
 float2 q=(p-uc)/olc;float y=-q.y,x=q.x*2.;
 if(y<-.12||y>1.25||abs(x)>1.25)return half4(0);
 float yy=max(y,0.);
 x+=(g(float2(x*1.6+3.,y*1.5-t*1.5))-.5)*.62*yy;
 float dil=o(float2(x*3.1+11.,y*1.9-t*2.1))+.35*(g(float2(x*7.,y*4.6-t*4.4))-.5);
 float taban=1.-pow(abs(x)/(.96-.34*yy),2.4);
 float f=taban*1.05+dil*1.25-.78-yy*(1.32/max(guc,.35));
 f*=smoothstep(-.12,.05,y);
 float a=smoothstep(.02,.34,f);
 float3 c=mix(float3(.80,.13,.015),float3(1.,.44,.07),smoothstep(.06,.42,f));
 c=mix(c,float3(1.,.78,.34),smoothstep(.38,.80,f));c=mix(c,float3(1.,.95,.78),smoothstep(.78,1.25,f));
 return half4(half3(c*a),a*.55);}`;
const ocakKaynagi: () => { ocak: SkRuntimeEffect } | null = derle({ ocak: OCAK });

/** Hanın tek ateşi: saat ve o anki güç (0..1,2). Sahne, alev ve portrelerin kenar ışığı aynı değeri okur. */
export interface HanIsigi { ms: SharedValue<number>; ates: SharedValue<number>; harla: () => void }
/** `kisi`: handaki insan sayısı; ocak kalabalıkla harlanır (boşken de yanar). `harla`: bir odun atılmış gibi kısa yükseliş. */
export function useHanIsigi(kisi: number): HanIsigi {
  const canli = useCanli(), hedef = 0.62 + 0.30 * Math.min(1, kisi / 14);
  const ms = useSharedValue(1200), son = useSharedValue(0), guc = useSharedValue(hedef), ek = useSharedValue(0);
  useFrameCallback((k) => { if (k.timeSinceFirstFrame - son.value >= KARE_MS) { son.value = k.timeSinceFirstFrame; ms.value = 1200 + k.timeSinceFirstFrame; } }, canli);
  useEffect(() => { guc.value = canli ? withTiming(hedef, { duration: 2400, easing: Easing.inOut(Easing.quad) }) : hedef; }, [hedef, canli, guc]);
  const ates = useDerivedValue(() => (guc.value + ek.value) * titre(ms.value / 1000, 0));
  // önce odun ateşi bir an bastırır, sonra harlanır, yavaşça durulur
  const harla = useCallback(() => {
    if (canli) ek.value = withSequence(withTiming(-0.16, { duration: 260 }), withTiming(0.60, { duration: 620, easing: Easing.out(Easing.quad) }), withDelay(500, withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.quad) })));
  }, [canli, ek]);
  return useMemo(() => ({ ms, ates, harla }), [ms, ates, harla]);
}

interface Boya { ates: SkPaint; kandil: SkPaint; kor: SkPaint; duman: SkPaint; gok: SkPaint; kar: SkPaint }
const renk = ([r, g, b]: Uclu, a: number) => Skia.Color(`rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`);
/** Birim daire boyaları bir kez kurulur; karede yalnız ölçek ve saydamlık değişir. */
function boyaKur(gok: Uclu): Boya | null {
  try {
    const halka = (u: Uclu, dur: number[], yer: number[], ekle = true) => {
      const p = Skia.Paint(); p.setAntiAlias(true);
      p.setShader(Skia.Shader.MakeRadialGradient({ x: 0, y: 0 }, 1, dur.map((a) => renk(u, a)), yer, TileMode.Clamp));
      if (ekle) p.setBlendMode(BlendMode.Plus);
      return p;
    };
    const huzme = Skia.Paint(); huzme.setAntiAlias(true); huzme.setBlendMode(BlendMode.Plus);
    huzme.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: 0, y: 1 }, [0.5, 0.26, 0].map((a) => renk(gok, a)), [0, 0.55, 1], TileMode.Clamp));
    const kar = Skia.Paint(); kar.setAntiAlias(true); kar.setColor(renk([0.94, 0.96, 1], 1));
    return { ates: halka([1, 0.46, 0.13], [0.55, 0.2, 0], [0, 0.4, 1]), kandil: halka([1, 0.7, 0.34], [0.62, 0.17, 0], [0, 0.35, 1]), kor: halka([1, 0.62, 0.2], [1, 0.5, 0], [0, 0.3, 1]),
      duman: halka([0.52, 0.54, 0.62], [0.055, 0.025, 0], [0, 0.5, 1], false), gok: huzme, kar };
  } catch { return null; }
}
function daire(c: SkCanvas, p: SkPaint, x: number, y: number, rx: number, ry: number, a: number) {
  "worklet";
  if (a <= 0.004) return;
  p.setAlphaf(Math.min(1, a));
  c.save(); c.translate(x, y); c.scale(rx, ry); c.drawCircle(0, 0, 1, p); c.restore();
}

function hanKaresi(c: SkCanvas, b: Boya, k: HanKadraji, oc: { ocak: SkRuntimeEffect } | null, mum: Ates | null, w: number, h: number, t: number, f: number, gunduz: boolean, kar: boolean) {
  "worklet";
  const ox = k.alev.x * w, oy = k.alev.y * h, ae = k.alev.en * w, ab = k.alev.boy * h;
  // gök ışığı: pencereden inen ince huzme (iç içe üç dilim, kenarı yumuşak) ve içindeki toz ya da kar
  k.pencere.forEach((q, i) => {
    const x = q.x * w, y = q.y * h, dx = (q.vx - q.x) * w, dy = (q.vy - q.y) * h;
    for (let j = 0; j < 3; j++) {
      const p = Skia.Path.Make(), e0 = (0.024 - j * 0.007) * w, e1 = (0.095 - j * 0.027) * w;
      p.moveTo(-e0, 0); p.lineTo(e0, 0); p.lineTo(dx + e1, 1); p.lineTo(dx - e1, 1); p.close();
      b.gok.setAlphaf((gunduz ? 0.34 : 0.17) * (0.93 + 0.07 * Math.sin(t * 0.4 + i)));
      c.save(); c.translate(x, y); c.scale(1, dy); c.drawPath(p, b.gok); c.restore();
    }
    for (let j = 0; j < 9; j++) {
      const u = (t * (kar ? 0.10 : 0.016 + 0.012 * sac(j, 3)) + sac(j, i + 1)) % 1, z = (sac(j, i + 7) - 0.5) * 1.6, e = (0.02 + 0.07 * u) * w;
      b.kar.setAlphaf((kar ? 0.8 : 0.5) * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(t * 1.3 + j * 2)));
      c.drawCircle(x + dx * u + z * e + Math.sin(t * 0.5 + j) * 0.008 * w, y + dy * u, kar ? 1.3 : 0.55 + 0.45 * sac(j, 5), b.kar);
    }
  });
  // ocak: alev, yakın hâlesi ve havaya savrulan köz
  daire(c, b.ates, ox, oy - ab * 0.3, ae * 1.9, ae * 1.7, 0.40 * f);
  if (oc) {
    const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
    p.setShader(oc.ocak.makeShader([ox, oy, ae, ab, t, 0.34 + 0.92 * f]));
    c.drawRect(Skia.XYWHRect(ox - ae * 0.65, oy - ab * 1.25, ae * 1.3, ab * 1.4), p);
  } else daire(c, b.kor, ox, oy - ab * 0.2, ae * 0.4, ab * 0.5, 0.8 * f);
  for (let i = 0; i < 8; i++) {
    const s = 0.13 + sac(i, 1) * 0.1, v = t * s + sac(i, 2), u = v % 1, n = Math.floor(v);
    const x = ox + (sac(n * 7 + i, 3) - 0.5) * ae * 0.8 + Math.sin(t * 1.6 + i * 2 + u * 3) * 0.02 * w * u, y = oy - ab * (0.2 + 1.5 * u);
    daire(c, b.kor, x, y, w * 0.0045, w * 0.0045, Math.min(1, u * 8) * (1 - u) * (0.35 + 0.65 * f));
  }
  k.kandil.forEach((q, i) => {
    const s = titre(t * 0.8, i + 3), sal = Math.sin(t * 0.6 + i * 1.7) * 0.0025 * w;
    daire(c, b.kandil, q.x * w + sal, q.y * h, w * q.r * 1.5, w * q.r * 1.5, (gunduz ? 0.22 : 0.40) * s);
  });
  if (k.mum && mum) alevCiz(c, mum, k.mum.boy * h, k.mum.x * w, k.mum.y * h + k.mum.boy * h * 0.45, 0.85 * titre(t, 9), t, 0.05 * Math.sin(t * 0.9), 4);
  // kemerin altında dolaşan duman
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.018 + i / 6) % 1;
    daire(c, b.duman, (0.5 + (sac(i, 11) - 0.5) * 0.9 + 0.12 * Math.sin(t * 0.09 + i * 2)) * w, (0.215 - u * 0.2) * h, w * (0.22 + 0.16 * u), w * (0.09 + 0.05 * u), Math.sin(u * Math.PI) * 0.9);
  }
}

/** Sayfanın arkasındaki han. `gece` cihazın saatinden gelir (çağıran verir), `mevsim` yerleşimin mevsimidir. */
export function HanMekani({ en, boy, hanNo, gece, mevsim, isik, ozel = false, sessiz = false }: { en: number; boy: number; hanNo: number; gece: boolean; mevsim: Mevsim | undefined; isik: HanIsigi; ozel?: boolean; /** Sohbet boşken halı daha aydınlık görünür. */ sessiz?: boolean }) {
  const o = icOlcusu(en, boy, ozel), { k, w, h } = o, hava = hanHavasi(hanNo), { ms, ates } = isik;
  const boya = useMemo(() => boyaKur(gece ? AY : GUN[mevsim ?? "yaz"] ?? GUN.yaz!), [gece, mevsim]), oc = ocakKaynagi(), mum = k.mum ? atesKaynagi() : null;
  const kar = mevsim === "kis", hc = Math.min(h * PAY, boy);
  const resim = useDerivedValue(() => {
    const p = Skia.PictureRecorder(), c = p.beginRecording(Skia.XYWHRect(0, 0, w, hc));
    if (boya) hanKaresi(c, boya, k, oc, mum, w, h, ms.value / 1000, ates.value, !gece, kar);
    return p.finishRecordingAsPicture();
  }, [boya, k, w, h, hc, gece, kar]);
  const har = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (ates.value - 0.30) / 0.85)) }));
  const [kis, harli] = k.gorsel[gece ? "gece" : "gunduz"], yer = { position: "absolute" as const, left: o.x, top: o.y, width: w, height: h };
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: "#0B0A0E" }]}>
    <Image source={kis} fadeDuration={0} style={yer} resizeMode="stretch" />
    <Animated.View style={[yer, har]}><Image source={harli} fadeDuration={0} style={{ width: w, height: h }} resizeMode="stretch" /></Animated.View>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: hava.ton }]} />
    {boya ? <Canvas style={{ position: "absolute", left: o.x, top: o.y, width: w, height: hc }}><Picture picture={resim} /></Canvas> : null}
    {/* üstte başlık, altta sohbet okunsun: karanlık soğuktur, ateşin turuncusu yalnız ocağın çevresinde kalır */}
    <LinearGradient colors={ozel ? ["rgba(8,8,14,0.92)", "rgba(8,8,14,0.74)", "rgba(8,8,14,0)"] : ["rgba(8,8,14,0.66)", "rgba(8,8,14,0.3)", "rgba(8,8,14,0)"]} locations={[0, 0.55, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 112 }} />
    <LinearGradient colors={sessiz ? ["rgba(9,9,15,0)", "rgba(9,9,15,0.34)", "rgba(9,9,15,0.86)"] : ["rgba(9,9,15,0)", "rgba(9,9,15,0.66)", "rgba(9,9,15,0.92)"]} locations={[0, 0.42, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: ozel ? h * 0.47 : o.eksenY + 60 }} />
  </View>;
}
