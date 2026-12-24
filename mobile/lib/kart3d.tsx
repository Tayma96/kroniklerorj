// Kart3D — ikilemleri ve fırsatları elle tutulur, üç boyutlu kartlara çevirir.
// Masaya bırakılan kart girişi, perspektifli eğim, sürükleyerek seçim, yüz değiştiren dönüş,
// eğime göre kayan ışık ve arkada bekleyen kader destesi.
// Yüz değişimi kart kenardan görünürken (90°) yapılır: Android'de güvenilmez olan
// backfaceVisibility'ye yaslanmaz. Işık Skia değil düz katmanlardır: 3D dönüşümle birlikte döner.
// Sade modda (lib/perf) süzülme/ışık kapanır, giriş-çıkış anında olur; kart yine tam çalışır.
import { useEffect, useRef, useState, ReactNode } from "react";
import { View, Text, Pressable, Modal, ScrollView, StyleProp, ViewStyle } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, withRepeat, withSequence, Easing, cancelAnimation, SharedValue } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { C, F } from "./theme";
import { EASE } from "./motion";
import { useSadeMod } from "./use-sade-mod";
import { useCanli } from "./use-canli";
import { hap } from "./haptics";
import { playTap, playEffect, pushSoundscape } from "./sound";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SAHNE_GORSEL, type SahneTema } from "./sahne-tema";
import { sahneSes } from "./ses-plan";
import { GameIcon } from "./icons";
import { useI18n, applyParams } from "./i18n";
import type { Choice } from "./events";
import { ikilemCanBedeli, type GameState } from "./game";
import { useGame } from "./store";
import { buyuk } from "./ad-bicim";

const KART_W = 360;
// ── Ortak 3D taşıyıcı: giriş, süzülme, eğim, çıkış ──
interface Kart3D {
  tx: SharedValue<number>; ty: SharedValue<number>; idle: SharedValue<number>;
  style: ReturnType<typeof useAnimatedStyle>;
  exit: (cb: () => void) => void; calm: (on: boolean) => void; reduced: boolean;
}
function useKart3D(): Kart3D {
  const reduced = useSadeMod(), canli = useCanli();
  const tx = useSharedValue(0), ty = useSharedValue(0);
  const enter = useSharedValue(reduced ? 1 : 0), out = useSharedValue(0);
  const idle = useSharedValue(0.5), amp = useSharedValue(reduced ? 0 : 1);
  useEffect(() => {
    amp.value = reduced ? 0 : 1;
    enter.value = reduced ? 1 : withSpring(1, { damping: 14, stiffness: 110, mass: 0.9 });
    return () => { cancelAnimation(enter); cancelAnimation(amp); };
  }, [reduced]);
  useEffect(() => {
    idle.value = 0.5;
    if (canli) idle.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(idle);
  }, [canli]);
  useEffect(() => () => { cancelAnimation(out); cancelAnimation(tx); cancelAnimation(ty); }, []);
  const style = useAnimatedStyle(() => {
    const e = enter.value, o = out.value, i = (idle.value - 0.75) * amp.value, x = tx.value;
    const egim = Math.max(-24, Math.min(24, x / 9));
    return {
      opacity: Math.min(1, e * 1.6) * (1 - o),
      transform: [
        { perspective: 1000 },
        { translateX: x },
        { translateY: ty.value * 0.35 + (1 - e) * 160 + i * 14 + o * 420 },
        { rotateX: `${(1 - e) * 58 + i * 6 - o * 30}deg` },
        { rotateY: `${egim + i * 8}deg` },
        { rotateZ: `${x / 24}deg` },
        { scale: 0.88 + 0.12 * e + Math.min(0.04, Math.abs(x) / 3000) },
      ],
    };
  });
  const exit = (cb: () => void) => {
    if (reduced) { cb(); return; }
    out.value = withTiming(1, { duration: 260, easing: EASE.accel }, (fin) => { if (fin) scheduleOnRN(cb); });
  };
  const calm = (on: boolean) => { amp.value = withTiming(on || reduced ? 0 : 1, { duration: 300 }); };
  return { tx, ty, idle, style, exit, calm, reduced };
}

// Yüz değiştiren dönüş: flipKey değişince kart kenarına dek döner, yeni yüz yerleşir, yaylanarak açılır.
// Eski yüz dönüşün ilk yarısında son hâliyle kalır; anahtar eşleşince içerik canlı güncellenir.
function DonenYuz({ flipKey, children, reduced }: { flipKey: string; children: ReactNode; reduced: boolean }) {
  const [shown, setShown] = useState(flipKey);
  const last = useRef<ReactNode>(children);
  if (shown === flipKey) last.current = children;
  const rot = useSharedValue(0);
  const ilk = useRef(true);
  useEffect(() => {
    if (reduced) { cancelAnimation(rot); rot.value = 0; if (shown !== flipKey) setShown(flipKey); return; }
    if (shown === flipKey) return;
    rot.value = withTiming(90, { duration: 170, easing: EASE.accel }, (fin) => { if (fin) scheduleOnRN(setShown, flipKey); });
  }, [flipKey, reduced]);
  useEffect(() => {
    if (ilk.current) { ilk.current = false; return; }
    if (reduced) return;
    rot.value = withSequence(withTiming(-90, { duration: 0 }), withSpring(0, { damping: 13, stiffness: 150 }));
  }, [shown, reduced]);
  useEffect(() => () => cancelAnimation(rot), []);
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${rot.value}deg` }] }));
  return <Animated.View style={st}>{shown === flipKey ? children : last.current}</Animated.View>;
}

// Kayan ışık: eğime ters yönde süzülen yumuşak parıltı (kademeli şeritler — gradyan kütüphanesi gerekmez).
function Isik({ tx, idle, w }: { tx: SharedValue<number>; idle: SharedValue<number>; w: number }) {
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: -tx.value * 1.3 + (idle.value - 0.75) * 120 }, { rotate: "18deg" }] }));
  const serit = (gen: number, op: number, renk: string) => <View style={{ width: gen, height: "100%", backgroundColor: renk, opacity: op }} />;
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -80, bottom: -80, left: w / 2 - 101, flexDirection: "row" }, st]}>
      {serit(60, 0.03, C.goldSoft)}{serit(34, 0.05, C.goldSoft)}{serit(14, 0.07, C.parchment)}{serit(34, 0.05, C.goldSoft)}{serit(60, 0.03, C.goldSoft)}
    </Animated.View>
  );
}

// Kart yüzü: çift çerçeve, köşe süsleri, kayan ışık.
function KartYuz({ k, tone = C.gold, children, style }: { k: Kart3D; tone?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [w, setW] = useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ backgroundColor: C.card, borderWidth: 1.5, borderColor: tone + "99", borderRadius: 16, overflow: "hidden", padding: 22, shadowColor: C.bg, shadowOpacity: 0.9, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 14 }, style]}>
      <View pointerEvents="none" style={{ position: "absolute", top: 6, left: 6, right: 6, bottom: 6, borderWidth: 1, borderColor: tone + "33", borderRadius: 11 }} />
      <Text pointerEvents="none" style={{ position: "absolute", top: 10, left: 13, fontSize: 12, color: tone + "88" }}>⚜</Text>
      <Text pointerEvents="none" style={{ position: "absolute", bottom: 10, right: 13, fontSize: 12, color: tone + "88" }}>⚜</Text>
      {!k.reduced && w > 0 && <Isik tx={k.tx} idle={k.idle} w={w} />}
      {children}
    </View>
  );
}

// Arkada bekleyen deste: masada duran iki kart — "kader destesi".
function Deste() {
  const kart = (dy: number, sc: number, rot: number, bg: string) => (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16, backgroundColor: bg, borderWidth: 1, borderColor: C.borderHi, transform: [{ translateY: dy }, { scale: sc }, { rotate: `${rot}deg` }] }} />
  );
  return <>{kart(20, 0.9, 2.5, C.bg)}{kart(10, 0.95, -2, C.surface)}</>;
}

function Arka({ children, theme, festival = false }: { children: ReactNode; theme: SahneTema | null; festival?: boolean }) {
  const insets = useSafeAreaInsets(), reduced = useSadeMod();
  const zoom = useSharedValue(1);
  useEffect(() => {
    zoom.value = 1;
    if (theme && !reduced) zoom.value = withTiming(1.055, { duration: 12000, easing: Easing.out(Easing.quad) });
    return () => cancelAnimation(zoom);
  }, [theme, reduced]);
  useEffect(() => theme ? pushSoundscape(sahneSes(theme, festival)) : undefined, [theme, festival]);
  const drift = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      {theme && <Animated.Image accessible={false} source={SAHNE_GORSEL[theme]} resizeMode="cover" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.62 }, drift]} />}
      <LinearGradient pointerEvents="none" colors={[C.bg + "70", C.bg + "B8", C.bg + "F5"]} locations={[0, 0.4, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
        {children}
      </ScrollView>
    </GestureHandlerRootView>
  );
}

// ── İKİLEM: Kader Kartı ──
// Etkilenen değerler (Reigns ruhu): yön söylemez, yalnız NEYİN kıpırdayacağını ve büyüklüğünü ima eder.
export const ETKI: Record<string, { icon: string; color: string; big: number }> = {
  money: { icon: "akce", color: C.gold, big: 50 },
  reputation: { icon: "karakter", color: C.sage, big: 4 },
  honor: { icon: "medal", color: C.azure, big: 4 },
  fear: { icon: "skull", color: C.blood, big: 3 },
  fame: { icon: "crown", color: C.ink, big: 4 },
  health: { icon: "saglik", color: C.blood, big: 5 },
  stat_points: { icon: "star", color: C.gold, big: 1 },
};
export function etkiler(c: Choice): { k: string; big: boolean; yon: 1 | -1 }[] {
  const d = (c.delta || {}) as Record<string, unknown>;
  return Object.keys(ETKI).filter((k) => typeof d[k] === "number" && d[k] !== 0).map((k) => ({ k, big: Math.abs(d[k] as number) >= ETKI[k].big, yon: (d[k] as number) > 0 ? 1 as const : -1 as const }));
}
// Yön oku: ↑ kazanç, ↓ kayıp; çift ok büyük etki (renk tek başına anlam taşımaz).
export const yonOku = (e: { big: boolean; yon: 1 | -1 }) => (e.yon > 0 ? "↑" : "↓").repeat(e.big ? 2 : 1);
// Seçeneğin etkisi yazıyla. Can bedeli yön oku yerine sayıyla (zar ve güç hesaplı aralık): kart öldürmez ama neye mal olacağını söyler.
export const canYazi = (s: GameState | null | undefined, c: Choice): string => {
  const v = c.delta?.health || 0; if (!s || v >= 0) return "";
  const { az, cok } = ikilemCanBedeli(s.player, v); return az === cok ? `−${cok}` : `−${az}–${cok}`;
};
export function EtkiIzi({ c }: { c: Choice }) {
  const { state } = useGame();
  const list = etkiler(c), can = canYazi(state, c);
  if (!list.length) return null;
  return (
    <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 7 }}>
      {list.map(({ k, big }) => (
        <View key={k} style={{ alignItems: "center", marginHorizontal: 5 }}>
          <GameIcon name={ETKI[k].icon} size={14} color={ETKI[k].color} />
          {k === "health" && can ? <Text style={{ fontFamily: F.serif, fontSize: 12.5, lineHeight: 16, color: C.ember }}>{can}</Text>
            : <View style={{ width: big ? 6 : 3.5, height: big ? 6 : 3.5, borderRadius: 3, backgroundColor: ETKI[k].color, marginTop: 3 }} />}
        </View>
      ))}
    </View>
  );
}

// ── AHİLİK: Peştamal Sınavı kartı — üç yol, her birinin şansı açıkça; seçince kart döner, sonuç arka yüzde ──
// Kartın kendisi sunumdur: sonucu çağıran ekran motordan hesaplar (onSec), kart yalnız gösterir.
// ozel: aynı kartı başka bir sınav için (ör. lonca bayrağı yarışı) çevrilmiş metinlerle kullanmak — yoksa Ahilik metinleri.
export interface SinavKartiOzel { ust: string; baslik: string; sahne: string; yolAd: string[]; how: string; okB: string; noB: string; ok: string[]; no: string[]; okAlt: string; noAlt: string; icon?: string; sonra?: string }
export interface SinavKartiVeri { prof: string; hedefUnvan: string; yollar: string[]; oranlar: number[]; ozel?: SinavKartiOzel }
function SinavKarti({ v, onSec, onKapat }: { v: SinavKartiVeri; onSec: (yol: number) => boolean | null; onKapat: () => void }) {
  const { t, lang } = useI18n();
  const k = useKart3D();
  const [sonuc, setSonuc] = useState<null | { yol: number; basari: boolean }>(null);
  const kilit = useRef(false); const cik = useRef(false);
  const sec = (i: number) => {
    if (kilit.current) return; kilit.current = true;
    const b = onSec(i);
    if (b !== null) playEffect(b ? "cip_kazanc" : "cip_kayip");
    if (b == null) { kilit.current = false; return; }
    hap(b ? "success" : "error"); playTap(); setSonuc({ yol: i, basari: b });
  };
  const kapat = () => { if (cik.current) return; cik.current = true; k.exit(onKapat); };
  const renk = (o: number) => (o >= 0.6 ? C.sage : o >= 0.4 ? C.gold : C.blood);
  const tone = sonuc ? (sonuc.basari ? C.goldBright : C.blood) : C.gold;
  const oz = v.ozel;
  const yolAd = (i: number) => (oz ? oz.yolAd[i] : t("sinav." + v.prof + ".y" + i));
  return (
    <View style={{ width: "100%", maxWidth: KART_W }}>
      {!k.reduced && <Deste />}
      <Animated.View style={k.style}>
        <DonenYuz flipKey={sonuc ? "sonuc" : "sinav"} reduced={k.reduced}>
          <KartYuz k={k} tone={tone}>
            {!sonuc ? (
              <>
                <View style={{ alignItems: "center", marginTop: 4 }}><GameIcon name={oz?.icon || "scroll-open"} size={26} color={C.gold} /></View>
                <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 2, color: C.goldDim, textAlign: "center", marginTop: 6 }}>{buyuk(oz ? oz.ust : t("ahi.cardTitle"), lang)}</Text>
                <Text style={{ fontFamily: F.display, fontSize: 16, color: C.gold, textAlign: "center", marginTop: 4 }}>{oz ? oz.baslik : applyParams(t("ahi.target"), [v.hedefUnvan])}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, textAlign: "center", lineHeight: 22, marginTop: 10, marginBottom: 14 }}>{oz ? oz.sahne : t("sinav." + v.prof + ".x")}</Text>
                {v.yollar.map((st, i) => (
                  <Pressable key={i} accessibilityRole="button" accessibilityLabel={yolAd(i)} onPress={() => sec(i)} style={({ pressed }) => ({ paddingVertical: 11, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, borderColor: renk(v.oranlar[i]) + "77", backgroundColor: pressed ? C.gold + "1F" : C.bg, marginBottom: 9 })}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment, letterSpacing: 0.3 }}>{yolAd(i)}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 5 }}>
                      <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchmentMuted }}>{t("st." + st)}</Text>
                      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: renk(v.oranlar[i]), paddingVertical: 2, paddingHorizontal: 9 }}>
                        <Text style={{ fontFamily: F.display, fontSize: 12, color: renk(v.oranlar[i]) }}>{applyParams(t("ahi.odds"), [Math.round(v.oranlar[i] * 100)])}</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
                <Text style={{ fontFamily: F.serifItalic, fontSize: 12, color: C.parchmentMuted, textAlign: "center", marginTop: 4, lineHeight: 17 }}>{oz ? oz.how : t("ahi.how")}</Text>
                {!!oz?.sonra && (
                  <Pressable accessibilityRole="button" accessibilityLabel={oz.sonra} onPress={kapat} hitSlop={8} style={{ alignSelf: "center", marginTop: 10, paddingVertical: 6, paddingHorizontal: 14 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.parchmentMuted }}>{oz.sonra}</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <View style={{ alignItems: "center" }}>
                <GameIcon name={sonuc.basari ? "medal" : "hourglass"} size={32} color={sonuc.basari ? C.goldBright : C.blood} />
                <Text style={{ fontFamily: F.display, fontSize: 17, letterSpacing: 1, color: sonuc.basari ? C.goldBright : C.blood, marginTop: 8, textAlign: "center" }}>{sonuc.basari ? (oz ? oz.okB : t("ahi.passed")) : (oz ? oz.noB : t("ahi.failed"))}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, textAlign: "center", lineHeight: 22, marginTop: 10 }}>{oz ? (sonuc.basari ? oz.ok[sonuc.yol] : oz.no[sonuc.yol]) : t("sinav." + v.prof + (sonuc.basari ? ".ok" : ".no"))}</Text>
                <View style={{ width: "40%", height: 1, backgroundColor: tone + "55", marginVertical: 12 }} />
                <Text style={{ fontFamily: F.display, fontSize: 13, color: sonuc.basari ? C.gold : C.parchmentMuted, textAlign: "center" }}>{oz ? (sonuc.basari ? oz.okAlt : oz.noAlt) : sonuc.basari ? applyParams(t("ahi.newTitle"), [v.hedefUnvan]) : applyParams(t("ahi.cool"), [6])}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={t("common.continue")} onPress={kapat} style={{ marginTop: 18, paddingVertical: 12, paddingHorizontal: 44, borderRadius: 9, borderWidth: 1.5, borderColor: C.gold + "99", backgroundColor: sonuc.basari ? C.gold : C.bg }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: sonuc.basari ? C.inkOnGold : C.gold }}>{t("common.continue")}</Text>
                </Pressable>
              </View>
            )}
          </KartYuz>
        </DonenYuz>
      </Animated.View>
    </View>
  );
}

export function SinavKartiModal({ v, onSec, onKapat }: { v: SinavKartiVeri | null; onSec: (yol: number) => boolean | null; onKapat: () => void }) {
  return (
    <Modal visible={!!v} transparent animationType="fade" onRequestClose={onKapat}>
      {v && <Arka theme={v.prof === "demirci" ? "atolye_demirci" : "ahi_tekke"}><SinavKarti key={v.prof + v.hedefUnvan} v={v} onSec={onSec} onKapat={onKapat} /></Arka>}
    </Modal>
  );
}
