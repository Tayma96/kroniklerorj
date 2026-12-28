// lib/canli — kareyi ekrana basan parçalar. KULLANIM:
// 1) const ms = useDonguSaati();  ya da tek atışlık an için useSharedValue(0) + withTiming(toplam, {easing: Easing.linear}).
// 2) const ciz = useCallback((c, t) => { "worklet"; ... }, [duzen, resim]);  <CanliTuval w={W} h={H} ms={ms} ciz={ciz} />
//    Piksel başına ağır gölgelendiricide `kat`: noktacık başına en çok bu kadar piksel çizilir (3x ekranda kat=1.5 işi dörtte bire indirir).
// 3) Tam ekran anda useAnKapisi(onBitti): `bitir` bir kez çalışır (çift dokunuş güvenli), Android geri ve arkaya alma atlar.
// 4) Sade modda (useSadeMod) saat yürütülmez: ms'i en anlamlı kareye koy, durağan göster, `bitir` kararmadan kapatır.
// 5) Resimler useImage ile sahne açılmadan önce çözülmeli; an karanlıkta beklemez.
import { useEffect, useRef } from "react";
import { AppState, BackHandler, PixelRatio, Platform, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useIsFocused } from "expo-router";
import { Canvas, Picture, Skia, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSadeMod } from "../use-sade-mod";

/** Saf kareyi (worklet) tek Skia tuvaline basar; saat durursa resim de durur. Yalnız Skia varken kurulur (atesKaynagi() null değilse). */
export function CanliTuval({ w, h, ms, ciz, style, kat }: { w: number; h: number; ms: SharedValue<number>; ciz: (c: SkCanvas, ms: number) => void; style?: StyleProp<ViewStyle>; kat?: number }) {
  const k = kat ? Math.min(1, kat / PixelRatio.get()) : 1, en = w * k, boy = h * k;
  const resim = useDerivedValue(() => {
    const r = Skia.PictureRecorder(), c = r.beginRecording(Skia.XYWHRect(0, 0, en, boy));
    if (k < 1) c.scale(k, k);
    ciz(c, ms.value);
    return r.finishRecordingAsPicture();
  }, [ciz, en, boy, k]);
  return <Canvas pointerEvents="none" style={[{ position: "absolute", left: (w - en) / 2, top: (h - boy) / 2, width: en, height: boy, transform: k < 1 ? [{ scale: 1 / k }] : undefined }, style]}><Picture picture={resim} /></Canvas>;
}

/** Döngü sahnelerinin saati: ~30 kare/sn; ekran arkadayken ve sade modda durur. */
export function useDonguSaati(acik = true, bas = 400): SharedValue<number> {
  const odak = useIsFocused(), sade = useSadeMod(), ms = useSharedValue(bas), birik = useSharedValue(bas);
  const kare = useFrameCallback((f) => {
    birik.value += Math.min(100, f.timeSincePreviousFrame ?? 16);
    if (birik.value - ms.value >= 31) ms.value = birik.value;
  }, false);
  const calis = acik && odak && !sade;
  useEffect(() => { kare.setActive(calis); return () => kare.setActive(false); }, [calis, kare]);
  return ms;
}

/** Tam ekran anın giriş çıkışı: siyahtan açılır, bir kez biter; geri tuşu ve arkaya alma `bitir`i çağırır. */
export function useAnKapisi(onBitti: () => void, duragan: boolean) {
  const kara = useSharedValue(1), bitti = useRef(false), son = useRef(onBitti); son.current = onBitti;
  const bitir = () => {
    if (bitti.current) return; bitti.current = true;
    if (duragan) { son.current(); return; }
    kara.value = withTiming(1, { duration: 200 }); setTimeout(() => son.current(), 210);
  };
  const ref = useRef(bitir); ref.current = bitir;
  useEffect(() => {
    const b = Platform.OS === "web" ? null : BackHandler.addEventListener("hardwareBackPress", () => { ref.current(); return true; });
    const a = AppState.addEventListener("change", (s) => { if (s === "background") ref.current(); });
    return () => { b?.remove(); a.remove(); };
  }, []);
  return { kara, bitir, bitirRef: ref };
}
/** Siyah perde: `kara` 1 iken kapalı. */
export function KaraPerde({ kara }: { kara: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: kara.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, st]} />;
}
