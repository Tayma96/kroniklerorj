// KRONIKLER_CANLI=1: canlandırmaların gerçekten yürüdüğü küçük Reanimated taklidi (video, pafta ve kare süresi ölçümü için).
// window.__SAAT(ms) verilirse zaman elle yürür: aynı kare her çekimde aynıdır.
import React, { useEffect, useMemo, useReducer, useRef } from "react";
import * as RN from "react-native";
const canli = new Set(); let elle = null; const simdi = () => elle ?? performance.now(); window.__KARE = [];
const tikla = () => { const t0 = performance.now(); for (const d of [...canli]) d.adim(simdi()); const s = performance.now() - t0; if (canli.size) window.__KARE.push(s); };
window.__SAAT = (ms) => { elle = ms; tikla(); }; window.__ELLE = () => { elle = simdi(); };
(function dongu() { if (elle === null) tikla(); requestAnimationFrame(dongu); })();
const cubic = (a, b, c, d) => (x) => { let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, X = 3 * a * m * (1 - m) ** 2 + 3 * c * m * m * (1 - m) + m ** 3; if (X < x) lo = m; else hi = m; } const m = (lo + hi) / 2; return 3 * b * m * (1 - m) ** 2 + 3 * d * m * m * (1 - m) + m ** 3; };
const kuad = (x) => x * x;
export const Easing = { linear: (x) => x, quad: kuad, cubic: (x) => x ** 3, ease: cubic(.42, 0, 1, 1), sin: (x) => 1 - Math.cos(x * Math.PI / 2), exp: (x) => x && 2 ** (10 * (x - 1)), circle: (x) => 1 - Math.sqrt(1 - x * x), back: () => kuad, bezier: cubic, bounce: (x) => x, elastic: () => (x) => x, poly: (n) => (x) => x ** n, in: (f) => f, out: (f) => (x) => 1 - f(1 - x), inOut: (f) => (x) => x < .5 ? f(2 * x) / 2 : 1 - f(2 - 2 * x) / 2 };
const anim = (bas) => ({ __anim: bas });
const cevir = (v) => v && v.__anim ? v : anim((_, t) => ({ v, bitti: true, t }));
export const withTiming = (hedef, o = {}, bit) => anim((ilk, t0) => { const s = o.duration ?? 300, e = o.easing || Easing.inOut(Easing.quad); return (t) => { const f = s <= 0 ? 1 : Math.min(1, (t - t0) / s); if (f >= 1) bit?.(true); return { v: typeof hedef === "number" && typeof ilk === "number" ? ilk + (hedef - ilk) * e(f) : hedef, bitti: f >= 1 }; }; });
export const withSpring = (h, _o, b) => withTiming(h, { duration: 380, easing: Easing.out(Easing.cubic) }, b);
export const withDelay = (ms, a) => anim((ilk, t0) => { let ic = null; return (t) => { if (t < t0 + ms) return { v: ilk, bitti: false }; ic ??= bas(a, ilk, t0 + ms); return ic(t); }; });
export const withSequence = (...l) => anim((ilk, t0) => { let i = 0, ic = bas(l[0], ilk, t0); return (t) => { let r = ic(t); while (r.bitti && i < l.length - 1) { i++; ic = bas(l[i], r.v, t); r = ic(t); } return { v: r.v, bitti: r.bitti && i === l.length - 1 }; }; });
export const withRepeat = (a, n = 2, ters = false) => anim((ilk, t0) => { let k = 0, ic = bas(a, ilk, t0), geri = null, t1 = t0, sure = 0; return (t) => { if (geri !== null) { const f = Math.min(1, (t - t1) / sure); const v = geri + (ilk - geri) * f; if (f >= 1) { geri = null; k++; ic = bas(a, ilk, t); t1 = t; } return { v, bitti: n > 0 && k >= n }; } const r = ic(t); if (r.bitti) { k++; if (n > 0 && k >= n) return r; if (ters) { sure = Math.max(16, t - t1); geri = r.v; t1 = t; } else { ic = bas(a, ilk, t); t1 = t; } } return { v: r.v, bitti: false }; }; });
function bas(a, ilk, t) { const c = cevir(a).__anim(ilk, t); return typeof c === "function" ? c : () => c; }
let izle = null;
class Deger {
  constructor(v) { this.v = v; this.d = new Set(); this.a = null; }
  get value() { izle?.add(this); return this.v; }
  set value(x) { if (x && x.__anim) { this.a = bas(x, this.v, simdi()); canli.add(this); } else { this.a = null; canli.delete(this); this.yaz(x); } }
  get() { return this.value; } set(x) { this.value = typeof x === "function" ? x(this.v) : x; }
  yaz(x) { if (Object.is(x, this.v)) return; this.v = x; for (const f of [...this.d]) f(); }
  adim(t) { if (!this.a) return; const r = this.a(t); if (r.bitti) { this.a = null; canli.delete(this); } this.yaz(r.v); }
  __dinle(f) { this.d.add(f); return () => this.d.delete(f); }
}
const olc = (fn) => { const on = izle, s = new Set(); izle = s; try { return [fn(), s]; } finally { izle = on; } };
export const useSharedValue = (v) => { const r = useRef(null); r.current ??= new Deger(v); return r.current; };
export const makeMutable = (v) => new Deger(v);
export const cancelAnimation = (d) => { if (d) { d.a = null; canli.delete(d); } };
function useTurev(fn, sonra) { const son = useRef(fn); son.current = fn; const [, tekrar] = useReducer((x) => x + 1, 0); const d = useRef(null); const [v, kaynak] = olc(fn); d.current ??= new Deger(v); d.current.v = v;
  useEffect(() => { const f = () => { const [y] = olc(son.current); if (sonra) sonra(y, tekrar); else d.current.yaz(y); }; const b = [...kaynak].map((k) => k.__dinle(f)); f(); return () => b.forEach((x) => x()); }); return d.current; }
export const useDerivedValue = (fn) => useTurev(fn);
export const useAnimatedStyle = (fn) => { const eski = useRef(""); const d = useTurev(fn, (y, tekrar) => { const s = JSON.stringify(y); if (s !== eski.current) { eski.current = s; tekrar(); } }); eski.current = JSON.stringify(d.v); return d.v; };
export const useAnimatedProps = (fn) => olc(fn)[0], useAnimatedReaction = () => {}, useFrameCallback = () => ({ setActive() {} }), useAnimatedRef = () => useRef(null), useAnimatedScrollHandler = () => () => {}, useReducedMotion = () => false;
export const interpolate = (x, a, b) => { let i = 0; while (i < a.length - 2 && x > a[i + 1]) i++; const f = Math.max(0, Math.min(1, (x - a[i]) / (a[i + 1] - a[i]))); return b[i] + (b[i + 1] - b[i]) * f; }, interpolateColor = (x, a, b) => b[x > (a[0] + a[a.length - 1]) / 2 ? b.length - 1 : 0], Extrapolation = { CLAMP: "clamp" };
export const runOnJS = (f) => f, runOnUI = (f) => f;
const zincir = new Proxy(() => zincir, { get: () => zincir, apply: () => zincir });
export const FadeInDown = zincir, FadeIn = zincir, FadeOut = zincir, FadeOutUp = zincir, Layout = zincir, FadeInUp = zincir, ZoomIn = zincir, LinearTransition = zincir;
const { View, Text, Image, TextInput, ScrollView } = RN; const duz = (B) => React.forwardRef(({ entering, exiting, layout, animatedProps, ...p }, r) => <B ref={r} {...p} {...(animatedProps || {})} />);
export default { View: duz(View), Text: duz(Text), Image: duz(Image), TextInput, ScrollView: duz(ScrollView), createAnimatedComponent: (c) => c };
