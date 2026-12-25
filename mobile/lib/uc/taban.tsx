// Üç boyutlu sahnelerin ortak tabanı: bağlamı açar, dokuları yükler, dokunmayı sahneye taşır, durağan yedeği gösterir.
// Pil: kimse dokunmuyorsa ortam zamanı 21 saniyede (haritada akşam çöktükten sonra) yavaşlayıp durur ve çizim kesilir; sayfa arkadayken ve uygulama arka plandayken hiç çizilmez.
// Zayıf telefon: kareler geç geliyorsa çözünürlük iki kademe iner; yine yetmezse durağan resme dönülür ve oturum boyunca öyle kalır.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, AppState, Easing, Image, PanResponder, PixelRatio, View, type GestureResponderEvent, type ImageSourcePropType } from "react-native";
import { Asset } from "expo-asset";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import type { PerspectiveCamera, Scene, Texture } from "three";
import { ciziciKur, dokuYap, type Cizici, type GL, type SonAyar } from "./cizici";
import { useCanli } from "../use-canli";

export interface UcSahne {
  sahne: Scene; kamera: PerspectiveCamera; son: SonAyar;
  boyut(en: number, boy: number): void;
  adim(dt: number, hiz: number): boolean;
  surukle(dx: number, dy: number, W: number): void;
  cevir(aci: number, egim: number, olcek: number): void;
  birak(): void;
}
export interface UcKol<S extends UcSahne = UcSahne> { sahne: S | null; uyandir(): void }
export interface UcDoku { kaynak: number; tekrar?: boolean }

const DINLENME = 21000, DURULMA = 2500; // ms
const KADEME = [1, 0.74, 0.54] as const;  // ara karenin çözünürlük payı
const AZAMI_PIKSEL = 1000;                // ara karenin en geniş hâli (telefonun pikseli daha çok olsa da)
let zayif = false, kademe = 0;

type Ozellik<S extends UcSahne> = {
  en: number; boy: number; dokular: Record<string, UcDoku>; kur: (d: Record<string, Texture>) => S; kol: UcKol<S>;
  /** Her çizilen kareden sonra (etiketleri kaydırmak için). */ kare?: (s: S) => void;
  /** Sahne açıldı (true) ya da durağan resme dönüldü (false). */ durum?: (canli: boolean) => void;
};

// Dokunma: yana sürükleme haritayı kaydırır, dikey sürükleme sayfayı kaydırmaya devam eder; iki parmak yakınlaştırır, döndürür ve eğer.
// Üst katmanda durur: parmak bir etiketin üstünde başlasa da sürükleme ve iki parmak haritaya geçer, kısa dokunuş etikette kalır.
function useDokunma(kol: UcKol<any>, en: number, boy: number, dokun?: (x: number, y: number) => void, tut?: (v: boolean) => void) {
  const g0 = useRef({ en, boy, dokun, tut }).current; Object.assign(g0, { en, boy, dokun, tut });
  const p = useRef({ iki: false, tasindi: false, d: 0, a: 0, y: 0, dx: 0, dy: 0, x0: 0, y0: 0, t0: 0, tuttu: false }).current;
  return useRef((() => {
    const olc = (e: GestureResponderEvent) => { const [a, b] = e.nativeEvent.touches; const dx = b.pageX - a.pageX, dy = b.pageY - a.pageY; return { d: Math.hypot(dx, dy) || 1, a: Math.atan2(dy, dx), y: (a.pageY + b.pageY) / 2 }; };
    // Hareket haritanınsa sayfanın kaydırması parmak kalkana dek kilitlenir (yoksa iki parmakta sayfa kayar).
    const tuttur = (v: boolean) => { if (p.tuttu !== v) { p.tuttu = v; g0.tut?.(v); } };
    const benim = (e: GestureResponderEvent, dx: number, dy: number) => !!kol.sahne && (e.nativeEvent.touches.length > 1 || Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: (e, g) => benim(e, g.dx, g.dy),
      onPanResponderGrant: (e, g) => { p.iki = false; p.tasindi = Math.abs(g.dx) + Math.abs(g.dy) > 5 || e.nativeEvent.touches.length > 1; p.dx = g.dx; p.dy = g.dy; p.x0 = e.nativeEvent.locationX; p.y0 = e.nativeEvent.locationY; p.t0 = performance.now(); if (p.tasindi) tuttur(true); },
      onPanResponderMove: (e, g) => {
        const s = kol.sahne as UcSahne | null; if (!s) return;
        if (!p.tuttu) { if (!benim(e, g.dx, g.dy)) { if (Math.abs(g.dy) > 7) p.tasindi = true; return; } tuttur(true); p.tasindi = true; }
        kol.uyandir();
        if (e.nativeEvent.touches.length > 1) { const o = olc(e); if (p.iki) { let a = o.a - p.a; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; s.cevir(-a, (o.y - p.y) * 0.004, o.d / p.d); } p.iki = true; p.d = o.d; p.a = o.a; p.y = o.y; p.dx = g.dx; p.dy = g.dy; return; }
        if (p.iki) { p.iki = false; p.dx = g.dx; p.dy = g.dy; return; }
        s.surukle(g.dx - p.dx, g.dy - p.dy, g0.en); p.dx = g.dx; p.dy = g.dy;
      },
      onPanResponderRelease: () => { tuttur(false); if (!p.tasindi && performance.now() - p.t0 < 500) g0.dokun?.(p.x0 / g0.en, p.y0 / g0.boy); },
      onPanResponderTerminate: () => tuttur(false),
      onPanResponderTerminationRequest: () => !p.tuttu,
      onShouldBlockNativeResponder: () => p.tuttu,
    }).panHandlers;
  })()).current;
}

/** Sekme ekranları arkada bağlı kalır: bağlam yalnız sayfa öndeyken yaşar, çıkınca sökülür ve belleği boşalır. */
export function UcGorunum<S extends UcSahne>({ yedek, etiket, anahtar, children, dokun, tut, ...o }: Ozellik<S> & { /** Kısa dokunuş: görünümün kesri olarak yer. */ dokun?: (x: number, y: number) => void; /** Harita parmağı tutuyor: sayfa kaydırması kilitlensin. */ tut?: (v: boolean) => void; yedek: ImageSourcePropType; etiket: string; anahtar: string; children?: ReactNode }) { // anahtar: oyun durumu değişince sahne yeniden kurulur
  const onde = useCanli(); // sade modda ve ekran arkadayken false
  const [kapali, setKapali] = useState(zayif); const { en, boy } = o, el = useDokunma(o.kol, en, boy, dokun, tut);
  return <View {...el} style={{ width: en, height: boy, overflow: "hidden", backgroundColor: "#0E0A06" }}>
    <Image source={yedek} resizeMode="cover" accessible accessibilityRole="image" accessibilityLabel={etiket} style={{ position: "absolute", width: en, height: boy }} />
    {onde && !kapali ? <Canli key={`${anahtar}|${en}x${boy}`} {...o} vazgec={() => { zayif = true; setKapali(true); }} /> : null}
    {children}
  </View>;
}

function Canli<S extends UcSahne>({ en, boy, dokular, kur, kol, kare, durum, vazgec: kapat }: Ozellik<S> & { vazgec: () => void }) {
  const acik = useRef(new Animated.Value(0)).current;
  const iz = useRef({ gl: null as GL | null, cizer: null as Cizici | null, kare, durum, etkin: AppState.currentState !== "background", rid: 0, son: 0, sonDokunus: 0, t: 0, n: 0, toplam: 0, atla: false, oldu: false, cizildi: false }).current;
  iz.kare = kare; iz.durum = durum;

  const vazgec = () => { iz.oldu = true; iz.durum?.(false); kapat(); };
  const adim = (simdi: number) => {
    iz.rid = 0; const s = kol.sahne, c = iz.cizer, gl = iz.gl; if (!s || !c || !gl || iz.oldu || !iz.etkin) return;
    const bos = simdi - iz.sonDokunus, hiz = Math.max(0, Math.min(1, 1 - (bos - DINLENME) / DURULMA));
    // Kendi hâlindeyken saniyede 30, dokunurken ve kamera giderken en çok 60 kare (120 Hz ekranda da).
    if (iz.son && simdi - iz.son < (iz.atla ? 30 : 14)) { iz.rid = requestAnimationFrame(adim); return; }
    const ham = iz.son ? simdi - iz.son : 16, dt = Math.min(0.05, ham / 1000); iz.son = simdi; iz.t += dt;
    let suruyor = false;
    try { gl.getError(); suruyor = s.adim(dt, hiz); c.ciz(s.sahne, s.kamera, s.son, iz.t); } catch { vazgec(); return; }
    iz.kare?.(s);
    if (!iz.cizildi) { iz.cizildi = true; iz.durum?.(true); Animated.timing(acik, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }
    // Hız ölçümü: ilk kareler (derleme) sayılmaz; 40 karede bir karar verilir.
    if (ham < 400 && ++iz.n > 12) { iz.toplam += ham; if (iz.n >= 52) { const ort = iz.toplam / 40; iz.n = 12; iz.toplam = 0; if (ort > 42 && !__DEV__ && !ONIZLEME) { if (kademe < KADEME.length - 1) { kademe++; c.olcekle(olcekAl(gl)); } else if (ort > 62) { vazgec(); return; } } } }
    iz.atla = !suruyor; if (suruyor || hiz > 0) iz.rid = requestAnimationFrame(adim); else iz.son = 0;
  };
  const surdur = () => { if (!iz.rid && !iz.oldu) { iz.son = 0; iz.atla = false; iz.rid = requestAnimationFrame(adim); } };
  kol.uyandir = () => { iz.sonDokunus = performance.now(); surdur(); };

  const acildi = async (ham: ExpoWebGLRenderingContext) => {
    const gl = ham as unknown as GL;
    try {
      const ad = Object.keys(dokular), D = await Promise.all(ad.map((k) => Asset.fromModule(dokular[k].kaynak).downloadAsync()));
      if (iz.oldu) return; if (!(ham as { supportsWebGL2?: boolean }).supportsWebGL2) { vazgec(); return; }
      const T: Record<string, Texture> = {}; ad.forEach((k, i) => { const a = D[i]; if (!a.localUri || !a.width || !a.height) throw new Error("doku"); T[k] = dokuYap({ localUri: a.localUri, width: a.width, height: a.height }, dokular[k].tekrar); });
      iz.gl = gl; iz.cizer = ciziciKur(gl, gl.drawingBufferWidth, gl.drawingBufferHeight, olcekAl(gl)); const s = kur(T); s.boyut(gl.drawingBufferWidth, gl.drawingBufferHeight);
      const birak = s.birak; s.birak = () => { birak(); for (const k of ad) T[k].dispose(); }; kol.sahne = s; kol.uyandir();
    } catch { if (!iz.oldu) vazgec(); }
  };
  useEffect(() => { iz.oldu = false; const a = AppState.addEventListener("change", (d) => { iz.etkin = d === "active"; if (iz.etkin) kol.uyandir(); });
    return () => { a.remove(); iz.oldu = true; if (iz.rid) cancelAnimationFrame(iz.rid); iz.rid = 0; try { kol.sahne?.birak(); iz.cizer?.birak(); } catch {} kol.sahne = null; kol.uyandir = () => {}; iz.cizer = null; iz.gl = null; iz.durum?.(false); }; }, []);

  return <Animated.View style={{ position: "absolute", width: en, height: boy, opacity: acik }}><GLView style={{ width: en, height: boy }} onContextCreate={(gl) => { void acildi(gl); }} /></Animated.View>;
}
const ONIZLEME = typeof document !== "undefined";
function olcekAl(gl: GL): number { return Math.min(1, AZAMI_PIKSEL / gl.drawingBufferWidth, 2.2 / PixelRatio.get()) * KADEME[kademe]; }
