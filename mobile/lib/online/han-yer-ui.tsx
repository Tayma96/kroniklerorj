// Hanın yerleri: konuşma sediri (baş köşe + 8), özel masanın 6 yeri ve dinleyen sırası. Yerler hanın resmindeki ocağa
// (salon) ya da sofraya (özel masa) göre dizilir. Konuşanın halkası sesinin düzeyiyle büyür; boş yer dokununca oturulan yerdir.
import { createContext, memo, useContext, useEffect, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { hap } from "../haptics";
import { GameIcon } from "../icons";
import { useCanli } from "../use-canli";
import { DesignPressable as Pressable } from "../design-pressable";
import { KisiYuzu } from "./yasam-ui";
import { useSus, type Sus } from "./sus-defteri";
import { useOnline } from "./durum";
import { MasaSusuResmi, SusluAd } from "./sus-ui";
import { yon } from "./ui";
import { Simge } from "./han-simge";
import { SOFRA_YERI, icOlcusu } from "./han-ic";
import { SALON_KOLTUK, type NpcMudavim, type Plaka } from "./han-veri";
import type { Dil } from "./protokol";
import type { PlakaSesi } from "./han-ui";
import type { SesKancasi } from "./ses";

type Ceviri = (k: string) => string;
/** Odadaki kişinin yüzü: kendiminki yerleşim bilgimden, ötekiler yüz defterinden (yoksa harf). */
export function OdaYuzu({ p, boyut, ben, sus }: { p: { hesap: string; ad: string; kisi?: string }; boyut: number; ben: boolean; sus?: Sus | null }) {
  const y = useOnline().yerlesim?.ben;
  return <KisiYuzu id={p.kisi ?? p.hesap} ad={p.ad} boyut={boyut} ben={ben} {...(ben && y ? { yas: y.yas, cinsiyet: y.cinsiyet } : {})} {...(sus === undefined ? {} : { sus })} />;
}
const GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } };

/** Yerdeki kişinin görünür işaretleri (yerde ve kişi panelinde aynı liste). */
export interface Isaretler { bas: boolean; ozan: boolean; mudavim: boolean; hanci: boolean; sessiz: boolean; soz: boolean; ses?: PlakaSesi }
export function isaretler(p: Plaka, o: { bas: string | null; sessiz: string[]; sesi: (h: string) => PlakaSesi | undefined; soz: (h: string) => boolean }): Isaretler {
  return { bas: p.hesap === o.bas, ozan: !!p.ozan, mudavim: !!p.mudavim, hanci: !!p.hanci, sessiz: o.sessiz.includes(p.hesap), soz: o.soz(p.hesap), ses: o.sesi(p.hesap) };
}
export function isaretMetni(i: Isaretler, t: Ceviri): string {
  return [i.hanci ? t("onl.han.isaret.hanci") : "", i.ozan ? t("onl.han.isaret.ozan") : "", i.mudavim ? t("onl.han.isaret.mudavim") : "",
    i.sessiz ? t("onl.han.isaret.sessiz") : "", i.soz ? t("onl.han.isaret.soz") : "", i.ses ? t("onl.ses.plaka." + i.ses) : ""].filter(Boolean).join(", ");
}

/** Yumuşak yuvarlak ışık ya da gölge (ortadan kenara sönen). */
const Leke = memo(function Leke({ ad, boyut, dur }: { ad: string; boyut: number; dur: [string, number, number][] }) {
  return <Svg width={boyut} height={boyut} viewBox="0 0 100 100"><Defs><RadialGradient id={"han" + ad} cx="50%" cy="50%" r="50%">{dur.map(([renk, yer, a], i) => <Stop key={i} offset={`${yer * 100}%`} stopColor={renk} stopOpacity={a} />)}</RadialGradient></Defs><Circle cx={50} cy={50} r={50} fill={`url(#han${ad})`} /></Svg>;
});
const SES_DUR: [string, number, number][] = [["#FFE7A0", 0.4, 0.95], ["#F2B94A", 0.62, 0.75], ["#7FD68A", 0.76, 0.42], ["#5CBF7A", 1, 0]];
const GOLGE_DUR: [string, number, number][] = [["#05060C", 0.45, 0.78], ["#05060C", 0.72, 0.40], ["#05060C", 1, 0]];

/** Ocağın o anki gücü (han-mekan.tsx `useHanIsigi`); portrelerin kenar ışığı bununla, sahneyle birlikte titrer. */
export const AtesBaglami = createContext<SharedValue<number> | null>(null);
/** Portrenin ateşe bakan kenarına sıcak ışık, öteki kenarına soğuk gölge. `yon`: ateşin yönü (birim vektör). */
function KenarIsigi({ boyut, yon: [x, y], ates }: { boyut: number; yon: [number, number]; ates: SharedValue<number> }) {
  const s = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0.15, ates.value * 1.05 - 0.05)) }));
  const bas = { x: 0.5 + x * 0.5, y: 0.5 + y * 0.5 }, son = { x: 0.5 - x * 0.5, y: 0.5 - y * 0.5 };
  return <View pointerEvents="none" style={{ position: "absolute", width: boyut, height: boyut, borderRadius: boyut / 2, overflow: "hidden" }}>
    <LinearGradient colors={["rgba(10,16,38,0.58)", "rgba(10,16,38,0.16)", "rgba(10,16,38,0)"]} locations={[0, 0.3, 0.55]} start={son} end={bas} style={StyleSheet.absoluteFill} />
    <Animated.View style={[StyleSheet.absoluteFill, s]}><LinearGradient colors={["rgba(255,176,84,0.92)", "rgba(255,140,48,0.34)", "rgba(255,120,30,0)"]} locations={[0, 0.22, 0.52]} start={bas} end={son} style={StyleSheet.absoluteFill} /></Animated.View>
  </View>;
}

/** Konuşanın ışığı: portrenin arkasında soluyan altın hâle, dışı yeşile döner; sesin gücüyle büyür. Sade modda durağan. */
function SesHalkasi({ boyut, hesap, dinle }: { boyut: number; hesap: string; dinle?: SesKancasi["duzeyDinle"] }) {
  const d = useSharedValue(0.4), n = useSharedValue(0.5), canli = useCanli();
  useEffect(() => (canli ? dinle?.(hesap, (v) => { d.value = withTiming(v, { duration: 140 }); }) : undefined), [canli, dinle, hesap, d]);
  useEffect(() => { if (!canli) return; n.value = 0; n.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true); return () => cancelAnimation(n); }, [canli, n]);
  const hale = useAnimatedStyle(() => ({ opacity: 0.50 + 0.38 * d.value + 0.12 * n.value, transform: [{ scale: 0.86 + 0.30 * d.value + 0.05 * n.value }] }));
  const dalga = useAnimatedStyle(() => ({ opacity: 0.55 * d.value * (1 - 0.5 * n.value), transform: [{ scale: 1.02 + 0.20 * d.value + 0.04 * n.value }] }));
  const k = boyut + 6, H = boyut * 1.95;
  return <>
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: (boyut - H) / 2, left: (boyut - H) / 2, width: H, height: H }, hale]}><Leke ad="ses" boyut={H} dur={SES_DUR} /></Animated.View>
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -3, left: -3, width: k, height: k, borderRadius: k / 2, borderWidth: 1.2, borderColor: "#BFE8A0" }, dalga]} />
    <LinearGradient pointerEvents="none" colors={["#FFF0BC", "#F3C75C", "#8FDB93"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: "absolute", top: -3, left: -3, width: k, height: k, borderRadius: k / 2 }} />
  </>;
}

/** Portre: ses halkası, çerçeve/hilat/ışık (sus-ui), mikrofonu kapalı işareti. */
export const YerPortresi = memo(function YerPortresi({ p, boyut, ben, i, dinle, mikGoster = true, yon: d }: { p: Plaka; boyut: number; ben: boolean; i: Isaretler; dinle?: SesKancasi["duzeyDinle"]; mikGoster?: boolean; /** Ateşin yönü (yalnız sahnede). */ yon?: [number, number] }) {
  const kayit = useSus(p.kisi), sus = p.cerceve ? { ...kayit, cerceve: p.cerceve } : kayit;
  const ates = useContext(AtesBaglami), kapali = i.sessiz || !i.ses || i.ses === "kesik", r = Math.max(17, Math.round(boyut * 0.31));
  return <View style={{ width: boyut, height: boyut }}>
    {i.ses === "konusuyor" ? <SesHalkasi boyut={boyut} hesap={p.hesap} dinle={dinle} /> : null}
    <View style={{ opacity: i.sessiz ? 0.55 : 1 }}><OdaYuzu p={p} boyut={boyut} ben={ben} sus={sus} /></View>
    {d && ates ? <KenarIsigi boyut={boyut} yon={d} ates={ates} /> : null}
    {mikGoster && kapali ? <View pointerEvents="none" style={{ position: "absolute", right: -3, bottom: -2, width: r, height: r, borderRadius: r / 2, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,12,6,0.92)", borderWidth: 1, borderColor: i.ses === "kesik" ? C.ember : "rgba(226,182,90,0.55)" }}>
      <Simge ad="mikKapali" boyut={r * 0.68} renk={i.ses === "kesik" ? C.ember : "#CDB98E"} />
    </View> : null}
  </View>;
});

/** Baş köşenin ağır altın halkası: dört köşesinde rumî uç. */
function BasHalkasi({ boyut, renk }: { boyut: number; renk: string }) {
  const k = boyut + 12;
  return <View pointerEvents="none" style={{ position: "absolute", top: -6, left: -6, width: k, height: k }}>
    <LinearGradient colors={["#FFE9A8", "#B07A2A", "#F3D27A", "#7A4E16"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", width: k, height: k, borderRadius: k / 2 }} />
    <View style={{ position: "absolute", top: 3.5, left: 3.5, width: k - 7, height: k - 7, borderRadius: k / 2, backgroundColor: "#1B1008" }} />
    {[0, 90, 180, 270].map((a) => <View key={a} style={{ position: "absolute", left: k / 2 - 4, top: k / 2 - 4, width: 8, height: 8, transform: [{ rotate: `${a}deg` }, { translateY: -k / 2 + 1.5 }, { rotate: "45deg" }], backgroundColor: renk, borderRadius: 1.5, borderWidth: 1, borderColor: "#5A3810" }} />)}
  </View>;
}

/** Yere sığmayan ad: "Mehmet Çelebi" → "Mehmet Ç." (tam ad kişi panelinde ve ekran okuyucuda). */
function kisaAd(ad: string, en: number): string {
  const [ilk, ...kalan] = ad.trim().split(/\s+/);
  if (en < 50) return ilk!; // dar flama: yalnız ilk ad
  const sigan = Math.floor(en / (en < 62 ? 6.6 : 6.3)), kisa = kalan.length ? `${ilk} ${[...kalan[kalan.length - 1]!][0]}.` : ad;
  return [...ad].length <= sigan ? ad : [...kisa].length <= sigan || !kalan.length ? kisa : ilk!;
}
/** Özel masada ad, açık halının üstünde de okunsun. */
const ETIKET = { paddingHorizontal: 7, borderRadius: 9, overflow: "hidden" as const, backgroundColor: "rgba(9,9,15,0.58)" };
/** Yerlinin adı: sığmazsa mesleği düşer, adı kalır ("Innkeeper Nuri" → "Nuri"). */
const yerliAd = (ad: string, en: number) => ([...ad].length > Math.floor(en / 6.3) ? ad.trim().split(/\s+/).filter((k) => !/^\p{Ll}/u.test(k)).pop() ?? ad : ad);

/** Yerlinin o anda söylediği kısa söz (hoş geldin, yer verdi). */
export interface YerliSozu { id: string; metin: string; selam?: boolean }
/** Handa oturan yerli. Selam verirken önce başı önündedir; doğrulur, ocağın ışığı yüzüne vurur, başıyla selamlar. */
function Yerli({ npc, ad, boyut, yon: d, selam }: { npc: NpcMudavim; ad: string; boyut: number; yon?: [number, number]; selam: boolean }) {
  const ates = useContext(AtesBaglami), canli = useCanli(), y = useSharedValue(0), a = useSharedValue(0), isi = useSharedValue(0);
  useEffect(() => {
    if (!canli || !selam) return;
    const e = Easing.inOut(Easing.quad);
    y.value = withSequence(withTiming(5, { duration: 220, easing: e }), withTiming(-4, { duration: 420, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 260, easing: e }), withDelay(260, withTiming(4, { duration: 240, easing: e })), withTiming(0, { duration: 340, easing: e }));
    a.value = withSequence(withTiming(7, { duration: 220, easing: e }), withTiming(-3, { duration: 420, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 300, easing: e }));
    isi.value = withSequence(withDelay(260, withTiming(1, { duration: 480 })), withDelay(2600, withTiming(0, { duration: 1200 })));
  }, [canli, selam, y, a, isi]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${a.value}deg` }, { scale: 1 + 0.05 * isi.value }] }));
  const golge = useAnimatedStyle(() => ({ opacity: 0.30 * (1 - isi.value) }));
  return <Animated.View style={[{ width: boyut, height: boyut }, s]}>
    <KisiYuzu id={npc.id} ad={ad} boyut={boyut} />
    <Animated.View pointerEvents="none" style={[{ position: "absolute", width: boyut, height: boyut, borderRadius: boyut / 2, backgroundColor: "#0B1020" }, golge]} />
    {d && ates ? <KenarIsigi boyut={boyut} yon={d} ates={ates} /> : null}
  </Animated.View>;
}
/** Yerlinin söz balonu: başının üstünde, ekranın içinde kalır. */
function YerliBalonu({ metin, x, y, en }: { metin: string; x: number; y: number; en: number }) {
  const g = Math.min(232, en - 24), sol = Math.max(10, Math.min(en - g - 10, x - g / 2)), a = useSharedValue(0), canli = useCanli();
  useEffect(() => { a.value = canli ? withDelay(420, withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) })) : 1; }, [a, canli]);
  const s = useAnimatedStyle(() => ({ opacity: a.value, transform: [{ translateY: 8 * (1 - a.value) }] }));
  return <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[{ position: "absolute", left: sol, width: g, bottom: y, alignItems: "center" }, s]}>
    <View style={{ borderRadius: 13, paddingHorizontal: 11, paddingVertical: metin.includes("\n") ? 7 : 4, backgroundColor: "#F1E2BE", borderWidth: 1, borderColor: "#B98B3C" }}>
      <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: "#2B1A0C", textAlign: "center" }}>{metin}</Text>
    </View>
    <View style={{ position: "absolute", bottom: -4.5, left: x - sol - 5, width: 10, height: 10, transform: [{ rotate: "45deg" }], backgroundColor: "#F1E2BE", borderRightWidth: 1, borderBottomWidth: 1, borderColor: "#B98B3C" }} />
  </Animated.View>;
}
export interface YerGorunumu { p: Plaka | null; npc?: NpcMudavim }
interface YerProps {
  yer: YerGorunumu; no: number; boyut: number; en: number; bas: boolean; ben: string | null; oturuyor: boolean; i?: Isaretler; vurgu: string; salon: boolean;
  dinle?: SesKancasi["duzeyDinle"]; lang: Dil; t: Ceviri; onPress: () => void; yon?: [number, number]; soz?: YerliSozu | null;
}
function Yer({ yer, no, boyut, en, bas, ben, oturuyor, i, vurgu, salon, dinle, lang, t, onPress, yon: d, soz }: YerProps) {
  const { p, npc } = yer, benim = !!p && p.hesap === ben, npcAd = npc ? npc.adlar[lang] ?? npc.adlar.tr : "";
  const yerAdi = bas && salon ? t("onl.sl.basKose") : applyParams(t("onl.sl.yer"), [no]);
  const etiket = p && i ? [`${yerAdi}: ${benim ? t("onl.han.sen") : p.ad}`, isaretMetni(i, t)].filter(Boolean).join(", ")
    : `${yerAdi}: ${npc ? npcAd + ". " : ""}${t(oturuyor ? "onl.han.bosKoltuk" : "onl.han.oturErisim")}`;
  const kapali = !p && oturuyor, flama = useSus(p?.kisi)?.flama;
  const alt = { fontFamily: F.serif, fontSize: 13.5, lineHeight: 16, textAlign: "center" as const, ...GOLGE };
  return <Pressable accessibilityRole="button" accessibilityLabel={etiket} accessibilityState={{ disabled: kapali }} disabled={kapali} onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => ({ width: en, minHeight: 44, alignItems: "center", gap: bas ? 11 : 4, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
    <View style={{ width: boyut, height: boyut }}>
      {/* gölge ateşin karşı yanına düşer; portreyi zeminden ayırır */}
      {p || npc ? <View pointerEvents="none" style={{ position: "absolute", left: -boyut * 0.28 - (d?.[0] ?? 0) * boyut * 0.09, top: -boyut * 0.28 - (d?.[1] ?? -0.8) * boyut * 0.09 }}><Leke ad="golge" boyut={boyut * 1.56} dur={GOLGE_DUR} /></View> : null}
      {p?.masaSusu === "masa_hali" ? <View pointerEvents="none" style={{ position: "absolute", top: -7, left: -7, transform: [{ rotate: "45deg" }, { scale: 0.84 }] }}><MasaSusuResmi id="masa_hali" boyut={boyut + 14} /></View> : null}
      {bas && salon ? <BasHalkasi boyut={boyut} renk={vurgu} /> : null}
      {p && i ? <YerPortresi p={p} boyut={boyut} ben={benim} i={i} dinle={dinle} yon={d} />
        : npc ? <Yerli npc={npc} ad={npcAd} boyut={boyut} yon={d} selam={!!soz?.selam && soz.id === npc.id} />
        : <View style={{ width: boyut, height: boyut, borderRadius: boyut / 2, borderWidth: 1.5, borderColor: kapali ? "rgba(226,182,90,0.45)" : vurgu, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,12,6,0.62)" }}>
          <Simge ad="mik" boyut={Math.round(boyut * 0.42)} renk={kapali ? "rgba(226,182,90,0.55)" : vurgu} />
        </View>}
      {p?.masaSusu && p.masaSusu !== "masa_hali" ? <View pointerEvents="none" style={{ position: "absolute", bottom: -4, left: -8 }}><MasaSusuResmi id={p.masaSusu} boyut={Math.round(boyut * 0.46)} /></View> : null}
      {i?.hanci || (i?.bas && !salon) ? <View pointerEvents="none" style={{ position: "absolute", top: -7, left: boyut / 2 - 10, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#2A190A", borderWidth: 1.5, borderColor: "#F3D27A" }}><GameIcon name={i.hanci ? "house" : "crown"} size={11} color="#F3D27A" /></View> : null}
      {i?.soz ? <View pointerEvents="none" style={{ position: "absolute", top: -4, right: -4 }}><GameIcon name="star" size={15} color="#F3D27A" /></View> : null}
    </View>
    {p ? <View style={{ maxWidth: en - 2, flexDirection: "row", justifyContent: "center", ...(salon ? {} : ETIKET) }}><SusluAd sus={flama ? { flama } : null} ad={benim ? t("onl.han.sen") : kisaAd(p.ad, en - (flama ? 30 : salon ? 0 : 16))} orta stil={{ ...alt, flexShrink: 1, color: benim ? C.goldBright : "#F6E8C8" }} /></View>
      : <Text numberOfLines={1} style={{ ...alt, ...(!salon ? ETIKET : bas ? { paddingHorizontal: 9, borderRadius: 9, overflow: "hidden" as const, backgroundColor: "rgba(20,12,6,0.66)" } : {}), color: npc ? "#BDB6A6" : kapali ? "#A9966C" : "#F6E8C8" }}>{npc ? yerliAd(npcAd, en) : bas && salon ? t("onl.sl.basKose") : kapali ? String(no) : t("onl.han.otur")}</Text>}
  </Pressable>;
}

interface DuzenProps {
  yerler: YerGorunumu[]; en: number; ben: string | null; oturuyor: boolean; isaretBul: (p: Plaka) => Isaretler; vurgu: string; rtl: boolean; lang: Dil; t: Ceviri;
  dinle?: SesKancasi["duzeyDinle"]; onYer: (i: number, y: YerGorunumu) => void; soz?: YerliSozu | null;
}
export const salonOlcusu = (en: number, boy: number) => { const kucuk = en < 350 || boy < 640; return { yer: kucuk ? 46 : 56, bas: kucuk ? 60 : 72, satir: kucuk ? 74 : 86 }; };

/** Yerliler boş yerlere oturur, yer tutmaz: dokunan oraya oturur, yerli kayar. Salonda ilki ocağın yanındadır (ateşe o bakar). */
export function yerleriDiz(koltuklar: (Plaka | null)[], npc: NpcMudavim[] | undefined): YerGorunumu[] {
  const l: YerGorunumu[] = koltuklar.map((p) => ({ p })), sira = l.length === SALON_KOLTUK ? [3, 8, 5, 1, 6, 4, 7, 2] : [5, 3, 4, 2, 1];
  const bos = (i: number | undefined) => i !== undefined && !!l[i] && !l[i]!.p && !l[i]!.npc;
  // önce herkes kendi yerinde kalır, yalnız yeri alınan kayar
  const kayan = (npc ?? []).filter((n, k) => { if (!bos(sira[k])) return true; l[sira[k]!]!.npc = n; return false; });
  for (const n of kayan) { const i = sira.find(bos); if (i !== undefined) l[i]!.npc = n; }
  return l;
}
const birim = (x: number, y: number): [number, number] => { const u = Math.hypot(x, y) || 1; return [x / u, y / u]; };
/** Söz balonu, sözü söyleyen yerlinin yerinde. */
function balon(yerler: YerGorunumu[], soz: YerliSozu | null | undefined, nokta: (i: number) => { x: number; y: number }, yaricap: number, en: number, boy: number): ReactNode {
  const i = soz ? yerler.findIndex((y) => !y.p && y.npc?.id === soz.id) : -1; if (!soz || i < 0) return null;
  const n = nokta(i); return <YerliBalonu key={soz.metin} metin={boy < 740 ? soz.metin.split("\n")[0]! : soz.metin} x={n.x} y={boy - n.y + yaricap + 9} en={en} />;
}

/** Salon: ocağın iki yanında ikişer yer, önünde baş köşe ve iki yanında ikişer yer. `ust` ocağın ekrandaki yeridir. */
export function SalonDuzeni({ yerler, en, boy, ust, ...o }: DuzenProps & { boy: number; ust: number }) {
  const { yer, bas, satir } = salonOlcusu(en, boy), W = Math.min(en, 460), hucre = Math.floor((W - bas - 28) / 4), sol = (en - W) / 2;
  const ciz = (i: number, bBas: boolean) => { const y = yerler[i]; return y ? <Yer key={i} yer={y} no={i} boyut={bBas ? bas : yer} en={bBas ? bas + 16 : hucre} bas={bBas} salon i={y.p ? o.isaretBul(y.p) : undefined} yon={i ? birim((([1, 2, 5, 6].includes(i)) !== o.rtl ? 1 : -1), i < 5 ? -0.15 : -0.75) : [0, -1]} {...o} onPress={() => o.onYer(i, y)} /> : null; };
  const satirStil = { position: "absolute" as const, left: sol, width: W, flexDirection: yon(o.rtl), paddingHorizontal: 6 };
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <View pointerEvents="box-none" style={{ ...satirStil, top: ust - satir + 6, justifyContent: "space-between" }}>
      <View style={{ flexDirection: yon(o.rtl) }}>{ciz(1, false)}{ciz(2, false)}</View><View style={{ flexDirection: yon(o.rtl) }}>{ciz(3, false)}{ciz(4, false)}</View>
    </View>
    <View pointerEvents="box-none" style={{ ...satirStil, top: ust + 18, justifyContent: "space-between", alignItems: "flex-end" }}>
      <View style={{ flexDirection: yon(o.rtl) }}>{ciz(5, false)}{ciz(6, false)}</View>{ciz(0, true)}<View style={{ flexDirection: yon(o.rtl) }}>{ciz(7, false)}{ciz(8, false)}</View>
    </View>
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: en, height: boy }}>{balon(yerler, o.soz, (i) => salonYerNoktasi(i, en, boy, ust, o.rtl), yer / 2, en, boy)}</View>
  </View>;
}
/** Sahnenin bittiği yer (sohbet buradan başlar). */
export const salonAlti = (en: number, boy: number, ust: number) => ust + 18 + salonOlcusu(en, boy).bas + 32;

/** Özel masa: altı yer, sofranın çevresindeki minderlerin üstünde (resimdeki yerleri: han-ic.ts). */
const masaBoyutu = (en: number, boy: number) => (en < 350 || boy < 640 ? 54 : 64);
export const masaYerNoktasi = (i: number, en: number, boy: number, rtl: boolean) => { const [x, y] = SOFRA_YERI[i % 6]!, o = icOlcusu(en, boy, true), px = Math.max(48, Math.min(en - 48, o.x + x * o.w)); return { x: rtl ? en - px : px, y: y * o.h }; };
/** Yeri değişen koltuk yeni yerine kayar (sofradan üst sıraya ve geri), zıplamaz. */
function Kayan({ x, y, boyut, en, children }: { x: number; y: number; boyut: number; en: number; children: ReactNode }) {
  const canli = useCanli(), px = useSharedValue(x), py = useSharedValue(y), pb = useSharedValue(boyut);
  useEffect(() => {
    const git = (v: number) => (canli ? withTiming(v, { duration: 460, easing: Easing.inOut(Easing.cubic) }) : v);
    px.value = git(x); py.value = git(y); pb.value = git(boyut);
  }, [x, y, boyut, canli, px, py, pb]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: px.value - en / 2 }, { translateY: py.value - boyut / 2 }, { scale: pb.value / boyut }] }), [en, boyut]);
  return <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, top: 0, width: en }, s]}>{children}</Animated.View>;
}
/** `sira`: oyun sürerken altı yer bu yükseklikte tek sıra olur. */
export function MasaDuzeni({ yerler, en, boy, sira, ...o }: DuzenProps & { boy: number; sira?: number }) {
  const ust = sira !== undefined, b = ust ? 44 : masaBoyutu(en, boy), hucre = ust ? Math.min(76, Math.floor(en / 6)) : b + 34, orta = { x: en / 2, y: icOlcusu(en, boy, true).eksenY };
  const nokta = (i: number) => (ust ? masaSirasiNoktasi(i, en, sira, o.rtl) : masaYerNoktasi(i, en, boy, o.rtl));
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    {yerler.map((y, i) => { const n = nokta(i); return <Kayan key={i} x={n.x} y={n.y} boyut={b} en={hucre}>
      <Yer yer={y} no={i + 1} boyut={b} en={hucre} bas={false} salon={false} i={y.p ? o.isaretBul(y.p) : undefined} yon={ust ? undefined : birim((orta.x - n.x) * 0.8, orta.y - n.y - 90)} {...o} onPress={() => o.onYer(i, y)} />
    </Kayan>; })}
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: en, height: boy }}>{balon(yerler, o.soz, nokta, b / 2, en, boy)}</View>
  </View>;
}
/** Yumuşakça beliren katman (oyun başlarken karartı ve oyun paneli). */
export function Beliren({ children, stil, kay = 0 }: { children?: ReactNode; stil?: ViewStyle; kay?: number }) {
  const canli = useCanli(), a = useSharedValue(canli ? 0 : 1);
  useEffect(() => { a.value = canli ? withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }) : 1; }, [a, canli]);
  const s = useAnimatedStyle(() => ({ opacity: a.value, transform: [{ translateY: kay * (1 - a.value) }] }));
  return <Animated.View pointerEvents="box-none" style={[stil, s]}>{children}</Animated.View>;
}
export const masaAlti = (en: number, boy: number) => masaYerNoktasi(4, en, boy, false).y + masaBoyutu(en, boy) / 2 + 28;
export const masaSirasiNoktasi = (i: number, en: number, ust: number, rtl: boolean) => { const h = Math.min(76, Math.floor(en / 6)), x = en / 2 + (i - 2.5) * h; return { x: rtl ? en - x : x, y: ust + 22 }; };

/** Dinleyenler: tek sıra küçük portre ve sayı. Portreye dokununca kişi, sayıya dokununca hepsi. */
export function DinleyenSirasi({ kisiler, toplam, ben, rtl, t, onKisi, onHepsi }: { kisiler: Plaka[]; toplam: number; ben: string | null; rtl: boolean; t: Ceviri; onKisi: (p: Plaka) => void; onHepsi?: () => void }) {
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", height: 44 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1, ...(rtl ? { transform: [{ scaleX: -1 }] } : {}) }} contentContainerStyle={{ alignItems: "center", paddingHorizontal: 10 }}>
      {kisiler.slice(0, 24).map((p) => <Pressable key={p.hesap} accessibilityRole="button" accessibilityLabel={`${t("onl.sl.dinliyor")}: ${p.ad}`} onPress={() => { hap("tap"); onKisi(p); }}
        style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", ...(rtl ? { transform: [{ scaleX: -1 }] } : {}) }}><DinleyenYuzu p={p} ben={p.hesap === ben} /></Pressable>)}
    </ScrollView>
    {toplam ? <Pressable accessibilityRole={onHepsi ? "button" : "text"} disabled={!onHepsi} accessibilityLabel={applyParams(t("onl.sl.kisiErisim"), [toplam])} onPress={() => { hap("tap"); onHepsi?.(); }}
      style={{ flexDirection: yon(rtl), alignItems: "center", gap: 5, height: 44, paddingHorizontal: 12 }}>
      <Simge ad="kisiler" boyut={18} renk="#E7D3A0" />
      <Text style={{ fontFamily: F.display, fontSize: 14, color: "#F6E8C8", ...GOLGE }}>{applyParams(t("onl.sl.kisi"), [toplam])}</Text>
    </Pressable> : null}
  </View>;
}
const DinleyenYuzu = memo(function DinleyenYuzu({ p, ben }: { p: Plaka; ben: boolean }) { const s = useSus(p.kisi); return <OdaYuzu p={p} boyut={34} ben={ben} sus={s ? { ...s, sancak: undefined } : null} />; });

/** Ozan çalarken yerinden yükselen altın halkalar. */
export function SazIsigi({ x, y }: { x: number; y: number }) {
  const a = useSharedValue(0), canli = useCanli();
  useEffect(() => { if (!canli) return; a.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), 4, false); return () => cancelAnimation(a); }, [a, canli]);
  const s = useAnimatedStyle(() => ({ opacity: 0.75 * (1 - a.value), transform: [{ scale: 0.6 + 1.7 * a.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - 44, top: y - 44, width: 88, height: 88, borderRadius: 44, borderWidth: 2, borderColor: "#F3D27A", backgroundColor: "rgba(243,210,122,0.14)" }, s]} />;
}
export const salonYerNoktasi = (i: number, en: number, boy: number, ust: number, rtl: boolean) => {
  const { yer, bas, satir } = salonOlcusu(en, boy), W = Math.min(en, 460), h = Math.floor((W - bas - 28) / 4), sol = (en - W) / 2 + 6;
  if (i === 0 || i >= SALON_KOLTUK) return { x: en / 2, y: ust + 18 + bas / 2 };
  const n = (i - 1) % 4, x = n < 2 ? sol + h * (n + 0.5) : (en + W) / 2 - 6 - h * (3.5 - n);
  return { x: rtl ? en - x : x, y: (i < 5 ? ust - satir + 6 : ust + 18 + (bas - yer) + 3) + yer / 2 };
};
