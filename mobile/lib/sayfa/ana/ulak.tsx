// Ulak: geçmişte ekilmiş bir sözün dönüşü, Ayın Hesabı'nda mühürlü mektup olarak gelir. Dokununca mühür kırılır, kâğıt açılır, söz mürekkep gibi belirir.
// Pencere değildir, beklemek bir şey kaybettirmez: açılmayan mektup ertesi ay Son Gelişmeler'de düz satırdır.
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Canvas, Fill, Shader } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { DesignPressable as Pressable } from "../../design-pressable";
import { hap } from "../../haptics";
import { playEffect } from "../../sound";
import { F } from "../../theme";
import { useCanli } from "../../use-canli";
import { ulakKaynagi, ZARF_H } from "./ulak-ciz";

const MUREKKEP = "#2B1A0B", SOLUK = "#5B2015", KIRILMA = 900, YAZI_BAS = 0.64;
/** Bu oturumda mührü kırılan mektuplar: sekme değişince yeniden mühürlenmez. */
const kirilan = new Set<string>();

function Sozcuk({ s, oran, y }: { s: string; oran: number; y: SharedValue<number> }) {
  const st = useAnimatedStyle(() => { const k = Math.min(1, Math.max(0, (y.value - oran * 0.72) / 0.28)); return { opacity: k, transform: [{ translateY: (1 - k) * 3 }] }; });
  return <Animated.Text style={[{ fontFamily: F.serif, fontSize: 16, lineHeight: 23, color: MUREKKEP }, st]}>{s + " "}</Animated.Text>;
}

/** `etki`: açılınca metnin altına gelen değişimler; `a11y`: ekran okuyucunun açık mektupta duyduğu bütün söz. */
export function UlakMektubu({ kimlik, metin, etki, a11y, parlasin, rtl, t }: { kimlik: string; metin: string; etki?: ReactNode; a11y: string; parlasin: boolean; rtl: boolean; t: (k: string) => string }) {
  const once = kirilan.has(kimlik), canli = useCanli(), kaynak = ulakKaynagi();
  const [acik, setAcik] = useState(once), [en, setEn] = useState(0), [ic, setIc] = useState(0);
  const kir = useSharedValue(once ? 1 : 0), yazi = useSharedValue(once ? 1 : 0), bas = useSharedValue(0), isilti = useSharedValue(0), gel = useSharedValue(once ? 1 : 0);
  useEffect(() => {
    if (!parlasin || acik) return;
    if (gel.value === 0) hap("selection");
    if (!canli) { gel.value = 1; return; }
    gel.value = withDelay(180, withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) }));
    // Mumdan üç kez ışık geçer, sonra durur: çağırır ama göz yormaz.
    isilti.value = withDelay(900, withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 0 }), withDelay(2200, withTiming(0, { duration: 0 }))), 3, false));
    return () => cancelAnimation(isilti);
  }, [parlasin, canli, acik]);
  const ac = () => {
    if (acik) return;
    kirilan.add(kimlik); setAcik(true); gel.value = 1;
    hap("heavy"); playEffect("muhur");
    if (!canli) { kir.value = 1; yazi.value = 1; return; }
    kir.value = withTiming(1, { duration: KIRILMA, easing: Easing.linear });
    yazi.value = withDelay(KIRILMA * YAZI_BAS, withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) }));
    setTimeout(() => playEffect("sayfa"), KIRILMA * 0.4);
  };
  const tam = Math.max(ZARF_H, ic), boy = useDerivedValue(() => { const k = Math.min(1, Math.max(0, (kir.value - 0.34) / 0.58)); return ZARF_H + (tam - ZARF_H) * k * k * (3 - 2 * k); }, [tam]);
  const uniforms = useDerivedValue(() => ({ boy: [Math.max(1, en), boy.value], t: kir.value, bas: bas.value, isilti: isilti.value }), [en]);
  const kutu = useAnimatedStyle(() => ({ height: boy.value, opacity: gel.value, transform: [{ translateY: (1 - gel.value) * -12 }, { scale: 1 - 0.012 * bas.value }] }));
  const kapak = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, kir.value / 0.3) }));
  const alt = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (yazi.value - 0.7) / 0.3)) }));
  const duzMuhur = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, kir.value / 0.6), transform: [{ scale: 1 - 0.06 * bas.value }] }));
  const row = rtl ? "row-reverse" as const : "row" as const, soz = metin.split(" ");
  return <Pressable accessibilityRole={acik ? "text" : "button"} accessibilityLabel={acik ? a11y : `${t("ana.ulak.geldi")}. ${t("ana.ulak.kir")}`} accessibilityLiveRegion={acik ? "polite" : "none"} disabled={acik}
    onPressIn={() => { bas.value = withTiming(1, { duration: 90 }); }} onPressOut={() => { bas.value = withTiming(0, { duration: 160 }); }} onPress={ac} style={{ marginHorizontal: 9, marginVertical: 6 }}>
    <Animated.View onLayout={(e) => setEn(Math.round(e.nativeEvent.layout.width))} style={[{ borderRadius: 3, overflow: "hidden", backgroundColor: "#CDB382" }, kutu]}>
      {kaynak && en > 0 ? <Canvas pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: en, height: tam }}><Fill><Shader source={kaynak} uniforms={uniforms} /></Fill></Canvas>
        : !kaynak ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: ZARF_H / 2 - 21, alignItems: "center" }, duzMuhur]}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: "#8E1B12", borderWidth: 4, borderColor: "#A92B1D" }} /></Animated.View> : null}
      {/* Mektubun boyu önceden ölçülür: kâğıt tam sözün sığacağı kadar açılır. */}
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={(e) => setIc(Math.ceil(e.nativeEvent.layout.height))} style={{ position: "absolute", left: 0, right: 0, top: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 13, gap: 5 }}>
        <View style={{ flexDirection: row, flexWrap: "wrap" }}>{soz.map((s, i) => <Sozcuk key={i} s={s} oran={i / Math.max(1, soz.length - 1)} y={yazi} />)}</View>
        {etki ? <Animated.View style={alt}>{etki}</Animated.View> : null}
      </View>
      <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, { height: ZARF_H, flexDirection: row, alignItems: "center", justifyContent: "space-between" }, kapak]}>
        {(["geldi", "kir"] as const).map((k, i) => <Text key={k} numberOfLines={2} style={{ width: "42%", paddingHorizontal: 10, textAlign: "center", fontFamily: i ? F.serifItalic : F.serif, fontSize: 15.5, lineHeight: 19, color: i ? SOLUK : MUREKKEP }}>{t("ana.ulak." + k)}</Text>)}
      </Animated.View>
    </Animated.View>
  </Pressable>;
}
