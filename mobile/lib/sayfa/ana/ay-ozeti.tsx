// Ayın hesabı: biten ayda kese, sağlık, şöhret, itibar ve niteliklerin ne kadar değiştiği; yanında
// yeni gelişme sayısı (nedenleri Son Gelişmeler'de işaretli) ve sıradaki ayın notu (ayNotu). Yalnız arayüz.
import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { DesignPressable as Pressable } from "../../design-pressable";
import { useSadeMod } from "../../use-sade-mod";
import { hap } from "../../haptics";
import type { Duyuru } from "./duyuru";
import { useSahnede } from "./karar-sirasi";
import { UlakMektubu } from "./ulak";
import { GameIcon } from "../../icons";
import { effStat, type GameState } from "../../game";
import { MK, MkPanel } from "../../home-mockup-ui";
import { applyParams } from "../../i18n";
import { F } from "../../theme";
import { sayi as binlik } from "../../para";

export type AyKalem = "money" | "health" | "fame" | "rep" | "str" | "int";
export type AyFarki = Partial<Record<AyKalem, number>>;

const SIRA: AyKalem[] = ["money", "health", "fame", "rep", "str", "int"];
const ICON: Record<AyKalem, string> = { money: "akce", health: "saglik", fame: "crown", rep: "karakter", str: "fist", int: "graduate-cap" };
const LABEL: Record<AyKalem, string> = { money: "char.money", health: "char.health", fame: "soc.fame.l", rep: "soc.reputation.l", str: "st.strength", int: "st.intelligence" };
const BOS: AyFarki = {};
const ARTI = "#8FD07A", EKSI = "#E8796A";

function olc(s: GameState): Record<AyKalem, number> {
  const p = s.player;
  return { money: Math.round(p.money), health: Math.round(p.health), fame: Math.round(p.fame || 0), rep: Math.round(p.reputation || 0), str: Math.round(effStat(p, "strength")), int: Math.round(effStat(p, "intelligence")) };
}

// Ayın başındaki değerleri tutar; ay ilerleyince farkı verir. Yeni nesil ya da geri sarılan kayıt sıfırlar.
export function useAyFarki(state: GameState | null): AyFarki {
  const ref = useRef<{ turn: number; gen: number; v: Record<AyKalem, number>; fark: AyFarki } | null>(null);
  // Çizim sırasında hesaplanır: ay geçişi ikinci bir çizim turu açmaz.
  if (state) {
    const gen = state.player.generation, cur = ref.current;
    if (!cur || cur.gen !== gen || state.turn < cur.turn) ref.current = { turn: state.turn, gen, v: olc(state), fark: {} };
    else if (state.turn > cur.turn) { const v = olc(state), fark: AyFarki = {}; for (const k of SIRA) { const x = v[k] - cur.v[k]; if (x) fark[k] = x; } ref.current = { turn: state.turn, gen, v, fark }; }
  }
  return ref.current?.fark ?? BOS;
}

export function sayi(n: number, lang: string) {
  if (Math.abs(n) < 10000) return binlik(n, lang);
  return new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(n).replace(/[\s ]/g, "");
}

// Duyuru satırı: tek satır; dokununca devamı yerinde açılır. İlk göründüğünde üzerinden bir kez ışık geçer.
const isiyan = new Set<string>();
function DuyuruSatiri({ d, sira, ac, parlasin, rtl, lang }: { d: Duyuru; sira: number; ac?: boolean; parlasin: boolean; rtl: boolean; lang: string }) {
  const [acik, setAcik] = useState(false), [en, setEn] = useState(0), sade = useSadeMod(), x = useSharedValue(0);
  const row = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  useEffect(() => {
    if (!parlasin || isiyan.has(d.key)) return;
    isiyan.add(d.key); if (isiyan.size > 200) isiyan.clear();
    if (sira === 0) hap(d.iyi ? "success" : "tap");
    if (!sade) x.value = withDelay(320 + sira * 170, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }));
  }, [parlasin, d.key]);
  useEffect(() => { if (ac) setAcik(true); }, [ac]); // Kül Anısı bu satıra çözüldü: devamı açık gelir
  const isik = useAnimatedStyle(() => ({ opacity: Math.sin(x.value * Math.PI), transform: [{ translateX: ((rtl ? 1 - x.value : x.value) * 1.4 - 0.45) * en }] }));
  const renk = d.iyi ? MK.gold : EKSI, dokunulur = !!d.alt || d.metin.length > 34;
  const etki = d.etki?.length ? <View style={{ flexDirection: row, flexWrap: "wrap", columnGap: 10, rowGap: 2 }}>{d.etki.map((e, i) => <View key={i} style={{ flexDirection: row, alignItems: "center", gap: 4 }}>
    <GameIcon name={e.icon} size={13} color={MK.gold} />
    <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: e.v > 0 ? ARTI : EKSI }}>{e.v > 0 ? "+" : "−"}{sayi(Math.abs(e.v), lang)}</Text>
    {acik ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: MK.muted }}>{e.ad}</Text> : null}
  </View>)}</View> : null;
  const a11y = [d.metin, ...(d.etki || []).map((e) => `${e.ad} ${e.v > 0 ? "+" : "−"}${Math.abs(e.v)}`), acik ? d.alt : ""].filter(Boolean).join(". ");
  return <Pressable accessibilityRole={dokunulur ? "button" : "text"} accessibilityLabel={a11y} accessibilityState={dokunulur ? { expanded: acik } : undefined} disabled={!dokunulur} onLayout={(e) => setEn(e.nativeEvent.layout.width)}
    onPress={() => { hap("tap"); setAcik(!acik); }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 6, overflow: "hidden" }}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, isik]}><LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(255,226,150,0)", "rgba(255,226,150,0.30)", "rgba(255,226,150,0)"]} style={{ width: "45%", height: "100%" }} /></Animated.View>
    <View style={{ flexDirection: row, alignItems: acik ? "flex-start" : "center", gap: 8 }}>
      <GameIcon name={d.icon} size={16} color={renk} />
      <Text numberOfLines={acik ? undefined : 1} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: MK.ink, textAlign: ta }}>{d.metin}</Text>
      {!acik ? etki : null}
    </View>
    {acik ? <Animated.View style={{ paddingTop: 4, paddingLeft: rtl ? 0 : 24, paddingRight: rtl ? 24 : 0, gap: 5 }}>
      {etki}
      {d.alt ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: MK.muted, textAlign: ta }}>{d.alt}</Text> : null}
    </Animated.View> : null}
  </Pressable>;
}

function Mektup({ d, parlasin, rtl, lang, t }: { d: Duyuru; parlasin: boolean; rtl: boolean; lang: string; t: (k: string) => string }) {
  const row = rtl ? "row-reverse" as const : "row" as const, renk = "#5B3A1C";
  const deger = (e: { v: number }) => (e.v > 0 ? "+" : "−") + sayi(Math.abs(e.v), lang);
  const alt = d.alt || d.etki?.length ? <View style={{ gap: 4 }}>
    {d.etki?.length ? <View style={{ flexDirection: row, flexWrap: "wrap", columnGap: 12, rowGap: 2 }}>{d.etki.map((e, i) => <View key={i} style={{ flexDirection: row, alignItems: "center", gap: 4 }}>
      <GameIcon name={e.icon} size={14} color={renk} />
      <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: e.v > 0 ? "#2F5A1E" : "#8A1F14" }}>{deger(e)}</Text>
    </View>)}</View> : null}
    {d.alt ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: renk, textAlign: rtl ? "right" : "left" }}>{d.alt}</Text> : null}
  </View> : undefined;
  return <UlakMektubu kimlik={d.key} metin={d.metin} etki={alt} a11y={[d.metin, ...(d.etki || []).map((e) => `${e.ad} ${deger(e)}`), d.alt].filter(Boolean).join(". ")} parlasin={parlasin} rtl={rtl} t={t} />;
}
/** Sahne açıkken arkadaki sayfa ekran okuyucuya kapalıdır. `karar` geldiyse sayfa eski hâliyle söner, yeni ayın sayıları sahnenin ardında yazılır:
 *  açılışta bir an görünüp kaybolan satır olmaz, dokunuş anında çizilecek iş de azalır. */
export function SayfaGovdesi({ stil, karar, children }: { stil: object; karar: boolean; children: ReactNode }) {
  const acik = useSahnede(), [ortulu, setOrtulu] = useState(false), son = useRef(children);
  useEffect(() => {
    if (!karar) { setOrtulu(false); return; }
    const z = setTimeout(() => startTransition(() => setOrtulu(true)), 700); return () => clearTimeout(z);
  }, [karar]);
  if (!karar || ortulu) son.current = children;
  return <Animated.View style={[{ flexGrow: 1, marginTop: -40, paddingTop: 40 }, stil]} accessibilityElementsHidden={acik} importantForAccessibility={acik ? "no-hide-descendants" : "auto"}>{son.current}</Animated.View>;
}
export function AyOzeti({ bekle, fark, not, duyurular, acilan, rtl, lang, t }: { /** sırada karar var: ışıltı ve mektup sahneden sonrasını bekler */ bekle: boolean; fark: AyFarki; not?: string; duyurular: Duyuru[]; /** kendiliğinden açık gelecek satırın anahtarı (Kül Anısı) */ acilan?: string; rtl: boolean; lang: string; t: (k: string) => string }) {
  const kalem = SIRA.filter((k) => fark[k]), sahnede = useSahnede(), parlasin = !sahnede && !bekle;
  if (!kalem.length && !not && !duyurular.length) return null;
  const row = rtl ? "row-reverse" as const : "row" as const;
  return <MkPanel style={{ marginBottom: 10 }}>
    {kalem.length > 0 && <View style={{ flexDirection: row, alignItems: "center", gap: 8, minHeight: 38, paddingHorizontal: 12, paddingTop: 4 }}>
      <GameIcon name="hourglass" size={16} color={MK.gold} />
      <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, minWidth: 70, fontFamily: F.serif, fontSize: 15, lineHeight: 19, color: MK.gold, textAlign: rtl ? "right" : "left" }}>{t("ana.ay.baslik")}</Text>
      <View style={{ flexShrink: 1, flexDirection: row, flexWrap: "wrap", justifyContent: "flex-end", columnGap: 11, rowGap: 2 }}>
        {kalem.map((k) => {
          const v = fark[k]!, up = v > 0;
          return <View key={k} accessible accessibilityLabel={`${t(LABEL[k])} ${up ? "+" : "-"}${Math.abs(v)}`} style={{ flexDirection: row, alignItems: "center", gap: 4 }}>
            <GameIcon name={ICON[k]} size={14} color={MK.gold} />
            <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: up ? ARTI : EKSI }}>{(up ? "+" : "−") + sayi(Math.abs(v), lang)}</Text>
          </View>;
        })}
      </View>
    </View>}
    {duyurular.length > 0 && <View style={{ paddingTop: kalem.length ? 3 : 2 }}>{duyurular.map((d, i) => d.ulak ? <Mektup key={d.key} d={d} parlasin={parlasin} rtl={rtl} lang={lang} t={t} /> : <DuyuruSatiri key={d.key} ac={d.key === acilan} d={d} sira={i} parlasin={parlasin} rtl={rtl} lang={lang} />)}</View>}
    {!!not && <View style={{ flexDirection: row, alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: duyurular.length ? 2 : kalem.length ? 7 : 10, paddingBottom: 10 }}>
      <GameIcon name={kalem.length ? "scroll" : "hourglass"} size={15} color={MK.gold} />
      <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: MK.ink, textAlign: rtl ? "right" : "left" }}>{not}</Text>
    </View>}
    {!not && <View style={{ height: duyurular.length ? 3 : 10 }} />}
  </MkPanel>;
}
