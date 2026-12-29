// Özel masalar: salondaki ince sıra (küçük sofra ya da çekilmiş perde), sofraya bakma ve yer isteme, masa kurma sayfası,
// payını görüp oturma ve gizli odada sofranın iki yanına inen perde. Tutar, pay, kim girebilir: hepsi sunucudan gelir.
import { memo, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, Ellipse, LinearGradient as SvgGecis, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { hap } from "../haptics";
import { useCanli } from "../use-canli";
import { DesignPressable as Pressable } from "../design-pressable";
import { AltinDugme, CizgiDugme, hiza, yon } from "./ui";
import { AltPanel, Baslik2 } from "./yasam-ui";
import { seciliKart, type HanOzeti, type OzelMasaSatiri, type Plaka } from "./han-veri";
import { OdaYuzu } from "./han-yer-ui";
import { Simge } from "./han-simge";
import type { HanOda } from "./han-oda";
import { Hata, KisiIzgarasi, MASA_KISI, Satir, baslikStil, notStil } from "./han-panel";

const GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } };
type AcikSatir = Exclude<OzelMasaSatiri, { gizli: true }>;
const s1 = (n: number) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------- perde

/** Bir yan perde: yukarıdan inen kıvrımlar, belde bağ, altta açılan etek. `bagli` değilse dümdüz iner (küçük resim). */
const PerdeKanadi = memo(function PerdeKanadi({ en, boy, kivrim, bagli, ad, isik = false }: { en: number; boy: number; kivrim: number; bagli: boolean; ad: string; /** Yalnız sofranın ışığını çizer (kumaşın üstüne ayrı katman). */ isik?: boolean }) {
  const bel = boy * 0.62, dar = bagli ? 0.40 : 0.97, etek = bagli ? 0.74 : 1;
  const x = (u: number, yer: "ust" | "bel" | "alt") => s1(en * u * (yer === "ust" ? 1 : yer === "bel" ? dar : etek));
  // Kıvrım kenarları eşit aralıklı değil: kumaş ortada sıklaşır.
  const u = Array.from({ length: kivrim + 1 }, (_, i) => (i === 0 ? 0 : i === kivrim ? 1 : i / kivrim + 0.022 * Math.sin(i * 2.4)));
  const kenar = (a: number, ters: boolean) => {
    const [t0, t1, t2] = [x(a, "ust"), x(a, "bel"), x(a, "alt")], k1 = s1(bel * 0.55), k2 = s1(bel * 0.82), k3 = s1(bel + (boy - bel) * 0.35), son = s1(boy - 5 + 4 * Math.sin(a * kivrim * Math.PI * 0.5));
    return ters ? `L${t2} ${son}C${s1(t2 * 0.98)} ${k3} ${t1} ${s1(bel + 12)} ${t1} ${s1(bel)}C${t1} ${k2} ${t0} ${k1} ${t0} -2Z` : `M${t0} -2C${t0} ${k1} ${t1} ${k2} ${t1} ${s1(bel)}C${t1} ${s1(bel + 12)} ${s1(t2 * 0.98)} ${k3} ${t2} ${son}`;
  };
  if (isik) return <Svg width={en + 8} height={boy}>
    <Defs><RadialGradient id={ad + "i"} gradientUnits="userSpaceOnUse" cx={s1(en * 1.05)} cy={s1(boy * 0.5)} rx={s1(en * 0.95)} ry={s1(boy * 0.36)}><Stop offset="0" stopColor="#FFB45E" stopOpacity="0.85" /><Stop offset="0.45" stopColor="#FF9238" stopOpacity="0.34" /><Stop offset="1" stopColor="#FF7A1E" stopOpacity="0" /></RadialGradient></Defs>
    {u.slice(1, -1).map((a, i) => <Path key={i} d={kenar(a + 0.045, false) + kenar(Math.min(1, u[i + 2]! - 0.03), true)} fill={`url(#${ad}i)`} />)}
  </Svg>;
  return <Svg width={en + 8} height={boy}>
    <Defs>
      <SvgGecis id={ad + "k"} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#1E060A" /><Stop offset="0.34" stopColor="#5E141D" /><Stop offset="0.58" stopColor="#8C2430" /><Stop offset="0.78" stopColor="#5A121B" /><Stop offset="1" stopColor="#23070B" /></SvgGecis>
      <SvgGecis id={ad + "g"} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#05050A" stopOpacity="0.86" /><Stop offset="0.3" stopColor="#05050A" stopOpacity="0.28" /><Stop offset="0.58" stopColor="#05050A" stopOpacity="0.1" /><Stop offset="0.66" stopColor="#05050A" stopOpacity="0.5" /><Stop offset="0.8" stopColor="#05050A" stopOpacity="0.16" /><Stop offset="0.93" stopColor="#05050A" stopOpacity="0.55" /><Stop offset="1" stopColor="#05050A" stopOpacity="0.94" /></SvgGecis>
      <SvgGecis id={ad + "b"} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFE9A8" /><Stop offset="0.45" stopColor="#D29A3C" /><Stop offset="1" stopColor="#6E4512" /></SvgGecis>
    </Defs>
    {u.slice(0, -1).map((a, i) => <Path key={i} d={kenar(a, false) + kenar(u[i + 1]!, true)} fill={`url(#${ad}k)`} />)}
    <Path d={kenar(0, false) + kenar(1, true)} fill={`url(#${ad}g)`} />
    {/* sırma şerit: iç kenar boyunca */}
    <Path d={kenar(0.965, false)} stroke="#C8923A" strokeOpacity={0.85} strokeWidth={bagli ? 2 : 1} fill="none" />
    {bagli ? <>
      <Path d={`M-2 ${s1(bel - 7)}C${s1(x(1, "bel") * 0.5)} ${s1(bel - 1)} ${s1(x(1, "bel") * 0.8)} ${s1(bel - 3)} ${s1(x(1, "bel") + 3)} ${s1(bel - 9)}L${s1(x(1, "bel") + 3)} ${s1(bel + 1)}C${s1(x(1, "bel") * 0.8)} ${s1(bel + 8)} ${s1(x(1, "bel") * 0.5)} ${s1(bel + 9)} -2 ${s1(bel + 4)}Z`} fill={`url(#${ad}b)`} />
      <Path d={`M${s1(x(1, "bel") - 3)} ${s1(bel - 1)}l-4 26h9l-3 -26Z`} fill={`url(#${ad}b)`} /><Circle cx={s1(x(1, "bel") - 2)} cy={s1(bel)} r={4.5} fill={`url(#${ad}b)`} />
    </> : null}
  </Svg>;
});

/** Gizli oda: sofranın iki yanına ağır perde iner, iç kenarını sofranın ışığı yalar. Portrelerin arkasındadır. */
export function OdaPerdesi({ acik, en, boy, ates }: { acik: boolean; en: number; boy: number; ates: SharedValue<number> }) {
  const canli = useCanli(), g = Math.round(Math.min(112, Math.max(74, en * 0.25))), k = useSharedValue(acik ? 1 : 0), sal = useSharedValue(0), [var_, setVar] = useState(acik);
  useEffect(() => {
    if (acik) setVar(true);
    k.value = canli ? withTiming(acik ? 1 : 0, { duration: acik ? 1050 : 760, easing: acik ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic) }) : acik ? 1 : 0;
    if (canli) sal.value = withSequence(withTiming(acik ? 1 : -1, { duration: 520 }), withTiming(acik ? -0.4 : 0, { duration: 620, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.sin) }));
    if (!acik) { const z = setTimeout(() => setVar(false), canli ? 800 : 0); return () => clearTimeout(z); }
    return undefined;
  }, [acik, canli, k, sal]);
  const sol = useAnimatedStyle(() => ({ transform: [{ translateX: -(g + 12) * (1 - k.value) }, { skewX: `${2.4 * sal.value}deg` }] }));
  const sag = useAnimatedStyle(() => ({ transform: [{ translateX: (g + 12) * (1 - k.value) }, { skewX: `${-2.4 * sal.value}deg` }] }));
  const los = useAnimatedStyle(() => ({ opacity: 0.34 * k.value }));
  const isik = useAnimatedStyle(() => ({ opacity: 0.25 + 0.6 * ates.value }));
  if (!var_) return null;
  const kanat = (ad: string) => <>
    <PerdeKanadi en={g} boy={boy} kivrim={6} bagli ad={ad} />
    <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, isik]}><PerdeKanadi en={g} boy={boy} kivrim={6} bagli ad={ad + "l"} isik /></Animated.View>
  </>;
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: 0, right: 0, top: 0, height: boy, overflow: "hidden" }}>
    <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: 0, height: boy * 0.42 }, los]}><LinearGradient colors={["#04040A", "rgba(4,4,10,0)"]} style={{ flex: 1 }} /></Animated.View>
    <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, sol]}>{kanat("ps")}</Animated.View>
    <Animated.View style={[{ position: "absolute", right: 0, top: 0 }, sag]}><View style={{ transform: [{ scaleX: -1 }] }}>{kanat("pd")}</View></Animated.View>
  </View>;
}

// ---------------------------------------------------------------- salondaki sıra

const SOFRA_EN = 66, SOFRA_BOY = 50, YUZ = 26;
/** Küçük sofra: bakır siniyi ortadaki mum aydınlatır, yüzler çevresinde. Yüzlerin üstüne hiçbir şey binmez. */
function KucukSofra({ kisiler, ates }: { kisiler: Plaka[]; ates: SharedValue<number> }) {
  const yer = kisiler.length === 1 ? [20] : kisiler.length === 2 ? [6, 34] : [0, 20, 40];
  const isik = useAnimatedStyle(() => ({ opacity: 0.45 + 0.5 * ates.value }));
  return <View style={{ width: SOFRA_EN, height: SOFRA_BOY }}>
    <Animated.View style={[{ position: "absolute", left: 0, top: 4, width: SOFRA_EN, height: SOFRA_BOY - 4 }, isik]}><Svg width={SOFRA_EN} height={SOFRA_BOY - 4}><Defs><RadialGradient id="ksi" cx="50%" cy="62%" r="52%"><Stop offset="0" stopColor="#FFC46A" stopOpacity="0.75" /><Stop offset="1" stopColor="#FF9A3C" stopOpacity="0" /></RadialGradient></Defs><Rect width={SOFRA_EN} height={SOFRA_BOY - 4} fill="url(#ksi)" /></Svg></Animated.View>
    <Svg width={SOFRA_EN} height={SOFRA_BOY} style={{ position: "absolute" }}>
      <Defs><RadialGradient id="kss" cx="50%" cy="40%" r="60%"><Stop offset="0" stopColor="#FFD58A" /><Stop offset="0.5" stopColor="#B06C2C" /><Stop offset="1" stopColor="#4A2710" /></RadialGradient></Defs>
      <Ellipse cx={33} cy={42.5} rx={29} ry={7} fill="#05050A" fillOpacity={0.55} /><Ellipse cx={33} cy={39} rx={27} ry={8} fill="#2C160A" /><Ellipse cx={33} cy={37.5} rx={26} ry={7.5} fill="url(#kss)" stroke="#E2B65A" strokeWidth={0.9} />
    </Svg>
    {kisiler.map((p, i) => <View key={p.hesap} style={{ position: "absolute", left: yer[i], top: kisiler.length === 3 && i !== 1 ? 6 : 1, zIndex: i === 1 ? 0 : 1, borderRadius: YUZ / 2, borderWidth: 1, borderColor: "#1B1008" }}><OdaYuzu p={p} boyut={YUZ - 2} ben={false} sus={null} /></View>)}
  </View>;
}
/** Çekilmiş perde: içeride kim, kaç kişi var belli olmaz; yalnız aralıktan sızan ışık. */
function KucukPerde({ ates }: { ates: SharedValue<number> }) {
  const isik = useAnimatedStyle(() => ({ opacity: 0.40 + 0.6 * ates.value })), y = 28;
  return <View style={{ width: SOFRA_EN, height: SOFRA_BOY, alignItems: "center" }}>
    <View style={{ width: 58, height: 46, marginTop: 2, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, overflow: "hidden", borderWidth: 1.2, borderColor: "#A9772E", backgroundColor: "#160B06" }}>
      <View style={{ position: "absolute", left: 0, top: 0 }}><PerdeKanadi en={y} boy={45} kivrim={4} bagli={false} ad="ks" /></View>
      <View style={{ position: "absolute", right: 0, top: 0, transform: [{ scaleX: -1 }] }}><PerdeKanadi en={y} boy={45} kivrim={4} bagli={false} ad="kd" /></View>
      <Animated.View style={[{ position: "absolute", left: 14, top: 8, width: 28, height: 40 }, isik]}><Svg width={28} height={40}><Defs><RadialGradient id="kpi" cx="50%" cy="86%" r="70%" fx="50%" fy="86%"><Stop offset="0" stopColor="#FFD27A" stopOpacity="0.95" /><Stop offset="0.25" stopColor="#FF9E3E" stopOpacity="0.5" /><Stop offset="1" stopColor="#FF8A2A" stopOpacity="0" /></RadialGradient></Defs><Path d="M14 2 15.300 36H12.700Z" fill="#FFE2A0" fillOpacity={0.9} /><Rect width={28} height={40} fill="url(#kpi)" /></Svg></Animated.View>
    </View>
  </View>;
}

/** Salonda tek ince sıra. Masa yoksa hiç görünmez; çoksa yana kayar. */
export function OzelMasaSirasi({ liste, rtl, t, ates, onAc }: { liste: OzelMasaSatiri[]; rtl: boolean; t: (k: string) => string; ates: SharedValue<number>; onAc: (masa: number) => void }) {
  if (!liste.length) return null;
  const ters = rtl ? { transform: [{ scaleX: -1 }] } : {};
  const yazi = (ad: string, alt: string | null, ikon: "zar" | "yaz" | null) => <View style={{ maxWidth: 112, gap: 1 }}>
    <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: "#FBEBC4", textAlign: hiza(rtl), ...GOLGE }}>{ad}</Text>
    {alt ? <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 4 }}>{ikon ? <Simge ad={ikon} boyut={14} renk="#E2B65A" /> : null}<Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 13, lineHeight: 16, color: "#D9C08A", ...GOLGE }}>{alt}</Text></View> : null}
  </View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t("onl.sl.ozelMasalar")} style={{ flexGrow: 0, height: 56, marginBottom: 4, ...ters }} contentContainerStyle={{ alignItems: "center", gap: 14, paddingHorizontal: 12 }}>
    <Text accessibilityRole="header" numberOfLines={2} style={{ maxWidth: 62, fontFamily: F.display, fontSize: 12.5, lineHeight: 15, color: "#E2B65A", textAlign: hiza(rtl), ...GOLGE, ...ters }}>{t("onl.sl.ozelMasalar")}</Text>
    {liste.map((s, i) => {
      const stil = { flexDirection: yon(rtl), alignItems: "center" as const, gap: 7, minHeight: 52, ...ters };
      if (s.gizli) return <View key={"g" + i} accessible accessibilityLabel={t("onl.sl.gizliOda")} style={stil}><KucukPerde ates={ates} />{yazi(t("onl.sl.gizliOda"), null, null)}</View>;
      const ad = applyParams(t("onl.sl.sofra"), [s.sahipAd]), alt = s.oyun ? t("onl.mo.oyun." + s.oyun) : t("onl.sl.sohbetErisim");
      return <Pressable key={s.masa} accessibilityRole="button" accessibilityLabel={applyParams(t("onl.sl.sofraErisim"), [ad, s.oturan, alt])} onPress={() => { hap("tap"); onAc(s.masa); }} style={({ pressed }) => [stil, { opacity: pressed ? 0.7 : 1 }]}>
        <KucukSofra kisiler={s.kisiler} ates={ates} />{yazi(ad, alt, s.oyun ? "zar" : "yaz")}
      </Pressable>;
    })}
  </ScrollView>;
}

// ---------------------------------------------------------------- sofraya bakma, yer isteme

/** Açık özel masada kimler var; yer iste ya da (çağrılıysan) otur. */
export function SofraPaneli({ oda, ozet, onGit }: { oda: HanOda; ozet: HanOzeti | null; onGit: (masa: number, ek: string) => void }) {
  const { t, rtl } = oda, acik = oda.panel === "sofra", no = oda.sofraNo;
  const satir = oda.d.ozelMasalar.find((s): s is AcikSatir => !s.gizli && s.masa === no);
  // Panel açıkken masa kapandı ya da perde çekildi: panel de kapanır.
  useEffect(() => { if (acik && !satir) oda.setPanel(null); }, [acik, !satir]); // eslint-disable-line react-hooks/exhaustive-deps
  const davetli = !!ozet?.masalar.some((m) => m.no === no && m.davetli), istedim = oda.istenen.has(no), ad = satir ? applyParams(t("onl.sl.sofra"), [satir.sahipAd]) : "";
  return <AltPanel acik={acik && !!satir} onKapat={() => oda.setPanel(null)} etiket={ad} rtl={rtl} t={t}>
    {satir ? <>
      <View style={{ gap: 3 }}>
        <Text accessibilityRole="header" style={baslikStil(rtl)}>{ad}</Text>
        <Text style={notStil(rtl)}>{satir.oyun ? applyParams(t("onl.sl.oyunSuruyor"), [t("onl.mo.oyun." + satir.oyun)]) : t("onl.sl.sohbetErisim")}</Text>
      </View>
      <View style={{ flexDirection: yon(rtl), alignItems: "flex-start", gap: 6 }}>
        {satir.kisiler.map((p) => <View key={p.hesap} style={{ width: 76, alignItems: "center", gap: 5 }}><OdaYuzu p={p} boyut={54} ben={false} /><Text numberOfLines={1} style={{ maxWidth: 76, fontFamily: F.serif, fontSize: 13, color: C.parchment }}>{p.ad}</Text></View>)}
        {satir.oturan > satir.kisiler.length ? <Text style={{ alignSelf: "center", fontFamily: F.display, fontSize: 16, color: C.goldBright }}>{`+${satir.oturan - satir.kisiler.length}`}</Text> : null}
      </View>
      {satir.dolu ? <Text style={notStil(rtl)}>{t("onl.sl.yerYok")}</Text>
        : davetli ? <AltinDugme etiket={satir.pay ? applyParams(t("onl.sl.oturPay"), [satir.pay]) : t("onl.sl.masayaOtur")} icon="ring" rtl={rtl} onPress={() => { oda.setPanel(null); onGit(no, `&otur=1&pay=${satir.pay}`); }} />
        : <>
          <Text style={notStil(rtl)}>{istedim ? `${t("onl.sl.yerIstendi")} ${t("onl.sl.yerIsteNot")}` : [t("onl.sl.yerIsteNot"), satir.pay ? applyParams(t("onl.sl.payin"), [satir.pay]) : ""].filter(Boolean).join(" ")}</Text>
          <Hata oda={oda} />
          <AltinDugme etiket={t("onl.sl.yerIste")} icon="ring" rtl={rtl} bekliyor={oda.bekliyor} kapali={!oda.acik || istedim} onPress={() => { void oda.yerIste(no); }} />
        </>}
    </> : null}
  </AltPanel>;
}

/** Bölüşülen masada ilk oturuş: tutar düğmede yazar, dokunmadan akçe çıkmaz. */
export function OturPaneli({ oda }: { oda: HanOda }) {
  const { t, rtl, borc, ozel } = oda, acik = oda.panel === "otur" && borc > 0, para = oda.o.yerlesim?.ben.para, yetmez = para !== undefined && para < borc;
  useEffect(() => { if (oda.panel === "otur" && !borc) oda.setPanel(null); }, [oda.panel, borc]); // eslint-disable-line react-hooks/exhaustive-deps
  return <AltPanel acik={acik} onKapat={() => oda.setPanel(null)} etiket={t("onl.sl.masayaOtur")} rtl={rtl} t={t}>
    <Text accessibilityRole="header" style={baslikStil(rtl)}>{ozel ? applyParams(t("onl.sl.sofra"), [ozel.sahipAd]) : ""}</Text>
    <Text style={notStil(rtl)}>{yetmez ? applyParams(t("onl.sl.akceYetmez"), [para]) : t("onl.sl.payNot")}</Text>
    <AltinDugme etiket={applyParams(t("onl.sl.oturPay"), [borc])} icon="ring" rtl={rtl} kapali={!oda.acik || yetmez} onPress={oda.payOtur} />
  </AltPanel>;
}

// ---------------------------------------------------------------- kurma

/** İki seçenekten biri (kim öder). */
function Secenek({ ad, alt, secili, kapali = false, onPress }: { ad: string; alt?: string; secili: boolean; kapali?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityLabel={[ad, alt].filter(Boolean).join(", ")} accessibilityState={{ checked: secili, disabled: kapali }} disabled={kapali} onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 8, paddingVertical: 6, borderWidth: secili ? 1.8 : 1, borderColor: secili ? C.goldBright : "rgba(226,182,90,0.35)", backgroundColor: secili ? "rgba(150,102,34,0.42)" : "rgba(14,10,6,0.55)", opacity: kapali ? 0.5 : pressed ? 0.75 : 1 })}>
    <Text style={{ fontFamily: F.display, fontSize: 14.5, color: secili ? C.goldBright : C.parchment, textAlign: "center" }}>{ad}</Text>
    {alt ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentDim, textAlign: "center" }}>{alt}</Text> : null}
  </Pressable>;
}

/** "Masa kur": kimi çağırırsın → kim öder → gizli mi → kur. */
export function KurPaneli({ oda, ozet, onYukle, onMasa }: { oda: HanOda; ozet: HanOzeti | null; onYukle: () => void; onMasa: (no: number, ek?: string) => void }) {
  const { t, rtl } = oda, acik = oda.panel === "masa";
  const [secili, setSecili] = useState<ReadonlySet<string>>(new Set()), [hepsi, setHepsi] = useState(false), [bolus, setBolus] = useState(false), [gizli, setGizli] = useState(false);
  useEffect(() => { if (acik) { setSecili(new Set()); setHepsi(false); setBolus(false); setGizli(false); } }, [acik]);
  const ucret = seciliKart(ozet)?.ucret, para = oda.o.yerlesim?.ben.para, yetmez = !!ucret && para !== undefined && para < ucret;
  // Ücret değiştiyse yeni tutar hemen okunur.
  useEffect(() => { if (acik && oda.panelHata) onYukle(); }, [acik, oda.panelHata]); // eslint-disable-line react-hooks/exhaustive-deps
  const digerleri = oda.kisiler.filter((p) => p.hesap !== oda.ben), davet = [...secili].filter((h) => oda.plakaBul(h));
  const degistir = (p: Plaka) => setSecili((s) => { const y = new Set(s); if (!y.delete(p.hesap) && y.size < MASA_KISI) y.add(p.hesap); return y; });
  // Pay aşağı yuvarlanır, küsurat kuranda kalır; yalnız gösterim, tahsil edilen payı sunucu hesaplar (han/masa-ucreti.ts masaPayi).
  const pay = ucret && davet.length ? Math.max(1, Math.floor(ucret / (davet.length + 1))) : 0, bolusur = bolus && pay > 0;
  return <AltPanel acik={acik} onKapat={() => oda.setPanel(null)} etiket={t("onl.sl.masaKur")} rtl={rtl} t={t}>
    <View style={{ gap: 3 }}>
      <Text accessibilityRole="header" style={baslikStil(rtl)}>{t("onl.sl.masaKur")}</Text>
      <Text style={notStil(rtl)}>{t("onl.sl.masaKurNot")}</Text>
    </View>
    {digerleri.length ? <View style={{ gap: 10 }}>
      <Baslik2 metin={t("onl.sl.kimiCagir")} rtl={rtl} ust={0} />
      {hepsi ? <ScrollView nestedScrollEnabled style={{ maxHeight: 250, marginHorizontal: -8 }} contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 8 }}><KisiIzgarasi kisiler={digerleri} secili={secili} rtl={rtl} onSec={degistir} /></ScrollView>
        : <><KisiIzgarasi kisiler={digerleri.slice(0, 8)} secili={secili} rtl={rtl} onSec={degistir} />{digerleri.length > 8 ? <CizgiDugme etiket={applyParams(t("onl.sl.hepsi"), [digerleri.length])} rtl={rtl} kucuk onPress={() => setHepsi(true)} /> : null}</>}
    </View> : <Text style={notStil(rtl)}>{t("onl.sl.kimseYok")}</Text>}
    {ucret ? <View style={{ gap: 9 }}>
      <Baslik2 metin={t("onl.sl.kimOder")} rtl={rtl} ust={0} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: yon(rtl), gap: 10 }}>
        <Secenek ad={t("onl.sl.benOderim")} secili={!bolusur} onPress={() => setBolus(false)} />
        <Secenek ad={t("onl.sl.boluselim")} alt={pay ? applyParams(t("onl.sl.kisiBasi"), [pay]) : undefined} secili={bolusur} kapali={!pay} onPress={() => setBolus(true)} />
      </View>
      {/* Satır boşken de yerini tutar: seçim değişince sayfa zıplamaz. */}
      <Text accessible={bolusur || !pay} style={notStil(rtl)}>{bolusur ? applyParams(t("onl.sl.boluseNot"), [pay]) : pay ? " " : t("onl.sl.boluseBos")}</Text>
    </View> : null}
    <Satir simge="perde" ad={t("onl.sl.gizliOda")} alt={t("onl.sl.gizliNot")} rtl={rtl} anahtar={gizli} onPress={() => setGizli(!gizli)} />
    <Hata oda={oda} />
    <View style={{ gap: 8 }}>
      <AltinDugme etiket={ucret === undefined ? t("onl.sl.masaKur") : ucret ? applyParams(t("onl.sl.kurUcret"), [ucret]) : t("onl.sl.kurUcretsiz")} icon="ring" rtl={rtl} bekliyor={oda.bekliyor} kapali={!oda.acik || ucret === undefined || yetmez}
        onPress={() => { if (ucret !== undefined) void oda.masaKur({ davet, ucret, bolus: bolusur, gizli }).then((n) => { if (n !== null) onMasa(n, "&otur=1"); }); }} />
      <Text style={notStil(rtl)}>{ucret === undefined ? t("onl.sl.ucretYok") : yetmez ? applyParams(t("onl.sl.akceYetmez"), [para!]) : ucret ? t("onl.sl.iadeYok") : t("onl.sl.kendiHanin")}</Text>
      {ucret === undefined ? <CizgiDugme etiket={t("onl.yenidenDene")} rtl={rtl} kucuk onPress={onYukle} /> : null}
    </View>
  </AltPanel>;
}
