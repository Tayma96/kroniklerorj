// Soğuk açılış: sistem açılış resmindeki sönük mühür aynı yer ve boyda devralınır, oymasında köz tutuşur, ad belirir
// ve menüye yumuşakça açılır. Yüklemeyle aynı anda yürür; dokununca (oyun hazırsa) geçilir, sade modda durağandır.
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { KIMLIK } from "./acilis-kimlik";
import * as SplashScreen from "expo-splash-screen";
import { isReduceMotion } from "./perf";
import { C, F } from "./theme";

const SONUK = require("../assets/acilis/sonuk.webp");
const ALEV = require("../assets/acilis/alev.webp");
const BOY = 200;        // app.json splash imageWidth ile aynı: devir anında mühür kımıldamaz
const EN_AZ = 1900;     // ateşin tutuşup adın okunmasına yeten süre
const EN_COK = 9000;    // hiçbir koşulda perde kapalı kalmaz
const SONME = 480;

void SplashScreen.preventAutoHideAsync().catch(() => {});
const sistemPerdesiniKaldir = () => { void SplashScreen.hideAsync().catch(() => {}); };
setTimeout(sistemPerdesiniKaldir, 5000); // resim olayı gelmezse bile sistem ekranı kalkar

// Menü "hazırım" der, perde "açılıyorum" der: menünün giriş canlandırması perde aralanırken başlar.
let hazir = false, acildi = false;
const dinle = new Set<() => void>();
const haber = () => dinle.forEach((f) => f());
export function acilisHazir() { if (!hazir) { hazir = true; haber(); } }
export function useAcildi(): boolean {
  const [v, setV] = useState(acildi);
  useEffect(() => { const f = () => setV(acildi); dinle.add(f); f(); return () => { dinle.delete(f); }; }, []);
  return v;
}
export { sistemPerdesiniKaldir };

// Kıvılcımlar: tek saatten, konumları sabit (rastgele değil; her açılış aynı kompozisyon).
const KIVILCIM = [[-0.20, 0.00, 1.0, -14], [0.12, 0.16, 1.25, 18], [0.27, 0.34, 0.9, 10], [-0.07, 0.50, 1.15, -8], [0.03, 0.72, 0.85, 14], [-0.29, 0.62, 1.0, -18]] as const;
function Kivilcim({ saat, k }: { saat: SharedValue<number>; k: (typeof KIVILCIM)[number] }) {
  const [x, faz, hiz, sapma] = k;
  const st = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (saat.value - faz * 0.55) / 0.45));
    return { opacity: p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI) * 0.95, transform: [{ translateX: x * BOY + sapma * p }, { translateY: -20 - 150 * hiz * p }, { scale: 1 - 0.55 * p }] };
  });
  return <Animated.View style={[{ position: "absolute", left: BOY / 2 - 2, top: BOY / 2 - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: KIMLIK.kivilcim }, st]} />;
}

function Hale({ boy }: { boy: number }) {
  return <Svg width={boy} height={boy}>
    <Defs><RadialGradient id="acilisHale" cx="50%" cy="50%" rx="50%" ry="50%">
      <Stop offset="0" stopColor={KIMLIK.hale[0]} stopOpacity="0.5" /><Stop offset="0.45" stopColor={KIMLIK.hale[1]} stopOpacity="0.2" /><Stop offset="1" stopColor={KIMLIK.hale[2]} stopOpacity="0" />
    </RadialGradient></Defs>
    <Rect x="0" y="0" width={boy} height={boy} fill="url(#acilisHale)" />
  </Svg>;
}

export function Acilis({ yaziHazir }: { yaziHazir: boolean }) {
  const { height: H } = useWindowDimensions();
  const [bitti, setBitti] = useState(acildi);
  const [basladi, setBasladi] = useState(false);
  const yuklenen = useRef(0), kapaniyor = useRef(false), t0 = useRef(0);
  const alev = useSharedValue(0), yildiz = useSharedValue(0), saat = useSharedValue(0), ad = useSharedValue(0), perde = useSharedValue(1), buyu = useSharedValue(1);

  // Üç katman da çözülünce sistem ekranı kalkar; altında aynı kare durduğu için geçiş görünmez.
  const basla = () => {
    if (t0.current) return;
    t0.current = Date.now();
    sistemPerdesiniKaldir();
    setBasladi(true);
    if (isReduceMotion()) { alev.value = 1; yildiz.value = 1; return; }
    alev.value = withDelay(180, withSequence(withTiming(0.55, { duration: 150 }), withTiming(0.3, { duration: 110 }), withTiming(1, { duration: 380, easing: Easing.out(Easing.quad) })));
    yildiz.value = withDelay(620, withSequence(
      withTiming(1, { duration: 760, easing: Easing.inOut(Easing.quad) }),
      withRepeat(withTiming(0.8, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true), // yükleme sürerse köz nefes alır
    ));
    saat.value = withDelay(560, withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }));
  };
  const resim = () => { if (++yuklenen.current >= 3) basla(); };
  useEffect(() => { const y = setTimeout(basla, 1500); return () => clearTimeout(y); }, []);
  useEffect(() => { if (basladi && yaziHazir) ad.value = isReduceMotion() ? 1 : withDelay(Math.max(0, 950 - (Date.now() - t0.current)), withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) })); }, [basladi, yaziHazir]);

  const kapat = () => {
    if (kapaniyor.current) return;
    kapaniyor.current = true;
    acildi = true; haber();
    const sade = isReduceMotion();
    // Menü önce perdenin altında kurulur, sonra perde aralanır: takılma görünmez.
    perde.value = withDelay(140, withTiming(0, { duration: sade ? 220 : SONME, easing: Easing.inOut(Easing.quad) }));
    ad.value = withTiming(0, { duration: 180 }); // ad, menüdeki adla üst üste binmesin
    if (!sade) buyu.value = withDelay(140, withTiming(1.07, { duration: SONME, easing: Easing.in(Easing.quad) }));
    setTimeout(() => setBitti(true), 160 + SONME);
  };
  useEffect(() => {
    if (bitti || !basladi) return;
    let z: ReturnType<typeof setTimeout> | undefined;
    const bak = () => { if (hazir && z === undefined) z = setTimeout(kapat, Math.max(0, (isReduceMotion() ? 700 : EN_AZ) - (Date.now() - t0.current))); };
    dinle.add(bak); bak();
    const son = setTimeout(kapat, EN_COK);
    return () => { dinle.delete(bak); clearTimeout(z); clearTimeout(son); };
  }, [basladi, bitti]);
  // Bu katman kökte hep kurulu kalır: perde kalkınca yanıp sönen köz de durmalı, yoksa oyun boyunca her karede çalışır.
  useEffect(() => { const dur = () => [alev, yildiz, saat, ad, perde, buyu].forEach((v) => cancelAnimation(v)); if (bitti) dur(); return dur; }, [bitti]);

  const sPerde = useAnimatedStyle(() => ({ opacity: perde.value }));
  const sMuhur = useAnimatedStyle(() => ({ transform: [{ scale: buyu.value }] }));
  const sAlev = useAnimatedStyle(() => ({ opacity: alev.value }));
  const sYildiz = useAnimatedStyle(() => ({ opacity: yildiz.value }));
  const sHale = useAnimatedStyle(() => ({ opacity: alev.value * 0.35 + yildiz.value * 0.65, transform: [{ scale: 0.8 + yildiz.value * 0.2 }] }));
  const sAd = useAnimatedStyle(() => ({ opacity: ad.value, transform: [{ translateY: 8 * (1 - ad.value) }] }));
  if (bitti) return null;
  const hale = BOY * 2.1;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, zIndex: 50, elevation: 50 }, sPerde]}>
      <Pressable accessibilityRole="image" accessibilityLabel={KIMLIK.tam} onPress={() => { if (hazir && basladi) kapat(); }} style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <Animated.View style={[{ width: BOY, height: BOY }, sMuhur]}>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: (BOY - hale) / 2, top: (BOY - hale) / 2 }, sHale]}><Hale boy={hale} /></Animated.View>
          <Image source={SONUK} fadeDuration={0} onLoad={resim} onError={resim} style={s.kat} />
          <Animated.Image source={KIMLIK.yildiz} fadeDuration={0} onLoad={resim} onError={resim} style={[s.kat, sYildiz]} />
          <Animated.Image source={ALEV} fadeDuration={0} onLoad={resim} onError={resim} style={[s.kat, sAlev]} />
          {KIVILCIM.map((k) => <Kivilcim key={k[1]} saat={saat} k={k} />)}
        </Animated.View>
        {yaziHazir ? <Animated.View pointerEvents="none" style={[{ position: "absolute", top: H / 2 + BOY / 2 + 14, left: 16, right: 16, alignItems: "center" }, sAd]}>
          <Animated.Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 5, color: C.parchmentDim }}>{KIMLIK.ust}</Animated.Text>
          <Animated.Text numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 6, fontFamily: F.display, fontSize: 27, lineHeight: 34, letterSpacing: 1.5, color: C.goldBright, textAlign: "center" }}>{KIMLIK.ad}</Animated.Text>
        </Animated.View> : null}
      </Pressable>
    </Animated.View>
  );
}

// Oyun içi kısa beklemeler: aynı mühür, küçük; ortasındaki köz nefes alır. Yazı yok, dilden bağımsız.
export function MuhurBekleme() {
  const o = useSharedValue(0.35);
  useEffect(() => {
    if (isReduceMotion()) { o.value = 0.8; return; }
    o.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(o);
  }, []);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Kronikler" style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 112, height: 112 }}>
        <Image source={SONUK} fadeDuration={0} style={s.kat} />
        <Animated.Image source={ALEV} fadeDuration={0} style={[s.kat, st]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({ kat: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" } });
