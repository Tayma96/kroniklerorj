// Günün sonu. Zaferde ganimet düştüğü yerden kalkıp panodaki yerine konur ve payın kararı verilir;
// yenilgide alacakaranlık iner, dönmeyenlerin düştüğü yerlerde kandiller yanar. Meydan arkada olduğu gibi durur.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { bekleyenPay, playerArmyWar, type GameState } from "./game";
import { type Sim } from "./meydan-sim";
import { ganimetParcalari, ParcaResim, PayKararlari, PaySonucu, type Parca } from "./ganimet-ui";
import { applyParams, useI18n } from "./i18n";
import { hap } from "./haptics";
import { playClash, playCoin, playEffect, playHooves, playLock, playShield, playSneak } from "./sound";
import { GameButton } from "./ui";
import { C, F } from "./theme";

type Nokta = [number, number];
/** Ekran noktaları: düşen er, düşen at, devrilen sancak, ordugâh ve bizden düşenler. */
export interface Kaynak { er: Nokta[]; at: Nokta[]; sancak: Nokta[]; ordugah: Nokta[]; biz: Nokta[] }
const ADET: Record<Parca, number> = { silah: 3, zirh: 2, at: 2, esir: 1, ordugah: 2, sancak: 1 }, ARA = 190, UCUS = 880;
const SES: Record<Parca, () => void> = { silah: playClash, zirh: playShield, at: playHooves, esir: playLock, ordugah: playCoin, sancak: playSneak };

export function Akibet({ sim, state, apply, rol, sade, onde, kaynak, en, boy, alt, ust, cik }: { sim: Sim; state: GameState; apply: (f: (s: GameState) => GameState) => void; rol: string; sade: boolean; onde: boolean; kaynak: () => Kaynak; en: number; boy: number; alt: number; ust: number; cik: () => void }) {
  const { t, rtl } = useI18n(), tp = (k: string, p: (string | number)[]) => applyParams(t(k), p), m = playerArmyWar(state)?.meydan, kayit = m?.son, son = sim.son!, g = son.galip, gan = g === "biz" ? m?.gan : undefined;
  const parca = useMemo(() => gan ? ganimetParcalari(gan) : [], [gan]), yer = useRef(kaynak()).current, manga = kayit?.manga, bey = kayit?.bey, emirli = !!bey && (rol === "birlik" || rol === "kol"), dus = kayit?.dusen || [0, 0];
  const [kondu, setKondu] = useState<Partial<Record<Parca, number>>>({}), [bitti, setBitti] = useState(sade || !parca.length), [yuva, setYuva] = useState<Partial<Record<Parca, Nokta>>>({}), ref = useRef<Partial<Record<Parca, View | null>>>({});
  const ucan = useMemo(() => { const say: Partial<Record<Parca, number>> = {}; return parca.flatMap(([k, n]) => Array.from({ length: Math.min(ADET[k], n) }, (_, i) => ({ k, i }))).map((q, i) => { const l = yer[q.k === "at" ? "at" : q.k === "sancak" ? "sancak" : q.k === "ordugah" ? "ordugah" : "er"], h = l.length ? l : yer.er, no = say[q.k] = (say[q.k] || 0) + 1; return { ...q, no: i, p: h.length ? h[(no * 7 + q.k.length * 3) % h.length] : [en / 2, ust + 120] as Nokta }; }); }, [parca, yer, en, ust]);
  const olc = (k: Parca) => requestAnimationFrame(() => ref.current[k]?.measureInWindow((x, y, w, h) => { if (w) setYuva(q => q[k] && Math.abs(q[k]![0] - x - w / 2) < 1 && Math.abs(q[k]![1] - y - h / 2) < 1 ? q : { ...q, [k]: [x + w / 2, y + h / 2] }); }));
  // Pano yerine otururken yuvalar da kayar: ölçü iniş anında tazelenir
  useEffect(() => { if (bitti) return; const id = setTimeout(() => parca.forEach(q => olc(q[0])), 380); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const topla = useCallback(() => { setBitti(b => { if (!b) hap("selection"); return true; }); }, []);
  const indi = useCallback((k: Parca) => { setKondu(q => ({ ...q, [k]: (q[k] || 0) + 1 })); }, []), calan = useRef(new Set<Parca>());
  const kon = useCallback((k: Parca, sonuncu: boolean) => { indi(k); if (!calan.current.has(k)) { calan.current.add(k); SES[k](); } hap(k === "sancak" ? "heavy" : "selection"); if (sonuncu) setBitti(true); }, [indi]);
  useEffect(() => { if (g === "dusman" && !sade) { const id = setTimeout(() => playEffect("ney_nefes"), 900); return () => clearTimeout(id); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const kol = useMemo(() => { const biz = sim.b.filter(b => !b.yan), top = biz.reduce((a, b) => a + b.vurdu, 0); return top > 0 ? Math.round(100 * biz.reduce((a, b) => a + (b.oyuncu ? b.vurdu : 0), 0) / top) : 0; }, [sim]);
  const ozel = manga && manga[2] ? tp("cm.s.tasi", [manga[2]]) : emirli && bey![0] === bey![1] ? t("cm.s.uydu") : emirli && kayit?.inisiyatif ? t("cm.s.iyi") : emirli && kayit?.kirik ? t("cm.s.azar") : "";
  const yara = manga && manga[3] ? tp("cm.s.yara", [manga[3]]) : "", yarali = !!yara || !!kayit?.kirik;
  const cumle = g === "biz" ? ozel || t("md.son.biz.a") : g === "dusman" ? tp("sv.donmeyen", [dus[0]]) : ozel || t("md.son.yok.a");
  const altin = g === "biz" ? yara || (emirli && kol > 0 ? tp("sv.kolun", [kol]) : gan ? t(gan.ordugah ? "sv.nereden" : "sv.nereden2") : "") : g === "dusman" ? ozel && !yarali ? ozel : t(son.sebep === "boru" && rol === "ordu" ? "sv.adim.boru" : yarali ? "sv.adim.yara" : "sv.adim") : "";
  const bedel = m?.bedel ? [m.bedel.at ? tp("sv.yitik.at", [m.bedel.at]) : m.bedel.esya ? tp("sv.yitik.esya", [t("it." + m.bedel.esya)]) : "", m.bedel.esir ? t("sv.esir.kisa") : ""].filter(Boolean) : [];
  const bekler = !!bekleyenPay(state), secti = !!m?.karar && !!m.pay;
  return <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
    {g === "dusman" && <Kandiller yer={yer.biz} kayip={dus[0]} sade={sade} onde={onde} en={en} ust={ust} dip={boy - alt - 250} />}
    {!bitti && <Pressable style={StyleSheet.absoluteFill} onPress={topla} accessible={false} />}
    <Belir sade={sade} ms={340} kay={26} dokun={bitti ? undefined : topla} style={[S.pano, { bottom: alt, maxHeight: boy - alt - ust }]}><ScrollView bounces={false} contentContainerStyle={S.ic} showsVerticalScrollIndicator={false}>
      <View accessibilityLiveRegion="polite" style={{ gap: 3 }}>
        <Text accessibilityRole="header" style={[S.baslik, { color: g === "biz" ? C.goldBright : g === "dusman" ? C.parchment : C.parchment }]}>{t("md.son." + g)}</Text>
        {g !== "dusman" && <Text style={S.ozet}>{tp("cm.ozet", dus)}</Text>}
      </View>
      {parca.length > 0 && <View style={[S.raf, { flexDirection: rtl ? "row-reverse" : "row" }]}>{parca.map(([k, n]) => { const say = Math.min(ADET[k], n), u = bitti ? 1 : (kondu[k] || 0) / say; return <Yuva key={k} ad={k} sayi={k === "sancak" ? "" : String(Math.round(n * u))} dolu={u > 0} vurus={bitti ? 0 : kondu[k] || 0} etiket={k === "sancak" ? t("sv.g.sancak") : `${n} ${t("sv.g." + k)}`} bagla={v => { ref.current[k] = v; }} olc={() => olc(k)} sade={sade} />; })}</View>}
      <Text style={S.satir}>{cumle}</Text>
      {bedel.map(x => <Text key={x} style={[S.satir, { color: C.ember, fontSize: 16, lineHeight: 21 }]}>{x}</Text>)}
      {!!altin && !bedel.length && !(bekler && boy < 700) && <Text style={[S.satir, { color: C.gold, fontSize: 15, lineHeight: 20 }]}>{altin}</Text>}
      {bekler ? <Karar acik={bitti} sade={sade}><PayKararlari state={state} apply={apply} oldu={topla} /></Karar> : <>
        {secti && <Belir sade={sade} ms={260} style={S.sonuc}><PaySonucu state={state} /></Belir>}
        <GameButton icon="banner" rtl={rtl} onPress={cik}><Text style={S.dugme}>{t("cm.don2")}</Text></GameButton>
      </>}
    </ScrollView></Belir>
    {!bitti && ucan.map(q => yuva[q.k] ? <Ucan key={q.k + q.i} ad={q.k} bas={q.p} son={yuva[q.k]!} no={q.no} sonuncu={q.no === ucan.length - 1} kon={kon} /> : null)}
  </View>;
}
/** Yumuşak giriş: saydamlık ve istenirse aşağıdan kısa bir kayış. Sade modda hemen yerindedir. */
function Belir({ sade, ms, bekle = 0, kay = 0, dokun, style, children }: { sade: boolean; ms: number; bekle?: number; kay?: number; dokun?: () => void; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const g = useSharedValue(sade ? 1 : 0); useEffect(() => { if (!sade) g.value = withDelay(bekle, withTiming(1, { duration: ms, easing: Easing.out(Easing.quad) })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: g.value, transform: [{ translateY: (1 - g.value) * kay }] }));
  return <Animated.View style={[style, st]} onTouchStart={dokun}>{children}</Animated.View>;
}
/** Ganimet rafa inmeden soru sorulmaz: kararın yeri baştan ayrılıdır, son parça konunca (ya da dokununca) belirir. */
function Karar({ acik, sade, children }: { acik: boolean; sade: boolean; children: ReactNode }) {
  const g = useSharedValue(acik ? 1 : 0.26); useEffect(() => { if (acik) g.value = sade ? 1 : withTiming(1, { duration: 260 }); }, [acik, sade, g]);
  const st = useAnimatedStyle(() => ({ opacity: g.value }));
  return <Animated.View style={st} pointerEvents={acik ? "auto" : "none"} accessibilityElementsHidden={!acik} importantForAccessibility={acik ? "auto" : "no-hide-descendants"}>{children}</Animated.View>;
}
/** Raftaki yer: parça gelene dek karaltısı durur, konunca hafifçe yaylanır. */
function Yuva({ ad, sayi, dolu, vurus, etiket, bagla, olc, sade }: { ad: Parca; sayi: string; dolu: boolean; vurus: number; etiket: string; bagla: (v: View | null) => void; olc: () => void; sade: boolean }) {
  const b = useSharedValue(1); useEffect(() => { if (vurus && !sade) b.value = withSequence(withTiming(1.16, { duration: 70 }), withSpring(1, { damping: 9, stiffness: 240 })); }, [vurus, b, sade]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: b.value }] }));
  return <View accessible accessibilityLabel={etiket} style={S.yuva}><View ref={bagla} onLayout={olc} collapsable={false}><Animated.View style={st}><ParcaResim ad={ad} boy={50} golge={!dolu} /></Animated.View></View><Text style={S.sayi} maxFontSizeMultiplier={1.3}>{sayi || " "}</Text></View>;
}
/** Topraktan kalkar, kavis çizip rafa iner. */
function Ucan({ ad, bas, son, no, sonuncu, kon }: { ad: Parca; bas: Nokta; son: Nokta; no: number; sonuncu: boolean; kon: (k: Parca, s: boolean) => void }) {
  const p = useSharedValue(0), buyuk = ad === "sancak" || ad === "at" ? 62 : 52, [x0, y0] = bas, [x1, y1] = son, yan = (no % 2 ? 1 : -1) * 34;
  useEffect(() => { p.value = withDelay(no * ARA, withTiming(1, { duration: UCUS, easing: Easing.linear })); const id = setTimeout(() => kon(ad, sonuncu), no * ARA + UCUS); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, p.value / 0.34), kk = 1 - (1 - k) * (1 - k), h = Math.max(0, (p.value - 0.34) / 0.66), u = h * h * (3 - 2 * h), a = x0, b = y0 - 26 * kk, cx = (x0 + x1) / 2 + yan, cy = Math.min(y0, y1) - 46, v = 1 - u;
    return { opacity: p.value <= 0 ? 0 : Math.min(1, k * 2.2), transform: [{ translateX: v * v * a + 2 * v * u * cx + u * u * x1 - buyuk / 2 }, { translateY: v * v * b + 2 * v * u * cy + u * u * y1 - buyuk / 2 }, { rotate: `${interpolate(p.value, [0, 0.34, 0.75, 1], [-38, -6, 10, 0]) * (yan > 0 ? 1 : -1)}deg` }, { scale: (0.35 + 0.65 * kk) * (1 - 0.1 * u) }] };
  });
  return <Animated.View pointerEvents="none" style={[S.ucan, st]}><ParcaResim ad={ad} boy={buyuk} /></Animated.View>;
}
/** Alacakaranlık ve kandiller: her biri bizden birkaç erin düştüğü yerdedir. */
function Kandiller({ yer, kayip, sade, onde, en, ust, dip }: { yer: Nokta[]; kayip: number; sade: boolean; onde: boolean; en: number; ust: number; dip: number }) {
  const l = useMemo(() => { const c: Nokta[] = [], hedef = Math.max(5, Math.min(18, Math.round(kayip / 9))); for (const p of yer) { if (c.length >= hedef) break; if (p[0] < 14 || p[0] > en - 14 || p[1] < ust - 20 || p[1] > dip || c.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 25)) continue; c.push(p); } return c.sort((a, b) => a[1] - b[1]); }, [yer, kayip, en, ust, dip]);
  const a = useSharedValue(0.9), b = useSharedValue(1);
  useEffect(() => { if (sade || !onde) { a.value = 0.95; b.value = 0.95; return; } const s = (v: SharedValue<number>, l: [number, number][]) => { v.value = withRepeat(withSequence(...l.map(([h, ms]) => withTiming(h, { duration: ms, easing: Easing.inOut(Easing.quad) }))), -1); }; s(a, [[1, 420], [0.82, 260], [0.95, 380], [0.86, 520]]); s(b, [[0.84, 360], [1, 540], [0.9, 240], [0.97, 460]]); }, [sade, onde, a, b]);
  return <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
    <Belir sade={sade} ms={1600} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(9,12,28,0.56)" }]} />
    {l.map((p, i) => <Kandil key={i} yer={p} ms={sade ? 0 : 700 + i * 170} oy={i % 2 ? a : b} />)}
  </View>;
}
function Kandil({ yer, ms, oy }: { yer: Nokta; ms: number; oy: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: oy.value, transform: [{ scale: 0.92 + 0.08 * oy.value }] }));
  return <Belir sade={!ms} bekle={ms} ms={650} style={{ position: "absolute", left: yer[0] - 42, top: yer[1] - 42 }}><Animated.View style={st}><Svg width={84} height={84} viewBox="0 0 84 84">
    <Defs><RadialGradient id="isik" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFC56B" stopOpacity="0.62" /><Stop offset="0.35" stopColor="#E88A35" stopOpacity="0.26" /><Stop offset="1" stopColor="#B4521C" stopOpacity="0" /></RadialGradient></Defs>
    <Ellipse cx={42} cy={46} rx={41} ry={27} fill="url(#isik)" /><Path d="M35.500 45q6.500 5 13 0l-1.700 4.200q-4.800 2-9.600 0z" fill="#5A3419" /><Path d="M35.500 45q6.500-2.400 13 0q-6.500 4-13 0z" fill="#8A5528" /><Path d="M42 33.500c3 4 3.600 6.200 2.500 9-1 2-4 2-5 0-1.100-2.600.2-5.200 2.500-9z" fill="#FFB347" /><Path d="M42 38c1.500 2 1.600 3.200 1 4.700-.5 1-1.600 1-2.100 0-.5-1.400 0-2.800 1.100-4.700z" fill="#FFF3CF" />
  </Svg></Animated.View></Belir>;
}
const S = StyleSheet.create({
  pano: { position: "absolute", left: 10, right: 10, backgroundColor: "rgba(20,13,7,0.94)", borderColor: C.gold, borderWidth: 1, borderRadius: 14, overflow: "hidden" }, ic: { paddingHorizontal: 14, paddingVertical: 14, gap: 9 },
  baslik: { fontFamily: F.display, fontSize: 25, lineHeight: 33, textAlign: "center" }, ozet: { fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchmentDim, textAlign: "center" },
  raf: { justifyContent: "center", borderRadius: 10, backgroundColor: "rgba(0,0,0,0.34)", borderWidth: 1, borderColor: C.border, paddingVertical: 6, paddingHorizontal: 2 }, yuva: { flex: 1, maxWidth: 66, minWidth: 0, alignItems: "center" }, sayi: { fontFamily: F.display, fontSize: 17, lineHeight: 22, color: C.parchment },
  satir: { fontFamily: F.serif, fontSize: 17, lineHeight: 23, color: C.parchment, textAlign: "center" }, sonuc: { paddingHorizontal: 6 }, ucan: { position: "absolute", left: 0, top: 0 }, dugme: { fontFamily: F.display, fontSize: 16, color: C.inkOnGold, textAlign: "center" },
});
