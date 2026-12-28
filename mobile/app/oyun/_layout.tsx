import { Tabs, useRouter, usePathname } from "expo-router";
import { MuhurYuvasi } from "../../lib/canli/muhur";
import { View, Pressable, Text, StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Defs, RadialGradient, Stop, Rect, Polygon, Circle } from "react-native-svg";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, Easing, cancelAnimation } from "react-native-reanimated";
import { useTamEkranMi } from "../../lib/tam-ekran";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { C, F } from "../../lib/theme";
import { GameIcon } from "../../lib/icons";
import { useI18n } from "../../lib/i18n";
import { useGame } from "../../lib/store";
import { ayKilitli, advanceWithMonthScene } from "../../lib/month-scene";
import { durt, siradakiKarar, useKararSurumu, useSahnede } from "../../lib/sayfa/ana/karar-sirasi";
import { geriYolu } from "../../lib/geri-yolu";
import { oturumEkran } from "../../lib/oturum";
import { canWork } from "../../lib/game";

import { StatDeltaOverlay } from "../../lib/feel";
import { AnlarKatmani } from "../../lib/anlar";
import { Ambiance } from "../../lib/fx";
import { hap } from "../../lib/haptics";
import { useCanli } from "../../lib/use-canli";
import { playAdvance } from "../../lib/sound";

// Sekme simgesi (mockup): çerçevesiz siluet; seçili sekme parlak altın ve ışıltılı.
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return <View style={{ alignItems: "center", justifyContent: "center", shadowColor: C.goldBright, shadowOpacity: focused ? 0.85 : 0, shadowRadius: 9 }}>
    <GameIcon name={name} size={23} color={focused ? C.goldBright : "#E6D6B4"} />
  </View>;
}

// Menü zemini (mockup): koyu ahşap, üstte altın kenar; sekmeler arasında ince bölmeler (ortada pusula yuvası).
function TabBackground({ width }: { width: number }) {
  const tab = Math.max(44, (width - 84) / 4);
  const xs = [tab, tab * 2, tab * 2 + 84 + tab].map((x) => x - 0.5); // yalnız iç bölmeler: son çizgi ekran kenarında 1 px taşırıyordu
  return <View style={{ flex: 1 }}>
    <LinearGradient colors={["#2B1F12", "#1B140B", "#110C07"]} locations={[0, 0.5, 1]} style={{ flex: 1 }} />
    <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["#6B4F2A", "#E8C46A", "#6B4F2A"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5 }} />
    {xs.filter((_, i) => i !== 1).map((x) => <View key={x} pointerEvents="none" style={{ position: "absolute", left: x, top: 14, bottom: 18, width: 1, backgroundColor: "rgba(205,185,143,0.18)" }} />)}
  </View>;
}

// Görünür sekmeler; Karakter ile İlişkiler arasında pusula düğmesinin yuvası (ORTA) kalır.
const SEKMELER = [
  { name: "index", label: "tab.home", icon: "house" },
  { name: "karakter", label: "tab.character", icon: "hood" },
  { name: "iliskiler", label: "tab.relations", icon: "family" },
  { name: "menu", label: "tab.menu", icon: "book" },
] as const;
const ORTA = 84;
type SekmeProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

// Kendi sekme çubuğumuz. Kütüphanenin çubuğu, çerçeve ölçüsünü yatay sanıp etiketleri simgenin yanına dizebiliyor ve
// etiketi sığdırırken sıfıra küçültebiliyordu; telefonda menü sola kaydı, sağ sekmeler kayboldu, dokunuşlar boşa gitti.
// Burada genişlikler ve yerler ekrandan doğrudan hesaplanır; her cihazda aynı yerleşim.
function SekmeCubugu({ state, navigation, width, bottom, workDue, rtl, t }: SekmeProps & { width: number; bottom: number; workDue: boolean; rtl: boolean; t: (k: string) => string }) {
  const tab = Math.max(44, (width - ORTA) / 4);
  const current = state.routes[state.index]?.name;
  const small = width < 360;
  return <View style={{ height: 70 + bottom, backgroundColor: "#1B130A", shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: -4 }, elevation: 16 }}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><TabBackground width={width} /></View>
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", paddingTop: 7 }}>
      {SEKMELER.map((s, i) => {
        const gap = i === 1 ? ORTA : 0, bosluk = rtl ? { marginLeft: gap } : { marginRight: gap };
        const route = state.routes.find((r) => r.name === s.name);
        if (!route) return <View key={s.name} style={{ width: tab, ...bosluk }} />;
        const focused = current === s.name;
        const label = t(s.label);
        const onPress = () => {
          const ev = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !ev.defaultPrevented) navigation.dispatch({ type: "JUMP_TO", payload: { name: route.name, params: route.params }, target: state.key }); // sekme = yeni başlangıç (lib/geri-yolu.ts)
        };
        return <Pressable key={s.name} onPress={onPress} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: focused }}
          style={({ pressed }) => ({ width: tab, ...bosluk, height: 56, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
          <View>
            <TabIcon name={s.icon} focused={focused} />
            {s.name === "karakter" && workDue ? <View style={{ position: "absolute", top: -5, right: -13, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#B5331F" }}>
              <Text style={{ fontFamily: F.display, fontSize: 12, lineHeight: 14, color: "#FFF4E2" }}>!</Text>
            </View> : null}
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.9} style={{ marginTop: 3, maxWidth: tab - 2, fontFamily: F.serif, fontSize: 12, letterSpacing: small && label.length > 8 ? -0.2 : 0, lineHeight: 15, color: focused ? C.goldBright : "#E6D6B4", textAlign: "center" }}>{label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

// Pusula yıldızı: dört uzun, dört kısa uç; açık/koyu yüzlerle kabartma hissi.
function CompassStar({ size }: { size: number }) {
  const pt = (deg: number, r: number) => { const a = (deg - 90) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`; };
  const half = (deg: number, r: number, side: 1 | -1) => [pt(deg, r), pt(deg + side * 45, 8), "50,50"].join(" ");
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="30" fill="none" stroke="#5A3A10" strokeWidth="1.5" opacity={0.55} />
    {[45, 135, 225, 315].map((d) => <Polygon key={"s" + d} points={half(d, 30, 1)} fill="#6B4613" />)}
    {[45, 135, 225, 315].map((d) => <Polygon key={"t" + d} points={half(d, 30, -1)} fill="#9A6A22" />)}
    {[0, 90, 180, 270].map((d) => <Polygon key={"l" + d} points={half(d, 46, 1)} fill="#3B2507" />)}
    {[0, 90, 180, 270].map((d) => <Polygon key={"r" + d} points={half(d, 46, -1)} fill="#FFF0BE" />)}
    <Circle cx="50" cy="50" r="5" fill="#FFE9A8" stroke="#3B2507" strokeWidth="1.5" />
  </Svg>;
}

// Düğme önce basıldığını gösterir, ayın hesabı hemen sonraki karede yapılır. Çift dokunuş zararsız: bekleyen karar varken ay ilerlemez.
const sonrakiKarede = (is: () => void) => { requestAnimationFrame(is); };
// Nav ortasında yükseltilmiş yuvarlak "Ayı İlerle" düğmesi (Karakter ↔ İlişkiler arası).
function AdvanceFab({ bottom }: { bottom: number }) {
  const { state, doAdvance, apply } = useGame();
  const kapiUyari = useRef(-1), [, uyar] = useState(0);
  const router = useRouter();
  const { t } = useI18n(); useKararSurumu();
  const reduced = !useCanli();
  const narrow = useWindowDimensions().width < 360;
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = 1;
    if (reduced) return;
    pulse.value = withRepeat(withSequence(
      withTiming(1.06, { duration: 1050, easing: Easing.inOut(Easing.quad) }),
      withTiming(1, { duration: 1050, easing: Easing.inOut(Easing.quad) }),
    ), -1, false);
    return () => cancelAnimation(pulse);
  }, [reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  if (!state || state.player.dead) return null;
  const bekler = siradakiKarar(state), kapi = bekler?.tur === "ay" && !ayKilitli(state); // usta kapısı: ilk basış şıkları parlatır, ikincisi cevapsız geçer
  const waiting = !!bekler && !(kapi && kapiUyari.current === state.turn);
  const kararaDon = () => { hap("tap"); kapiUyari.current = state.turn; uyar((n) => n + 1); durt(); router.push("/oyun"); }; // sahne zaten açıksa şıklar parlar
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: bottom + 14, alignItems: "center" }}>
      <View style={{ width: 100, minHeight: 84, alignItems: "center", justifyContent: "flex-end" }}>
        {/* Hero'dan taşınan altın toz — düğmeden yükselir */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
          <Ambiance width={100} height={92} flakes={false} count={6} />
        </View>
        <Animated.View style={style}>
          <Pressable
            accessibilityRole="button" accessibilityLabel={t("a11y.advance")} accessibilityHint={t(waiting ? "flow.pendingHint" : "adv.ffHint")}
            onPress={() => { if (waiting) { kararaDon(); return; } hap("advance"); playAdvance(); sonrakiKarede(() => { doAdvance(1); router.push("/oyun"); }); }}
            onLongPress={() => { if (waiting) { kararaDon(); return; } hap("success"); playAdvance(); sonrakiKarede(() => { apply((s) => advanceWithMonthScene(s, 6, true)); router.push("/oyun"); }); }}
            delayLongPress={420}
            style={{
              width: 64, height: 64, borderRadius: 32, backgroundColor: "#0E0A06",
              alignItems: "center", justifyContent: "center", padding: 3,
              borderWidth: 1.5, borderColor: C.goldDim,
              shadowColor: C.gold, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 10,
            }}
          >
            <View style={{ width: 56, height: 56, borderRadius: 28, overflow: "hidden", borderWidth: 2, borderColor: "#F3D27A", alignItems: "center", justifyContent: "center" }}>
              <Svg width={56} height={56} style={{ position: "absolute" }}>
                <Defs>
                  <RadialGradient id="fabGold" cx="42%" cy="36%" r="70%">
                    <Stop offset="0" stopColor="#FCE7A6" />
                    <Stop offset="0.55" stopColor="#D9A944" />
                    <Stop offset="1" stopColor="#8E6220" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="56" height="56" fill="url(#fabGold)" />
              </Svg>
              <View><CompassStar size={46} /></View>
            </View>
          </Pressable>
        </Animated.View>
        {/* Çekirdek eylem ikon-only kalmasın: mikro etiket (a11y metniyle aynı anahtar) */}
        {/* Uzun dillerde (AVANZAR EL MES) etiket yandaki sekme simgelerine taşmasın: düğme sütununa sığdırılır */}
        <Text numberOfLines={1} style={{ width: narrow ? 92 : 104, textAlign: "center", fontFamily: F.display, fontSize: 12, lineHeight: 16, letterSpacing: narrow ? -0.3 : 0, color: C.goldBright, marginTop: 4 }}>{t(waiting ? "flow.pending" : "adv.kisa")}</Text>

      </View>
    </View>
  );
}

// Pusula yuvası: menünün ortasında, düğmeyle eş merkezli bronz çerçeveli çukur; etiket altında, halkaya değmeden durur.
function NavOrnament({ bottom }: { bottom: number }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: bottom - 50, height: 76, alignItems: "center" }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, overflow: "hidden", borderWidth: 2, borderColor: "#8A6A3A" }}>
        <LinearGradient colors={["#3A2916", "#21170C"]} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

// Tüm ekranların üstüne biner: tepede sıcak ışık huzmesi + kenarlarda vinyet.
// Siyah zemine derinlik katar; dokunuşları geçirir (pointerEvents none).
// Tek Sahne açıkken çekilir: sahnenin kendi ışığı ve perdesi vardır, yazısı ikinci kez kararmasın.
function GlobalBackdrop({ bottom, gizli }: { bottom: number; gizli: boolean }) {
  const o = useSharedValue(1);
  useEffect(() => { o.value = withTiming(gizli ? 0 : 1, { duration: 320 }); }, [gizli]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom }, st]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="bgGlow" cx="50%" cy="13%" rx="78%" ry="55%">
            <Stop offset="0" stopColor={C.emberSoft} stopOpacity={0.10} />
            <Stop offset="0.5" stopColor={C.gold} stopOpacity={0.03} />
            <Stop offset="1" stopColor={C.bg} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="bgVignette" cx="50%" cy="40%" rx="76%" ry="64%">
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.14} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgGlow)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgVignette)" />
      </Svg>
    </Animated.View>
  );
}

export default function OyunLayout() {
  const { t, rtl } = useI18n();
  const insets = useSafeAreaInsets();
  const { state } = useGame();
  const yol = usePathname(), sahnede = useSahnede();
  const tamEkran = useTamEkranMi() && /\/(savas|nesil|ocak)$/.test(yol); // süren dövüşte ve devir töreninde alt çubuk gizli; başka ekranda her koşulda görünür
  const toren = tamEkran && !yol.endsWith("/savas"); // mum sahnesinin karanlığına ışık örtüsü binmez
  const { width } = useWindowDimensions();
  // Bu ay emek henüz verilmediyse Karakter sekmesinde rozet (çalışma ana sayfadan Karakter ekranına taşındı)
  const workDue = !!state && !state.player.dead && state.player.age >= 13 && state.player.profession !== "işsiz" && canWork(state) && !!state.player.duzen?.kapali; // düzen açıkken ay geçişi çalışır, rozet gereksiz
  useEffect(() => { const ad = yol.replace(/^\/oyun\/?/, "").split("/")[0] || "index"; oturumEkran(ad); }, [yol]); // cihazda kalan oturum kaydı
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        backBehavior="fullHistory" UNSTABLE_router={geriYolu}
        tabBar={(p) => tamEkran ? null : <SekmeCubugu {...p} width={width} bottom={insets.bottom} workDue={workDue} rtl={rtl} t={t} />}
        screenOptions={{ headerShown: false, tabBarStyle: { height: tamEkran ? 0 : 70 + insets.bottom } }}>
        <Tabs.Screen name="index" options={{ title: t("tab.home") }} />
        <Tabs.Screen name="karakter" options={{ title: t("tab.character") }} />
        <Tabs.Screen name="iliskiler" options={{ title: t("tab.relations") }} />
        <Tabs.Screen name="menu" options={{ title: t("tab.menu") }} />
        <Tabs.Screen name="sehir" options={{ href: null }} />
        {/* Gizli (sekmede görünmez ama navigasyonla açılır) */}
        <Tabs.Screen name="pazar" options={{ href: null }} />
        <Tabs.Screen name="sss" options={{ href: null }} />
        <Tabs.Screen name="emek" options={{ href: null }} />
        <Tabs.Screen name="meslek" options={{ href: null }} />
        <Tabs.Screen name="suc" options={{ href: null }} />
        <Tabs.Screen name="mektep" options={{ href: null }} />
        <Tabs.Screen name="mulkler" options={{ href: null }} />
        <Tabs.Screen name="orgutler" options={{ href: null }} />
        <Tabs.Screen name="sosyal" options={{ href: null }} />
        <Tabs.Screen name="savas" options={{ href: null }} />
        <Tabs.Screen name="haberler" options={{ href: null }} />
        <Tabs.Screen name="hanedan" options={{ href: null }} />
        <Tabs.Screen name="diplomasi" options={{ href: null }} />
        <Tabs.Screen name="basarimlar" options={{ href: null }} />
        <Tabs.Screen name="beceriler" options={{ href: null }} />
        <Tabs.Screen name="hikayeler" options={{ href: null }} />
        <Tabs.Screen name="nesil" options={{ href: null }} />
        <Tabs.Screen name="atolye" options={{ href: null }} />
        <Tabs.Screen name="diyar/[name]" options={{ href: null }} />
        <Tabs.Screen name="harita" options={{ href: null }} />
        <Tabs.Screen name="gorevler" options={{ href: null }} />
        <Tabs.Screen name="tarih" options={{ href: null }} />
        <Tabs.Screen name="ayarlar" options={{ href: null }} />
        <Tabs.Screen name="roman" options={{ href: null }} />
        <Tabs.Screen name="kronik" options={{ href: null }} />
        <Tabs.Screen name="divan" options={{ href: null }} />
        <Tabs.Screen name="ocak" options={{ href: null }} />
        <Tabs.Screen name="npc/[id]" options={{ href: null }} />
        <Tabs.Screen name="copcatan" options={{ href: null }} />
        <Tabs.Screen name="mahalle" options={{ href: null }} />
      </Tabs>
      {!toren && <GlobalBackdrop bottom={tamEkran ? 0 : 70 + insets.bottom} gizli={sahnede && yol === "/oyun"} />}
      {(state && !state.player.dead && !tamEkran) && <NavOrnament bottom={80 + insets.bottom} />}
      {!tamEkran && <AdvanceFab bottom={insets.bottom} />}
      <StatDeltaOverlay />
      <MuhurYuvasi />
      <AnlarKatmani />
    </View>
  );
}
