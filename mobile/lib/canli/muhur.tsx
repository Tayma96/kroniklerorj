// Mühür basma anı: büyük söz (nikâh, senet, ahit) mühürle kesinleşir. Mum damlar, basılı tutulur, hanenin mührü kalır.
// `onVur` tam basışta BİR kez çağrılır ve sözü kayda yazar; kalkış yalnız gösteridir. Parmağı erken çekmek ya da geri tuşu vazgeçer.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AppState, BackHandler, PixelRatio, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { armaImage, armaYeri } from "../assets";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { ortamiSus, playEffect } from "../sound";
import { insanSesi } from "../ses-insan";
import { C, F } from "../theme";
import { useCanli } from "../use-canli";
import { CanliTuval, useDonguSaati } from "./tuval";
import { muhurBasisi } from "./muhur-basi";
import { BASIS, BASIS_KISA, DAMLA, VURUS, kagitResmi, muhurDuzeni, muhurKaresi, muhurKaynagi, type MuhurKaynagi } from "./muhur-ciz";

type Ozellik = { w: number; h: number; /** kâğıdın büyük satırı */ soz: string; /** üstündeki küçük satır */ alt?: string; hane: string; /** alttaki çubuğun payı (tam ekran yuvada) */ pay?: number; onVur: () => void; onBitti: () => void; onVazgec: () => void };

export function MuhurAni(p: Ozellik) {
  const [k] = useState(muhurKaynagi);
  // Çizim motoru yoksa söz beklemez: tek dokunuş zaten verildi.
  const son = useRef(p); son.current = p;
  useEffect(() => { if (!k) { son.current.onVur(); son.current.onBitti(); } }, [k]);
  return k ? <Sahne k={k} {...p} /> : null;
}
let basilan = 0; // bu oturumda basılan mühür
function Sahne({ k, w, h, soz, alt, hane, pay = 0, onVur, onBitti, onVazgec }: Ozellik & { k: MuhurKaynagi }) {
  const { t, rtl } = useI18n(), insets = useSafeAreaInsets(), d = useMemo(() => muhurDuzeni(w, h, pay + insets.bottom), [w, h, pay, insets.bottom]), kagit = useMemo(() => kagitResmi(k, d, Math.min(2, PixelRatio.get())), [k, d]);
  const arma = useImage(armaImage(hane)), yer = armaYeri(hane);
  const [kisa] = useState(() => basilan > 0), sure = kisa ? BASIS_KISA : BASIS;
  const bas = kisa ? DAMLA[3] - 60 : 0, saat = useDonguSaati(true, bas), basi = useSharedValue(0), vurus = useSharedValue(-1), ortu = useSharedValue(0), nabiz = useSharedValue(0);
  const [bitti, setBitti] = useState(false), z = useRef<ReturnType<typeof setTimeout>[]>([]), son = useRef({ onVur, onBitti, onVazgec }); son.current = { onVur, onBitti, onVazgec };
  const kur = (f: () => void, ms: number) => { z.current.push(setTimeout(f, ms)); };
  const [m1] = useState(() => muhurBasisi({ simdi: Date.now, kur: setTimeout, iptal: (x) => clearTimeout(x as ReturnType<typeof setTimeout>) }, sure, {
    bastir: () => { hap("selection"); ortamiSus(sure + 500); insanSesi("tutma", null, { kesin: true }); basi.value = withTiming(1, { duration: sure, easing: Easing.in(Easing.quad) }); },
    gevset: () => { basi.value = withTiming(0, { duration: 180 }); },
    vazgec: () => { hap("tap"); basi.value = withTiming(0, { duration: 160 }); ortu.value = withTiming(0, { duration: 200 }); kur(() => son.current.onVazgec(), 210); },
    vur: () => {
      basilan++; son.current.onVur(); // söz önce kayda geçer; gerisi gösteri
      setBitti(true); hap("heavy"); playEffect("muhur"); basi.value = 1; cancelAnimation(nabiz); nabiz.value = withTiming(0, { duration: 90 });
      vurus.value = 0; vurus.value = withTiming(VURUS.toplam, { duration: VURUS.toplam, easing: Easing.linear });
      kur(() => { ortu.value = withTiming(0, { duration: VURUS.toplam - VURUS.cozul }); }, VURUS.cozul); kur(() => son.current.onBitti(), VURUS.toplam + 20);
    },
  }));
  useEffect(() => {
    ortu.value = withTiming(1, { duration: 240 });
    nabiz.value = withDelay(700, withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    if (!kisa) { kur(() => playEffect("ui_dokun_2"), DAMLA[0]); kur(() => hap("tap"), DAMLA[3]); }
    const b = Platform.OS === "web" ? null : BackHandler.addEventListener("hardwareBackPress", () => { m1.vazgec(); return true; });
    const a = AppState.addEventListener("change", (s) => { if (s !== "active") m1.kes(); }); // arka plana geçerken parmak basılı kalmış sayılmaz
    return () => { b?.remove(); a.remove(); m1.bitir(); z.current.forEach(clearTimeout); cancelAnimation(basi); cancelAnimation(vurus); cancelAnimation(nabiz); };
  }, []);
  const ciz = useCallback((c: SkCanvas, ms: number) => { "worklet"; muhurKaresi(c, k, kagit, arma, yer, d, ms, basi.value, vurus.value, bas); }, [k, kagit, arma, d, basi, vurus, bas]);
  const ortuSt = useAnimatedStyle(() => ({ opacity: ortu.value })), ipucu = useAnimatedStyle(() => ({ opacity: ortu.value * (0.55 + 0.45 * nabiz.value) }));
  const halka = useAnimatedStyle(() => ({ opacity: ortu.value * nabiz.value * 0.55 * (1 - basi.value), transform: [{ scale: 1 + 0.16 * nabiz.value }] }));
  const uzun = Array.from(soz).length > 40;
  return <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(6,3,2,0.88)" }, ortuSt]}><Pressable accessible={false} onPress={m1.vazgec} style={{ flex: 1 }} /></Animated.View>
    <CanliTuval w={w} h={h} ms={saat} ciz={ciz} />
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: d.kx + 30, width: d.kw - 60, top: d.ky + 24, height: d.my - d.r - d.ky - 34, justifyContent: "center" }, ortuSt]}>
      {alt ? <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: "#6B4322", textAlign: "center", writingDirection: rtl ? "rtl" : "ltr", marginBottom: 4 }}>{alt}</Text> : null}
      <Text numberOfLines={3} maxFontSizeMultiplier={1.3} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: F.serifItalic, fontSize: uzun ? 19 : 24, lineHeight: uzun ? 25 : 31, color: "#2C170A", textAlign: "center", writingDirection: rtl ? "rtl" : "ltr" }}>{soz}</Text>
    </Animated.View>
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: d.mx - d.r - 12, top: d.my - d.r - 12, width: d.r * 2 + 24, height: d.r * 2 + 24, borderRadius: d.r + 12, borderWidth: 2, borderColor: "#8A2A16" }, halka]} />
    <Pressable accessibilityRole="button" accessibilityLabel={`${alt ? alt + ". " : ""}${soz}. ${t("muhur.bas")}`} accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={m1.vur}
      onPressIn={m1.bas} onPressOut={m1.birak} pressRetentionOffset={60} style={{ position: "absolute", left: d.kx, top: d.ky, width: d.kw, height: d.kh }} />
    {!bitti && <Animated.Text pointerEvents="none" style={[{ position: "absolute", left: 20, right: 20, top: d.ky - 34, fontFamily: F.serif, fontSize: 16, lineHeight: 22, color: C.goldBright, textAlign: "center" }, ipucu]}>{t("muhur.bas")}</Animated.Text>}
    {!bitti && <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: d.ky + d.kh + 10, alignItems: "center" }, ortuSt]}>
      <Pressable accessibilityRole="button" onPress={m1.vazgec} style={{ minWidth: 120, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }}><Text style={{ fontFamily: F.serif, fontSize: 16, color: C.parchmentDim }}>{t("common.cancel")}</Text></Pressable>
    </Animated.View>}
  </View>;
}

// ── Sahne dışındaki ekranlar (evlilik teklifi, ittifak): `muhurle` sözü kaydeder, yuva çizer ──
type Istek = { soz: string; alt?: string; hane: string; is: () => void };
let istek: Istek | null = null; const dinleyen = new Set<() => void>(), duyur = () => dinleyen.forEach((f) => f());
let yuvaVar = false;
/** Söz mühürle kesinleşir. Yuva yoksa (sade mod, ekran okuyucu) iş hemen yapılır; vazgeçilirse hiç yapılmaz. */
export function muhurle(x: Istek): void { if (!yuvaVar) { x.is(); return; } if (istek) return; istek = x; duyur(); }
/** Oyun kabuğunda bir kez kurulur. */
export function MuhurYuvasi() {
  const canli = useCanli(), { width: w, height: h } = useWindowDimensions();
  const x = useSyncExternalStore((f) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; }, () => istek, () => istek);
  useEffect(() => { yuvaVar = canli; return () => { yuvaVar = false; istek = null; }; }, [canli]);
  if (!x) return null;
  const kapat = () => { istek = null; duyur(); };
  return <View style={[StyleSheet.absoluteFill, { zIndex: 990, elevation: 19 }]}><MuhurAni w={w} h={h} pay={84} soz={x.soz} alt={x.alt} hane={x.hane} onVur={x.is} onBitti={kapat} onVazgec={kapat} /></View>;
}
