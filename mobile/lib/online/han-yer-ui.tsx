// Hanın yerleri: konuşma sediri (baş köşe + 8), özel masanın 6 yeri ve dinleyen sırası. Yerler hanın resmindeki ocağa
// (salon) ya da sofraya (özel masa) göre dizilir. Konuşanın halkası sesinin düzeyiyle büyür; boş yer dokununca oturulan yerdir.
import { memo, useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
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
export const KONUSMA_RENK = "#8FF0A8";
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

/** Konuşanın halkası: içteki ince halka hep yanar, dıştaki ışık sesin düzeyiyle büyür. Sade modda durağan. */
function SesHalkasi({ boyut, hesap, dinle }: { boyut: number; hesap: string; dinle?: SesKancasi["duzeyDinle"] }) {
  const d = useSharedValue(0.4), canli = useCanli();
  useEffect(() => (canli ? dinle?.(hesap, (v) => { d.value = withTiming(v, { duration: 140 }); }) : undefined), [canli, dinle, hesap, d]);
  const dis = useAnimatedStyle(() => ({ opacity: 0.25 + 0.6 * d.value, transform: [{ scale: 1.04 + 0.26 * d.value }] }));
  const k = boyut + 6;
  return <>
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -3, left: -3, width: k, height: k, borderRadius: k / 2, backgroundColor: "rgba(143,240,168,0.30)", borderWidth: 1.5, borderColor: "rgba(143,240,168,0.75)" }, dis]} />
    <View pointerEvents="none" style={{ position: "absolute", top: -3, left: -3, width: k, height: k, borderRadius: k / 2, borderWidth: 2.5, borderColor: KONUSMA_RENK, shadowColor: KONUSMA_RENK, shadowOpacity: 0.9, shadowRadius: 9, shadowOffset: { width: 0, height: 0 } }} />
  </>;
}

/** Portre: ses halkası, çerçeve/hilat/ışık (sus-ui), mikrofonu kapalı işareti. */
export const YerPortresi = memo(function YerPortresi({ p, boyut, ben, i, dinle, mikGoster = true }: { p: Plaka; boyut: number; ben: boolean; i: Isaretler; dinle?: SesKancasi["duzeyDinle"]; mikGoster?: boolean }) {
  const kayit = useSus(p.kisi), sus = p.cerceve ? { ...kayit, cerceve: p.cerceve } : kayit;
  const kapali = i.sessiz || !i.ses || i.ses === "kesik", r = Math.max(17, Math.round(boyut * 0.31));
  return <View style={{ width: boyut, height: boyut }}>
    {i.ses === "konusuyor" ? <SesHalkasi boyut={boyut} hesap={p.hesap} dinle={dinle} /> : null}
    <View style={{ opacity: i.sessiz ? 0.55 : 1 }}><OdaYuzu p={p} boyut={boyut} ben={ben} sus={sus} /></View>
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
  return [...ad].length > Math.floor(en / 6.3) && kalan.length ? `${ilk} ${[...kalan[kalan.length - 1]!][0]}.` : ad;
}
export interface YerGorunumu { p: Plaka | null; npc?: NpcMudavim }
interface YerProps {
  yer: YerGorunumu; no: number; boyut: number; en: number; bas: boolean; ben: string | null; oturuyor: boolean; i?: Isaretler; vurgu: string; salon: boolean;
  dinle?: SesKancasi["duzeyDinle"]; lang: Dil; t: Ceviri; onPress: () => void;
}
function Yer({ yer, no, boyut, en, bas, ben, oturuyor, i, vurgu, salon, dinle, lang, t, onPress }: YerProps) {
  const { p, npc } = yer, benim = !!p && p.hesap === ben, npcAd = npc ? npc.adlar[lang] ?? npc.adlar.tr : "";
  const yerAdi = bas && salon ? t("onl.sl.basKose") : applyParams(t("onl.sl.yer"), [no]);
  const etiket = p && i ? [`${yerAdi}: ${benim ? t("onl.han.sen") : p.ad}`, isaretMetni(i, t)].filter(Boolean).join(", ")
    : `${yerAdi}: ${npc ? npcAd + ". " : ""}${t(oturuyor ? "onl.han.bosKoltuk" : "onl.han.oturErisim")}`;
  const kapali = !p && oturuyor, flama = useSus(p?.kisi)?.flama;
  const alt = { fontFamily: F.serif, fontSize: 13.5, lineHeight: 16, textAlign: "center" as const, ...GOLGE };
  return <Pressable accessibilityRole="button" accessibilityLabel={etiket} accessibilityState={{ disabled: kapali }} disabled={kapali} onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => ({ width: en, minHeight: 44, alignItems: "center", gap: bas ? 11 : 4, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
    <View style={{ width: boyut, height: boyut }}>
      {/* minder gölgesi: portre sahnede havada durmaz */}
      {p || npc ? <View pointerEvents="none" style={{ position: "absolute", left: boyut * 0.06, right: boyut * 0.06, bottom: -boyut * 0.09, height: boyut * 0.24, borderRadius: boyut, backgroundColor: "rgba(0,0,0,0.5)" }} /> : null}
      {p?.masaSusu === "masa_hali" ? <View pointerEvents="none" style={{ position: "absolute", top: -7, left: -7, transform: [{ rotate: "45deg" }, { scale: 0.84 }] }}><MasaSusuResmi id="masa_hali" boyut={boyut + 14} /></View> : null}
      {bas && salon ? <BasHalkasi boyut={boyut} renk={vurgu} /> : null}
      {p && i ? <YerPortresi p={p} boyut={boyut} ben={benim} i={i} dinle={dinle} />
        : npc ? <View style={{ opacity: 0.82 }}><KisiYuzu id={npc.id} ad={npcAd} boyut={boyut} /></View>
        : <View style={{ width: boyut, height: boyut, borderRadius: boyut / 2, borderWidth: 1.5, borderColor: kapali ? "rgba(226,182,90,0.45)" : vurgu, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,12,6,0.62)" }}>
          <Simge ad="mik" boyut={Math.round(boyut * 0.42)} renk={kapali ? "rgba(226,182,90,0.55)" : vurgu} />
        </View>}
      {p?.masaSusu && p.masaSusu !== "masa_hali" ? <View pointerEvents="none" style={{ position: "absolute", bottom: -4, left: -8 }}><MasaSusuResmi id={p.masaSusu} boyut={Math.round(boyut * 0.46)} /></View> : null}
      {i?.hanci || (i?.bas && !salon) ? <View pointerEvents="none" style={{ position: "absolute", top: -7, left: boyut / 2 - 10, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#2A190A", borderWidth: 1.5, borderColor: "#F3D27A" }}><GameIcon name={i.hanci ? "house" : "crown"} size={11} color="#F3D27A" /></View> : null}
      {i?.soz ? <View pointerEvents="none" style={{ position: "absolute", top: -4, right: -4 }}><GameIcon name="star" size={15} color="#F3D27A" /></View> : null}
    </View>
    {p ? <View style={{ width: en - 2, flexDirection: "row", justifyContent: "center" }}><SusluAd sus={flama ? { flama } : null} ad={benim ? t("onl.han.sen") : kisaAd(p.ad, flama ? en - 30 : en)} orta stil={{ ...alt, flexShrink: 1, color: benim ? C.goldBright : "#F6E8C8" }} /></View>
      : <Text numberOfLines={1} style={{ ...alt, ...(bas && salon ? { paddingHorizontal: 9, borderRadius: 9, overflow: "hidden" as const, backgroundColor: "rgba(20,12,6,0.66)" } : {}), color: kapali ? "#A9966C" : "#F6E8C8" }}>{bas && salon ? t("onl.sl.basKose") : kapali ? String(no) : t("onl.han.otur")}</Text>}
  </Pressable>;
}

interface DuzenProps {
  yerler: YerGorunumu[]; en: number; ben: string | null; oturuyor: boolean; isaretBul: (p: Plaka) => Isaretler; vurgu: string; rtl: boolean; lang: Dil; t: Ceviri;
  dinle?: SesKancasi["duzeyDinle"]; onYer: (i: number, y: YerGorunumu) => void;
}
export const salonOlcusu = (en: number, boy: number) => { const kucuk = en < 350 || boy < 640; return { yer: kucuk ? 46 : 56, bas: kucuk ? 60 : 72, satir: kucuk ? 74 : 86 }; };

/** NPC müdavimler boş yerlere sondan oturur (yer tutmaz: dokunan oraya oturur). */
export function yerleriDiz(koltuklar: (Plaka | null)[], npc: NpcMudavim[] | undefined): YerGorunumu[] {
  const l: YerGorunumu[] = koltuklar.map((p) => ({ p })); let k = 0;
  for (let i = l.length - 1; i > 0 && npc && k < npc.length; i -= 2) if (!l[i]!.p) l[i]!.npc = npc[k++]!;
  return l;
}

/** Salon: ocağın iki yanında ikişer yer, önünde baş köşe ve iki yanında ikişer yer. `ust` ocağın ekrandaki yeridir. */
export function SalonDuzeni({ yerler, en, boy, ust, ...o }: DuzenProps & { boy: number; ust: number }) {
  const { yer, bas, satir } = salonOlcusu(en, boy), W = Math.min(en, 460), hucre = Math.floor((W - bas - 20) / 4), sol = (en - W) / 2;
  const ciz = (i: number, bBas: boolean) => { const y = yerler[i]; return y ? <Yer key={i} yer={y} no={i} boyut={bBas ? bas : yer} en={bBas ? bas + 16 : hucre} bas={bBas} salon i={y.p ? o.isaretBul(y.p) : undefined} {...o} onPress={() => o.onYer(i, y)} /> : null; };
  const satirStil = { position: "absolute" as const, left: sol, width: W, flexDirection: yon(o.rtl), paddingHorizontal: 2 };
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <View pointerEvents="box-none" style={{ ...satirStil, top: ust - satir + 6, justifyContent: "space-between" }}>
      <View style={{ flexDirection: yon(o.rtl) }}>{ciz(1, false)}{ciz(2, false)}</View><View style={{ flexDirection: yon(o.rtl) }}>{ciz(3, false)}{ciz(4, false)}</View>
    </View>
    <View pointerEvents="box-none" style={{ ...satirStil, top: ust + 18, justifyContent: "space-between", alignItems: "flex-end" }}>
      <View style={{ flexDirection: yon(o.rtl) }}>{ciz(5, false)}{ciz(6, false)}</View>{ciz(0, true)}<View style={{ flexDirection: yon(o.rtl) }}>{ciz(7, false)}{ciz(8, false)}</View>
    </View>
  </View>;
}
/** Sahnenin bittiği yer (sohbet buradan başlar). */
export const salonAlti = (en: number, boy: number, ust: number) => ust + 18 + salonOlcusu(en, boy).bas + 32;

const MASA_YERI: [number, number][] = [[-0.34, -0.30], [0, -0.47], [0.34, -0.30], [-0.34, 0.27], [0, 0.44], [0.34, 0.27]];
export const masaYaricapi = (en: number, boy: number) => Math.min(en, 460) * (boy < 640 ? 0.72 : 0.80);
/** Özel masa: altı yer sofranın çevresinde halka olur. */
export function MasaDuzeni({ yerler, en, boy, ust, ...o }: DuzenProps & { boy: number; ust: number }) {
  const kucuk = en < 350 || boy < 640, b = kucuk ? 54 : 64, hucre = b + 34, R = masaYaricapi(en, boy);
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    {yerler.map((y, i) => { const [x, z] = MASA_YERI[i % 6]!; return <View key={i} style={{ position: "absolute", left: en / 2 + (o.rtl ? -x : x) * R * 1.02 - hucre / 2, top: ust + z * R * 0.86 - b / 2 }}>
      <Yer yer={y} no={i + 1} boyut={b} en={hucre} bas={false} salon={false} i={y.p ? o.isaretBul(y.p) : undefined} {...o} onPress={() => o.onYer(i, y)} />
    </View>; })}
  </View>;
}

export const masaYerNoktasi = (i: number, en: number, boy: number, ust: number, rtl: boolean) => { const [x, z] = MASA_YERI[i % 6]!, R = masaYaricapi(en, boy); return { x: en / 2 + (rtl ? -x : x) * R * 1.02, y: ust + z * R * 0.86 }; };
export const masaAlti = (en: number, boy: number, ust: number) => ust + 0.44 * masaYaricapi(en, boy) * 0.86 + (en < 350 || boy < 640 ? 27 : 32) + 28;
/** Oyun sürerken altı yer tek sırada. */
export function MasaSirasi({ yerler, en, boy: _, ust, ...o }: DuzenProps & { boy: number; ust: number }) {
  return <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: ust, flexDirection: yon(o.rtl), justifyContent: "center" }}>
    {yerler.map((y, i) => <Yer key={i} yer={y} no={i + 1} boyut={44} en={Math.min(76, Math.floor(en / 6))} bas={false} salon={false} i={y.p ? o.isaretBul(y.p) : undefined} {...o} onPress={() => o.onYer(i, y)} />)}
  </View>;
}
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
  const { yer, bas, satir } = salonOlcusu(en, boy), W = Math.min(en, 460), h = Math.floor((W - bas - 20) / 4), sol = (en - W) / 2 + 2;
  if (i === 0 || i >= SALON_KOLTUK) return { x: en / 2, y: ust + 18 + bas / 2 };
  const n = (i - 1) % 4, x = n < 2 ? sol + h * (n + 0.5) : (en + W) / 2 - 2 - h * (3.5 - n);
  return { x: rtl ? en - x : x, y: (i < 5 ? ust - satir + 6 : ust + 18 + (bas - yer) + 3) + yer / 2 };
};
