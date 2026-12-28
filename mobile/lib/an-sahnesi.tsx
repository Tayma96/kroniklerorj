// Ömrün birkaç büyük anı (düğün, ilk evlat, ustalık, taç): oyunun tek tam ekranı. Tek Sahne'nin dilini konuşur: canlı sahne, iki satır yazı,
// çerçeve ve düğme yok. Dokununca ya da anlatıcının cümlesi bitince kendiliğinden geçer; ekran okuyucuda yalnız dokunuşla.
import { useEffect, useRef, useState } from "react";
import { BackHandler, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnlatimYuvasi, useAltyazi } from "./anlar";
import { atesKaynagi } from "./canli/cizim";
import { DugunAni } from "./canli/dugun";
import { dugunKaynagi } from "./canli/dugun-ciz";
import { EvlatAni } from "./canli/evlat";
import { TacAni } from "./canli/tac";
import { tacKaynagi } from "./canli/tac-ciz";
import { hap } from "./haptics";
import { GameIcon } from "./icons";
import { playFanfare, playLullaby, playWedding } from "./sound";
import type { Kisi } from "./sayfa/toren/mum-sahnesi";
import { YasayanSahne } from "./yasayan-sahne";
import { SAHNE_GORSEL, type SahneTema } from "./sahne-tema";
import { useCanli } from "./use-canli";
import { useSadeMod } from "./use-sade-mod";
import { Belir, odakla, useEkranOkuyucu } from "./sayfa/ana/tek-sahne";
import { MK } from "./mk-sus";
import { C, F } from "./theme";
import { EASE } from "./motion";
import { GeceAni, type GeceBilgi } from "./canli/gece";
import { sokakKaynagi } from "./canli/gece-ciz";
import { UstalikAni, type UstalikBilgi } from "./canli/ustalik";

/** Düğün, ilk evlat ve taç canlı an olarak oynar (lib/canli); sade modda, ekran okuyucuda ve çizim motoru yokken aşağıdaki resim. */
export type An = { key: string; gorsel: SahneTema; ikon: string; baslik: string; ad?: string; kisiler?: { ben: Kisi; es: Kisi };
  /** taç: tahta çıkan ve hanesi */ ben?: Kisi; hane?: string;
};
const EN_AZ = 5200, EN_COK = 14000;

export function AnSahnesi(p: { an: An; onBitti: () => void }) {
  const canli = useCanli(), okuyucu = useEkranOkuyucu(), { an, onBitti } = p;
  const [canliMi] = useState(canli), [dk] = useState(() => (canliMi && an.key === "dugun" && an.kisiler ? dugunKaynagi() : null)), [ek] = useState(() => (canliMi && an.key === "evlat" && an.ad ? atesKaynagi() : null)); // an ortasında ayar değişse de sahne değişmez
  const [tk] = useState(() => (canliMi && an.key === "tac" && an.ben ? tacKaynagi(dugunKaynagi()) : null));
  const ic = okuyucu ? null : dk && an.kisiler ? <DugunAni k={dk} {...an.kisiler} baslik={an.baslik} onBitti={onBitti} />
    : tk && an.ben ? <TacAni k={tk} ben={an.ben} hane={an.hane ?? an.ben.ad} ad={an.ad ?? an.ben.ad} baslik={an.baslik} onBitti={onBitti} />
    : ek && an.ad ? <EvlatAni k={ek} ad={an.ad} baslik={an.baslik} onBitti={onBitti} /> : null;
  useEffect(() => { if (an.key === "tac" && !ic) { hap("success"); playFanfare(); } }, []); // canlı taçta ses, taht aydınlanınca
  if (ic) return <View style={[StyleSheet.absoluteFill, { zIndex: 998, elevation: 20 }]}>{ic}</View>;
  return <ResimAni {...p} />;
}
function ResimAni({ an, onBitti }: { an: An; onBitti: () => void }) {
  const { width: w, height: h } = useWindowDimensions(), ust = useSafeAreaInsets(), sade = useSadeMod(), okuyucu = useEkranOkuyucu(), altyazi = useAltyazi();
  const p = useSharedValue(sade ? 1 : 0), kamera = useSharedValue(0), g = useSharedValue(sade ? 1 : 0), bitti = useRef(false), acilis = useRef(Date.now()), baslik = useRef<Text>(null);
  const [asgari, setAsgari] = useState(false), H = Math.round(h * 0.78);
  const kapat = () => { if (bitti.current) return; bitti.current = true; p.value = withTiming(0, { duration: sade ? 0 : 420, easing: EASE.standard }); setTimeout(onBitti, sade ? 0 : 430); };
  useEffect(() => {
    if (an.key === "dugun") { hap("success"); playWedding(); } else if (an.key === "evlat") { hap("success"); playLullaby(); }
    if (!sade) {
      p.value = withTiming(1, { duration: 520, easing: EASE.standard });
      g.value = withDelay(420, withTiming(1, { duration: 720, easing: Easing.linear }));
      kamera.value = withTiming(1, { duration: 9000, easing: Easing.out(Easing.cubic) });
    }
    const a = setTimeout(() => setAsgari(true), EN_AZ), o = setTimeout(() => odakla(baslik), 700);
    return () => { clearTimeout(a); clearTimeout(o); };
  }, []);
  useEffect(() => { if (asgari && !altyazi && !okuyucu) { const z = setTimeout(kapat, 500); return () => clearTimeout(z); } }, [asgari, altyazi, okuyucu]);
  useEffect(() => { if (okuyucu) return; const z = setTimeout(kapat, EN_COK); return () => clearTimeout(z); }, [okuyucu]);
  useEffect(() => { if (Platform.OS === "web") return; const b = BackHandler.addEventListener("hardwareBackPress", () => { kapat(); return true; }); return () => b.remove(); }, []);
  const dis = useAnimatedStyle(() => ({ opacity: p.value }));
  const kam = useAnimatedStyle(() => ({ transform: [{ scale: 1.12 - 0.12 * kamera.value }] }));
  return <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { zIndex: 998, elevation: 20, backgroundColor: "#0B0805" }, dis]}>
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w, height: H, overflow: "hidden" }}>
      <Animated.View style={sade ? undefined : kam}><YasayanSahne source={SAHNE_GORSEL[an.gorsel]} width={w} height={H} /></Animated.View>
      <LinearGradient colors={["rgba(11,8,5,0.35)", "rgba(11,8,5,0)", "rgba(11,8,5,0)", "rgba(11,8,5,1)"]} locations={[0, 0.2, 0.5, 1]} style={StyleSheet.absoluteFill} />
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={[an.baslik, an.ad].filter(Boolean).join(". ")} onPress={() => { if (Date.now() - acilis.current > 900) kapat(); }} style={[StyleSheet.absoluteFill, { justifyContent: "flex-end", alignItems: "center", paddingHorizontal: 24, paddingBottom: ust.bottom + 56 }]}>
      <Belir g={g} i={0}><GameIcon name={an.ikon} size={34} color={C.goldBright} /></Belir>
      <Belir g={g} i={1}><Text ref={baslik} style={{ marginTop: 12, fontFamily: F.display, fontSize: 27, lineHeight: 34, color: MK.gold, textAlign: "center", textShadowColor: "rgba(0,0,0,0.8)", textShadowRadius: 10, textShadowOffset: { width: 0, height: 1 } }}>{an.baslik}</Text></Belir>
      {an.ad ? <Belir g={g} i={3}><Text style={{ marginTop: 6, fontFamily: F.serif, fontSize: 21, lineHeight: 27, color: "#F6EBD5", textAlign: "center" }}>{an.ad}</Text></Belir> : null}
      <View style={{ minHeight: 92, marginTop: 14, justifyContent: "flex-start" }}><AnlatimYuvasi yalin /></View>
    </Pressable>
  </Animated.View>;
}

// ── Sayfadan başlatılan anlar: peştamal sınavı, şaheser, gece işi ──
export type SayfaAn = An & { usta?: UstalikBilgi; gece?: GeceBilgi };
let sunucu: ((a: SayfaAn) => void) | null = null;
export const anSunucusu = (f: ((a: SayfaAn) => void) | null) => { sunucu = f; };
/** Kayıt yazıldıktan SONRA çağrılır; kökteki sıra (feel.tsx) oynatır. */
export const anSun = (a: SayfaAn): boolean => { sunucu?.(a); return !!sunucu; };
/** Canlı oynayabilir mi: sade modda, ekran okuyucuda ve çizim motoru yokken sayfa eski, yazılı hâlinde kalır. */
export function useAnOynar(): boolean { const canli = useCanli(), okuyucu = useEkranOkuyucu(); return canli && !okuyucu && !!sokakKaynagi(); }
/** Kökteki sıranın bileşeni: usta ve gece burada, öbür anlar AnSahnesi'nde. */
export function SiraAni({ an, onBitti }: { an: SayfaAn; onBitti: () => void }) {
  const canli = useCanli(), okuyucu = useEkranOkuyucu();
  const [gk] = useState(() => (canli && an.gece ? sokakKaynagi() : null)), [ustaMi] = useState(canli && !!an.usta); // an ortasında ayar değişse de sahne değişmez
  const ic = okuyucu ? null : ustaMi && an.usta ? <UstalikAni {...an.usta} baslik={an.baslik} onBitti={onBitti} /> : gk && an.gece ? <GeceAni k={gk} {...an.gece} baslik={an.baslik} onBitti={onBitti} /> : null;
  return ic ? <View style={[StyleSheet.absoluteFill, { zIndex: 998, elevation: 20 }]}>{ic}</View> : <AnSahnesi an={an} onBitti={onBitti} />;
}
