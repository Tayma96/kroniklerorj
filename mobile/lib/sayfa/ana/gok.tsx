// Ay geçişi: ay ilerleyince hero'nun göğü döner (güneş batar, hilal geçer, tan ağarır), yeni ayın mevsimi yağar; uzun basınca aylar akar.
// Yalnız gösteridir: hesap dokunuşta biter, hiçbir dokunuş beklemez, üst üste basınca gök kaldığı yerden hızlanır.
// Tek saat vardır (`faz` = ay sayısı); gök, sayfanın kararması ve tarih yazısı ondan okur. Sade modda hiç oynamaz.
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Canvas, Fill, FilterMode, ImageShader, MipmapMode, Shader, useImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import Animated, { cancelAnimation, Easing, FadeIn, runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { currentCalendar } from "../../calendar";
import { heroImage, heroMaske } from "../../assets";
import { hap } from "../../haptics";
import { useCanli } from "../../use-canli";
import { FelaketHavasi } from "../../canli/felaket";
import type { Felaket } from "../../canli/felaket-ciz";
import { geceMi, gokKaynagi, mevsimNo, RESIM } from "./gok-ciz";

// Aylar akarken gece-gündüz saniyede ikiyi geçmez (ışığa duyarlı göz için sınır 3).
const TEK_AY = 1050, SONRAKI_AY = 400, KUYRUK = 900, EN_UZUN = 12;
export type AyGecisi = { faz: SharedValue<number>; hava: SharedValue<number>; t: SharedValue<number>; /** gecenin koyuluğu 0–1 */ gece: SharedValue<number>; /** açılan sahnenin örtüsü: gecenin içinde açılır, yalnız son ayın tanıyla ağarır (0–1) */ safak: SharedValue<number>; esik: SharedValue<number>; acik: boolean; once: number; yas: number; turn: number };

/** Sayfada bir kez kurulur; `hane` değişince (yeni oyun, yeni kuşak) geçiş oynamadan yerine oturur. */
export function useAyGecisi(turn: number, yas: number, hane: string): AyGecisi {
  const canli = useCanli(), faz = useSharedValue(turn), t = useSharedValue(0), hava = useSharedValue(0), esik = useSharedValue(turn + 1), bas = useSharedValue(turn), hedef = useSharedValue(turn);
  const [acik, setAcik] = useState(false), son = useRef({ turn, hane }), once = useRef(turn), bitis = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gece = useDerivedValue(() => geceMi(faz.value - Math.floor(faz.value)));
  const safak = useDerivedValue(() => { const k = hedef.value - faz.value; return k <= 0 ? 0 : k < 0.5 ? geceMi(1 - k) : Math.min(1, Math.max(0, (faz.value - bas.value) / 0.16)); });
  const fark = turn - son.current.turn, basla = canli && fark > 0 && fark <= EN_UZUN && hane === son.current.hane;
  // Geçiş çizimle aynı karede başlasın: ilk karede eski resim durur, yenisi görünüp kaybolmaz.
  if (basla && !acik) { once.current = son.current.turn; setAcik(true); }
  useEffect(() => {
    const n = turn - son.current.turn; const oyna = canli && n > 0 && n <= EN_UZUN && hane === son.current.hane; son.current = { turn, hane };
    clearTimeout(bitis.current);
    if (!oyna) { cancelAnimation(faz); faz.value = turn; hedef.value = turn; hava.value = 0; setAcik(false); return; }
    // Mevsim gecenin en koyu yerinde değişir: son mevsimin ilk ayının gecesi.
    const m = currentCalendar(turn).season; let e = turn; while (e > once.current && currentCalendar(e - 1).season === m) e--; esik.value = e - 0.5;
    if (faz.value >= hedef.value) bas.value = faz.value;
    hedef.value = turn;
    const sure = TEK_AY + (n - 1) * SONRAKI_AY;
    faz.value = withTiming(turn, { duration: sure, easing: n > 1 ? Easing.bezier(0.25, 0.15, 0.65, 0.95) : Easing.bezier(0.32, 0, 0.3, 1) });
    if (t.value > 400) t.value = 0;
    t.value = withTiming(t.value + (sure + KUYRUK) / 1000 * (n > 1 ? 1.6 : 1), { duration: sure + KUYRUK, easing: Easing.linear });
    hava.value = withTiming(1, { duration: 260 }, (bit) => { if (bit) hava.value = withTiming(1, { duration: Math.max(0, sure - 460) }, (b2) => { if (b2) hava.value = withTiming(0, { duration: KUYRUK, easing: Easing.inOut(Easing.quad) }); }); });
    bitis.current = setTimeout(() => setAcik(false), sure + KUYRUK + 120);
  }, [turn, hane, canli]);
  useEffect(() => () => { clearTimeout(bitis.current); cancelAnimation(faz); cancelAnimation(t); cancelAnimation(hava); }, []);
  return { faz, hava, t, gece, safak, esik, acik: acik || basla, once: once.current, yas, turn };
}

const ornek = { filter: FilterMode.Linear, mipmap: MipmapMode.None }, KUTU = { x: 0, y: 0, width: RESIM, height: RESIM };
type Kamera = { sc: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> };
const GokTuvali = memo(function GokTuvali({ kaynak, g, w, h, kare, pay, kam }: { kaynak: SkRuntimeEffect; g: AyGecisi; w: number; h: number; kare: number; pay: number; kam: Kamera }) {
  const mA = currentCalendar(g.once).season, mB = currentCalendar(g.turn).season;
  const a = useImage(heroImage(g.yas, mA)), b = useImage(heroImage(g.yas, mB)), ma = useImage(heroMaske(g.yas, mA)), mb = useImage(heroMaske(g.yas, mB));
  const mev = [mevsimNo(mA), mevsimNo(mB)], hazir = !!(a && ma && b && mb), { faz, hava, t, esik } = g;
  const uniforms = useDerivedValue(() => ({ kare, pay, kb: [kam.sc.value, kam.tx.value, kam.ty.value], f: faz.value - Math.floor(faz.value), ab: Math.min(1, Math.max(0, (faz.value - esik.value + 0.08) / 0.16)), t: t.value, hava: hava.value, mev }), [kare, pay, mev[0], mev[1]]);
  if (!g.acik || !hazir) return null; // resimler sayfa açılınca çözülür; tuval yalnız geçişte yaşar
  return <Canvas pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}>
    <Fill><Shader source={kaynak} uniforms={uniforms}>{[a, b, ma, mb].map((im, i) => <ImageShader key={i} image={im} fit="fill" rect={KUTU} tx="clamp" ty="clamp" sampling={ornek} />)}</Shader></Fill>
  </Canvas>;
});

/** Hero resmi: hafif kamera süzülüşü ve üstünde ay geçişinin göğü. Çizim motoru yoksa yalnız gece örtüsü geçer. */
export function HeroGok({ g, w, h, felaket = null }: { g: AyGecisi; w: number; h: number; /** şehirdeki felaket göğe siner */ felaket?: Felaket | null }) {
  const canli = useCanli(), sc = useSharedValue(1), tx = useSharedValue(0), ty = useSharedValue(0), pay = 24, kare = w + pay * 2, [kaynak] = useState(gokKaynagi);
  const eski = heroImage(g.yas, currentCalendar(g.once).season), yeni = heroImage(g.yas, currentCalendar(g.turn).season), alt = g.acik && kaynak ? eski : yeni;
  useEffect(() => {
    if (!canli) { sc.value = 1; tx.value = 0; ty.value = 0; return; }
    const e = Easing.inOut(Easing.sin);
    sc.value = withRepeat(withTiming(1.12, { duration: 15000, easing: e }), -1, true); tx.value = withRepeat(withTiming(-16, { duration: 19000, easing: e }), -1, true); ty.value = withRepeat(withTiming(-10, { duration: 17000, easing: e }), -1, true);
    return () => { cancelAnimation(sc); cancelAnimation(tx); cancelAnimation(ty); };
  }, [canli]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }, { translateX: tx.value }, { translateY: ty.value }] }));
  const ortu = useAnimatedStyle(() => ({ opacity: g.gece.value * 0.72 }));
  return <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
    <Animated.Image accessible={false} source={alt} resizeMode="cover" fadeDuration={0} style={[{ position: "absolute", top: 0, left: -pay, width: kare, height: kare }, st]} />
    {kaynak ? <GokTuvali kaynak={kaynak} g={g} w={w} h={h} kare={kare} pay={pay} kam={{ sc, tx, ty }} /> : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#0A1026" }, ortu]} />}
    <FelaketHavasi tur={felaket} yas={g.yas} ay={g.turn} w={w} h={h} kare={kare} pay={pay} kam={{ sc, tx, ty }} />
  </View>;
}

/** Ayı saatten okuyan küçük yuva: tarih ve mevsim simgesi gecenin ortasında döner, sayfa yeniden çizilmez. */
export function AyIzle({ g, tikla, children }: { g: AyGecisi; /** birden çok ay akarken her ayda hafif titreşim */ tikla?: boolean; children: (turn: number) => ReactNode }) {
  const [ay, setAy] = useState(g.turn), hedef = useRef(g.turn), { faz } = g; hedef.current = g.turn;
  const gec = (n: number) => { if (tikla && n < hedef.current) hap("tap"); setAy(n); };
  useAnimatedReaction(() => Math.round(faz.value), (n, o) => { if (o !== null && n !== o) runOnJS(gec)(n); });
  const goster = g.acik ? Math.min(ay, g.turn) : g.turn;
  return <Animated.View key={goster} entering={g.acik ? FadeIn.duration(180) : undefined}>{children(goster)}</Animated.View>;
}

/** Sayfa zemininin geçişi: yeni mevsimin resmi eskisinin üstünde yumuşakça açılır, geceyle birlikte sayfa bir nefes kararır. */
export function ZeminGecisi({ g, children }: { g: AyGecisi; children: (kaynak: ImageSourcePropType) => ReactNode }) {
  const eski = heroImage(g.yas, currentCalendar(g.once).season), yeni = heroImage(g.yas, currentCalendar(g.turn).season), { faz, esik, gece } = g;
  const ust = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (faz.value - esik.value + 0.25) / 0.5)) })), kara = useAnimatedStyle(() => ({ opacity: gece.value * 0.42 }));
  return <>
    {g.acik && eski !== yeni ? <>{children(eski)}<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ust]}>{children(yeni)}</Animated.View></> : children(yeni)}
    {g.acik ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#060A18" }, kara]} /> : null}
  </>;
}
