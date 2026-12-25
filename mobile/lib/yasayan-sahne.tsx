// Yaşayan sahne: sayfa resminin içindeki gerçek ışık kaynakları (ocak, kandil, örs) titreşir; tozlu ışık, sis ve kar
// ağır ağır kıpırdar. Etki resme aittir: yerler resmin kesirleriyle yazılıdır, kırpma ve kaydırma ile birlikte gider.
// Bütün hareket TEK saatten türetilir (24 sn, kesintisiz döner); sade modda ve sayfa arkadayken durur.
import { startTransition, useEffect, useId, useState } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import { SAHNE_GORSEL } from "./sahne-tema";
import { useSadeMod } from "./use-sade-mod";

const TUR = 24000, PI2 = Math.PI * 2;
/** Işık: merkez (x, y) ve yarıçap resmin genişliğine/yüksekliğine göre kesir; `guc` en yüksek saydamlık. */
type Isik = { x: number; y: number; r: number; guc: number; renk?: string; sakin?: boolean };
/** Tanecik alanı: `kor` yükselir, `toz` asılı süzülür, `kar` iner. Alan resmin kesri: sol, üst, sağ, alt. */
type Tane = { tur: "kor" | "toz" | "kar"; n: number; alan: readonly [number, number, number, number] };
/** `odak`: yandan kırpmada resmin hangi kesri ortalanır (0 sol, 1 sağ; varsayılan orta). */
type Tarif = { oran: number; odak?: number; dikey?: number; isik?: readonly Isik[]; tane?: readonly Tane[]; sis?: number };
const GENIS = 16 / 9;
const ATES = "#FF9A3C", KANDIL = "#FFC870", GUN = "#FFE9C0", AY = "#C9DAF5";

const TARIF = new Map<unknown, Tarif>([
  [SAHNE_GORSEL.ahi_tekke, { oran: GENIS, isik: [{ x: 0.05, y: 0.42, r: 0.2, guc: 0.5 }, { x: 0.825, y: 0.15, r: 0.09, guc: 0.42, renk: KANDIL }, { x: 0.84, y: 0.67, r: 0.1, guc: 0.42, renk: KANDIL }] }],
  [SAHNE_GORSEL.atolye_demirci, { oran: GENIS, odak: 0.7, isik: [{ x: 0.83, y: 0.56, r: 0.2, guc: 0.55 }, { x: 0.47, y: 0.7, r: 0.12, guc: 0.5 }], tane: [{ tur: "kor", n: 5, alan: [0.4, 0.35, 0.54, 0.72] }, { tur: "kor", n: 3, alan: [0.78, 0.2, 0.88, 0.55] }] }],
  [SAHNE_GORSEL.dugun, { oran: GENIS, isik: [{ x: 0.585, y: 0.4, r: 0.2, guc: 0.55 }, { x: 0.25, y: 0.24, r: 0.08, guc: 0.45 }, { x: 0.817, y: 0.24, r: 0.08, guc: 0.45 }], tane: [{ tur: "kor", n: 6, alan: [0.5, 0.04, 0.67, 0.4] }] }],
  [SAHNE_GORSEL.han_ici, { oran: GENIS, odak: 0.55, isik: [{ x: 0.68, y: 0.5, r: 0.17, guc: 0.55 }, { x: 0.405, y: 0.15, r: 0.08, guc: 0.42, renk: KANDIL }, { x: 0.937, y: 0.135, r: 0.08, guc: 0.42, renk: KANDIL }], tane: [{ tur: "kor", n: 4, alan: [0.62, 0.15, 0.74, 0.5] }] }],
  [SAHNE_GORSEL.haydut_pususu, { oran: GENIS, isik: [{ x: 0.75, y: 0.5, r: 0.12, guc: 0.45 }], sis: 0.12 }],
  [SAHNE_GORSEL.hilat, { oran: GENIS, odak: 0.48, isik: [{ x: 0.45, y: 0.03, r: 0.2, guc: 0.3, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 8, alan: [0.2, 0.15, 0.85, 0.7] }] }],
  [SAHNE_GORSEL.ev_varlikli, { oran: GENIS, isik: [{ x: 0.8, y: 0.21, r: 0.14, guc: 0.5, renk: KANDIL }] }],
  [SAHNE_GORSEL.ev_yoksul, { oran: GENIS, isik: [{ x: 0.28, y: 0.86, r: 0.22, guc: 0.52 }], tane: [{ tur: "kor", n: 4, alan: [0.24, 0.45, 0.33, 0.84] }] }],
  [SAHNE_GORSEL.dogum, { oran: GENIS, isik: [{ x: 0.09, y: 0.25, r: 0.16, guc: 0.28, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 6, alan: [0.08, 0.2, 0.45, 0.7] }] }],
  [SAHNE_GORSEL.kadi_divan, { oran: GENIS, isik: [{ x: 0.27, y: 0.18, r: 0.22, guc: 0.34, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 9, alan: [0.2, 0.2, 0.5, 0.75] }] }],
  [SAHNE_GORSEL.medrese, { oran: GENIS, tane: [{ tur: "toz", n: 6, alan: [0.2, 0.25, 0.8, 0.8] }] }],
  [SAHNE_GORSEL.hasat, { oran: GENIS, tane: [{ tur: "toz", n: 9, alan: [0.12, 0.25, 0.9, 0.75] }] }],
  [SAHNE_GORSEL.gurbet_yol, { oran: GENIS, isik: [{ x: 0.9, y: 0.21, r: 0.26, guc: 0.36, renk: GUN, sakin: true }], sis: 0.1 }],
  [SAHNE_GORSEL.kitlik, { oran: GENIS, tane: [{ tur: "kar", n: 12, alan: [0.08, 0, 0.92, 0.9] }] }],
  [SAHNE_GORSEL.mogol_baskin, { oran: GENIS, sis: 0.14, tane: [{ tur: "kor", n: 6, alan: [0.12, 0.15, 0.9, 0.7] }] }],
  [SAHNE_GORSEL.nehir, { oran: GENIS, sis: 0.24 }],
  [SAHNE_GORSEL.cenaze, { oran: GENIS, sis: 0.2 }],
  [SAHNE_GORSEL.cami_avlu, { oran: GENIS }],
  [SAHNE_GORSEL.mahzen, { oran: GENIS, isik: [{ x: 0.521, y: 0.413, r: 0.12, guc: 0.6, renk: KANDIL }], tane: [{ tur: "toz", n: 7, alan: [0.3, 0.12, 0.72, 0.6] }] }],
  [SAHNE_GORSEL.zindan, { oran: GENIS, isik: [{ x: 0.87, y: 0.13, r: 0.14, guc: 0.34, renk: AY, sakin: true }, { x: 0.68, y: 0.42, r: 0.2, guc: 0.16, renk: AY, sakin: true }], tane: [{ tur: "toz", n: 10, alan: [0.48, 0.18, 0.84, 0.75] }] }],
  [SAHNE_GORSEL.pazar_yeri, { oran: GENIS, odak: 0.45, isik: [{ x: 0.693, y: 0.051, r: 0.16, guc: 0.3, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 7, alan: [0.45, 0.2, 0.85, 0.75] }] }],
  [SAHNE_GORSEL.mahalle_sokak, { oran: GENIS, odak: 0.6, isik: [{ x: 0.576, y: 0.232, r: 0.09, guc: 0.45, renk: KANDIL }] }],
  [SAHNE_GORSEL.konak_avlu, { oran: GENIS, odak: 0.55, isik: [{ x: 0.387, y: 0.259, r: 0.08, guc: 0.42, renk: KANDIL }, { x: 0.733, y: 0.255, r: 0.08, guc: 0.42, renk: KANDIL }] }],
  [SAHNE_GORSEL.tellal_meydan, { oran: GENIS, isik: [{ x: 0.614, y: 0.116, r: 0.16, guc: 0.3, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 6, alan: [0.25, 0.3, 0.85, 0.7] }] }],
  [SAHNE_GORSEL.komsu_sofra, { oran: GENIS, odak: 0.45, isik: [{ x: 0.563, y: 0.29, r: 0.12, guc: 0.5 }], tane: [{ tur: "kor", n: 3, alan: [0.52, 0.12, 0.61, 0.32] }] }],
  [SAHNE_GORSEL.yazi_masasi, { oran: GENIS, odak: 0.45, isik: [{ x: 0.448, y: 0.139, r: 0.11, guc: 0.5, renk: KANDIL }] }],
  [SAHNE_GORSEL.lonca_avlu, { oran: GENIS, odak: 0.55, isik: [{ x: 0.573, y: 0.295, r: 0.09, guc: 0.45 }] }],
  [SAHNE_GORSEL.is_ambar, { oran: GENIS, odak: 0.6, isik: [{ x: 0.591, y: 0.071, r: 0.16, guc: 0.3, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 8, alan: [0.2, 0.25, 0.85, 0.8] }] }],
  [SAHNE_GORSEL.hayrat_cesme, { oran: GENIS, isik: [{ x: 0.516, y: 0.273, r: 0.09, guc: 0.45, renk: KANDIL }] }],
  [SAHNE_GORSEL.arazi_tapu, { oran: GENIS, odak: 0.25, isik: [{ x: 0.676, y: 0.045, r: 0.18, guc: 0.3, renk: GUN, sakin: true }], sis: 0.08 }],
  // Dikey sinematik kareleri: `dikey` kırpmanın dayandığı yükseklik
  [SAHNE_GORSEL.yangin, { oran: 0.5625, dikey: 0.5, isik: [{ x: 0.52, y: 0.41, r: 0.42, guc: 0.6 }, { x: 0.5, y: 0.63, r: 0.24, guc: 0.6 }], sis: 0.16, tane: [{ tur: "kor", n: 14, alan: [0.12, 0.12, 0.9, 0.66] }] }],
  [SAHNE_GORSEL.yolcu, { oran: 0.5625, dikey: 0.2, isik: [{ x: 0.21, y: 0.24, r: 0.24, guc: 0.55, renk: KANDIL }], tane: [{ tur: "kar", n: 12, alan: [0.1, 0, 0.95, 0.8] }] }],
  [SAHNE_GORSEL.sefer, { oran: 0.5625, dikey: 0.42, sis: 0.18 }],
  [SAHNE_GORSEL.ocak_gece, { oran: 0.5625, dikey: 0.5, isik: [{ x: 0.12, y: 0.52, r: 0.3, guc: 0.55 }], tane: [{ tur: "kor", n: 5, alan: [0.05, 0.3, 0.3, 0.6] }] }],
  [SAHNE_GORSEL.kuyu_basi, { oran: 1.5, tane: [{ tur: "toz", n: 7, alan: [0.25, 0.15, 0.8, 0.7] }] }],
  [SAHNE_GORSEL.taskin, { oran: 1.5, isik: [{ x: 0.715, y: 0.53, r: 0.2, guc: 0.34, renk: GUN }], tane: [{ tur: "toz", n: 6, alan: [0.25, 0.45, 0.8, 0.9] }] }],
  [SAHNE_GORSEL.camur_kese, { oran: 1.5, isik: [{ x: 0.61, y: 0.26, r: 0.24, guc: 0.3, renk: GUN, sakin: true }], tane: [{ tur: "toz", n: 7, alan: [0.28, 0.2, 0.75, 0.7] }] }],
  [SAHNE_GORSEL.zar_masasi, { oran: 1.5, isik: [{ x: 0.3, y: 0.02, r: 0.34, guc: 0.42, renk: KANDIL }, { x: 0.68, y: 0.2, r: 0.12, guc: 0.26, renk: KANDIL }] }],
  [SAHNE_GORSEL.kasaba, { oran: 4 / 3, tane: [{ tur: "toz", n: 6, alan: [0.1, 0.3, 0.9, 0.8] }] }],
  [require("../assets/mulk/dukkan.webp"), { oran: 1, tane: [{ tur: "toz", n: 6, alan: [0.2, 0.3, 0.8, 0.7] }] }],
  [require("../assets/giris/kasaba.webp"), { oran: 9 / 16, odak: 0.4, isik: [
    { x: 0.95, y: 0.285, r: 0.34, guc: 0.42, renk: GUN, sakin: true }, { x: 0.8, y: 0.66, r: 0.2, guc: 0.3, renk: KANDIL, sakin: true },
    { x: 0.19, y: 0.523, r: 0.05, guc: 0.6 }, { x: 0.3, y: 0.52, r: 0.07, guc: 0.42 }, { x: 0.94, y: 0.485, r: 0.06, guc: 0.6 }, { x: 0.52, y: 0.46, r: 0.06, guc: 0.36, renk: KANDIL }],
    tane: [{ tur: "kor", n: 7, alan: [0.12, 0.34, 0.6, 0.56] }, { tur: "kar", n: 8, alan: [0.05, 0.1, 0.95, 0.75] }] }],
  [require("../assets/tasarim/v4/town-kis.webp"), { oran: 1.5, tane: [{ tur: "kar", n: 14, alan: [0.05, 0, 0.95, 1] }] }],
]);

/** Kararlı sahte rastgele: aynı tanecik her çizimde aynı yerde doğar. */
const sac = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

function Parilti({ c, i, isik, w, h, g }: { c: SharedValue<number>; i: number; isik: Isik; w: number; h: number; g: number }) {
  const id = "ps" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const R = isik.r * w, renk = isik.renk ?? ATES, { guc, sakin } = isik;
  const st = useAnimatedStyle(() => {
    const a = c.value * PI2;
    // Tam sayılı dalgalar 24 saniyede başa döner: titreme düzensiz görünür ama dikişi yoktur.
    const k = sakin ? 0.8 + 0.2 * Math.sin(a * 3 + i) : 0.7 - 0.28 * g + (1 + 0.7 * g) * (0.13 * Math.sin(a * 31 + i * 2) + 0.1 * Math.sin(a * 53 + i) + 0.07 * Math.sin(a * 89 + i * 3));
    return { opacity: guc * k, transform: [{ scale: sakin ? 1 : 0.94 + 0.1 * k }] };
  });
  // Ateş yalnız kendi yerinde parlamaz: aynı titremeyle odaya, yüzlere ve duvara geniş, zayıf bir ışık da vurur.
  const oda = useAnimatedStyle(() => { const a = c.value * PI2; return { opacity: guc * (0.34 - 0.08 * g + (1 + 0.2 * g) * (0.13 * Math.sin(a * 23 + i) + 0.08 * Math.sin(a * 41 + i * 2))) }; });
  const G = R * 3.2;
  return <>{sakin ? null : <Isilti id={id + "g"} x={isik.x * w} y={isik.y * h} R={G} renk={renk} st={oda} />}<Isilti id={id} x={isik.x * w} y={isik.y * h} R={R} renk={renk} st={st} /></>;
}

function Isilti({ id, x, y, R, renk, st }: { id: string; x: number; y: number; R: number; renk: string; st: object }) {
  return <Animated.View style={[{ position: "absolute", left: x - R, top: y - R, width: R * 2, height: R * 2 }, st]}>
    <Svg width={R * 2} height={R * 2}>
      <Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={renk} stopOpacity={0.95} /><Stop offset="0.35" stopColor={renk} stopOpacity={0.4} /><Stop offset="1" stopColor={renk} stopOpacity={0} />
      </RadialGradient></Defs>
      <Circle cx={R} cy={R} r={R} fill={`url(#${id})`} />
    </Svg>
  </Animated.View>;
}

function Tanecik({ c, i, tane, w, h }: { c: SharedValue<number>; i: number; tane: Tane; w: number; h: number }) {
  const [sol, ust, sag, alt] = tane.alan, { tur } = tane;
  const x = (sol + sac(i, 1) * (sag - sol)) * w, yol = (alt - ust) * h, bas = sac(i, 2), y0 = sac(i, 5);
  const kac = tur === "kor" ? 7 + Math.floor(sac(i, 3) * 4) : tur === "kar" ? 3 + Math.floor(sac(i, 3) * 2) : 1 + Math.floor(sac(i, 3) * 2);
  const boy = tur === "kar" ? 2 + sac(i, 4) * 2 : tur === "kor" ? 1.6 + sac(i, 4) * 1.4 : 1.4 + sac(i, 4) * 1.4;
  const st = useAnimatedStyle(() => {
    const f = (c.value * kac + bas) % 1, sonus = Math.sin(f * Math.PI);
    const y = tur === "kor" ? alt * h - yol * f : tur === "kar" ? ust * h + yol * f : ust * h + yol * y0 - yol * 0.18 * f;
    const kay = Math.sin(f * PI2 + i) * (tur === "kor" ? 5 : tur === "kar" ? 9 : 12);
    return { opacity: sonus * (tur === "kor" ? 0.9 : tur === "kar" ? 0.75 : 0.5), transform: [{ translateX: x + kay }, { translateY: y }] };
  });
  return <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: boy, height: boy, borderRadius: boy / 2, backgroundColor: tur === "kor" ? "#FFB45C" : tur === "kar" ? "#EEF3FA" : "#FFE9BE" }, st]} />;
}

function Sis({ c, i, w, h, guc }: { c: SharedValue<number>; i: number; w: number; h: number; guc: number }) {
  const st = useAnimatedStyle(() => { const a = c.value * PI2; return { opacity: guc * (0.75 + 0.25 * Math.sin(a + i * 2)), transform: [{ translateX: Math.sin(a + i * Math.PI) * w * 0.12 }] }; });
  return <Animated.View style={[{ position: "absolute", left: -w * 0.15, width: w * 1.3, top: h * (0.34 + i * 0.16), height: h * 0.26 }, st]}>
    <LinearGradient colors={["rgba(222,226,232,0)", "rgba(222,226,232,1)", "rgba(222,226,232,0)"]} style={{ flex: 1 }} />
  </Animated.View>;
}

/** Resmi verilen kutuya (genişlik × yükseklik) kırparak doldurur; tarifi olan resimlerde ışık, tanecik ve sis canlanır. */
export function YasayanSahne({ source, width, height, gerilim = 0, onHazir }: { source: ImageSourcePropType; width: number; height: number; gerilim?: number; /** resim çözüldü: geçiş artık boş kutu göstermeden başlayabilir */ onHazir?: () => void }) {
  const g = Math.max(0, Math.min(1, gerilim));
  const tarif = TARIF.get(source), sade = useSadeMod(), odak = useIsFocused();
  const canli = !!tarif && !sade && odak;
  const c = useSharedValue(0);
  useEffect(() => {
    if (!canli) return;
    c.value = 0;
    c.value = withRepeat(withTiming(1, { duration: TUR, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(c);
  }, [canli, c]);
  // Işık ve tanecikler resim yerine oturduktan sonra, kare aralarında kurulur ve usulca belirir: sahnenin açılışı takılmaz.
  const [isiklar, setIsiklar] = useState(false);
  useEffect(() => { if (!canli || isiklar) return; const z = setTimeout(() => startTransition(() => setIsiklar(true)), 420); return () => clearTimeout(z); }, [canli, isiklar]);
  const kay = useAnimatedStyle(() => ({ transform: [{ scale: 1.025 + 0.025 * Math.sin(c.value * PI2 - Math.PI / 2) }] }));
  if (!tarif) return <Image accessible={false} source={source} resizeMode="cover" fadeDuration={onHazir ? 0 : undefined} onLoad={onHazir} style={{ width, height }} />;
  const w = Math.max(width, height * tarif.oran), h = w / tarif.oran;
  return <View pointerEvents="none" style={{ width, height, overflow: "hidden" }}>
    <Animated.View style={[{ position: "absolute", left: (width - w) * (tarif.odak ?? 0.5), top: (height - h) * (tarif.dikey ?? 0.5), width: w, height: h }, canli ? kay : null]}>
      <Image accessible={false} source={source} resizeMode="cover" fadeDuration={onHazir ? 0 : undefined} onLoad={onHazir} style={{ width: w, height: h }} />
      {g > 0 ? <View style={{ position: "absolute", left: 0, top: 0, width: w, height: h, backgroundColor: "#050302", opacity: 0.55 * g }} /> : null}
      {canli && isiklar ? <Animated.View entering={FadeIn.duration(700)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}>
        {tarif.sis ? [0, 1].map((i) => <Sis key={"s" + i} c={c} i={i} w={w} h={h} guc={tarif.sis!} />) : null}
        {tarif.isik?.map((isik, i) => <Parilti key={"i" + i} c={c} i={i} isik={isik} w={w} h={h} g={g} />)}
        {tarif.tane?.map((tane, k) => Array.from({ length: tane.n }, (_, i) => <Tanecik key={`t${k}.${i}`} c={c} i={i + k * 17} tane={tane} w={w} h={h} />))}
      </Animated.View> : null}
    </Animated.View>
  </View>;
}
