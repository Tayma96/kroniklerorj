// Ana sayfa panelleri (tek oyunculu ana sayfa ve çevrimiçi Yaşam sekmesi ortak): sahne, kimlik, uyarı afişi,
// son gelişmeler, yaşam defteri satırı. Saf görünüm: tek oyunculu kayda (store) ya da motora bağlanmaz.
// Ölçüler claude-paket mockup'ından (476 px → 390 pt, ×0.82); home-mockup-ui bunları yeniden dışa aktarır.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { View, Text, Pressable, Image, StyleSheet, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { GameIcon } from "../../icons";
import { Portre, PressableScale } from "../../ui";
import { KenBurns } from "../../fx";
import { useI18n } from "../../i18n";
import { useSadeMod } from "../../use-sade-mod";
import { EASE } from "../../motion";
import { playTap, playEffect } from "../../sound";
import { C, F } from "../../theme";
import { adBicim } from "../../ad-bicim";
import { MK, Ornament } from "../../mk-sus";

export const CAM = "rgba(22,16,10,0.74)";   // yarı saydam panel zemini
const CAM_KOYU = "rgba(14,10,6,0.5)"; // panel içi kutu


// Mockup paneli: yarı saydam koyu zemin, üstten sıcak ışık, 1 pt pirinç çerçeve, içte ince altın hat.
export function MkPanel({ children, style, red = false }: { children: ReactNode; style?: object; red?: boolean }) {
  return <View style={[{ marginHorizontal: MK.side, borderRadius: 5, borderWidth: 1, borderColor: red ? "#A13A2B" : MK.frame, backgroundColor: red ? "#3E0F0B" : CAM, overflow: "hidden" }, style]}>
    {red
      ? <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} colors={["#7A1E15", "#5C1610", "#3E0F0B"]} style={StyleSheet.absoluteFill} />
      : <LinearGradient pointerEvents="none" colors={["rgba(255,214,150,0.08)", "rgba(255,214,150,0)"]} locations={[0, 0.55]} style={StyleSheet.absoluteFill} />}
    <View pointerEvents="none" style={{ position: "absolute", top: 2, left: 2, right: 2, bottom: 2, borderRadius: 3, borderWidth: 1, borderColor: red ? "rgba(255,190,160,0.14)" : "rgba(201,162,78,0.18)" }} />
    {children}
  </View>;
}

export function MkPanelHeader({ title, right, rtl }: { title: string; right?: ReactNode; rtl: boolean }) {
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 9, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, minHeight: 40 }}>
    <Ornament />
    <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.serif, fontSize: 17, lineHeight: 21, color: MK.gold, textAlign: rtl ? "right" : "left" }}>{title}</Text>
    {right}
  </View>;
}

function Chevron({ rtl, color = "#F4E8CF" }: { rtl: boolean; color?: string }) {
  return <Text accessible={false} style={{ fontFamily: F.serif, fontSize: 22, lineHeight: 24, color }}>{rtl ? "‹" : "›"}</Text>;
}

// Sahne: yaş × mevsim kahraman resmi (düğmeler isteğe bağlı: çevrimiçi Yaşam yalnız kitabı gösterir), yavaş Ken Burns ile canlı (sade modda durağan); başlık açık gökyüzünde koyu yazı.
export function HeroTarih({ children }: { children: string }) {
  return <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: "#F1E2C2", textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 6 }}>{children}</Text>;
}
export function MkHero({ source, topInset, seasonIcon, title, sub, rtl, onBook, onSettings, bookLabel = "", settingsLabel = "", bookIcon = "map", resim }: { /** tek oyunculu ana sayfa: ay geçişli hero (gok.tsx) */ resim?: ReactNode; source: ImageSourcePropType; topInset: number; seasonIcon: ReactNode; title: string; sub: ReactNode; rtl: boolean; onBook?: () => void; onSettings?: () => void; bookLabel?: string; settingsLabel?: string; bookIcon?: string }) {
  const ink = "#FBF1DC", halo = "rgba(0,0,0,0.9)"; // Kar ve parlak gökte de okunsun: üst bant koyu, yazı krem (Menü ve Şehir ile aynı)
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  // Resim kare ve ekrandan biraz geniş: Ken Burns kayarken kenar boşluğu açılmaz; üstten hizalı, başlık gökyüzüne oturur.
  const pay = 24, kare = width + pay * 2;
  const btn = (label: string, icon: string, onPress: () => void) => <PressableScale haptic="tap" accessibilityLabel={label} onPress={() => { playTap(); onPress(); }} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
    <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(18,12,6,0.72)", borderWidth: 1, borderColor: "rgba(201,162,78,0.6)" }}>
      <GameIcon name={icon} size={19} color={C.goldBright} />
    </View>
  </PressableScale>;
  return <View style={{ height: MK.heroH + topInset, overflow: "hidden" }}>
    {resim ?? <KenBurns source={source} style={{ position: "absolute", top: 0, left: -pay, width: kare, height: kare }} />}
    <LinearGradient pointerEvents="none" colors={["rgba(8,5,2,0.72)", "rgba(8,5,2,0.5)", "rgba(12,8,4,0.04)", "rgba(21,15,9,0.5)", "rgba(21,15,9,0.9)"]} locations={[0, 0.36, 0.6, 0.84, 1]} style={StyleSheet.absoluteFill} />
    <View style={{ position: "absolute", top: topInset + 12, left: 0, right: 0, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", paddingHorizontal: 8 }}>
      <View accessible={false} style={{ width: 44, alignItems: "center" }}>{typeof seasonIcon === "string" ? <GameIcon name={seasonIcon} size={22} color={ink} /> : seasonIcon}</View>
      <View style={{ width: 1.5, height: 36, backgroundColor: "rgba(201,162,78,0.6)", marginLeft: rtl ? 10 : 0, marginRight: rtl ? 0 : 10 }} />
      <View style={{ flex: 1, minWidth: 0, alignItems: rtl ? "flex-end" : "flex-start" }}>
        {/* Tarih satırı başlığın tam altında ortalı (mockup) */}
        <View style={{ alignItems: "center", maxWidth: "100%" }}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontSize: narrow ? 22 : 28, lineHeight: narrow ? 27 : 33, color: ink, textShadowColor: halo, textShadowRadius: 8 }}>{title}</Text>
          {typeof sub === "string" ? <HeroTarih>{sub}</HeroTarih> : sub}
        </View>
      </View>
      {onBook ? btn(bookLabel, bookIcon, onBook) : null}
      {onSettings ? btn(settingsLabel, "ayarlar", onSettings) : null}
    </View>
  </View>;
}

// Gösterge nabzı: sayı değişince bir kez büyür, arkasında altın bir ışık söner.
function Nabiz({ deger, rtl, children }: { deger: string; rtl: boolean; children: ReactNode }) {
  const sade = useSadeMod(), n = useSharedValue(0), once = useRef(deger);
  useEffect(() => {
    if (once.current === deger) return; once.current = deger; if (sade) return;
    n.value = withSequence(withTiming(1, { duration: 130, easing: EASE.decel }), withTiming(0, { duration: 420, easing: EASE.standard }));
  }, [deger, sade]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 1 + n.value * 0.22 }] })), isik = useAnimatedStyle(() => ({ opacity: n.value * 0.55 }));
  return <Animated.View style={[{ transformOrigin: rtl ? "right center" : "left center" }, st]}>
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: -6, right: -6, top: 0, bottom: -1, borderRadius: 6, backgroundColor: "rgba(243,210,122,0.35)" }, isik]} />{children}
  </Animated.View>;
}

// Kimlik: 84 pt portre sahneden taşar; sağında koyu çerçeveli panelde ad, meslek ve dört gösterge (dar ekranda 2×2).
// Panel zemini opak: sahnenin açık tonlarına bindiğinde yazılar telefonda okunmaz oluyordu. Yazılar sabit boyda (Android'de
// sığdırma küçültmesi göstergeleri okunmaz hale getiriyordu).
// `yer`: Tek Sahne'den uçan değerlerin iniş yerleri (portre ve göstergeler); değeri değişen gösterge bir kez parlayıp büyür.
export function MkIdentity({ age, gender, name, role, stats, rtl, onPortrait, portraitLabel, yer }: { age: number; gender: "erkek" | "kadın"; name: string; role: string; stats: { icon: string; label: string; value: string; tone?: string; yer?: RefObject<View | null> }[]; rtl: boolean; onPortrait: () => void; portraitLabel: string; yer?: RefObject<View | null> }) {
  const { lang } = useI18n();
  // 2×2 düzen: dar ekranda ya da etiket dört sütuna sığmayacak kadar uzunsa (RU "Здоровье" gibi) — etiketler üst üste binmesin.
  const narrow = useWindowDimensions().width < 360 || stats.some((s) => s.label.length > 7);
  const align = rtl ? "right" as const : "left" as const;
  return <View style={{ marginTop: -40, paddingHorizontal: 14, flexDirection: rtl ? "row-reverse" : "row", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
    <PressableScale haptic="tap" accessibilityLabel={portraitLabel} onPress={() => { playTap(); onPortrait(); }} style={{ width: 88, height: 88, borderRadius: 44, padding: 2, backgroundColor: "#0E0A06", borderWidth: 2, borderColor: MK.frameHi, shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 6, elevation: 6 }}>
      <View ref={yer} collapsable={false}><Portre age={age} gender={gender} size={80} ring={false} /></View>
    </PressableScale>
    <View style={{ flex: 1, minWidth: 0, marginTop: 30, paddingHorizontal: 11, paddingTop: 8, paddingBottom: 9, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,162,78,0.5)", backgroundColor: "#16100A", shadowColor: "#000", shadowOpacity: 0.55, shadowRadius: 8, elevation: 5 }}>
      <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 19, lineHeight: 23, color: "#F7EBD2", textAlign: align }}>{adBicim(name, lang)}</Text>
      <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.gold, textAlign: align }}>{role}</Text>
      <View style={{ height: 1, backgroundColor: "rgba(201,162,78,0.4)", marginTop: 6, marginBottom: 7 }} />
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: narrow ? "wrap" : "nowrap", rowGap: 7 }}>
        {stats.map((s, i) => { const sep = narrow ? i % 2 === 1 : i > 0; return <View key={s.label} ref={s.yer} collapsable={false} accessible accessibilityLabel={`${s.label}: ${s.value}`} style={{ flex: narrow ? undefined : 1, width: narrow ? "50%" : undefined, minWidth: 0, paddingHorizontal: 5, borderLeftWidth: !rtl && sep ? 1 : 0, borderRightWidth: rtl && sep ? 1 : 0, borderColor: "rgba(201,162,78,0.28)", alignItems: rtl ? "flex-end" : "flex-start" }}>
          <View style={{ alignSelf: "stretch", minWidth: 0, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 3 }}>
            <GameIcon name={s.icon} size={13} color={s.tone || C.goldBright} />
            <Text numberOfLines={narrow ? 2 : 1} style={{ flexShrink: 1, minWidth: 0, fontFamily: F.serif, fontSize: 12, lineHeight: 15, color: "#CDBB98", textAlign: align }}>{s.label}</Text>
          </View>
          <Nabiz deger={s.value} rtl={rtl}><Text numberOfLines={1} style={{ marginTop: 1, fontFamily: F.serif, fontSize: 16.5, lineHeight: 20, color: s.tone || "#FFF4DE" }}>{s.value}</Text></Nabiz>
        </View>; })}
      </View>
    </View>
  </View>;
}

// Kırmızı uyarı afişi (56 pt).
export function MkAlert({ icon, title, sub, rtl, onPress, red = true }: { icon: string; title: string; sub: string; rtl: boolean; onPress: () => void; red?: boolean }) {
  return <PressableScale haptic="tap" accessibilityLabel={`${title}. ${sub}`} onPress={() => { playTap(); onPress(); }} style={{ marginBottom: 10 }}>
    <MkPanel red={red}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, minHeight: 58, paddingHorizontal: 14, paddingVertical: 8 }}>
        <GameIcon name={icon} size={30} color={red ? "#F4E1CC" : MK.gold} />
        <View style={{ flex: 1, minWidth: 0, alignItems: rtl ? "flex-end" : "flex-start" }}>
          <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 20, color: "#FBEBD6" }}>{title}</Text>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: red ? "#E9CBB6" : MK.muted, textAlign: rtl ? "right" : "left" }}>{sub}</Text>
        </View>
        <Chevron rtl={rtl} color="#FBEBD6" />
      </View>
    </MkPanel>
  </PressableScale>;
}

// Afişin altındaki ikincil uyarılar: hiçbiri gizlenmez, her biri kendi panelini açar (44 pt).
export function MkAlertChips({ items, rtl }: { items: { key: string; icon: string; title: string; red: boolean; onPress: () => void }[]; rtl: boolean }) {
  if (!items.length) return null;
  return <View style={{ marginHorizontal: MK.side, marginTop: -3, marginBottom: 10, flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 6 }}>
    {items.map((it) => <PressableScale key={it.key} haptic="tap" accessibilityLabel={it.title} onPress={() => { playTap(); it.onPress(); }}
      style={{ flexGrow: 1, flexBasis: items.length > 1 ? "45%" : "100%", minHeight: 44, borderRadius: 5, borderWidth: 1, borderColor: it.red ? "#A13A2B" : MK.frame, backgroundColor: it.red ? "rgba(92,22,16,0.86)" : CAM, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, paddingHorizontal: 10 }}>
      <GameIcon name={it.icon} size={18} color={it.red ? "#F4E1CC" : MK.gold} />
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: "#FBEBD6", textAlign: rtl ? "right" : "left" }}>{it.title}</Text>
      <Chevron rtl={rtl} color="#FBEBD6" />
    </PressableScale>)}
  </View>;
}

// Son Gelişmeler: başlık + iç kutuda satırlar (ikon · cümle · zaman).
// `fill`: ekranda kalan boşluğu kaplar; satırlar ölçülür ve yalnız tam sığanlar gösterilir (iki satırlık olay kırpılmaz).
const SATIR_TAHMIN = 56; // ölçülmemiş satır için üst sınır (iki satır metin + boşluk)
export function MkRecent({ title, seeAll, empty, more = "", rows, rtl, onSeeAll, fill = false, scene }: { title: string; seeAll: string; empty: string; more?: string; rows: { key: string; icon: string; text: string; when: string; fresh: boolean; landmark: boolean }[]; rtl: boolean; onSeeAll: () => void; fill?: boolean; scene?: ImageSourcePropType }) {
  const [boxH, setBoxH] = useState(0);
  const [rowH, setRowH] = useState<Record<string, number>>({});
  let cap = 3, used = 0;
  if (fill && boxH) {
    cap = 0;
    for (const r of rows) { const h = rowH[r.key] ?? SATIR_TAHMIN; if (used + h > boxH) break; used += h; cap++; }
    cap = Math.max(1, cap);
  }
  const shown = rows.slice(0, cap);
  const olc = (key: string, h: number) => setRowH((m) => {
    if (m[key] === h) return m;
    const n: Record<string, number> = {};
    for (const r of rows) if (m[r.key] != null) n[r.key] = m[r.key];
    n[key] = h; return n;
  });
  return <MkPanel style={{ marginBottom: 8, flex: fill ? 1 : undefined, minHeight: fill ? 150 : undefined }}>
    <MkPanelHeader title={title} rtl={rtl} right={<Pressable accessibilityRole="button" accessibilityLabel={seeAll} onPress={() => { playTap(); onSeeAll(); }} hitSlop={6} style={({ pressed }) => ({ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 4, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ fontFamily: F.serif, fontSize: 13.5, color: "#E9DDC4" }}>{seeAll}  {rtl ? "‹" : "›"}</Text>
    </Pressable>} />
    {/* fill: satırlar kutunun içinde mutlak durur; kutu yüksekliği yalnız boş alandan gelir, satırlar onu büyütüp sayfayı taşırmaz. */}
    <View onLayout={fill ? (e) => setBoxH(e.nativeEvent.layout.height) : undefined} style={{ flex: fill ? 1 : undefined, marginHorizontal: 12, marginTop: 0, marginBottom: 12, borderRadius: 3, borderWidth: 1, borderColor: "rgba(140,107,55,0.55)", backgroundColor: CAM_KOYU, overflow: "hidden" }}>
      {/* Boş kalan alt kısım karanlık kutu değil, soluk bir yol sahnesi: hayatın sayfaları daha yazılacak. */}
      {fill && scene && boxH - used > 110 && <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: used, bottom: 0 }}>
        <Image accessible={false} source={scene} resizeMode="cover" style={{ width: "100%", height: "100%", opacity: 0.5 }} />
        <LinearGradient colors={["rgba(14,10,6,0.96)", "rgba(14,10,6,0.25)", "rgba(14,10,6,0.6)"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      </View>}
      <View style={fill ? { position: "absolute", top: 0, left: 0, right: 0 } : undefined}>
        {shown.length ? shown.map((r, i) => <View key={r.key} onLayout={fill ? (e) => olc(r.key, Math.ceil(e.nativeEvent.layout.height)) : undefined} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 10, minHeight: 42, paddingHorizontal: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderColor: "rgba(140,107,55,0.35)" }}>
          <View style={{ width: 22, alignItems: "center" }}><GameIcon name={r.icon} size={18} color={r.landmark ? C.goldBright : MK.gold} /></View>
          <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: r.landmark ? C.goldBright : MK.ink, textAlign: rtl ? "right" : "left" }}>{r.text}</Text>
          {r.fresh && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.goldBright }} />}
          <Text style={{ fontFamily: F.serif, fontSize: 12, color: MK.muted }}>{r.when}</Text>
        </View>) : <Text style={{ fontFamily: F.serif, fontSize: 14, color: MK.muted, padding: 10, textAlign: rtl ? "right" : "left" }}>{empty}</Text>}
      </View>
      {fill && shown.length > 0 && shown.length === rows.length && boxH - used > 44 && <Text style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 10, textAlign: "center", fontFamily: F.serifItalic, fontSize: 13.5, color: "#D9C69C", textShadowColor: "#000", textShadowRadius: 4 }}>{more}</Text>}
    </View>
  </MkPanel>;
}

// Yaşam Defteri satırı (52 pt): sayfa sesiyle açılır.
export function MkBookRow({ title, sub, rtl, onPress }: { title: string; sub: string; rtl: boolean; onPress: () => void }) {
  return <PressableScale haptic="tap" accessibilityLabel={`${title}. ${sub}`} onPress={() => { playEffect("sayfa"); onPress(); }}>
    <MkPanel>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 12, paddingVertical: 6 }}>
        <GameIcon name="book" size={28} color={MK.gold} />
        <View style={{ flex: 1, minWidth: 0, alignItems: rtl ? "flex-end" : "flex-start" }}>
          <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 20, color: "#F4E8CF" }}>{title}</Text>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: MK.muted, textAlign: rtl ? "right" : "left" }}>{sub}</Text>
        </View>
        <Chevron rtl={rtl} />
      </View>
    </MkPanel>
  </PressableScale>;
}
