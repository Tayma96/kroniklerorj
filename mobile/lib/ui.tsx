import { useWindowDimensions, View, Image, Modal, Text, Pressable, TextInput, ViewStyle, StyleProp, TextStyle, Share, ScrollView } from "react-native";
import { useEffect } from "react";
import Animated, { useSharedValue, useAnimatedStyle, useAnimatedProps, useDerivedValue, withTiming, withSpring, withRepeat, withSequence, cancelAnimation, FadeIn, FadeInUp, FadeInDown } from "react-native-reanimated";
import { portreImage } from "./assets";
import { npcPortreFrame } from "./npc-portre";
import { GameIcon } from "./icons";
import { useI18n } from "./i18n";
import { hap, Hap } from "./haptics";
import { DUR, EASE } from "./motion";
import { useCanli } from "./use-canli";
import { C, F, L } from "./theme";
import { LinearGradient } from "expo-linear-gradient";
import { usePathname } from "expo-router";
import { screenArt, screenDesign } from "./screen-design";
import { OrnatePanel } from "./ornament-ui";
import { YasayanSahne } from "./yasayan-sahne";
import { SAHNE_GORSEL, type SahneTema } from "./sahne-tema";
import { buyuk } from "./ad-bicim";

// Değişince yumuşakça sayan (count-up/down) sayı — UI thread'de, re-render yok.
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);
export function AnimatedNumber({ value, style }: { value: number; style?: StyleProp<TextStyle> }) {
  const sv = useSharedValue(value);
  useEffect(() => { sv.value = withTiming(value, { duration: 450, easing: EASE.decel }); }, [value]);
  const rounded = useDerivedValue(() => String(Math.round(sv.value)));
  const props = useAnimatedProps(() => ({ text: rounded.value, defaultValue: String(Math.round(value)) } as any));
  return (
    <AnimatedTextInput
      editable={false}
      underlineColorAndroid="transparent"
      animatedProps={props}
      style={[{ padding: 0, margin: 0 }, style]}
    />
  );
}

// Lokalize geri-butonu etiketi (tüm ekranlarda ortak).
// Geri: koyu zeminli çerçeveli hap — açık gökyüzü/fresk üstünde de okunur (çıplak altın yazı kayboluyordu).
export function BackLabel() {
  const { t, rtl } = useI18n();
  return <View style={{ alignSelf: rtl ? "flex-end" : "flex-start", minHeight: 34, justifyContent: "center", paddingHorizontal: 13, borderRadius: 17, backgroundColor: "rgba(14,10,6,0.84)", borderWidth: 1, borderColor: "rgba(201,162,78,0.6)" }}>
    <Text style={{ color: C.goldBright, fontFamily: F.display, fontSize: 13, lineHeight: 18 }}>{t("common.back")}</Text>
  </View>;
}

// Basınca hafifçe küçülen, yaylanarak dönen buton — ortak "his" bileşeni.
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function PressableScale({ children, onPress, style, disabled, haptic, accessibilityLabel, accessibilityHint }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; haptic?: Hap;
  accessibilityLabel?: string; accessibilityHint?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint}
      accessibilityState={disabled ? { disabled: true } : undefined}
      hitSlop={8}
      disabled={disabled}
      onPressIn={() => { s.value = withTiming(0.96, { duration: DUR.fast, easing: EASE.standard }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 220 }); }}
      onPress={() => { if (disabled) return; if (haptic) hap(haptic); onPress?.(); }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

type GameButtonVariant = "primary" | "secondary" | "choice" | "danger";
const GAME_BUTTON_SKIN: Record<GameButtonVariant, { frame: string; inset: string; fill: [string, string, string]; icon: string }> = {
  primary: { frame: "#FFE8A9", inset: "#A56F2D", fill: ["#F4D889", "#DDAE4D", "#B77C2F"], icon: C.inkOnGold },
  secondary: { frame: C.goldDim, inset: C.border, fill: [C.cardHi, C.card, C.surface], icon: C.goldBright },
  choice: { frame: C.borderHi, inset: C.goldDim, fill: [C.cardHi, C.card, C.surface], icon: C.goldBright },
  danger: { frame: "#F1A37C", inset: "#76251E", fill: ["#B94C3E", "#8B332C", "#63211D"], icon: C.parchment },
};

// Ortak oyunsu düğme: metal çerçeve, ışık alan üst kenar ve dokunsal basış.
export function GameButton({ children, onPress, style, disabled, haptic, accessibilityLabel, accessibilityHint, variant = "primary", icon, rtl = false }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; haptic?: Hap;
  accessibilityLabel?: string; accessibilityHint?: string; variant?: GameButtonVariant; icon?: string; rtl?: boolean;
}) {
  const skin = GAME_BUTTON_SKIN[variant];
  return (
    <PressableScale accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} onPress={onPress} disabled={disabled} haptic={haptic}
      style={[{ minHeight: L.touch, borderRadius: 9, borderWidth: 1.5, borderColor: skin.frame, backgroundColor: skin.inset, padding: 2, opacity: disabled ? 0.56 : 1 }, style]}>
      <View style={{ flexGrow: 1, minHeight: L.touch - 6, borderRadius: 6, borderWidth: 1, borderColor: skin.inset, overflow: "hidden" }}>
        <LinearGradient colors={skin.fill} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flexGrow: 1, minHeight: L.touch - 8, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 8 }}>
          <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.28)", "rgba(255,255,255,0.02)"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14 }} />
          <View pointerEvents="none" style={{ position: "absolute", top: 1, left: 5, right: 5, height: 1, backgroundColor: "rgba(255,248,220,0.62)" }} />
          {icon ? <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "center", gap: 9 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: variant === "primary" ? "rgba(255,241,192,0.8)" : skin.inset, backgroundColor: variant === "primary" ? "rgba(94,53,18,0.2)" : C.surface, alignItems: "center", justifyContent: "center" }}>
              <GameIcon name={icon} size={16} color={skin.icon} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
          </View> : children}
        </LinearGradient>
      </View>
    </PressableScale>
  );
}

export function Portre({ age, gender, size = 44, ring = true, seed }: { age: number; gender: "erkek" | "kadın"; size?: number; ring?: boolean; seed?: string | number }) {
  const breathe = useCanli() && size >= 56;
  const sc = useSharedValue(1);
  useEffect(() => {
    sc.value = 1;
    if (!breathe) return;
    sc.value = withRepeat(withSequence(
      withTiming(1.04, { duration: 2200, easing: EASE.standard }),
      withTiming(1, { duration: 2200, easing: EASE.standard }),
    ), -1, false);
    return () => cancelAnimation(sc);
  }, [breathe]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: breathe ? sc.value : 1 }] }));
  const frame = npcPortreFrame(age, gender, seed);
  const borderWidth = ring ? 2 : 1;
  const contentSize = Math.max(1, size - borderWidth * 2);
  const atlas = frame != null && frame.columns > 1;
  return (
    <View accessible={false} style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", borderWidth, borderColor: ring ? C.gold : C.borderHi, backgroundColor: C.cardHi }}>
      {/* Önce tek hücre kesilir; nefes hareketi komşu yüzü kadraja sokamaz. */}
      <Animated.View style={[{ width: contentSize, height: contentSize, overflow: "hidden" }, st]}>
        <Image accessible={false} source={frame?.source ?? portreImage(age, gender)}
          style={atlas ? { position: "absolute", width: contentSize * frame.columns, height: contentSize * frame.rows, left: -contentSize * frame.column, top: -contentSize * frame.row } : { width: "100%", height: "100%" }}
          resizeMode={atlas ? "stretch" : "cover"} />
      </Animated.View>
    </View>
  );
}

// Kötü ve ağır haber (plan aşama 0, Task 1): kutlama efekti yok; kötü olanda kan kırmızısı, ağır olanda köz rengi vurgu.
export const KOTU_TUR = new Set(["ölüm", "pabuc", "suç", "suç_yakalandı", "taht_basarisiz", "iflas"]);
export const AGIR_TUR = new Set([...KOTU_TUR, "nemesis", "kan_davası", "kan_defteri", "entrika", "ocak_savasi", "meydan", "saglik", "alacakli"]);

// Sinematik mersiye / vefat ekranı — bir hayatın duygusal kapanışı.
export function EulogyModal({ visible, name, epithet, bornYear, diedYear, age, professionLine, lines, close, hasHeir, onChronicle, onContinue, onReel, ozet }: {
  visible: boolean; name: string; epithet: string; bornYear: number; diedYear: number; age: number;
  professionLine: string; lines: string[]; close: string; hasHeir: boolean; onChronicle: () => void; onContinue: () => void; onReel?: () => void;
  ozet?: { baslik: string; anlar: string[]; insanlar: string[] }; // hayatın özeti: en büyük anlar (kendi cümleleriyle) + ardında kalan insanlar
}) {
  const { t, lang, rtl } = useI18n();
  const body = [professionLine, ...lines].filter(Boolean);
  // Paylaşılabilir final kartı (RN yerleşik Share — ekstra paket yok).
  const shareCard = () => {
    const card = `⚜ ${name} ⚜\n${epithet ? `"${epithet}"\n` : ""}${bornYear} – ${diedYear} · ${age} ${t("eul.years")}\n\n${body.join(" ")}\n${close}\n\n— Kronikler`;
    Share.share({ message: card }).catch(() => {});
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: "rgba(4,3,2,0.975)" }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 40 }}>
        <Animated.View entering={FadeIn.duration(700)} style={{ alignItems: "center", width: "100%", maxWidth: 400 }}>
          <Animated.View entering={FadeInDown.duration(600).delay(150)}><GameIcon name="tombstone" size={32} color={C.parchmentMuted} /></Animated.View>
          <Animated.Text entering={FadeInDown.duration(600).delay(300)} style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 3, color: C.goldDim, marginTop: 12 }}>{t("eul.eyebrow")}</Animated.Text>
          {!!epithet && <Animated.Text entering={FadeInDown.duration(600).delay(450)} style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.gold, marginTop: 10 }}>“{epithet}”</Animated.Text>}
          <Animated.Text entering={FadeInDown.duration(700).delay(600)} style={{ fontFamily: F.display, fontSize: 26, letterSpacing: 1, color: C.parchment, textAlign: "center", marginTop: 4 }}>{name}</Animated.Text>
          <Animated.Text entering={FadeInDown.duration(600).delay(800)} style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1.5, color: C.parchmentMuted, marginTop: 8 }}>{bornYear} – {diedYear} · {age} {t("eul.years")}</Animated.Text>

          <Animated.Text entering={FadeIn.duration(800).delay(1000)} style={{ color: C.gold, marginVertical: 16 }}>❧ ⚜ ❧</Animated.Text>

          <Animated.Text entering={FadeIn.duration(900).delay(1150)} style={{ fontFamily: F.serif, fontSize: 14.5, color: C.parchmentDim, textAlign: "center", lineHeight: 23 }}>{body.join(" ")}</Animated.Text>
          {ozet && (ozet.anlar.length > 0 || ozet.insanlar.length > 0) && (
            <Animated.View entering={FadeIn.duration(900).delay(1300)} style={{ alignSelf: "stretch", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border }}>
              {ozet.anlar.length > 0 && <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1.5, color: C.goldDim, textAlign: "center", marginBottom: 6 }}>{buyuk(ozet.baslik, lang)}</Text>}
              {ozet.anlar.map((x, i) => (
                <Text key={i} style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchment, textAlign: "center", lineHeight: 19, marginBottom: 8 }}>❧ {x}</Text>
              ))}
              {ozet.insanlar.map((x, i) => (
                <Text key={"i" + i} style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: "center", lineHeight: 20, marginTop: i ? 2 : 4 }}>{x}</Text>
              ))}
            </Animated.View>
          )}
          <Animated.Text entering={FadeIn.duration(900).delay(1500)} style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.gold, textAlign: "center", lineHeight: 23, marginTop: 14 }}>{close}</Animated.Text>

          <Animated.View entering={FadeIn.duration(700).delay(1800)} style={{ marginTop: 18 }}>
            <Pressable accessibilityRole="button" onPress={shareCard} style={{ minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,168,76,0.45)", alignItems: "center" }}>
              <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.gold }}>↗ {t("eul.share")}</Text>
            </Pressable>
          </Animated.View>
          {onReel && (
            <Animated.View entering={FadeIn.duration(700).delay(1850)} style={{ marginTop: 10 }}>
              <Pressable accessibilityRole="button" onPress={onReel} style={{ minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 18, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,168,76,0.45)", alignItems: "center" }}>
                <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.gold }}>❧ {t("eul.reel")}</Text>
              </Pressable>
            </Animated.View>
          )}
          <Animated.View entering={FadeInUp.duration(700).delay(1900)} style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 10, marginTop: 14, alignSelf: "stretch" }}>
            <Pressable accessibilityRole="button" onPress={onChronicle} style={{ flex: 1, paddingVertical: 13, borderRadius: 9, borderWidth: 1, borderColor: C.borderHi, alignItems: "center" }}>
              <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.parchment, textAlign: "center" }}>{t("eul.chronicle")}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onContinue} style={{ flex: 1.3, paddingVertical: 13, borderRadius: 9, borderWidth: 1.5, borderColor: "rgba(201,168,76,0.6)", backgroundColor: C.gold, alignItems: "center" }}>
              <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.inkOnGold, textAlign: "center" }}>{hasHeir ? t("eul.continue") : t("eul.newLife")}</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ── Ortak tasarım bileşenleri (Vercel hizası) ──
// Altın çizgi + elmas ayraç.
export function GoldDivider({ mt = 16, mb = 12 }: { mt?: number; mb?: number }) {
  const { rtl } = useI18n();
  return (
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", marginTop: mt, marginBottom: mb }}>
      <View style={{ flex: 1, height: 1, backgroundColor: C.goldDim, opacity: 0.6 }} />
      <View style={{ width: 6, height: 6, backgroundColor: C.gold, transform: [{ rotate: "45deg" }], marginHorizontal: 8 }} />
      <View style={{ flex: 1, height: 1, backgroundColor: C.goldDim, opacity: 0.6 }} />
    </View>
  );
}

// Bölüm başlığı — altın, harf aralıklı, opsiyonel ikon + sağ çizgi.
export function SectionHead({ title, icon, center }: { title: string; icon?: string; center?: boolean }) {
  const { rtl } = useI18n();
  if (center) return <Text style={{ fontFamily: F.display, fontSize: 15, color: C.gold, textAlign: "center", marginBottom: 12 }}>{title}</Text>;
  return (
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, marginBottom: 9 }}>
      {icon ? <GameIcon name={icon} size={14} color={C.gold} /> : null}
      <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 15, color: C.gold }}>{title}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
    </View>
  );
}

// Ekran başlığı (ortalı): başlık + opsiyonel alt başlık + elmas ayraç.
export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View>
      <Text style={{ fontFamily: F.display, fontSize: 21, color: C.parchment, letterSpacing: 1.5, textAlign: "center" }}>{title}</Text>
      {subtitle ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchmentMuted, textAlign: "center", marginTop: 2 }}>{subtitle}</Text> : null}
      <GoldDivider mt={12} mb={8} />
    </View>
  );
}

// İlerleme çubuğu — değer değişince akıcı dolar (UI thread).
export function ProgressBar({ value, max, color, h = 5 }: { value: number; max: number; color: string; h?: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const w = useSharedValue(pct);
  useEffect(() => { w.value = withTiming(pct, { duration: 600, easing: EASE.decel }); }, [pct]);
  const style = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={{ height: h, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: h, overflow: "hidden" }}>
      <Animated.View style={[{ height: h, backgroundColor: color, borderRadius: h }, style]} />
    </View>
  );
}

// ── Vercel Kit bileşenleri (PageHeader / Panel / Pill) ──
export function PageHeader({ kicker, icon, title, sub }: { kicker?: string; icon?: string; title: string; sub?: string }) {
  const { rtl } = useI18n(), ta = rtl ? "right" as const : "left" as const;
  const path = usePathname(), design = screenDesign(path);
  return (
    <Animated.View entering={FadeInDown.duration(320).easing(EASE.decel)} style={{ marginBottom: 14, paddingTop: design.family === "system" ? 8 : 64, paddingHorizontal: 2 }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(18,12,6,0.75)", borderWidth: 1.5, borderColor: C.gold }}><GameIcon name={design.icon} size={18} color={C.goldBright} /></View>
        {!!kicker && kicker !== title && <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 15, color: "#F1E2C2", textShadowColor: "#000", textShadowRadius: 6 }}>{kicker}</Text>}
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 30, lineHeight: 38, color: "#F7EBD2", textAlign: ta, marginTop: 6, textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 10, textShadowOffset: { width: 0, height: 2 } }}>{title}</Text>
      {!!sub && <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 23, color: "#EBDDBF", textAlign: ta, marginTop: 2, textShadowColor: "#000", textShadowRadius: 6 }}>{sub}</Text>}
    </Animated.View>
  );
}
export function Pill({ text, tone = C.gold }: { text: string; tone?: string }) {
  return (
    <View style={{ paddingVertical: 2, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: tone + "66", backgroundColor: tone + "1A" }}>
      <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 0.5, color: tone }}>{text}</Text>
    </View>
  );
}
export function Panel({ title, icon, tone = C.gold, right, children, noPad, delay = 0 }: { title?: string; icon?: string; tone?: string; right?: React.ReactNode; children: React.ReactNode; noPad?: boolean; delay?: number }) {
  return <OrnatePanel title={title} icon={icon} tone={tone} right={right} inset={!noPad}>{children}</OrnatePanel>;
}

// Ekran sahnesi: sayfanın resmi üstte yatay bant olarak durur; oranı korunduğu için konu kırpılmaz ve büyütülüp
// bulanıklaşmaz. Alt kenarı düz zemine erir: kartların arkasında resim kalmaz. Resmi olmayan sayfa (ayar, yardım) sade zemindir.
export const FRESK_ORAN = 0.68; // bant yüksekliği / genişlik (16:9 resimde yanlardan en çok ~%17 kırpılır)
/** `sahne` sayfanın resmini duruma göre değiştirir (zindan gibi); `gerilim` 0–1, ateşi huzursuzlaştırıp kısar. */
export function ScreenFresk({ children, style, sahne, gerilim }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; sahne?: SahneTema; gerilim?: number }) {
  const path = usePathname(), art = sahne ? SAHNE_GORSEL[sahne] : screenArt(path);
  const { width, height } = useWindowDimensions();
  const bant = Math.round(Math.min(width * FRESK_ORAN, height * 0.42));
  return (
    <View style={[{ flex: 1, backgroundColor: C.bg }, style]}>
      {art ? <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: bant }}>
        <YasayanSahne key={sahne ?? "sayfa"} source={art} width={width} height={bant} gerilim={gerilim} />
        <LinearGradient colors={["rgba(12,9,5,0.55)", "rgba(12,9,5,0.22)", "rgba(12,9,5,0.40)", "rgba(12,9,5,0.78)", C.bg]} locations={[0, 0.25, 0.5, 0.78, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      </View> : null}
      {children}
    </View>
  );
}
