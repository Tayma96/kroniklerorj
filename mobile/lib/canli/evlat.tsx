// İlk evlat anı: kandil ışığında beşik sallanır; oyuncu dokununca bebek parmağını tutar, adı altınla yazılır.
// Çocuk kayda çoktan geçmiştir; burası yalnız gösteri. Dokunulmazsa el kendiliğinden uzanır. Geri tuşu geçer.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnlatimYuvasi, useAltyazi, useAnlatimBeklet } from "../anlar";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { playEffect, playLullaby } from "../sound";
import { insanSesi } from "../ses-insan";
import { C, F } from "../theme";
import type { Ates } from "./cizim";
import { saat as gercek, uzanis } from "./cekis";
import { E, dokunIzi, evlatDuzeni, evlatKaresi, type EvlatResim } from "./evlat-ciz";
import { CanliTuval, KaraPerde, useAnKapisi, useDonguSaati } from "./tuval";
import { AltinYazi } from "./yazi";

const BESIK = [
  require("../../assets/canli/evlat/b00.webp"), require("../../assets/canli/evlat/b01.webp"), require("../../assets/canli/evlat/b02.webp"), require("../../assets/canli/evlat/b03.webp"),
  require("../../assets/canli/evlat/b04.webp"), require("../../assets/canli/evlat/b05.webp"), require("../../assets/canli/evlat/b06.webp"), require("../../assets/canli/evlat/b07.webp"),
  require("../../assets/canli/evlat/b08.webp"), require("../../assets/canli/evlat/b09.webp"), require("../../assets/canli/evlat/b10.webp"), require("../../assets/canli/evlat/b11.webp"),
  require("../../assets/canli/evlat/b12.webp"), require("../../assets/canli/evlat/b13.webp"), require("../../assets/canli/evlat/b14.webp"), require("../../assets/canli/evlat/b15.webp"),
  require("../../assets/canli/evlat/b16.webp"),
] as number[];
const EL = [
  require("../../assets/canli/evlat/e00.webp"), require("../../assets/canli/evlat/e01.webp"), require("../../assets/canli/evlat/e02.webp"), require("../../assets/canli/evlat/e03.webp"),
  require("../../assets/canli/evlat/e04.webp"), require("../../assets/canli/evlat/e05.webp"), require("../../assets/canli/evlat/e06.webp"), require("../../assets/canli/evlat/e07.webp"),
  require("../../assets/canli/evlat/e08.webp"), require("../../assets/canli/evlat/e09.webp"), require("../../assets/canli/evlat/e10.webp"), require("../../assets/canli/evlat/e11.webp"),
] as number[];
const BOS = 9000; // bu kadar beklenirse el kendiliğinden uzanır

function useEvlatResmi(): EvlatResim | null {
  const besik = BESIK.map((x) => useImage(x)), el = EL.map((x) => useImage(x)); // sabit uzunlukta diziler: kanca sırası değişmez
  const tamam = besik.every(Boolean) && el.every(Boolean);
  return useMemo(() => (tamam ? { besik: besik as EvlatResim["besik"], el: el as EvlatResim["el"] } : null), [tamam]);
}
export function EvlatAni({ k, ad, baslik, onBitti }: { k: Ates; ad: string; baslik: string; onBitti: () => void }) {
  const { t } = useI18n(), { width: w, height: h } = useWindowDimensions(), ins = useSafeAreaInsets(), altyazi = useAltyazi();
  const im = useEvlatResmi(), d = useMemo(() => evlatDuzeni(w, h, ins.top + 12, ins.bottom + 8), [w, h, ins.top, ins.bottom]);
  const { kara, bitirRef } = useAnKapisi(onBitti, false);
  const saat = useDonguSaati(!!im, 0), v = useSharedValue(-1), iz = useSharedValue(0);
  const [uzandi, setUzandi] = useState(false), [tuttu, setTuttu] = useState(false), [asgari, setAsgari] = useState(false), z = useRef<ReturnType<typeof setTimeout>[]>([]);
  const kur = (f: () => void, ms: number) => { z.current.push(setTimeout(f, ms)); };
  useAnlatimBeklet(!tuttu);
  const [m] = useState(() => uzanis(gercek, BOS, E.ad, {
    uzan: () => {
      setUzandi(true); hap("selection"); playEffect("gizli_adim"); iz.value = withTiming(0, { duration: 200 });
      v.value = 0; v.value = withTiming(12000, { duration: 12000, easing: Easing.linear });
      kur(playLullaby, E.kavra - 200); kur(() => insanSesi("bebek_sakin"), E.kavra + 900); kur(() => insanSesi("agu", null, { kesin: true }), E.tuttu + 1300); kur(() => hap("advance"), E.tuttu - 150); kur(() => setTuttu(true), E.ad + 500); kur(() => hap("tap"), E.tuttu + 800); kur(() => hap("tap"), E.tuttu + 1800); kur(() => setAsgari(true), E.enAz);
    },
    bitir: () => bitirRef.current(),
  }));
  useEffect(() => {
    if (!im) { const y = setTimeout(() => bitirRef.current(), 4000); return () => clearTimeout(y); } // resim çözülmezse an atlanır
    kara.value = withTiming(0, { duration: 420 });
    kur(() => { if (v.value < 0) iz.value = withTiming(1, { duration: 700 }); }, E.hazir); m.ac();
    return () => { m.kapat(); z.current.forEach(clearTimeout); cancelAnimation(v); cancelAnimation(iz); };
  }, [!!im]);
  useEffect(() => { if (asgari && !altyazi) { const y = setTimeout(() => bitirRef.current(), 700); return () => clearTimeout(y); } }, [asgari, altyazi]);
  const ciz = useCallback((c: SkCanvas, ms: number) => { "worklet"; if (!im) return; evlatKaresi(c, k, im, d, ms, v.value); dokunIzi(c, d, ms, iz.value); }, [k, im, d, v, iz]);
  const ipucu = useAnimatedStyle(() => ({ opacity: iz.value * (0.74 + 0.26 * Math.sin(saat.value / 385)) }));
  return <Pressable accessibilityViewIsModal accessibilityRole="button" accessibilityLabel={`${baslik}. ${ad}`} onPress={() => { if (im) m.dokun(); }} style={StyleSheet.absoluteFill}>
    {im ? <CanliTuval w={w} h={h} ms={saat} ciz={ciz} /> : null}
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.metin, alignItems: "center" }}>
      {uzandi ? <AltinYazi yazi={ad} ms={v} bas={E.ad} /> : <Animated.Text maxFontSizeMultiplier={1.3} style={[{ fontFamily: F.serif, fontSize: 18, lineHeight: 26, color: C.goldBright, textAlign: "center" }, ipucu]}>{t("evlat.uzan")}</Animated.Text>}
      {uzandi ? <View style={{ marginTop: 4 }}><AnlatimYuvasi yalin /></View> : null}
    </View>
    <KaraPerde kara={kara} />
  </Pressable>;
}
