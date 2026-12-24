// Mumdan muma: devir kayda yazıldıktan SONRA oynar, yalnız gösterir. ~7,8 sn; dokunuş ve geri tuşu atlar,
// uygulama arkaya giderse kapanır. Sade modda (ya da gölgelendirici derlenemezse) iki durağan kare.
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAnlatimMetni } from "../../anlar";
import { hap } from "../../haptics";
import { useI18n } from "../../i18n";
import { playEffect, pushSoundscape } from "../../sound";
import { C, F } from "../../theme";
import { useSadeMod } from "../../use-sade-mod";
import { MumSahnesi, useAdPunto, type Kisi, type useMumResimleri } from "./mum-sahnesi";
import { Z, mumDuzeni } from "./mum-ciz";
import { ZEMIN } from "./parca";

const GREN = require("../../../assets/sinematik/gren.png");
const ARAP = /[\u0600-\u06FF]/;

/** Eski adın harfi: soldan sağa kül gibi kopar. */
function KulHarf({ h, f, ms, stil }: { h: string; f: number; ms: SharedValue<number>; stil: object }) {
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (ms.value - Z.kul - f * 950) / 620));
    return { opacity: Math.min(1, ms.value / 500) * (1 - k) * (1 - k), transform: [{ translateX: 16 * k * k }, { translateY: -20 * k * k }, { rotate: `${14 * k * (f > 0.5 ? 1 : -1)}deg` }, { scale: 1 - 0.18 * k }] };
  });
  return <Animated.Text style={[stil, st]}>{h}</Animated.Text>;
}
/** Yeni adın harfi: ışıkla sırayla belirir. */
function AltinHarf({ h, i, ms, stil }: { h: string; i: number; ms: SharedValue<number>; stil: object }) {
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (ms.value - Z.ad - i * 42) / 460)), e = 1 - (1 - k) * (1 - k);
    return { opacity: e, transform: [{ translateY: 9 * (1 - e) }, { scale: 1.12 - 0.12 * e }] };
  });
  return <Animated.Text style={[stil, st]}>{h}</Animated.Text>;
}
/** Ad, sözcükten bölünmeden harflerine ayrılır; Arapçada harfler bitişik kaldığı için sözcük bütündür. */
function useParcalar(ad: string) {
  return useMemo(() => {
    let i = 0; const n = Math.max(1, Array.from(ad.replace(/\s+/g, "")).length);
    return ad.trim().split(/\s+/).map((s) => (ARAP.test(s) ? [s] : Array.from(s)).map((h) => { const p = { h, i, f: i / n }; i += Array.from(h).length; return p; }));
  }, [ad]);
}

/** `resimler`: seçim sırasında çözülen kareler (useMumResimleri); geçiş karanlıkta beklemesin diye dışarıdan gelir. */
export function MumGecisi({ olen, varis, soz, sahne = "gecis", resimler, onBitti }: { olen?: Kisi | null; varis: Kisi; soz: string; resimler: ReturnType<typeof useMumResimleri>; sahne?: "gecis" | "kul"; onBitti: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), insets = useSafeAreaInsets(), { t, rtl } = useI18n();
  const sade = useSadeMod(), duragan = sade || resimler.yok;
  const d = useMemo(() => mumDuzeni(W, H, insets.top + 14, insets.bottom + 26), [W, H, insets.top, insets.bottom]);
  const ms = useSharedValue(0), kara = useSharedValue(1);
  const [basladi, setBasladi] = useState(false), [kare, setKare] = useState(0), [adEn, setAdEn] = useState(0);
  const bitti = useRef(false), son = useRef(onBitti); son.current = onBitti;
  useAnlatimMetni(); // anlatıcı burada da konuşur; genel altyazı şeridi adın üstüne binmez

  const bitir = () => {
    if (bitti.current) return; bitti.current = true;
    if (duragan) { son.current(); return; }
    kara.value = withTiming(1, { duration: 200 }); setTimeout(() => son.current(), 210);
  };
  const ileri = () => { if (duragan && kare === 0) setKare(1); else bitir(); };
  const ileriRef = useRef(ileri); ileriRef.current = ileri; const bitirRef = useRef(bitir); bitirRef.current = bitir;

  useEffect(() => pushSoundscape({ music: "miras", ambiance: "ocak" }), []);
  useEffect(() => {
    const b = Platform.OS === "web" ? null : BackHandler.addEventListener("hardwareBackPress", () => { bitirRef.current(); return true; });
    const a = AppState.addEventListener("change", (s) => { if (s === "background") bitirRef.current(); });
    return () => { b?.remove(); a.remove(); };
  }, []);
  // Resimler çözülünce başlar; çözülemezse 1,5 sn sonra yine başlar (oyuncu karanlıkta beklemez).
  useEffect(() => {
    if (basladi) return;
    if (resimler.hazir) { setBasladi(true); return; }
    const id = setTimeout(() => setBasladi(true), 1500); return () => clearTimeout(id);
  }, [resimler.hazir, basladi]);
  useEffect(() => {
    if (!basladi) return;
    if (duragan) { kara.value = 0; return; }
    const zaman = [
      setTimeout(() => playEffect("ney_nefes"), Z.kisilma + 150), setTimeout(() => hap("tap"), Z.sonus),
      setTimeout(() => { playEffect("zil"); hap("success"); }, Z.tutusma), setTimeout(() => bitirRef.current(), Z.kapanis + 200),
    ];
    kara.value = withTiming(0, { duration: 420 });
    ms.value = withTiming(Z.toplam, { duration: Z.toplam, easing: Easing.linear });
    return () => { zaman.forEach(clearTimeout); cancelAnimation(ms); };
  }, [basladi, duragan, kara, ms]);
  useEffect(() => { // durağan iki kare
    if (!basladi || !duragan) return;
    ms.value = kare === 0 ? 600 : 6100;
    if (kare === 1) { playEffect("zil"); hap("success"); }
    const id = setTimeout(() => ileriRef.current(), kare === 0 ? 1800 : 3200); return () => clearTimeout(id);
  }, [basladi, duragan, kare, ms]);

  const eski = useParcalar(olen?.ad ?? ""), yeni = useParcalar(varis.ad), pe = useAdPunto(olen?.ad ?? ""), py = useAdPunto(varis.ad);
  const harf = (p: number, renk: string) => ({ fontFamily: F.display, fontSize: p, lineHeight: Math.round(p * 1.32), color: renk });
  const satir = { flexDirection: rtl ? "row-reverse" as const : "row" as const, flexWrap: "wrap" as const, justifyContent: "center" as const, columnGap: 10 };
  const sozSt = useAnimatedStyle(() => { const k = Math.min(1, Math.max(0, (ms.value - Z.soz) / 620)); return { opacity: k, transform: [{ translateY: 6 * (1 - k) }] }; });
  const karaSt = useAnimatedStyle(() => ({ opacity: Math.max(kara.value, Math.min(1, Math.max(0, (ms.value - Z.kapanis) / (Z.toplam - Z.kapanis)))) }));
  const gecSt = useAnimatedStyle(() => ({ opacity: 0.75 * Math.min(1, Math.max(0, (ms.value - 700) / 500)) * (1 - Math.min(1, Math.max(0, (ms.value - Z.soz) / 400))) }));
  const eskiGor = !duragan || kare === 0, yeniGor = !duragan || kare === 1;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${varis.ad}. ${soz} ${t("toren.gec")}`} onPress={ileri} style={[StyleSheet.absoluteFill, { backgroundColor: ZEMIN, overflow: "hidden" }]}>
    <MumSahnesi d={d} ms={ms} sahne={sahne} resimler={resimler} adEn={eskiGor && !duragan ? adEn : 0} yedek={kare ? varis : olen} />
    <Image source={GREN} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: W, height: H, opacity: 0.07 }]} />
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.ad, height: d.adBoy }}>
      {eskiGor && !!olen && <View style={[StyleSheet.absoluteFill, { alignItems: "center" }]}><View style={satir} onLayout={(e) => setAdEn(e.nativeEvent.layout.width)}>
        {eski.map((s, k) => <View key={k} style={{ flexDirection: "row" }}>{s.map((x) => duragan ? <Text key={x.i} style={harf(pe, C.parchmentDim)}>{x.h}</Text> : <KulHarf key={x.i} h={x.h} f={rtl && ARAP.test(x.h) ? 1 - x.f : x.f} ms={ms} stil={harf(pe, C.parchmentDim)} />)}</View>)}
      </View></View>}
      {yeniGor && <View style={{ alignItems: "center" }}>
        <View style={satir}>{yeni.map((s, k) => <View key={k} style={{ flexDirection: "row" }}>{s.map((x) => <AltinHarf key={x.i} h={x.h} i={x.i} ms={ms} stil={{ ...harf(py, C.goldBright), textShadowColor: "rgba(255,150,50,0.75)", textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } }} />)}</View>)}</View>
        <Animated.Text style={[{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 24, color: C.parchment, textAlign: "center", marginTop: 6, writingDirection: rtl ? "rtl" : "ltr" }, sozSt]}>{soz}</Animated.Text>
      </View>}
    </View>
    {!duragan && <Animated.Text style={[{ position: "absolute", left: 20, right: 20, bottom: insets.bottom + 10, fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentMuted, textAlign: "center" }, gecSt]}>{t("toren.gec")}</Animated.Text>}
    {!duragan && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, karaSt]} />}
  </Pressable>;
}
