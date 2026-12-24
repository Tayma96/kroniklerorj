// Devir töreninin ortak parçaları: mum saati, mum şeridi, sayaç, seçenek kartı, alttan açılan ayrıntı.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { DesignPressable as Pressable } from "../../design-pressable";
import { hap } from "../../haptics";
import { useI18n } from "../../i18n";
import { GameIcon } from "../../icons";
import { C, F, T } from "../../theme";
import { useSadeMod } from "../../use-sade-mod";
import { sayi } from "../ana/ay-ozeti";
import { MumSahnesi, useMumResimleri } from "./mum-sahnesi";
import { seritDuzeni } from "./mum-ciz";

export const ZEMIN = "#070403", CIZGI = "rgba(221,180,90,0.30)", KART = "rgba(24,16,9,0.94)", SECILI = "#2C2011";

/** Bekleme sahnelerinin saati: ~30 kare/sn; ekran arkadayken ve sade modda durur. */
export function useMumSaati(acik = true): SharedValue<number> {
  const odak = useIsFocused(), sade = useSadeMod(), ms = useSharedValue(400), birik = useSharedValue(400);
  const kare = useFrameCallback((f) => {
    birik.value += Math.min(100, f.timeSincePreviousFrame ?? 16);
    if (birik.value - ms.value >= 31) ms.value = birik.value;
  }, false);
  const calis = acik && odak && !sade;
  useEffect(() => { kare.setActive(calis); return () => kare.setActive(false); }, [calis, kare]);
  return ms;
}

/** Seçim sahnelerinin tepesi: yanan eski mum ve bekleyen yeni mum. Sahne ilerledikçe alev alçalır. */
export function MumSeridi({ W, h, guc }: { W: number; h: number; guc: number }) {
  const ms = useMumSaati(), im = useMumResimleri(), d = useMemo(() => seritDuzeni(W, h, guc), [W, h, guc]);
  return <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ position: "absolute", top: 0, left: 0, width: W, height: h, overflow: "hidden" }}><MumSahnesi d={d} ms={ms} sahne="bekle" resimler={im} />
    <LinearGradient colors={["rgba(7,4,3,0)", ZEMIN]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: h * 0.24 }} /></View>;
}

/** Yumuşakça sayarak değişen sayı; artış yeşil, azalış gül rengiyle bir an parlar. */
export function Sayan({ deger, lang, style }: { deger: number; lang: string; style?: StyleProp<TextStyle> }) {
  const sade = useSadeMod(), [v, setV] = useState(deger), son = useRef(deger), simdi = useRef(deger);
  const [yon, setYon] = useState(0), parla = useSharedValue(0);
  useEffect(() => {
    if (son.current === deger) return;
    const bas = simdi.current; setYon(Math.sign(deger - son.current)); son.current = deger;
    if (sade) { simdi.current = deger; setV(deger); return; }
    parla.value = withSequence(withTiming(1, { duration: 120 }), withDelay(320, withTiming(0, { duration: 460 })));
    let id = 0, t0 = 0;
    const adim = (t: number) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / 520), y = Math.round(bas + (deger - bas) * (1 - Math.pow(1 - k, 3)));
      if (y !== simdi.current) { simdi.current = y; setV(y); }
      if (k < 1) id = requestAnimationFrame(adim); else { simdi.current = deger; setV(deger); }
    };
    id = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(id);
  }, [deger, sade, parla]);
  const st = useAnimatedStyle(() => ({ opacity: parla.value }));
  const metin = sayi(v, lang);
  return <View>
    <Text numberOfLines={1} style={[{ fontVariant: ["tabular-nums"] }, style]}>{metin}</Text>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, st]}><Text numberOfLines={1} style={[{ fontVariant: ["tabular-nums"] }, style, { color: yon < 0 ? "#E58095" : "#7FD08C" }]}>{metin}</Text></Animated.View>
  </View>;
}

/** Tek dokunuşluk seçenek: simge, ad, en çok altı kelimelik sonuç. */
export function Secenek({ ikon, ad, alt, alt2, secili, onPress }: { ikon: string; ad: string; alt?: string; alt2?: string; secili: boolean; onPress: () => void }) {
  const { rtl } = useI18n(), ta = rtl ? "right" as const : "left" as const;
  const o = useSharedValue(secili ? 1 : 0), sade = useSadeMod();
  useEffect(() => { o.value = sade ? (secili ? 1 : 0) : withTiming(secili ? 1 : 0, { duration: 220 }); }, [secili, sade, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value })), ik = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.08 * o.value }] }));
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: secili }} accessibilityLabel={[ad, alt, alt2].filter(Boolean).join(". ")} onPress={() => { if (!secili) hap("selection"); onPress(); }}
    style={{ minHeight: 64, borderRadius: 10, borderWidth: 1, borderColor: CIZGI, backgroundColor: KART, marginBottom: 9 }}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 9, borderWidth: 1.5, borderColor: C.gold, backgroundColor: SECILI }, st]} />
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, paddingHorizontal: 13, paddingVertical: 10 }}>
      <Animated.View style={[{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: secili ? C.gold : CIZGI, backgroundColor: "rgba(0,0,0,0.35)" }, ik]}><GameIcon name={ikon} size={20} color={secili ? C.goldBright : C.parchmentMuted} /></Animated.View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: secili ? C.goldBright : C.parchment, textAlign: ta }}>{ad}</Text>
        {!!alt && <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 19, color: C.parchmentDim, textAlign: ta, marginTop: 1 }}>{alt}</Text>}
        {!!alt2 && <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 19, color: "#E0909F", textAlign: ta }}>{alt2}</Text>}
      </View>
    </View>
  </Pressable>;
}

/** Sahne sayacı: geçilen, içinde bulunulan ve kalan sahneler. */
export function Noktalar({ i, n, etiket }: { i: number; n: number; etiket: string }) {
  const { rtl } = useI18n();
  if (n < 2) return <View />;
  return <View accessible accessibilityLabel={etiket} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
    {Array.from({ length: n }, (_, k) => <View key={k} style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: k === i ? C.goldBright : k < i ? C.goldDim : "rgba(205,185,143,0.30)" }} />)}
  </View>;
}

/** Oyuncunun açtığı ayrıntı: sahnenin içinden yükselen yaprak (ayrı pencere değil). */
export function Yaprak({ baslik, kapat, onKapat, alt, enCok, children }: { baslik: string; kapat: string; onKapat: () => void; alt: number; enCok: number; children: ReactNode }) {
  const { rtl } = useI18n(), sade = useSadeMod();
  return <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
    <Animated.View entering={sade ? undefined : FadeIn.duration(160)} exiting={sade ? undefined : FadeOut.duration(160)} style={StyleSheet.absoluteFill}>
      <Pressable accessibilityLabel={kapat} onPress={onKapat} style={{ flex: 1, backgroundColor: "rgba(4,2,1,0.72)" }}><View /></Pressable>
    </Animated.View>
    <Animated.View entering={sade ? undefined : SlideInDown.duration(260)} exiting={sade ? undefined : SlideOutDown.duration(200)} style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: enCok, backgroundColor: "#140D07", borderTopLeftRadius: 18, borderTopRightRadius: 18, borderTopWidth: 1.5, borderColor: C.borderHi }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", paddingHorizontal: 18, paddingTop: 8, gap: 10 }}>
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 17, lineHeight: 23, color: C.goldBright, textAlign: rtl ? "right" : "left" }}>{baslik}</Text>
        <Pressable accessibilityLabel={kapat} onPress={onKapat} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><GameIcon name="x" size={18} color={C.parchmentDim} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: alt + 18, gap: 9 }}>{children}</ScrollView>
    </Animated.View>
  </View>;
}
export function Satir({ ikon, ad, deger, renk }: { ikon?: string; ad: string; deger?: string; renk?: string }) {
  const { rtl } = useI18n(), ta = rtl ? "right" as const : "left" as const;
  return <View accessible style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "flex-start", gap: 9 }}>
    {ikon ? <View style={{ marginTop: 3 }}><GameIcon name={ikon} size={15} color={C.goldDim} /></View> : null}
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: T.body, lineHeight: 21, color: renk || C.parchmentDim, textAlign: ta }}>{deger ? <><Text style={{ color: C.parchmentMuted }}>{ad}: </Text>{deger}</> : ad}</Text>
  </View>;
}
