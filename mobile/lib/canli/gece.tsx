// Gece işi: karanlık sokakta feneri parmağınla kapıya götürürsün; bekçinin ışığı yaklaşınca durursun, fener pelerinin altına iner.
// İşin sonucu dokunmadan ÖNCE kayda geçmiştir (doCrime): yürüyüş onu değiştirmez, yalnız kapıda açığa çıkarır. Dokunulmazsa kendi yürür.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useIsFocused } from "expo-router";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, FadeIn, FadeOut, runOnJS, useFrameCallback, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { playEffect, playLock, playStaff } from "../sound";
import { C, F } from "../theme";
import { HEDEF, SOKAK_EN, UST, geceDuzeni, geceKaresi, nobetler, sokakKaynagi, yuruAdim, yuruBas, type GeceResim, type HedefAd, type SokakKaynagi } from "./gece-ciz";
import { CanliTuval, KaraPerde, useAnKapisi } from "./tuval";
import { AltinYazi } from "./yazi";

/** hedef: girilen yer · iyi: iş oldu mu · yazi: finaldeki kısa söz (kaydın kendi sonucu) · kisa: kapının önünde başlar. */
export type GeceBilgi = { hedef: HedefAd; iyi: boolean; yazi: string; kisa: boolean };
const gorulen = new Set<string>(); // hayat başına bir kez uzun yol; sonrakiler kapının önünde başlar
export const geceKisa = (hayat: string) => { const v = gorulen.has(hayat); gorulen.add(hayat); return v; };

export function GeceAni({ k, hedef, iyi, yazi, kisa, baslik, onBitti }: GeceBilgi & { k: SokakKaynagi; baslik: string; onBitti: () => void }) {
  const { t } = useI18n(), { width: w, height: h } = useWindowDimensions(), ins = useSafeAreaInsets(), odak = useIsFocused();
  const renk = useImage(require("../../assets/canli/gece/renk.webp")), yon = useImage(require("../../assets/canli/gece/yon.webp")), yuk = useImage(require("../../assets/canli/gece/yuk.webp")), ay = useImage(require("../../assets/canli/gece/ay.webp")), fener = useImage(require("../../assets/canli/gece/fener.webp"));
  const im = useMemo<GeceResim | null>(() => (renk && yon && yuk && ay && fener ? { renk, yon, yuk, ay, fener } : null), [renk, yon, yuk, ay, fener]);
  const d = useMemo(() => geceDuzeni(w, h, ins.bottom), [w, h, ins.bottom]), hd = HEDEF[hedef], bas = kisa ? hd.x - 0.52 : hedef === "konak" ? 0.62 : 0.30, nob = useMemo(() => nobetler(bas, hd.x, kisa), [bas, hd.x, kisa]);
  const { kara, bitirRef } = useAnKapisi(onBitti, false), ms = useSharedValue(0), birik = useSharedValue(0), y = useSharedValue(yuruBas(bas, kisa)), parmak = useSharedValue<{ x: number; y: number } | null>(null), iz = useSharedValue(0), f = useSharedValue(-1);
  const [ses, setSes] = useState<"gez" | "dur" | "son">("gez"), z = useRef<ReturnType<typeof setTimeout>[]>([]), kur = (g: () => void, sure: number) => { z.current.push(setTimeout(g, sure)); }, dokundu = useRef(false);
  const olay = (n: number) => {
    if (n === 1) { playEffect("bekci_adim"); hap("warning"); setSes("dur"); kur(() => playEffect("nefes"), 1500); } // önce adımları duyulur, ışığı sonra gelir; sen soluğunu tutarsın
    else if (n === 2) { playStaff(); hap("heavy"); }
    else if (n === 3) setSes("gez");
    else if (n === 4) {
      iz.value = 0; setSes("son"); f.value = 0; f.value = withTiming(9000, { duration: 9000, easing: Easing.linear });
      if (iyi) { kur(() => { playLock(); hap("success"); }, 520); kur(() => bitirRef.current(), kisa ? 2100 : 3000); }
      else { kur(() => { playStaff(); hap("error"); }, 320); kur(() => bitirRef.current(), kisa ? 1800 : 2400); }
    } else if (n === 5) playEffect("gizli_adim");
  };
  const kare = useFrameCallback((c) => {
    birik.value += Math.min(80, c.timeSincePreviousFrame ?? 16); if (birik.value < 31) return;
    const dt = birik.value; birik.value = 0; let n = 0; const p = parmak.value;
    const s = { ...y.value }, sol = Math.max(0, Math.min(SOKAK_EN - d.gor, s.kam - d.gor * 0.42)), once = Math.floor(s.x / 0.55); // parmak dünyada nereyi gösteriyor
    n = yuruAdim(s, dt, p ? { x: sol + p.x / d.olc, z: UST - p.y / d.olc } : null, hd, nob); if (!n && s.son < 0 && Math.floor(s.x / 0.55) !== once) n = 5; y.value = s;
    ms.value += dt; if (n) runOnJS(olay)(n);
  }, false);
  const calis = !!im && odak; useEffect(() => { kare.setActive(calis); return () => kare.setActive(false); }, [calis, kare]);
  useEffect(() => {
    if (!im) { const s = setTimeout(() => bitirRef.current(), 4000); return () => clearTimeout(s); } // resim çözülmezse an atlanır
    kara.value = withTiming(0, { duration: 420 }); if (!kisa) kur(() => { if (!dokundu.current) iz.value = withTiming(1, { duration: 500 }); }, 700);
    return () => z.current.forEach(clearTimeout);
  }, [!!im]);
  const ciz = useCallback((c: SkCanvas, t0: number) => { "worklet"; if (im) geceKaresi(c, k, im, d, t0, y.value, hd, iyi, iz.value); }, [im, k, d, hd, iyi, y, iz]);
  const tasi = (e: { nativeEvent: { pageX: number; pageY: number } }) => { parmak.value = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; if (!dokundu.current) { dokundu.current = true; iz.value = withTiming(0, { duration: 200 }); } }, birak = () => { parmak.value = null; };
  return <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]}>
    {im ? <CanliTuval w={w} h={h} ms={ms} ciz={ciz} kat={1.5} /> : null}
    <View accessible accessibilityLabel={baslik} style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => { if (ses === "son" || kisa) { if (ms.value > 500) bitirRef.current(); return; } tasi(e); }} onResponderMove={(e) => { if (ses !== "son" && !kisa) tasi(e); }} onResponderRelease={birak} onResponderTerminate={birak} />
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.metin, minHeight: 56, alignItems: "center" }}>
      {ses === "son" ? iyi ? <AltinYazi yazi={yazi} ms={f} bas={900} /> : <Animated.Text entering={FadeIn.delay(700).duration(300)} maxFontSizeMultiplier={1.3} style={{ fontFamily: F.display, fontSize: 23, lineHeight: 31, color: C.ember, textAlign: "center" }}>{yazi}</Animated.Text>
        : kisa ? null : <Animated.Text key={ses} entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 25, color: ses === "dur" ? C.ember : C.goldBright, textAlign: "center" }}>{t("gece." + ses)}</Animated.Text>}
    </View>
    {kisa || ses === "son" ? null : <Pressable accessibilityRole="button" accessibilityLabel={t("gece.gec")} onPress={() => bitirRef.current()} style={{ position: "absolute", alignSelf: "center", bottom: ins.bottom + 6, minHeight: 44, minWidth: 88, alignItems: "center", justifyContent: "center" }}>
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentDim }}>{t("gece.gec")}</Text>
    </Pressable>}
    <KaraPerde kara={kara} />
  </View>;
}
