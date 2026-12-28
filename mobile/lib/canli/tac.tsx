// Taç anı: ışık önce oyuncunun yüzüne düşer; oyuncu onu tahta taşır. Her basamakta şamdanlar yanar, hanenin renginde iki sancak çözülür, sonunda halk diz çöker.
// Taç kayda çoktan geçmiştir; burası yalnız gösteri. Dokunulmazsa ışık kendi yürür. Geri tuşu ve arkaya alma geçer.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import { useImage, type SkCanvas, type SkImage } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnlatimYuvasi, useAltyazi, useAnlatimBeklet } from "../anlar";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { playEffect, playFanfare } from "../sound";
import { insanSesi } from "../ses-insan";
import { C, F } from "../theme";
import { armaImage, armaRengi, armaYeri, portreSira } from "../assets";
import { useYuz, type Kisi } from "../sayfa/toren/mum-sahnesi";
import { basamak, saat as gercek } from "./cekis";
import { T, tacDuzeni, tacKaresi, type TacKaynagi, type TacResim } from "./tac-ciz";
import { yuzYeri } from "./yuz-yeri";
import { CanliTuval, KaraPerde, useAnKapisi, useDonguSaati } from "./tuval";
import { AltinYazi } from "./yazi";

const SALON = [require("../../assets/canli/tac/ay.webp"), require("../../assets/canli/tac/l1.webp"), require("../../assets/canli/tac/l2.webp"), require("../../assets/canli/tac/l3.webp"), require("../../assets/canli/tac/taht.webp")] as number[];
const SANCAK = [
  require("../../assets/canli/tac/s00.webp"), require("../../assets/canli/tac/s01.webp"), require("../../assets/canli/tac/s02.webp"), require("../../assets/canli/tac/s03.webp"), require("../../assets/canli/tac/s04.webp"), require("../../assets/canli/tac/s05.webp"),
  require("../../assets/canli/tac/s06.webp"), require("../../assets/canli/tac/s07.webp"), require("../../assets/canli/tac/s08.webp"), require("../../assets/canli/tac/s09.webp"), require("../../assets/canli/tac/s10.webp"), require("../../assets/canli/tac/s11.webp"),
  require("../../assets/canli/tac/s12.webp"), require("../../assets/canli/tac/s13.webp"), require("../../assets/canli/tac/s14.webp"), require("../../assets/canli/tac/s15.webp"), require("../../assets/canli/tac/s16.webp"), require("../../assets/canli/tac/s17.webp"),
] as number[];
const ERKEK = [
  require("../../assets/canli/tac/e00.webp"), require("../../assets/canli/tac/e01.webp"), require("../../assets/canli/tac/e02.webp"), require("../../assets/canli/tac/e03.webp"), require("../../assets/canli/tac/e04.webp"), require("../../assets/canli/tac/e05.webp"),
  require("../../assets/canli/tac/e06.webp"), require("../../assets/canli/tac/e07.webp"), require("../../assets/canli/tac/e08.webp"), require("../../assets/canli/tac/e09.webp"), require("../../assets/canli/tac/e10.webp"), require("../../assets/canli/tac/e11.webp"),
  require("../../assets/canli/tac/e12.webp"), require("../../assets/canli/tac/e13.webp"), require("../../assets/canli/tac/e14.webp"),
] as number[];
const KADIN = [
  require("../../assets/canli/tac/k00.webp"), require("../../assets/canli/tac/k01.webp"), require("../../assets/canli/tac/k02.webp"), require("../../assets/canli/tac/k03.webp"), require("../../assets/canli/tac/k04.webp"), require("../../assets/canli/tac/k05.webp"),
  require("../../assets/canli/tac/k06.webp"), require("../../assets/canli/tac/k07.webp"), require("../../assets/canli/tac/k08.webp"), require("../../assets/canli/tac/k09.webp"), require("../../assets/canli/tac/k10.webp"), require("../../assets/canli/tac/k11.webp"),
  require("../../assets/canli/tac/k12.webp"), require("../../assets/canli/tac/k13.webp"), require("../../assets/canli/tac/k14.webp"),
] as number[];
const MASKE = require("../../assets/canli/tac/yuz.webp") as number;
const BOS = 5000, ARA = 620; // hiç dokunulmazsa ışık 5 sn'de bir basamak yürür

function useDizi(l: number[]): SkImage[] | null { const r = l.map((x) => useImage(x)); return useMemo(() => (r.every(Boolean) ? r as SkImage[] : null), [r.every(Boolean)]); } // sabit uzunlukta diziler: kanca sırası değişmez
function useTacResmi(ben: Kisi, hane: string): TacResim | null {
  const salon = useDizi(SALON), sancak = useDizi(SANCAK), erkek = useDizi(ERKEK), kadin = useDizi(KADIN), arma = useImage(armaImage(hane) as number), maske = useImage(MASKE), y = useYuz(ben);
  return useMemo(() => (salon && sancak && erkek && kadin && arma && maske && y ? { salon, sancak, erkek, kadin, arma, armaYer: armaYeri(hane), renk: armaRengi(hane), yuz: { ...y, yer: yuzYeri(ben) }, maske, kare: [portreSira(ben.yas), ben.cins === "kadın" ? 1 : 0] as const } : null), [salon, sancak, erkek, kadin, arma, maske, y, hane]);
}
export function TacAni({ k, ben, hane, ad, baslik, onBitti }: { k: TacKaynagi; ben: Kisi; hane: string; ad: string; baslik: string; onBitti: () => void }) {
  const { t } = useI18n(), { width: w, height: h } = useWindowDimensions(), ins = useSafeAreaInsets(), altyazi = useAltyazi();
  const im = useTacResmi(ben, hane), d = useMemo(() => tacDuzeni(w, h), [w, h]);
  const { kara, bitirRef } = useAnKapisi(onBitti, false);
  const saat = useDonguSaati(!!im, 0), bas = useSharedValue<number[]>([-1, -1, -1, -1]), sira = useSharedValue(0), iz = useSharedValue(0), ex = useSharedValue(w / 2), ey = useSharedValue(h), eg = useSharedValue(0), son = useSharedValue(0);
  const [adim, setAdim] = useState(0), [okundu, setOkundu] = useState(false), [asgari, setAsgari] = useState(false), z = useRef<ReturnType<typeof setTimeout>[]>([]);
  const kur = (f: () => void, ms: number) => { z.current.push(setTimeout(f, ms)); };
  useAnlatimBeklet(!okundu);
  const [m] = useState(() => basamak(gercek, 4, 84, ARA, BOS, T.enAz, {
    adim: (i) => {
      bas.value = bas.value.map((x, j) => (j === i ? saat.value : x)); sira.value = i + 1; setAdim(i + 1); iz.value = withTiming(i < 3 ? 1 : 0, { duration: 500 });
      if (i < 3) { hap("advance"); playEffect("bolum_davul"); kur(() => hap("tap"), T.sancak + 640); return; }
      hap("success"); playFanfare(); kur(() => insanSesi("halk"), 1300); for (const g of [900, 1300, 1700]) kur(() => hap("tap"), g); /* halk diz çökerken */ eg.value = withTiming(0, { duration: 700 });
      son.value = 0; son.value = withTiming(12000, { duration: 12000, easing: Easing.linear });
      kur(() => setOkundu(true), T.ad + 1500); kur(() => setAsgari(true), T.enAz);
    },
    bitir: () => bitirRef.current(),
  }));
  useEffect(() => {
    if (!im) { const y = setTimeout(() => bitirRef.current(), 4000); return () => clearTimeout(y); } // resim çözülmezse an atlanır
    kara.value = withTiming(0, { duration: 600 }); iz.value = withTiming(1, { duration: 1400 }); m.ac();
    return () => { m.kapat(); z.current.forEach(clearTimeout); cancelAnimation(son); cancelAnimation(iz); cancelAnimation(eg); };
  }, [!!im]);
  useEffect(() => { if (asgari && !altyazi) { const y = setTimeout(() => bitirRef.current(), 1400); return () => clearTimeout(y); } }, [asgari, altyazi]);
  const ciz = useCallback((c: SkCanvas, ms: number) => {
    "worklet";
    if (!im) return; const b = bas.value;
    tacKaresi(c, k, im, d, ms, [b[0] < 0 ? -1 : ms - b[0], b[1] < 0 ? -1 : ms - b[1], b[2] < 0 ? -1 : ms - b[2], b[3] < 0 ? -1 : ms - b[3]], [ex.value, ey.value, eg.value]);
  }, [k, im, d]);
  const yer = (e: GestureResponderEvent) => { ex.value = e.nativeEvent.pageX; ey.value = e.nativeEvent.pageY; };
  const ipucu = useAnimatedStyle(() => ({ opacity: iz.value * (0.74 + 0.26 * Math.sin(saat.value / 385)) })), hutbe = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (son.value - 350) / 600)) }));
  const yazi = { fontFamily: F.serif, fontSize: 19, lineHeight: 26, color: C.parchment, textAlign: "center" as const, textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } };
  return <View accessible accessibilityViewIsModal accessibilityRole="button" accessibilityLabel={`${baslik}. ${ad}`} onAccessibilityTap={() => { m.bas(h); m.birak(); }} style={StyleSheet.absoluteFill}
    onStartShouldSetResponder={() => !!im} onResponderGrant={(e) => { yer(e); if (sira.value < 4) eg.value = withTiming(1, { duration: 260 }); m.bas(e.nativeEvent.pageY); }} onResponderMove={(e) => { yer(e); m.surukle(e.nativeEvent.pageY); }}
    onResponderRelease={() => { eg.value = withTiming(0, { duration: 900 }); m.birak(); }} onResponderTerminate={() => { eg.value = withTiming(0, { duration: 900 }); }}>
    {im ? <CanliTuval w={w} h={h} ms={saat} ciz={ciz} /> : null}
    <LinearGradient pointerEvents="none" colors={["rgba(7,4,3,0.55)", "rgba(7,4,3,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: ins.top + 60 }} />
    <View pointerEvents="none" style={{ position: "absolute", left: 22, right: 22, bottom: ins.bottom + 34, minHeight: 148, alignItems: "center", justifyContent: "flex-start" }}>
      {adim < 4 ? <Animated.Text maxFontSizeMultiplier={1.3} style={[yazi, { marginTop: 34, color: C.goldBright }, ipucu]}>{t("tac.tasi")}</Animated.Text> : <>
        <Animated.Text maxFontSizeMultiplier={1.3} style={[yazi, hutbe]}>{t("tac.hutbe")}</Animated.Text>
        <View style={{ marginTop: 6 }}><AltinYazi yazi={ad} ms={son} bas={T.ad} /></View>
        <View style={{ marginTop: 8 }}><AnlatimYuvasi yalin /></View>
      </>}
    </View>
    <KaraPerde kara={kara} />
  </View>;
}
