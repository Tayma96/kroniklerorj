// Tek Sahne: ana sayfanın üst görseli, o ayın olayının sahnesine dönüşür. Pencere, karartma, çerçeveli kutu ve kapat düğmesi yoktur;
// metin ve şıklar sahnenin içinde belirir, seçim yerinde sonuca döner, değişen değerler kendi göstergesine uçar, sayfa geri gelir.
// Hareketin tamamı saydamlık ve ötelemeyle yapılır (yerleşim oynamaz). Akış: ac → (seç) → sonuç → gec → kapat ya da sıradaki sahne.
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AccessibilityInfo, BackHandler, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { cancelAnimation, Easing, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { GameIcon } from "../../icons";
import { Portre } from "../../ui";
import { YasayanSahne } from "../../yasayan-sahne";
import { canliSahne, eylemi, type CanliSahne, type Eylem } from "../../canli/yasayan/sozluk";
import { eylemSuresi, useSonucSaati, YasayanKarar, yasayanVar } from "../../canli/yasayan/yasayan";
import { SAHNE_GORSEL, type SahneTema } from "../../sahne-tema";
import { sahneSes } from "../../ses-plan";
import { pushSoundscape, playEffect, playTap } from "../../sound";
import { useKararSesi } from "../../ses-insan-kanca";
import { useSadeMod } from "../../use-sade-mod";
import { hap } from "../../haptics";
import { applyParams, yuzdeL } from "../../i18n";
import type { Lang } from "../../locale-data";
import { MK } from "../../mk-sus";
import { C, F } from "../../theme";
import { EASE } from "../../motion";
import { ZEMIN } from "./zemin";
import { durtuDinle } from "./karar-sirasi";
import type { SahneEtki, SahneKisi, SahneModel, SahneSik, SahneSonuc } from "./sahne-model";

const Z = (a: number) => `rgba(21,16,10,${a})`; // ZEMIN'in saydam hâli
const BEYAZ = "#F6EBD5", GOVDE = "#EADDC4", GOLGE = { textShadowColor: "rgba(0,0,0,0.75)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } } as const;
/** Sahne ile sayfanın yer değiştirme eğrisi: iki yönde de kenar çizgisi göstermeden erir. */
const erime = (v: number) => { "worklet"; const x = Math.min(1, Math.max(0, (v - 0.04) / 0.84)); return x * x * (3 - 2 * x); };
const ACIL = 560, KAPAN = 460, SOLUS = 170;
type OlcuRef = RefObject<View | null>;
/** Uçan değerin iniş yeri: kimlik panelindeki gösterge; kendi göstergesi olmayan değerler portreye gider. */
export type Hedefler = { portre: OlcuRef; health: OlcuRef; money: OlcuRef };
type Ucan = { key: string; icon: string; renk: string; x0: number; y0: number; x1: number; y1: number; bekle: number };
type Icerik = { model: SahneModel; canli: CanliSahne | null; sonuc: null | { s: SahneSonuc; i: number; y0: number | null; eylem: Eylem | null } };
type Gor = { id: string; tema: SahneTema; canli: CanliSahne | null };

export function useEkranOkuyucu(): boolean {
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    if (Platform.OS === "web") return; // web her zaman "açık" der
    let on = true; AccessibilityInfo.isScreenReaderEnabled().then((v) => { if (on) setAcik(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setAcik);
    return () => { on = false; sub?.remove?.(); };
  }, []);
  return acik;
}
export const odakla = (ref: RefObject<any>) => { if (Platform.OS !== "web" && ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, "focus"); };
const olc = (ref: { current: View | null } | undefined) => new Promise<{ x: number; y: number; w: number; h: number } | null>((coz) => {
  if (!ref?.current) return coz(null);
  const son = setTimeout(() => coz(null), 120);
  ref.current.measureInWindow((x, y, w, h) => { clearTimeout(son); coz(Number.isFinite(x) && w > 0 ? { x, y, w, h } : null); });
});

// ── Görüntü: üst görselin yerinden büyüyen pencere + altında aynı sahnenin bulanık zemini ──
function Goruntu({ tema, canli, eylem, hizli, v, hava, gece, p, w, h, heroH, sahneH, sade, ilk }: { tema: SahneTema; canli: CanliSahne | null; eylem: Eylem | null; hizli: boolean; v: SharedValue<number>; hava: number; gece?: SharedValue<number>; p: SharedValue<number>; w: number; h: number; heroH: number; sahneH: number; sade: boolean; ilk: boolean }) {
  const solma = useSharedValue(sade ? 1 : 0), kamera = useSharedValue(sade ? 1 : 0), basladi = useRef(false);
  const basla = useCallback(() => {
    if (basladi.current || sade) return; basladi.current = true;
    solma.value = withTiming(1, { duration: ilk ? 260 : 620, easing: EASE.standard });
    kamera.value = canli ? 1 : withTiming(1, { duration: 9000, easing: Easing.out(Easing.cubic) });
  }, [sade, ilk]);
  useEffect(() => { const z = setTimeout(basla, canli ? 1500 : 400); return () => { clearTimeout(z); cancelAnimation(solma); cancelAnimation(kamera); }; }, []); // resim olayı gelmezse yine açılır
  const fark = sahneH - heroH;
  const kat = useAnimatedStyle(() => ({ opacity: solma.value }));
  const zemin = useAnimatedStyle(() => ({ opacity: erime(p.value) }));
  const dis = useAnimatedStyle(() => ({ opacity: erime(p.value), transform: [{ translateY: -fark * (1 - p.value) }] }));
  const ic = useAnimatedStyle(() => ({ transform: [{ translateY: fark * (1 - p.value) }] }));
  const kam = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - kamera.value) * 10 }, { scale: 1.1 - 0.1 * kamera.value }] }));
  const ortu = useAnimatedStyle(() => ({ opacity: (gece?.value ?? 0) * 0.78 })); // ay geçişi: sahne gecenin içinden ağarır
  const kaynak = SAHNE_GORSEL[tema];
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, kat]}>
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ZEMIN, overflow: "hidden" }, zemin]}>
      <Image accessible={false} source={kaynak} blurRadius={12} resizeMode="cover" style={{ position: "absolute", left: 0, top: sahneH * 0.7, width: w, height: h - sahneH * 0.7, opacity: 0.5 }} />
      <LinearGradient colors={[Z(1), Z(1), Z(0.78)]} locations={[0, Math.min(0.96, sahneH / h), 1]} style={StyleSheet.absoluteFill} />
    </Animated.View>
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: w, height: sahneH, overflow: "hidden" }, dis]}>
      <Animated.View style={ic}><Animated.View style={kam}>{canli ? <View style={{ width: w, height: sahneH, backgroundColor: "#0B0806" }}><YasayanKarar s={canli} w={w} h={sahneH} hava={hava} eylem={eylem} hizli={hizli} v={v} onHazir={basla} /></View> : <YasayanSahne source={kaynak} width={w} height={sahneH} onHazir={basla} />}</Animated.View></Animated.View>
      {gece ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#070B1A" }, ortu]} /> : null}
      <LinearGradient colors={[Z(0), Z(0.5), Z(1), Z(1)]} locations={[0, 0.55, 0.96, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: Math.min(sahneH, canli ? 128 : 210) }} />
    </Animated.View>
  </Animated.View>;
}

// Sırayla belirme: tek saat (0→1), her öğe kendi payını okur.
const SIRA_MS = 720;
export function Belir({ g, i, children, style }: { g: SharedValue<number>; i: number; children: ReactNode; style?: object }) {
  const st = useAnimatedStyle(() => { const x = Math.min(1, Math.max(0, (g.value * SIRA_MS - i * 75) / 300)), e = 1 - (1 - x) * (1 - x) * (1 - x); return { opacity: e, transform: [{ translateY: (1 - e) * 14 }] }; });
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

function Isaret({ sik, boy = 26, renk = MK.gold }: { sik: SahneSik; boy?: number; renk?: string }) {
  if (sik.ogut?.length) return <View style={{ width: boy, height: boy, borderRadius: boy / 2, overflow: "hidden", alignItems: "center", justifyContent: "center" }}><Portre age={sik.ogut[0].yas} gender={sik.ogut[0].cins} seed={sik.ogut[0].seed} size={boy} ring={false} /></View>;
  if (sik.ikon) return <View style={{ width: boy, alignItems: "center" }}><GameIcon name={sik.ikon} size={20} color={renk} /></View>;
  return <View style={{ width: boy, alignItems: "center" }}><View style={{ width: 7, height: 7, transform: [{ rotate: "45deg" }], backgroundColor: sik.sonuk ? "transparent" : renk, borderWidth: 1, borderColor: renk }} /></View>;
}
/** Şıkkın neyi kıpırdattığı tek satırda: simge, adı ve çizilmiş yön oku (büyük etki kalın ok). Sayısı olan etkide ad yazılmaz. */
function EtkiSozu({ e, row }: { e: SahneEtki; row: "row" | "row-reverse" }) {
  const arti = /^[↑+]/.test(e.yazi), sayi = /\d/.test(e.yazi), buyuk = e.yazi.length > 1, renk = arti ? "#8FD07A" : "#F0906C";
  return <View style={{ flexDirection: row, alignItems: "center", gap: 4 }}>
    <GameIcon name={e.icon} size={14} color={e.renk === C.blood ? "#E8796A" : e.renk === C.ink ? "#B48BE0" : e.renk} />
    {sayi ? null : <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 17, color: "#CDBB98" }}>{e.ad}</Text>}
    {sayi ? <Text style={{ fontFamily: F.display, fontSize: 12.5, lineHeight: 17, color: renk }}>{e.yazi}</Text>
      : <Svg width={buyuk ? 12 : 9} height={buyuk ? 12 : 9} viewBox="0 0 12 12"><Path d={arti ? "M6 .8 11.2 6.6H8V11.2H4V6.6H.8Z" : "M6 11.2.8 5.4H4V.8H8V5.4h3.2Z"} fill={renk} /></Svg>}
  </View>;
}
const sansRengi = (n: number) => (n >= 70 ? "#8FD07A" : n >= 45 ? C.goldBright : "#F0906C");

function SikSatiri({ sik, i, g, kacis, secili, gizli, rtl, lang, t, onSec, dugmeRef, parla }: { sik: SahneSik; i: number; g: SharedValue<number>; kacis: SharedValue<number>; secili: boolean; gizli: SharedValue<number>; rtl: boolean; lang: Lang; t: (k: string) => string; onSec: () => void; dugmeRef: (v: View | null) => void; parla: SharedValue<number> }) {
  const [acik, setAcik] = useState(false), bas = useSharedValue(0);
  const row = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const sans = sik.sans ?? (sik.zar ? Math.round(sik.zar.oran * 100) : undefined), etki = sik.etki ?? [];
  const st = useAnimatedStyle(() => ({ opacity: secili ? 1 - gizli.value : 1 - kacis.value, transform: [{ translateX: secili ? 0 : (rtl ? 1 : -1) * 18 * kacis.value }] }));
  const isik = useAnimatedStyle(() => ({ opacity: Math.max(bas.value, parla.value * (1 - Math.min(1, Math.abs(parla.value - 0.5 - i * 0.04) * 2))) }));
  const a11y = [sik.etiket, ...(sik.ogut || []).filter((o) => o.alt).map((o) => `${o.ad}, ${o.alt}`), sik.sag, sik.alt, sik.uyari, sik.vaat, ...etki.map((e) => `${e.ad} ${e.yazi}`), sans != null ? applyParams(t("ahi.odds"), [sans]) : ""].filter(Boolean).join(". ");
  const altYazi = sik.alt ?? (sik.ogut?.length ? sik.ogut.map((o) => `${o.ad} · ${o.alt}`).join(", ") : undefined);
  return <Belir g={g} i={i + 3}>
    <Animated.View style={st}>
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(226,182,90,0)", "rgba(226,182,90,0.34)", "rgba(226,182,90,0)"]} style={{ height: 1 }} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, isik]}><LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(226,182,90,0)", "rgba(226,182,90,0.20)", "rgba(226,182,90,0)"]} style={{ flex: 1 }} /></Animated.View>
      <View style={{ flexDirection: row, alignItems: "center" }}>
        <Pressable ref={dugmeRef} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled: !!sik.kapali }} disabled={sik.kapali} onPress={onSec}
          onPressIn={() => { bas.value = withTiming(1, { duration: 90 }); }} onPressOut={() => { bas.value = withTiming(0, { duration: 260 }); }}
          style={{ flex: 1, minWidth: 0, minHeight: 56, paddingVertical: 8, flexDirection: row, alignItems: "center", gap: 10, opacity: sik.kapali ? 0.45 : 1 }}>
          <Isaret sik={sik} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontFamily: F.serif, fontSize: 17.5, lineHeight: 22, color: sik.sonuk ? MK.muted : BEYAZ, textAlign: ta }}>{sik.etiket}</Text>
            {etki.length ? <View style={{ flexDirection: row, alignItems: "center", gap: 14, marginTop: 1 }}>{etki.slice(0, 3).map((e) => <EtkiSozu key={e.k} e={e} row={row} />)}</View> : null}
            {altYazi ? <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 17, color: MK.muted, textAlign: ta }}>{altYazi}</Text> : null}
            {sik.uyari ? <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 17, color: "#F0A080", textAlign: ta }}>{sik.uyari}</Text> : null}
            {sik.vaat ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13.5, lineHeight: 17, color: "#CDBB98", textAlign: ta }}>{sik.vaat}</Text> : null}
          </View>
          {sik.sag ? <Text numberOfLines={2} style={{ maxWidth: "32%", fontFamily: F.serif, fontSize: 13, lineHeight: 16, color: MK.gold, textAlign: rtl ? "left" : "right" }}>{sik.sag}</Text> : null}
          {sans != null && !sik.zar ? <Text style={{ minWidth: 38, fontFamily: F.display, fontSize: 14, color: sansRengi(sans), textAlign: rtl ? "left" : "right" }}>{yuzdeL(sans, lang)}</Text> : null}
        </Pressable>
        {sik.zar && sans != null ? <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("ahi.odds"), [sans])} accessibilityHint={t("zar.dokumIpucu")} accessibilityState={{ expanded: acik }} onPress={() => { hap("tap"); setAcik(!acik); }}
          style={{ minWidth: 50, minHeight: 48, alignItems: rtl ? "flex-start" : "flex-end", justifyContent: "center" }}>
          <Text style={{ fontFamily: F.display, fontSize: 14, color: sansRengi(sans), textDecorationLine: "underline", textDecorationStyle: "dotted", textDecorationColor: "rgba(226,182,90,0.6)" }}>{yuzdeL(sans, lang)}</Text>
        </Pressable> : null}
      </View>
      {acik && sik.zar ? <Text style={{ paddingBottom: 9, paddingLeft: rtl ? 0 : 36, paddingRight: rtl ? 36 : 0, fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: "#CDBB98", textAlign: ta }}>{sik.zar.kalemler.map((x) => `${t(x.etiket)} ${x.deger > 0 ? "+" : "−"}${Math.abs(Math.round(x.deger * 10) / 10)}`).join("  ·  ")}</Text> : null}
    </Animated.View>
  </Belir>;
}

/** Kişi sahnede yaşıyorsa (`sahnede`) küçük resmi yinelenmez; yalnız adı yazılır. */
function KisiBasligi({ k, rtl, sahnede }: { k: SahneKisi; rtl: boolean; sahnede: boolean }) {
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, marginBottom: sahnede ? 5 : 10 }}>
    {sahnede ? null : <Portre age={k.yas} gender={k.cins} seed={k.seed} size={58} />}
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.serif, fontSize: 21, lineHeight: 26, color: MK.gold, textAlign: rtl ? "right" : "left", ...GOLGE }}>{k.ad}</Text>
      {k.alt ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 18, color: "#CDBB98", textAlign: rtl ? "right" : "left", ...GOLGE }}>{k.alt}</Text> : null}
    </View>
  </View>;
}

const NOT_RENK = { ember: "#F0A080", sage: "#A6D696", dim: "#CDBB98" } as const;

function SoruIcerik({ m, canli, rtl, lang, t, sade, ust, secilen, kacis, gizli, parla, onSec, satirlar, bekle }: { bekle: boolean; canli: CanliSahne | null; m: SahneModel; rtl: boolean; lang: Lang; t: (k: string) => string; sade: boolean; ust: number; secilen: number | null; kacis: SharedValue<number>; gizli: SharedValue<number>; parla: SharedValue<number>; onSec: (i: number) => void; satirlar: { current: (View | null)[] } }) {
  const g = useSharedValue(sade && !bekle ? 1 : 0), metinRef = useRef<Text>(null), ta = rtl ? "right" as const : "left" as const;
  useEffect(() => {
    if (bekle) return; // giriş anı oynuyor
    if (!sade) g.value = withDelay(canli ? 620 : 230, withTiming(1, { duration: SIRA_MS, easing: Easing.linear }));
    const z = setTimeout(() => odakla(metinRef), sade ? 60 : 420);
    return () => clearTimeout(z);
  }, [bekle]);
  const ustYazi = useAnimatedStyle(() => ({ opacity: 1 - kacis.value }));
  return <ScrollView style={StyleSheet.absoluteFill} bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", paddingTop: ust + 64 }}
    accessibilityElementsHidden={secilen != null} importantForAccessibility={secilen != null ? "no-hide-descendants" : "auto"}>
    <View style={{ width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 20, paddingBottom: 46 }}>
      <Perde g={g} />
      <Animated.View style={ustYazi}>
        {m.kisi ? <Belir g={g} i={0}><KisiBasligi k={m.kisi} rtl={rtl} sahnede={canli?.yer === "kapi"} /></Belir> : m.baslik ? <Belir g={g} i={0}><Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, color: MK.gold, textAlign: ta, marginBottom: 5, ...GOLGE }}>{m.baslik}</Text></Belir> : null}
        <Belir g={g} i={1}><Text ref={metinRef} style={{ fontFamily: F.serif, fontSize: 17.5, lineHeight: 24, color: GOVDE, textAlign: ta, ...GOLGE }}>{m.metin}</Text></Belir>
        {m.notlar?.length ? <Belir g={g} i={2}>{m.notlar.map((n, i) => <Text key={i} style={{ marginTop: 5, fontFamily: F.serifItalic, fontSize: 14.5, lineHeight: 19, color: NOT_RENK[n.renk ?? "dim"], textAlign: ta, ...GOLGE }}>{n.metin}</Text>)}</Belir> : null}
      </Animated.View>
      <View style={{ height: 14 }} />
      {m.siklar.map((s, i) => <SikSatiri key={i} sik={s} i={i} g={g} kacis={kacis} gizli={gizli} parla={parla} secili={secilen === i} rtl={rtl} lang={lang} t={t} onSec={() => onSec(i)} dugmeRef={(v) => { satirlar.current[i] = v; }} />)}
    </View>
  </ScrollView>;
}
// Yazının altındaki yumuşak perde: içerik ne kadar uzarsa uzasın resmin üstünde okunur; kutu gibi görünmez.
function Perde({ g }: { g?: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: g ? Math.min(1, g.value * SIRA_MS / 240) : 1 })); // yazıyla birlikte belirir, sayfayı tek karede karartmaz
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: -40, right: -40, top: -90, bottom: 0 }, st]}>
    <LinearGradient colors={[Z(0), Z(0.62)]} style={{ height: 110 }} /><LinearGradient colors={[Z(0.62), Z(0.9)]} style={{ height: 90 }} /><View style={{ flex: 1, backgroundColor: Z(0.9) }} />
  </Animated.View>;
}

// Tartı: şanslı yolda ibre, görünen yüzde kadar aydınlık yolun üstünde salınır ve motorun verdiği yerde durur. Oyuncudan beceri istemez.
export const TARTI_MS = 1250;
function Tarti({ sans, iyi, rtl }: { sans: number; iyi: boolean; rtl: boolean }) {
  const [en, setEn] = useState(0), x = useSharedValue(0), son = useSharedValue(0);
  const pay = sans / 100, durak = iyi ? pay * (0.3 + 0.45 * ((sans * 7) % 10) / 10) : pay + (1 - pay) * (0.35 + 0.4 * ((sans * 3) % 10) / 10);
  useEffect(() => {
    const e = Easing.inOut(Easing.sin);
    x.value = withSequence(withTiming(1, { duration: 330, easing: e }), withTiming(0.12, { duration: 300, easing: e }), withTiming(durak, { duration: 520, easing: Easing.out(Easing.back(1.4)) }));
    son.value = withDelay(1100, withSequence(withTiming(1, { duration: 120 }), withTiming(0.35, { duration: 500 })));
  }, []);
  const ibre = useAnimatedStyle(() => ({ transform: [{ translateX: (rtl ? 1 - x.value : x.value) * en - 6 }, { rotate: "45deg" }, { scale: 1 + son.value * 0.45 }] }));
  const isik = useAnimatedStyle(() => ({ opacity: son.value }));
  const renk = iyi ? "#8FD07A" : "#F0906C";
  return <View accessible={false} importantForAccessibility="no-hide-descendants" onLayout={(e) => setEn(e.nativeEvent.layout.width)} style={{ height: 26, justifyContent: "center", marginTop: 6 }}>
    <View style={{ height: 4, borderRadius: 2, overflow: "hidden", flexDirection: rtl ? "row-reverse" : "row", backgroundColor: "rgba(240,144,108,0.28)" }}><View style={{ width: `${sans}%`, backgroundColor: "rgba(143,208,122,0.75)" }} /></View>
    <Animated.View style={[{ position: "absolute", left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: renk }, isik]} />
    {en ? <Animated.View style={[{ position: "absolute", left: 0, width: 12, height: 12, backgroundColor: C.goldBright, borderWidth: 1.5, borderColor: "#3B2507" }, ibre]} /> : null}
  </View>;
}

// ── Sonuç: seçilen cümle kendi satırından kalkıp yerine oturur, altına ne olduğu yazılır, değişen değerler dizilir ──
function SonucIcerik({ sik, s, soz, temas, hizli, y0, rtl, t, sade, gizli, cipler, onDevam }: { sik: SahneSik; s: SahneSonuc; /** yaşayan sahnede yazı gösteriden sonra gelir (ms) */ soz: number; temas: number; hizli: boolean; y0: number | null; rtl: boolean; t: (k: string) => string; sade: boolean; gizli: SharedValue<number>; cipler: { current: Record<string, View | null> }; onDevam: () => void }) {
  const g = useSharedValue(sade ? 1 : 0), kay = useSharedValue(0), gor = useSharedValue(sade || y0 == null ? 1 : 0), renk = useSharedValue(sade ? 1 : 0);
  const tartili = s.sans != null && s.iyi != null && !sade;
  const cumle = useRef<View>(null), sonucRef = useRef<Text>(null), basladi = useRef(false);
  const row = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const basla = (y1: number | null) => {
    if (basladi.current) return; basladi.current = true;
    if (!sade && y0 != null && y1 != null) { kay.value = y0 - y1; kay.value = withTiming(0, { duration: 440, easing: EASE.standard }); }
    gizli.value = 1; gor.value = 1; renk.value = withTiming(1, { duration: sade ? 0 : 440 });
    if (!sade) g.value = withDelay(tartili ? 380 + TARTI_MS : 260 + soz, withTiming(1, { duration: SIRA_MS, easing: Easing.linear }));
  };
  useLayoutEffect(() => {
    if (sade || y0 == null) { basla(null); } else { cumle.current?.measureInWindow((_x, y) => basla(Number.isFinite(y) ? y : null)); }
    const bekle = tartili ? 380 + TARTI_MS - 120 : 0;
    const yedek = setTimeout(() => basla(null), 140), odak = setTimeout(() => odakla(sonucRef), 500 + soz + bekle);
    const deg = temas ? setTimeout(() => hap("tap"), temas) : undefined;
    const vurus = s.iyi != null ? setTimeout(() => { hap(s.iyi ? "success" : "error"); playEffect(s.iyi ? "cip_kazanc" : "cip_kayip"); }, bekle) : undefined;
    return () => { clearTimeout(yedek); clearTimeout(odak); clearTimeout(vurus); clearTimeout(deg); };
  }, []);
  useEffect(() => { if (hizli && !sade) g.value = withTiming(1, { duration: 380, easing: Easing.linear }); }, [hizli]);
  const st = useAnimatedStyle(() => ({ opacity: gor.value, transform: [{ translateY: kay.value }] }));
  const yazi = useAnimatedStyle(() => ({ color: interpolateColor(renk.value, [0, 1], [BEYAZ, C.goldBright]) }));
  return <Pressable accessible={false} onPress={onDevam} style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]}>
    <View style={{ width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 20, paddingBottom: 92 }}>
      <Belir g={g} i={0} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}><Perde /></Belir>
      <Animated.View ref={cumle as never} collapsable={false} style={[{ flexDirection: row, alignItems: "center", gap: 10, minHeight: 38 }, st]}>
        <Isaret sik={sik} renk={C.goldBright} />
        <Animated.Text style={[{ flex: 1, fontFamily: F.serif, fontSize: 17.5, lineHeight: 22, textAlign: ta, ...GOLGE }, yazi]}>{s.secilen}</Animated.Text>
      </Animated.View>
      {tartili ? <Tarti sans={s.sans!} iyi={!!s.iyi} rtl={rtl} /> : null}
      {s.metin ? <Belir g={g} i={0}><Text ref={sonucRef} accessibilityLiveRegion="polite" style={{ marginTop: 6, fontFamily: F.serif, fontSize: 18.5, lineHeight: 26, color: BEYAZ, textAlign: ta, ...GOLGE }}>{s.metin}</Text></Belir> : null}
      {s.kok ? <Belir g={g} i={1}><Text style={{ marginTop: 6, fontFamily: F.serifItalic, fontSize: 14.5, lineHeight: 19, color: "#CDBB98", textAlign: ta }}>{s.kok}</Text></Belir> : null}
      {s.etki.length ? <View style={{ flexDirection: row, flexWrap: "wrap", columnGap: 18, rowGap: 6, marginTop: 12 }}>
        {s.etki.map((e, i) => <Belir key={e.k} g={g} i={i + 2}><View ref={(v) => { cipler.current[e.k] = v; }} collapsable={false} accessible accessibilityLabel={`${e.ad} ${e.v > 0 ? "+" : "−"}${Math.abs(e.v)}`} style={{ flexDirection: row, alignItems: "center", gap: 6 }}>
          <GameIcon name={e.icon} size={18} color={e.renk === C.blood ? "#E8796A" : e.renk === C.ink ? "#B48BE0" : e.renk} />
          <Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 20, color: e.v > 0 ? "#9BDB86" : "#F0906C" }}>{e.v > 0 ? "+" : "−"}{Math.abs(e.v)}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: "#CDBB98" }}>{e.ad}</Text>
        </View></Belir>)}
      </View> : null}
      {s.iz ? <Belir g={g} i={Math.min(5, s.etki.length + 2)}><View style={{ flexDirection: row, alignItems: "center", gap: 6, marginTop: 11 }}>
        <GameIcon name="hourglass" size={13} color={MK.gold} /><Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 18, color: MK.gold }}>{t("iz.hatirla")}</Text>
      </View></Belir> : null}
    </View>
  </Pressable>;
}

// Göstergesine uçan değer: hafif bir kavisle gider, inerken küçülüp söner.
function UcanDeger({ u, onIndi }: { u: Ucan; onIndi: () => void }) {
  const x = useSharedValue(0);
  useEffect(() => { x.value = withDelay(u.bekle, withTiming(1, { duration: 560, easing: Easing.inOut(Easing.cubic) })); const z = setTimeout(onIndi, u.bekle + 540); return () => clearTimeout(z); }, []);
  const st = useAnimatedStyle(() => { const v = x.value, kavis = Math.sin(v * Math.PI) * 34; return { opacity: v < 0.82 ? 1 : (1 - v) / 0.18, transform: [{ translateX: u.x0 + (u.x1 - u.x0) * v + (u.x1 < u.x0 ? kavis : -kavis) }, { translateY: u.y0 + (u.y1 - u.y0) * v }, { scale: 1 + Math.sin(v * Math.PI) * 0.35 - v * 0.25 }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: -10, top: -10 }, st]}><GameIcon name={u.icon} size={20} color={u.renk} /></Animated.View>;
}

/** `tutulan`: sonuç göstergeye varana kadar panelde eski sayı durur (değer gözün önünde değişsin). */
export type Tutulan = { health: number; money: number } | null;
export function TekSahne({ model, gece, ay, p, yukseklik, heroH, ust, tarih, rtl, lang, t, hedefler, degerler, setTutulan, onAcik }: {
  /** ay geçişinin sahne örtüsü (0–1) */ gece?: SharedValue<number>; model: SahneModel | null; ay: number; p: SharedValue<number>; yukseklik: number; heroH: number; ust: number; tarih: string; rtl: boolean; lang: Lang; t: (k: string) => string;
  hedefler: Hedefler; degerler: { health: number; money: number }; setTutulan: (v: Tutulan) => void; onAcik: (acik: boolean) => void;
}) {
  const { width: w } = useWindowDimensions(), sade = useSadeMod(), odak = useIsFocused(), okuyucu = useEkranOkuyucu();
  const [goruntu, setGoruntu] = useState<Gor[]>([]);
  const [icerik, setIcerik] = useState<Icerik | null>(null);
  const [an, setAn] = useState<{ id: string; i: number | null } | null>(null); // yuvadaki an: i null ise giriş, sayı ise o şıkkın onayı
  const [ucanlar, setUcanlar] = useState<Ucan[]>([]);
  const [hizli, setHizli] = useState(false), sonucSaati = useSonucSaati();
  const cikis = useSharedValue(1), kacis = useSharedValue(0), gizli = useSharedValue(0), parla = useSharedValue(0);
  const kok = useRef<View>(null), satirlar = useRef<(View | null)[]>([]), cipler = useRef<Record<string, View | null>>({});
  const saat = useRef<Record<string, ReturnType<typeof setTimeout>>>({}), kilit = useRef(false), acilis = useRef(0);
  const simdi = useRef<Icerik | null>(null), son = useRef(model); son.current = model;
  const kur = (ad: string, f: () => void, ms: number) => { clearTimeout(saat.current[ad]); saat.current[ad] = setTimeout(f, sade ? Math.min(ms, 16) : ms); };
  const iptal = (...ad: string[]) => ad.forEach((a) => clearTimeout(saat.current[a]));
  useEffect(() => () => Object.values(saat.current).forEach(clearTimeout), []);

  const anRef = useRef(an), anKur = (x: typeof an) => { anRef.current = x; setAn(x); };
  const goster = (m: SahneModel) => {
    anKur(m.girisAni && !sade && !okuyucu ? { id: m.id, i: null } : null);
    if (anRef.current) kur("an", () => anBitti(m.id, null), 4000);
    const canli = !sade && !okuyucu && yasayanVar() ? canliSahne(m) : null, v: Icerik = { model: m, canli, sonuc: null }; setHizli(false); hizliRef.current = false; simdi.current = v; kilit.current = false; acilis.current = Date.now(); satirlar.current = []; cipler.current = {};
    kacis.value = 0; gizli.value = 0; cikis.value = 1;
    // Sahne kare aralarında kurulur: ilk karelerde gök dönmeyi sürdürür, dokunuş takılmaz.
    startTransition(() => { setIcerik(v); setGoruntu((g) => (!canli && !g[g.length - 1]?.canli && g[g.length - 1]?.tema === m.gorsel || g[g.length - 1]?.id === m.id ? g : [...g.slice(-1), { id: m.id, tema: m.gorsel, canli }])); });
    kur("buda", () => setGoruntu((g) => g.slice(-1)), 1100);
  };
  const ac = (m: SahneModel) => {
    iptal("kapat", "oku", "gec"); const kapaliydi = p.value < 0.02; if (kapaliydi) setGoruntu([]);
    goster(m); onAcik(true);
    p.value = sade ? 1 : withTiming(1, { duration: ACIL, easing: Easing.bezier(0.33, 0, 0.35, 1) });
  };
  const gecis = (m: SahneModel) => { iptal("oku", "gec"); simdi.current = { model: m, canli: null, sonuc: null }; cikis.value = withTiming(0, { duration: sade ? 0 : SOLUS }); kur("gecis", () => goster(son.current ?? m), SOLUS + 20); };
  const kapat = async () => {
    iptal("oku", "gecis", "gec", "an"); anKur(null); const eski = simdi.current; simdi.current = null;
    // Çıkmadan önce değerlerin yeri ölçülür; ölçülemeyen değer uçmaz, gösterge yine yenilenir.
    const uc: Ucan[] = [];
    if (eski?.sonuc && !sade) {
      const taban = await olc(kok), liste = eski.sonuc.s.etki;
      if (taban) for (const e of liste) {
        const [a, b] = await Promise.all([olc({ current: cipler.current[e.k] }), olc(hedefler[e.k as "health" | "money"] ?? hedefler.portre)]);
        if (a && b) uc.push({ key: e.k, icon: e.icon, renk: e.renk === C.blood ? "#E8796A" : e.renk === C.ink ? "#B48BE0" : e.renk, x0: a.x - taban.x + (rtl ? a.w - 9 : 9), y0: a.y - taban.y + a.h / 2, x1: b.x - taban.x + (b.w > 70 ? b.w / 2 : rtl ? b.w - 8 : 8), y1: b.y - taban.y + b.h / 2, bekle: 60 + uc.length * 80 });
      }
    }
    if (simdi.current) return; // ölçüm sürerken yeni sahne açıldı
    if (uc.length) setUcanlar(uc); else setTutulan(null);
    cikis.value = withTiming(0, { duration: sade ? 0 : SOLUS }); p.value = sade ? 0 : withTiming(0, { duration: KAPAN, easing: Easing.bezier(0.33, 0, 0.35, 1) });
    onAcik(false);
    kur("kapat", () => { setIcerik(null); setGoruntu([]); }, KAPAN + 20);
  };
  const gec = () => { const m = son.current; if (m && m.id !== simdi.current?.model.id) gecis(m); else void kapat(); };

  const anBitti = (id: string, i: number | null) => { if (anRef.current?.id !== id || anRef.current.i !== i) return; anKur(null); if (i != null) { if (!kilit.current) void sec(i, true); else if (!simdi.current?.sonuc) gec(); } else acilis.current = Date.now(); };
  const hizliRef = useRef(false);
  const sec = async (i: number, onayli = false) => {
    const v = simdi.current; if (anRef.current && !onayli || !v || v.sonuc || kilit.current || v.model.siklar[i]?.kapali || !sade && Date.now() - acilis.current < 420) return;
    if (!onayli && v.model.siklar[i]?.onayAni && !sade && !okuyucu) { hap("selection"); anKur({ id: v.model.id, i }); return; }
    kilit.current = true; if (!onayli) hap("selection"); if (!onayli) playTap();
    const yer = sade ? null : await olc({ current: satirlar.current[i] });
    const once = { ...degerler }, s = v.model.sec(i);
    if (!s) { kilit.current = false; return; }
    // geç / sonra: okunacak bir sonuç yok; yeni durum gelince (aşağıdaki etki) sıradaki sahneye ya da sayfaya akar. Durum hiç değişmezse sahne kapanır.
    // Mühür oynuyorsa an bitince akar (anBitti).
    if (s.sessiz && anRef.current) return;
    if (s.sessiz) { kilit.current = false; acilis.current = Date.now(); clearTimeout(saat.current.gec); saat.current.gec = setTimeout(gec, 700); return; }
    const y0 = yer ? yer.y + (yer.h - 38) / 2 : null, eylem = v.canli ? eylemi(v.model, i, s) : null, sure = eylem ? eylemSuresi(eylem) : null, yeni: Icerik = { model: v.model, canli: v.canli, sonuc: { s, i, y0, eylem } };
    if (eylem) sonucSaati.oynat(eylem);
    simdi.current = yeni; acilis.current = Date.now(); setTutulan(once); setIcerik(yeni);
    kacis.value = withTiming(1, { duration: sade ? 0 : 240, easing: EASE.accel });
    // Okuma süresi cümlenin uzunluğuna göredir; dokunuş hemen geçer. Ekran okuyucuda kendiliğinden kapanmaz.
    if (!okuyucu) { clearTimeout(saat.current.oku); saat.current.oku = setTimeout(gec, Math.max(2300, Math.min(5600, 1500 + 46 * (s.metin.length + (s.kok?.length ?? 0)) + 160 * s.etki.length)) + (sure ? sure.soz : 0) + (s.sans != null && s.iyi != null && !sade ? TARTI_MS : 0)); }
  };
  // Yaşayan sahnede ilk dokunuş gösteriyi hızlandırır ve yazıyı getirir, sonraki geçer.
  const devam = () => {
    const x = simdi.current?.sonuc; if (!x || Date.now() - acilis.current <= 350) return;
    if (x.eylem && !hizliRef.current && Date.now() - acilis.current < eylemSuresi(x.eylem).soz + 500) { hizliRef.current = true; setHizli(true); sonucSaati.hizlan(x.eylem); acilis.current = Date.now(); return; }
    if (Date.now() - acilis.current > 500) { hap("tap"); gec(); }
  };

  useEffect(() => {
    const v = simdi.current;
    if (!v) { if (model) ac(model); return; }
    if (v.sonuc) { if (v.model.ay !== ay) gec(); return; } // ay ilerledi: okunan sonuç beklemez, yeni sahneye akar
    if (!model) { if (!kilit.current) void kapat(); return; }
    if (model.id !== v.model.id) { if (!kilit.current) gecis(model); }
    else if (model !== v.model) { const y = { model, canli: v.canli, sonuc: null }; simdi.current = y; setIcerik((x) => (x && !x.sonuc && x.model.id === model.id ? y : x)); }
  }, [model, ay]);

  const ses = goruntu[goruntu.length - 1]?.tema, acik = !!icerik;
  useEffect(() => (acik && odak && ses ? pushSoundscape(sahneSes(ses, icerik?.model.tur2 === "senlik")) : undefined), [acik, odak, ses]);
  useEffect(() => durtuDinle(() => {
    if (anRef.current) { if (anRef.current.i == null) anBitti(anRef.current.id, null); return; }
    if (simdi.current?.sonuc) { devam(); return; }
    parla.value = 0; parla.value = withTiming(1, { duration: sade ? 1 : 620, easing: Easing.linear }, () => { parla.value = 0; });
  }), [sade]);
  useEffect(() => {
    if (!acik || !odak || Platform.OS === "web") return;
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      const v = simdi.current; if (!v) return false;
      if (anRef.current) { if (anRef.current.i == null) anBitti(anRef.current.id, null); else if (!kilit.current) anKur(null); return true; }
      if (v.sonuc) { gec(); return true; }
      if (v.model.geri === "olagan") return false;
      if (v.model.geri !== "yut") v.model.geri();
      return true;
    });
    return () => h.remove();
  }, [acik, odak]);

  useKararSesi(an ? null : icerik?.model, icerik?.sonuc?.s); // yüz belirirken kişinin sesi
  const cik = useAnimatedStyle(() => ({ opacity: cikis.value }));
  const kis = ay % 12 /* 0 ocak */, hava = kis === 11 || kis <= 1 ? 1 : icerik?.model.olay === "gece_misafiri" || kis >= 9 ? 2 : 0; // kapının dışı: kışın kar, güzün yağmur
  const ustSt = useAnimatedStyle(() => ({ opacity: Math.max(0, p.value * 2 - 1) }));
  const sahneH = Math.round(Math.max(heroH + 40, Math.min(yukseklik * 0.68, w * 1.25)));
  if (!acik && !ucanlar.length) return <View ref={kok} pointerEvents="none" style={StyleSheet.absoluteFill} />;
  return <View ref={kok} collapsable={false} pointerEvents={acik && simdi.current ? "auto" : "none"} accessibilityViewIsModal={acik} style={StyleSheet.absoluteFill}>
    {goruntu.map((x, i) => <Goruntu gece={gece} key={x.id} tema={x.tema} canli={x.canli} hava={hava} hizli={hizli} v={sonucSaati.v} eylem={icerik?.model.id === x.id ? icerik.sonuc?.eylem ?? null : null} p={p} w={w} h={yukseklik} heroH={heroH} sahneH={sahneH} sade={sade} ilk={i === 0 && goruntu.length === 1} />)}
    {acik ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0 }, ustSt]}>
      <LinearGradient colors={["rgba(10,7,4,0.62)", "rgba(10,7,4,0)"]} style={{ height: ust + 70 }} />
      <Text style={{ position: "absolute", top: ust + 14, left: 20, right: 20, fontFamily: F.serif, fontSize: 14, lineHeight: 18, letterSpacing: 0.4, color: "#E6D8BC", textAlign: "center", ...GOLGE }}>{tarih}</Text>
    </Animated.View> : null}
    {icerik ? <Animated.View key={icerik.model.id} pointerEvents="box-none" style={[StyleSheet.absoluteFill, cik]}>
      <SoruIcerik bekle={an?.i === null} m={icerik.model} canli={icerik.canli} rtl={rtl} lang={lang} t={t} sade={sade} ust={ust} secilen={icerik.sonuc?.i ?? null} kacis={kacis} gizli={gizli} parla={parla} onSec={sec} satirlar={satirlar} />
      {icerik.sonuc ? <SonucIcerik sik={icerik.model.siklar[icerik.sonuc.i]} s={icerik.sonuc.s} soz={icerik.sonuc.eylem ? eylemSuresi(icerik.sonuc.eylem).soz - 260 : 0} temas={icerik.sonuc.eylem ? eylemSuresi(icerik.sonuc.eylem).temas : 0} hizli={hizli} y0={icerik.sonuc.y0} rtl={rtl} t={t} sade={sade} gizli={gizli} cipler={cipler} onDevam={devam} /> : null}
    </Animated.View> : null}
    {an && icerik?.model.id === an.id ? <View style={StyleSheet.absoluteFill}>{(an.i == null ? icerik.model.girisAni : icerik.model.siklar[an.i]?.onayAni)?.({ w, h: yukseklik, sahneH, rtl, sade, bitti: () => anBitti(an.id, an.i), onayla: () => { if (an.i != null && anRef.current?.i === an.i) void sec(an.i, true); }, vazgec: () => { if (an.i != null && !kilit.current) anKur(null); } })}</View> : null}
    {ucanlar.map((u, i) => <UcanDeger key={u.key} u={u} onIndi={() => { if (i === 0) setTutulan(null); if (i === ucanlar.length - 1) setUcanlar([]); }} />)}
  </View>;
}
