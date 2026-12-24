// Sinematik oynatıcı: çekim başına kamera (dolly/pan), çapraz geçiş, ateş/sis/kar/köz katmanları, film greni,
// sinema bantları, daktilo yer-yıl satırı ve altyazı. Kendiliğinden akar; dokunuş sonraki çekime geçer; Atla her an çalışır.
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Platform, View, Text, Image, StyleSheet, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInUp, FadeOut, useSharedValue, useAnimatedStyle, withTiming, withRepeat, withSequence, cancelAnimation, Easing } from "react-native-reanimated";
import { DesignPressable as Pressable } from "../design-pressable";
import { useI18n } from "../i18n";
import { C, F } from "../theme";
import { Ambiance, Pulse } from "../fx";
import { isReduceMotion } from "../perf";
import { playEffect, playTap, pushSoundscape, playNarration, stopNarration } from "../sound";
import { useVideoPlayer, VideoView } from "expo-video";
import { ANLATIM } from "./anlatim";
import { SahneSaati, sesYeri } from "./saat";
import { hap } from "../haptics";
import type { Cekim } from "./cekimler";
import { buyuk } from "../ad-bicim";

const AnimImage = Animated.createAnimatedComponent(Image);
const GREN = require("../../assets/sinematik/gren.png");
const KAPAK = require("../../assets/sinematik/giris_kapak.jpg");
const ABS = StyleSheet.absoluteFill;

// Anlatı uzunluğuna göre çekim süresi (okuma hızı ~16 harf/sn, en az 6,2 sn).
const sureOf = (c: Cekim) => (c.baslik ? 0 : Math.max(6200, 2200 + c.metin.length * 62));

function Kamera({ c, sure, W, H, reduced }: { c: Cekim; sure: number; W: number; H: number; reduced: boolean }) {
  let w = H * c.oran, h = H;
  if (w < W) { w = W; h = W / c.oran; }
  const left = Math.min(0, Math.max(W - w, W / 2 - c.odak * w));
  const p = useSharedValue(0);
  const { s, x, y } = c.kamera;
  useEffect(() => {
    if (!reduced) p.value = withTiming(1, { duration: (sure || 9000) + 1500, easing: Easing.inOut(Easing.sin) });
  }, [p, reduced, sure]);
  const st = useAnimatedStyle(() => {
    const k = p.value;
    return { transform: [{ translateX: x[0] + (x[1] - x[0]) * k }, { translateY: y[0] + (y[1] - y[0]) * k }, { scale: s[0] + (s[1] - s[0]) * k }] };
  });
  return <AnimImage source={c.gorsel} resizeMode="cover" style={[{ position: "absolute", left, top: (H - h) / 2, width: w, height: h }, reduced ? { transform: [{ scale: s[0] }] } : st]} />;
}

// Ocak/yangın ışığı: alttan turuncu, düzensiz titrer.
function AtesIsigi() {
  const o = useSharedValue(0.8);
  useEffect(() => {
    o.value = withRepeat(withSequence(
      withTiming(0.55, { duration: 170 }), withTiming(1, { duration: 260 }), withTiming(0.72, { duration: 130 }), withTiming(0.92, { duration: 320 }),
    ), -1, true);
    return () => cancelAnimation(o);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[ABS, st]}>
      <LinearGradient colors={["rgba(255,120,30,0)", "rgba(255,105,25,0.10)", "rgba(255,90,20,0.30)"]} locations={[0.25, 0.6, 1]} style={ABS} />
    </Animated.View>
  );
}

// Sis/toz: iki yatay bant farklı hız ve yönde süzülür (sahte derinlik).
function Sis({ W, H, renk }: { W: number; H: number; renk: string }) {
  const a = useSharedValue(0), b = useSharedValue(0);
  useEffect(() => {
    a.value = withRepeat(withTiming(1, { duration: 16000, easing: Easing.inOut(Easing.sin) }), -1, true);
    b.value = withRepeat(withTiming(1, { duration: 23000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => { cancelAnimation(a); cancelAnimation(b); };
  }, [a, b]);
  const sa = useAnimatedStyle(() => ({ transform: [{ translateX: -W * 0.35 + a.value * W * 0.5 }] }));
  const sb = useAnimatedStyle(() => ({ transform: [{ translateX: W * 0.1 - b.value * W * 0.45 }] }));
  const bant = (top: number, hh: number) => ({ position: "absolute" as const, top, left: -W * 0.3, width: W * 1.6, height: hh });
  return (
    <View pointerEvents="none" style={ABS}>
      <Animated.View style={[bant(H * 0.52, H * 0.26), sa]}>
        <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} colors={["transparent", renk, "transparent"]} style={ABS} />
      </Animated.View>
      <Animated.View style={[bant(H * 0.66, H * 0.22), { opacity: 0.8 }, sb]}>
        <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} colors={["transparent", renk, "transparent"]} style={ABS} />
      </Animated.View>
    </View>
  );
}

// Geçiş örtüsü: "kara" siyahtan açılır, "parla" köz rengi bir parlamayla söner.
function GecisOrtusu({ tur }: { tur: "kara" | "parla" }) {
  const sure = tur === "kara" ? 1700 : 900;
  const o = useSharedValue(tur === "kara" ? 1 : 0.85);
  const [acik, setAcik] = useState(true);
  useEffect(() => {
    o.value = withTiming(0, { duration: sure, easing: Easing.out(Easing.quad) });
    const id = setTimeout(() => setAcik(false), sure + 80); // sönünce ağaçtan çık
    return () => clearTimeout(id);
  }, [o, sure]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  if (!acik) return null;
  return <Animated.View pointerEvents="none" style={[ABS, { backgroundColor: tur === "kara" ? "#000" : "#FFD9A0" }, st]} />;
}

// Yer · yıl satırı daktilo gibi yazılır.
function Daktilo({ metin, top, rtl }: { metin: string; top: number; rtl: boolean }) {
  const { lang } = useI18n();
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => setN((k) => (k >= metin.length ? k : k + 1)), 70);
    return () => clearInterval(id);
  }, [metin]);
  return (
    <View pointerEvents="none" accessible accessibilityLabel={metin} style={{ position: "absolute", top, left: 22, right: 22, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 10 }}>
      <View style={{ width: 18, height: 1, backgroundColor: C.gold }} />
      <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: rtl ? 0 : 3, color: C.goldBright, textShadowColor: "#000", textShadowRadius: 6 }}>{buyuk(metin.slice(0, n), lang)}</Text>
    </View>
  );
}

// Tek parça sessiz sinematik video (dil bağımsız); ses ayrı çalar. Yüklenemezse onHata ile sahne görsellerine dönülür.
// expo-video arka planda durur ve kendiliğinden sürmez: dönüşte (donus artar) saatle aynı saniyeden yeniden oynatılır.
function SinemaVideo({ kaynak, onHata, donus, gecen }: { kaynak: number; onHata: () => void; donus: number; gecen: () => number }) {
  const [basladi, setBasladi] = useState(false); // ilk kare gelene dek (ya da hiç gelmezse) siyah yerine kapak
  const player = useVideoPlayer(kaynak, (p) => { p.muted = true; p.loop = false; p.audioMixingMode = "mixWithOthers"; p.play(); });
  useEffect(() => {
    const sub = player.addListener("statusChange", ({ status }) => { if (status === "error") onHata(); });
    return () => sub.remove();
  }, [player]);
  const ilkDonus = useRef(donus);
  useEffect(() => {
    if (donus === ilkDonus.current) return;
    try {
      const sn = gecen() / 1000;
      if (Math.abs(player.currentTime - sn) > 0.4) player.currentTime = sn;
      player.play();
    } catch { onHata(); }
  }, [player, donus]);
  return <>
    <VideoView player={player} style={ABS} contentFit="cover" nativeControls={false} pointerEvents="none" onFirstFrameRender={() => setBasladi(true)} />
    {basladi ? null : <Animated.View pointerEvents="none" exiting={FadeOut.duration(240)} style={ABS}><Image source={KAPAK} resizeMode="cover" style={{ width: "100%", height: "100%" }} /></Animated.View>}
  </>;
}

export function Sinematik(props: { cekimler: Cekim[]; onDone: () => void; parca?: string; video?: number }) {
  return props.cekimler.length ? <SinematikIc {...props} /> : null;
}

// parca: tüm sinematik boyunca çalan tek ses (dil başına miks); varsa çekimler sabit sürelidir ve dokunuşla atlanmaz (ses kaymasın).
function SinematikIc({ cekimler, onDone, parca, video }: { cekimler: Cekim[]; onDone: () => void; parca?: string; video?: number }) {
  const { t, lang } = useI18n();
  const reduced = isReduceMotion();
  const rtl = lang === "ar";
  const { width: W, height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const c = cekimler[i];
  const son = i === cekimler.length - 1;
  // Türkçede anlatıcı konuşur; çekim, kayıt bitip kısa bir nefes payı kalana dek sürer.
  const vo = lang === "tr" && c.vo ? ANLATIM[c.vo] : undefined;
  const sure = useMemo(() => (c.baslik ? 0 : c.sureMs ?? Math.max(sureOf(c), vo ? vo.ms + 1900 : 0)), [c, vo]);
  const bant = Math.round(H * 0.075);

  // Uygulama arka plana düşünce sahne donar; dönünce görüntü, ses ve altyazı aynı saniyeden sürer.
  const [saat] = useState(() => ({ tum: new SahneSaati(), cekim: new SahneSaati() }));
  const [on, setOn] = useState({ acik: true, donus: 0 });
  useEffect(() => {
    const degisti = (durum: string) => {
      if (durum === "active") { saat.tum.sur(); saat.cekim.sur(); setOn((o) => ({ acik: true, donus: o.donus + 1 })); }
      else { saat.tum.dur(); saat.cekim.dur(); setOn((o) => (o.acik ? { ...o, acik: false } : o)); }
    };
    const sub = AppState.addEventListener("change", degisti);
    return () => sub.remove();
  }, [saat]);
  useEffect(() => { saat.cekim.sifirla(); }, [i, saat]);
  // Kendiliğinden akış; son kart dokunuş bekler.
  useEffect(() => {
    if (son || !on.acik) return;
    const id = setTimeout(() => setI((n) => Math.min(n + 1, cekimler.length - 1)), Math.max(0, sure - saat.cekim.gecen()));
    return () => clearTimeout(id);
  }, [i, son, sure, cekimler.length, on, saat]);
  // Perde müziği ve ortamı: aynı perdede yeniden başlamaz.
  const sesKapat = useRef<(() => void) | null>(null);
  useEffect(() => {
    const onceki = sesKapat.current;
    sesKapat.current = pushSoundscape(c.ses);
    onceki?.();
  }, [c.ses]);
  useEffect(() => () => sesKapat.current?.(), []);
  useEffect(() => {
    if (!c.efekt || !on.acik) return;
    const kalan = (c.efektMs ?? 300) - saat.cekim.gecen();
    if (kalan < 0) return; // dönüşte çalmış efekt yinelenmez
    const id = setTimeout(() => playEffect(c.efekt!), kalan);
    return () => clearTimeout(id);
  }, [c, on, saat]);

  useEffect(() => {
    if (!vo || !c.vo || !on.acik) return;
    const id = c.vo, yer = sesYeri(saat.cekim.gecen(), 650, vo.ms);
    if (!yer) return;
    const tm = setTimeout(() => playNarration(id, yer.konum), yer.bekle);
    return () => { clearTimeout(tm); stopNarration(id); };
  }, [c, vo, on, saat]);
  // Tek parça ses: açılışta bir kez başlar, kapanınca durur; arka plandan dönüşte kaldığı saniyeden sürer.
  useEffect(() => {
    if (!parca || !on.acik) return;
    const yer = sesYeri(saat.tum.gecen(), 120, ANLATIM[parca]?.ms ?? 0);
    if (!yer) return;
    const tm = setTimeout(() => playNarration(parca, yer.konum), yer.bekle);
    return () => { clearTimeout(tm); stopNarration(parca); };
  }, [parca, on, saat]);
  const ileri = () => { if (son || parca) return; playTap(); setI((n) => Math.min(n + 1, cekimler.length - 1)); };
  // Atla / Hayata Başla bir kez çalışır; çift dokunuş iki ekran geri gitmez.
  const bitti = useRef(false);
  const kapat = (basari: boolean) => {
    if (bitti.current) return;
    bitti.current = true;
    if (c.vo) stopNarration(c.vo);
    if (parca) stopNarration(parca);
    if (basari) hap("success");
    onDone();
  };
  // Geri tuşu her yerde "Atla"dır: altındaki ekrandan çıkmaz.
  const kapatRef = useRef(kapat); kapatRef.current = kapat;
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { kapatRef.current(false); return true; });
    return () => sub.remove();
  }, []);
  // Başlık kartındaki düğme görünür olmadan basılamaz.
  const [hazir, setHazir] = useState(false);
  useEffect(() => {
    if (!c.baslik) return;
    const id = setTimeout(() => setHazir(true), reduced ? 1600 : 3400);
    return () => clearTimeout(id);
  }, [c.baslik, reduced]);
  const kat = (k: string) => !reduced && !!c.katman?.includes(k as never);
  const [videoHata, setVideoHata] = useState(false);
  const videoAcik = !!video && !reduced && !videoHata && !c.videoDisi;

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {videoAcik ? <SinemaVideo kaynak={video!} onHata={() => setVideoHata(true)} donus={on.donus} gecen={() => saat.tum.gecen()} /> : null}
      {!videoAcik ? <Animated.View key={c.id} entering={FadeIn.duration(reduced ? 400 : 1300)} exiting={FadeOut.duration(reduced ? 300 : 1300)} style={ABS}>
        <Kamera c={c} sure={sure} W={W} H={H} reduced={reduced} />
        {c.ton ? <View pointerEvents="none" style={[ABS, { backgroundColor: c.ton }]} /> : null}
        {kat("ates") ? <AtesIsigi /> : null}
        {kat("sis") ? <Sis W={W} H={H} renk="rgba(190,196,204,0.16)" /> : null}
        {kat("toz") ? <Sis W={W} H={H} renk="rgba(214,170,110,0.13)" /> : null}
      </Animated.View> : null}
      {!videoAcik && kat("kar") ? <Ambiance season="Kış" width={W} height={H} embers={false} count={12} /> : null}
      {!videoAcik && kat("koz") ? <Ambiance width={W} height={H} flakes={false} count={10} /> : null}

      {/* Okunurluk: üst ve alt koyulaşma, vinyet hissi */}
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.55)", "transparent"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: H * 0.28 }} />
      <LinearGradient pointerEvents="none" colors={["transparent", "rgba(0,0,0,0.82)"]} style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: H * 0.42 }} />
      <View pointerEvents="none" style={[ABS, { opacity: 0.07 }]}><Image source={GREN} resizeMode="repeat" style={ABS} /></View>
      {!videoAcik && (c.gecis === "kara" || c.gecis === "parla") ? <GecisOrtusu key={"g" + i} tur={c.gecis} /> : null}

      {/* Sinema bantları */}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: bant + ins.top, backgroundColor: "#000" }} />
      <View pointerEvents="none" style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: bant + ins.bottom, backgroundColor: "#000" }} />

      {/* Dokunma yüzeyi: sonraki çekim */}
      <Pressable accessibilityRole="button" accessibilityLabel={t("new.tapNext")} onPress={ileri} style={ABS} />

      {c.ust ? <Daktilo key={"u" + i} metin={c.ust} top={bant + ins.top + 18} rtl={rtl} /> : null}

      {c.baslik ? (
        <View pointerEvents="box-none" style={{ position: "absolute", left: 24, right: 24, top: H * 0.3, alignItems: "center" }}>
          <Animated.Text entering={FadeIn.delay(400).duration(1600)} style={{ fontFamily: F.display, fontSize: 15, letterSpacing: rtl ? 0 : 6, color: C.parchmentDim }}>KRONİKLER</Animated.Text>
          <Animated.View entering={FadeIn.delay(900).duration(1400)} style={{ width: 150, height: 1, backgroundColor: "rgba(201,168,76,0.6)", marginVertical: 14 }} />
          <Animated.Text entering={reduced ? FadeIn.delay(1200).duration(600) : FadeInUp.delay(1200).duration(1600)} style={{ fontFamily: F.display, fontSize: W < 360 ? 30 : 36, lineHeight: W < 360 ? 38 : 44, letterSpacing: rtl ? 0 : 1.5, color: C.goldBright, textAlign: "center", textShadowColor: "rgba(255,150,40,0.45)", textShadowRadius: 18 }}>{buyuk(t("sin.baslik"), lang)}</Animated.Text>
          <Animated.View entering={FadeIn.delay(2600).duration(900)} style={{ marginTop: H * 0.16 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("new.beginLife")} onPress={() => { if (hazir) kapat(true); }} accessibilityState={{ disabled: !hazir }} style={{ minHeight: 52, minWidth: 220, paddingHorizontal: 26, borderRadius: 6, borderWidth: 1, borderColor: C.gold, backgroundColor: "rgba(201,168,76,0.16)", alignItems: "center", justifyContent: "center" }}>
              <Pulse min={0.55} max={1} dur={1100}>
                <Text style={{ fontFamily: F.display, fontSize: 15, letterSpacing: rtl ? 0 : 2, color: C.goldBright }}>{buyuk(t("new.beginLife"), lang)}</Text>
              </Pulse>
            </Pressable>
          </Animated.View>
        </View>
      ) : (
        <Animated.Text key={"m" + i} pointerEvents="none" entering={reduced ? FadeIn.delay(c.gecikmeMs ?? 300).duration(500) : FadeInUp.delay(c.gecikmeMs ?? 700).duration(1100)} exiting={FadeOut.duration(400)}
          style={{ position: "absolute", left: 26, right: 26, ...(c.altyaziUst ? { top: bant + ins.top + 56 } : { bottom: bant + ins.bottom + 34 }), fontFamily: F.serif, fontSize: W < 360 ? 17 : 19, lineHeight: W < 360 ? 26 : 29, color: C.parchment, textAlign: "center", writingDirection: rtl ? "rtl" : "ltr", textShadowColor: "#000", textShadowRadius: 8 }}>
          {c.metin}
        </Animated.Text>
      )}

      {/* İlerleme: çekim bölmeleri, alt bandın içinde */}
      <View pointerEvents="none" style={{ position: "absolute", left: 22, right: 22, bottom: ins.bottom + bant / 2 - 1, flexDirection: rtl ? "row-reverse" : "row", gap: 4 }}>
        {cekimler.map((k, n) => (
          <View key={k.id} style={{ flex: 1, height: 2, borderRadius: 1, backgroundColor: n < i ? C.goldDim : n === i ? C.goldBright : "rgba(201,168,76,0.22)" }} />
        ))}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={t("new.skip")} onPress={() => kapat(false)} hitSlop={8}
        style={{ position: "absolute", top: ins.top + Math.max(6, bant / 2 - 18), [rtl ? "left" : "right"]: 16, minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: "rgba(201,168,76,0.35)", backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1.5, color: C.parchmentDim }}>{buyuk(t("new.skip"), lang)}</Text>
      </Pressable>
    </View>
  );
}
