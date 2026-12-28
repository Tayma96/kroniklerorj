// Düğün anı: iki mum yanar, oyuncu kırmızı kuşağı çekip bağlar, iki alev tek olur. Evlilik kayda çoktan geçmiştir; burası yalnız gösteri.
// Çekmek: kuşağın ucunu dışa sürükle. Tek dokunuş da bağlar; dokunulmazsa kuşak kendiliğinden bağlanır. Geri tuşu geçer.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnlatimYuvasi, useAltyazi, useAnlatimBeklet } from "../anlar";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { playEffect, playWedding } from "../sound";
import { insanSesi } from "../ses-insan";
import { useYuz, type Kisi } from "../sayfa/toren/mum-sahnesi";
import { C, F } from "../theme";
import { cekis, saat as gercek } from "./cekis";
import { D, cekIzi, dugunDuzeni, dugunKaresi, type DugunKaynagi, type DugunResim } from "./dugun-ciz";
import { CanliTuval, KaraPerde, useAnKapisi, useDonguSaati } from "./tuval";
import { AltinYazi } from "./yazi";
import { yuzYeri } from "./yuz-yeri";

const SOL = require("../../assets/canli/dugun/sol.webp"), SAG = require("../../assets/canli/dugun/sag.webp"), DOLGU = require("../../assets/canli/dugun/dolgu.webp");
const KARE = [
  require("../../assets/canli/dugun/k00.webp"), require("../../assets/canli/dugun/k01.webp"), require("../../assets/canli/dugun/k02.webp"), require("../../assets/canli/dugun/k03.webp"), require("../../assets/canli/dugun/k04.webp"),
  require("../../assets/canli/dugun/k05.webp"), require("../../assets/canli/dugun/k06.webp"), require("../../assets/canli/dugun/k07.webp"), require("../../assets/canli/dugun/k08.webp"), require("../../assets/canli/dugun/k09.webp"),
  require("../../assets/canli/dugun/k10.webp"), require("../../assets/canli/dugun/k11.webp"), require("../../assets/canli/dugun/k12.webp"), require("../../assets/canli/dugun/k13.webp"),
] as number[];
const BOS = 9000; // bu kadar beklenirse kuşak kendiliğinden bağlanır
let gorulen = 0; // bu oturumda bağlanan kuşak: ikinci evlilikte mumlar yanık başlar

function useDugunResmi(ben: Kisi, es: Kisi): DugunResim | null {
  const sol = useImage(SOL), sag = useImage(SAG), dolgu = useImage(DOLGU), kare = KARE.map((x) => useImage(x)), b = useYuz(ben), e = useYuz(es); // KARE sabit uzunlukta: kanca sırası değişmez
  const tamam = !!sol && !!sag && !!dolgu && !!b && !!e && kare.every(Boolean);
  return useMemo(() => (tamam ? { sol: sol!, sag: sag!, dolgu: dolgu!, kare: kare as DugunResim["kare"], ben: { ...b!, yer: yuzYeri(ben) }, es: { ...e!, yer: yuzYeri(es) } } : null), [tamam, b, e]);
}

export function DugunAni({ k, ben, es, baslik, onBitti }: { k: DugunKaynagi; ben: Kisi; es: Kisi; baslik: string; onBitti: () => void }) {
  const { t, rtl } = useI18n(), { width: w, height: h } = useWindowDimensions(), ins = useSafeAreaInsets(), altyazi = useAltyazi();
  const im = useDugunResmi(ben, es), d = useMemo(() => dugunDuzeni(w, h, ins.top + 8, ins.bottom + 8), [w, h, ins.top, ins.bottom]);
  const { kara, bitir, bitirRef } = useAnKapisi(onBitti, false);
  const [kisa] = useState(() => gorulen > 0), saat = useDonguSaati(!!im, kisa ? D.hazir : 0), q = useSharedValue(0), v = useSharedValue(-1), iz = useSharedValue(0), adMs = useSharedValue(0);
  const [bagli, setBagli] = useState(false), [yazildi, setYazildi] = useState(false), [asgari, setAsgari] = useState(false), z = useRef<ReturnType<typeof setTimeout>[]>([]), kur = (f: () => void, ms: number) => { z.current.push(setTimeout(f, ms)); };
  useAnlatimBeklet(!yazildi);

  const [m] = useState(() => cekis(gercek, w, BOS, {
    basla: () => { playEffect("gizli_adim"); iz.value = withTiming(0, { duration: 260 }); },
    q: (n) => { q.value = withTiming(n, { duration: 70 }); },
    kademe: () => hap("selection"),
    dur: () => { iz.value = withTiming(1, { duration: 500 }); },
    kendi: (sure) => { playEffect("gizli_adim"); hap("selection"); iz.value = withTiming(0, { duration: 200 }); q.value = withTiming(1, { duration: sure, easing: Easing.inOut(Easing.cubic) }); },
    bagla: () => {
      gorulen++; q.value = withTiming(1, { duration: 120 }); iz.value = withTiming(0, { duration: 160 });
      v.value = 0; v.value = withTiming(6000, { duration: 6000, easing: Easing.linear }); adMs.value = withTiming(6000, { duration: 6000, easing: Easing.linear });
      setBagli(true); hap("heavy"); playWedding(); kur(() => insanSesi("zilgit"), D.birles + 500); kur(() => hap("success"), D.birles); kur(() => setYazildi(true), D.ad + 700); kur(() => setAsgari(true), D.enAz);
    },
    bitir: () => bitirRef.current(),
  }));
  useEffect(() => {
    if (!im) { const y = setTimeout(() => bitirRef.current(), 4000); return () => clearTimeout(y); } // resim çözülmezse an atlanır
    kara.value = withTiming(0, { duration: 420 });
    if (!kisa) { kur(() => { playEffect("ui_dokun_2"); hap("tap"); }, D.sol); kur(() => { playEffect("ui_dokun_2"); hap("tap"); }, D.sag); }
    kur(() => { if (q.value === 0) iz.value = withTiming(1, { duration: 500 }); }, kisa ? 200 : D.hazir - 200); m.ac();
    return () => { m.kapat(); z.current.forEach(clearTimeout); cancelAnimation(q); cancelAnimation(v); cancelAnimation(adMs); };
  }, [!!im]);
  useEffect(() => { if (asgari && !altyazi) { const y = setTimeout(() => bitirRef.current(), 700); return () => clearTimeout(y); } }, [asgari, altyazi]);

  const yer = (f: (x: number, y: number) => void) => (e: GestureResponderEvent) => { if (im) f(e.nativeEvent.pageX, e.nativeEvent.pageY); };
  const ciz = useCallback((c: SkCanvas, ms: number) => { "worklet"; if (!im) return; dugunKaresi(c, k, im, d, ms, q.value, v.value); cekIzi(c, d, ms, iz.value * (1 - q.value)); }, [k, im, d, q, v, iz]);
  const ipucu = useAnimatedStyle(() => ({ opacity: iz.value * (0.72 + 0.28 * Math.sin(saat.value / 420)) }));
  const ad = rtl ? [es.ad, ben.ad] : [ben.ad, es.ad];
  return <View style={StyleSheet.absoluteFill} accessibilityViewIsModal accessible accessibilityRole="button" accessibilityLabel={`${baslik}. ${ben.ad}, ${es.ad}`} onAccessibilityTap={() => (bagli ? bitir() : m.tek(700))}
    onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={yer(m.bas)} onResponderMove={yer(m.surukle)} onResponderRelease={m.birak} onResponderTerminate={m.birak}>
    {im ? <CanliTuval w={w} h={h} ms={saat} ciz={ciz} /> : null}
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.metin, alignItems: "center" }}>
      {bagli ? <AltinYazi yazi={ad.join(" · ")} ms={adMs} bas={D.ad} /> : <Animated.Text maxFontSizeMultiplier={1.3} style={[{ fontFamily: F.serif, fontSize: 18, lineHeight: 26, color: C.goldBright, textAlign: "center" }, ipucu]}>{t("dugun.cek")}</Animated.Text>}
      {bagli ? <View style={{ marginTop: 4 }}><AnlatimYuvasi yalin /></View> : null}
    </View>
    <KaraPerde kara={kara} />
  </View>;
}
