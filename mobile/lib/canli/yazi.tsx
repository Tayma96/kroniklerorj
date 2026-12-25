// lib/canli — harf harf yazı. AltinYazi ışıkla belirir, KulYazi kül gibi dağılır (pullarını kulPullari çizer).
// Saat dışarıdan gelir (ms), `bas` başlangıç anıdır. Sözcük bölünmez; Arapça harfler bitişik kaldığı için sözcük bütün oynar.
import { useMemo } from "react";
import { Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useI18n } from "../i18n";
import { C, F } from "../theme";

const ARAP = /[\u0600-\u06FF]/;
type Harf = { h: string; i: number; f: number };

function KulHarf({ h, f, ms, bas, stil }: { h: string; f: number; ms: SharedValue<number>; bas: number; stil: object }) {
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (ms.value - bas - f * 950) / 620));
    return { opacity: Math.min(1, ms.value / 500) * (1 - k) * (1 - k), transform: [{ translateX: 16 * k * k }, { translateY: -20 * k * k }, { rotate: `${14 * k * (f > 0.5 ? 1 : -1)}deg` }, { scale: 1 - 0.18 * k }] };
  });
  return <Animated.Text style={[stil, st]}>{h}</Animated.Text>;
}
function AltinHarf({ h, i, ms, bas, stil }: { h: string; i: number; ms: SharedValue<number>; bas: number; stil: object }) {
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (ms.value - bas - i * 42) / 460)), e = 1 - (1 - k) * (1 - k);
    return { opacity: e, transform: [{ translateY: 9 * (1 - e) }, { scale: 1.12 - 0.12 * e }] };
  });
  return <Animated.Text style={[stil, st]}>{h}</Animated.Text>;
}
function useParcalar(yazi: string): Harf[][] {
  return useMemo(() => {
    let i = 0; const n = Math.max(1, Array.from(yazi.replace(/\s+/g, "")).length);
    return yazi.trim().split(/\s+/).map((s) => (ARAP.test(s) ? [s] : Array.from(s)).map((h) => { const p = { h, i, f: i / n }; i += Array.from(h).length; return p; }));
  }, [yazi]);
}
/** Ad satırının puntosu: uzun ad küçülür, en az 18. */
export function useAdPunto(ad: string): number {
  const { width } = useWindowDimensions();
  const uzun = Math.max(...ad.split(/\s+/).map((x) => Array.from(x).length), 1), hepsi = Array.from(ad).length;
  return Math.max(18, Math.min(hepsi > 24 ? 21 : 28, Math.floor((width - 56) / (uzun * 0.95))));
}
const harf = (p: number, renk: string) => ({ fontFamily: F.display, fontSize: p, lineHeight: Math.round(p * 1.32), color: renk });
const satir = (rtl: boolean) => ({ flexDirection: rtl ? "row-reverse" as const : "row" as const, flexWrap: "wrap" as const, justifyContent: "center" as const, columnGap: 10 });

type P = { yazi: string; ms: SharedValue<number>; bas: number; punto?: number };
export function AltinYazi({ yazi, ms, bas, punto }: P) {
  const { rtl } = useI18n(), p = useParcalar(yazi), oto = useAdPunto(yazi), n = punto ?? oto;
  return <View style={satir(rtl)}>{p.map((s, k) => <View key={k} style={{ flexDirection: "row" }}>{s.map((x) => <AltinHarf key={x.i} h={x.h} i={x.i} ms={ms} bas={bas} stil={{ ...harf(n, C.goldBright), textShadowColor: "rgba(255,150,50,0.75)", textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } }} />)}</View>)}</View>;
}
/** `duragan`: dağılmadan durur. */
export function KulYazi({ yazi, ms, bas, punto, duragan, onLayout }: P & { duragan?: boolean; onLayout?: (e: LayoutChangeEvent) => void }) {
  const { rtl } = useI18n(), p = useParcalar(yazi), oto = useAdPunto(yazi), n = punto ?? oto, stil = harf(n, C.parchmentDim);
  return <View style={satir(rtl)} onLayout={onLayout}>{p.map((s, k) => <View key={k} style={{ flexDirection: "row" }}>{s.map((x) => duragan ? <Text key={x.i} style={stil}>{x.h}</Text> : <KulHarf key={x.i} h={x.h} f={rtl && ARAP.test(x.h) ? 1 - x.f : x.f} ms={ms} bas={bas} stil={stil} />)}</View>)}</View>;
}
