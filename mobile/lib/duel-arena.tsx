// Dövüş arenası: motorun yazdığı son turu (SonVurus) canlandırır; sonucu hiç etkilemez, her an atlanabilir.
// Tek saat (`saat`, gerçek ms) bütün hareketi sürer; duraklama ve ağır çekim koreografinin zaman çizgisindedir.
// Atlas varsa (lib/dovus-figur.ts) işlenmiş kareler, yoksa mafsallı tasvir (lib/dovus-tasvir.tsx) çizilir.
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Defs, Ellipse, G, RadialGradient, Stop } from "react-native-svg";
import type { SonVurus } from "./combat";
import { adimAni, adimBul, DUNYA, dusukAni, evre, GARD, gercekAni, govdeAni, ilkMeydan, kapidanCik, kapiyaGit, karistir, klipKaresi, koreografi, niyetKaresi, niyetPozu, oyunAni, pozAni, tarafPozu, type Koreografi, type Meydan, type Temas, type TemasTuru, type YonTaraf } from "./dovus-koreografi";
import { vurusKlibi, figurBul, figurSeti, type FigurKaydi, type FigurKlibi, type FigurTarafi } from "./dovus-figur";
import { kapiYeri, klipBul, turKlibi, type KlipKaydi } from "./dovus-klip";
import { DovusKlip } from "./dovus-klip-ui";
import { silahNoktasi, Tasvir, VURUS_MESAFE, type ElSilah, type FigurHali } from "./dovus-tasvir";
import { OYUNCU_KIYAFET, type Kiyafet, type Mekan } from "./dovus-mekan";
import { hap } from "./haptics";
import { playBeast, playClash, playSneak, playThud } from "./sound";
import { useSadeMod } from "./use-sade-mod";
import { useCanli } from "./use-canli";
import { C, F } from "./theme";

export type { ElSilah } from "./dovus-tasvir";
type Saldiri = "hamle" | "savustur" | "ozel";
export interface ArenaNiyet { gorunen: Saldiri; oteki: Saldiri | null }
export interface ArenaTaraf {
  ad: string; can: number; azami: number; silah: ElSilah; kiyafet?: Kiyafet;
  kadin?: boolean; kalkan?: boolean; zirhli?: boolean; ikiElli?: boolean; agir?: boolean; ustunluk?: number; nefes?: number; nefesAzami?: number;
  durus?: -1 | 0 | 1; // savunmacı / dengeli / saldırgan: beden duruşu değişir
}
export interface ArenaProps {
  genislik: number; yukseklik: number; mekan: Mekan; sol: ArenaTaraf; sag: ArenaTaraf;
  no: number; vurus?: SonVurus | null; bitti: YonTaraf | null; // `no` değişince `vurus` canlanır; `bitti`: yere düşen taraf
  niyet?: ArenaNiyet | null; // hareket bitince rakibin duruşunda belirir
  sayisiz?: boolean; // temsili sahne: can ve hasar sayısı yazılmaz (sunucu yalnız kazananı bildirir)
  sonCan?: number | null; onHazir?: () => void; // sonCan: kayda geçen can (dövüş bitince) · onHazir: ilk kare çizilebilir
  atla?: number; // değişince oynayan hareket hemen sonuna sarılır
  onTemas?: () => void; onBitti?: () => void; // ilk temasta (metin satırı) ve hareket bitince (düğmeler)
}

const BOS_NIYET = { gorunen: "hamle" as Saldiri, oteki: null as Saldiri | null, var: false };
const ATLA_MS = 110;

// Temasın sesi ve titreşimi türüne göre ayrıdır (hepsi var olan sesler).
function temasSesi(t: Temas, bitiris: boolean) {
  switch (t.tur) {
    case "celik": playClash(); break;
    case "zirh": playClash(); playThud(); break;
    case "kalkan": case "et": if (bitiris) playClash(); playThud(); break; // bitiriş: çelik ve tok darbe birlikte
    case "pence": playBeast(); break;
    default: playSneak(); break;
  }
  hap(t.tur === "bosluk" ? "selection" : t.agir ? "heavy" : t.kim === "sag" ? "tap" : "advance");
}

/** Temasın kıvılcımı: çelik beyaz-sarı, zırh turuncu, kalkan ahşap, et toz, pençe üç çizik, boşluk rüzgâr izi. */
const TUR: Record<TemasTuru, { on: string; arka: string; adet: number; halka: string }> = {
  celik: { on: "#FFF6D0", arka: "#FFC24A", adet: 12, halka: "#FFE9A8" }, zirh: { on: "#FFD9A0", arka: "#F07A2A", adet: 9, halka: "#C9CED2" },
  kalkan: { on: "#D9A766", arka: "#7A4A20", adet: 8, halka: "#A97B45" }, et: { on: "#FFE9C4", arka: "#B5402C", adet: 9, halka: "#E8CFA0" },
  pence: { on: "#F6E9CC", arka: "#A33B2A", adet: 5, halka: "#C8B089" }, bosluk: { on: "#FFFFFF", arka: "#D7DEE2", adet: 0, halka: "#D7DEE2" },
};
const sac = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9631.17; return v - Math.floor(v); };
const Yildiz = memo(function Yildiz({ tur, tohum, buyuk, altin }: { tur: TemasTuru; tohum: number; buyuk: boolean; altin: boolean }) {
  const r = TUR[tur], ucu = buyuk ? 46 : 34;
  const cizgi = Array.from({ length: r.adet }, (_, i) => {
    const a = (i / r.adet) * Math.PI * 2 + sac(tohum, i) * 0.6, b = 9 + sac(tohum, i + 20) * 7, s = b + 8 + sac(tohum, i + 40) * (ucu - 17), w = 1.1 + sac(tohum, i + 60) * 1.6;
    const c = Math.cos(a), d = Math.sin(a);
    return <Path key={i} d={`M${c * b - d * w} ${d * b + c * w} L${c * s} ${d * s} L${c * b + d * w} ${d * b - c * w} Z`} fill={altin || i % 3 === 0 ? (altin ? "#FFE07A" : r.arka) : r.on} />;
  });
  return <Svg width={104} height={104} viewBox="-52 -52 104 104">
    {tur === "pence" ? <Path d="M-22 -26 Q4 -4 12 28 M-10 -30 Q16 -8 24 22 M-32 -18 Q-8 2 -2 32" fill="none" stroke={r.on} strokeWidth="4" strokeLinecap="round" />
      : tur === "bosluk" ? <Path d="M-40 -28 Q8 -34 30 24 Q2 -18 -40 -28 Z" fill="#FFFFFF" opacity={0.55} />
      : <G>{cizgi}{(tur === "celik" || tur === "zirh") && <Path d="M0 -24 L4 -4 L24 0 L4 4 L0 24 L-4 4 L-24 0 L-4 -4 Z" fill={altin ? "#FFF0B0" : r.on} />}</G>}
  </Svg>;
});
const Kivilcim = memo(function Kivilcim({ t, an, saat, x, y, tohum, altin }: { t: Temas; an: number; saat: SharedValue<number>; x: number; y: number; tohum: number; altin: boolean }) {
  const yon = t.kim === "sol" ? -1 : 1, omur = t.agir ? 420 : 300, r = TUR[t.tur];
  const parla = useAnimatedStyle(() => { const u = (saat.value - an) / omur; return { opacity: u < 0 || u >= 1 ? 0 : u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75, transform: [{ rotate: `${(tohum % 7) * 9}deg` }, { scaleX: yon }, { scale: (t.agir ? 0.95 : 0.7) + Math.sqrt(Math.max(0, Math.min(1, u))) * (t.agir ? 0.75 : 0.5) }] }; });
  const halka = useAnimatedStyle(() => { const u = (saat.value - an) / (omur + 120); return { opacity: u < 0 || u >= 1 || t.tur === "bosluk" ? 0 : (1 - u) * 0.7, transform: [{ scale: 0.25 + Math.max(0, u) * (t.agir ? 1.35 : 0.9) }] }; });
  const cekirdek = useAnimatedStyle(() => { const u = (saat.value - an) / 130; return { opacity: u < 0 || u >= 1 || t.tur === "bosluk" ? 0 : 1 - u * u, transform: [{ scale: (t.agir ? 1.2 : 0.8) * (0.7 + Math.max(0, u) * 0.6) }] }; });
  return <View pointerEvents="none" style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
    <Animated.View style={[{ position: "absolute", left: -13, top: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: altin ? "#FFE27A" : r.on }, cekirdek]} />
    <Animated.View style={[{ position: "absolute", left: -40, top: -40, width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: r.halka }, halka]} />
    <Animated.View style={[{ position: "absolute", left: -52, top: -52 }, parla]}><Yildiz tur={t.tur} tohum={tohum} buyuk={t.agir} altin={altin} /></Animated.View>
    {t.tur !== "bosluk" && [0, 1, 2, 3].map((i) => <Zerre key={i} i={i} an={an} saat={saat} yon={t.kim === "iki" ? (i % 2 ? 1 : -1) : yon} tohum={tohum} renk={i % 2 ? r.on : r.arka} />)}
  </View>;
});
function Zerre({ i, an, saat, yon, tohum, renk }: { i: number; an: number; saat: SharedValue<number>; yon: number; tohum: number; renk: string }) {
  const vx = yon * (40 + sac(tohum, i) * 90), vy = -(50 + sac(tohum, i + 9) * 90), b = 3 + sac(tohum, i + 5) * 2.5;
  const st = useAnimatedStyle(() => { const s = (saat.value - an) / 1000; return { opacity: s < 0 || s > 0.5 ? 0 : 1 - s / 0.5, transform: [{ translateX: vx * s }, { translateY: vy * s + 420 * s * s }] }; });
  return <Animated.View style={[{ position: "absolute", width: b, height: b, borderRadius: b / 2, backgroundColor: renk }, st]} />;
}
/** Ayak ucunda toz: ağır temasta ve düşüşte kalkar. */
function Toz({ an, saat, x, y, renk, buyuk }: { an: number; saat: SharedValue<number>; x: number; y: number; renk: string; buyuk: boolean }) {
  const st = useAnimatedStyle(() => { const u = (saat.value - an) / 620; return { opacity: u < 0 || u >= 1 ? 0 : (1 - u) * 0.5, transform: [{ translateY: -u * 10 }, { scale: 0.4 + Math.max(0, u) * (buyuk ? 1.5 : 1) }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - 44, top: y - 20 }, st]}>
    <Svg width={88} height={30} viewBox="0 0 88 30"><Ellipse cx="22" cy="20" rx="17" ry="8" fill={renk} /><Ellipse cx="45" cy="15" rx="21" ry="12" fill={renk} opacity={0.8} /><Ellipse cx="67" cy="20" rx="17" ry="8" fill={renk} /></Svg>
  </Animated.View>;
}
/** Silahın izi: savuruşta yay, saplamada çizgi; temasın hemen öncesinde görünüp söner. Ucu silahın ucundadır. */
function Iz({ an, saat, x, y, ters, agir, sapla, aci, renk }: { an: number; saat: SharedValue<number>; x: number; y: number; ters: boolean; agir: boolean; sapla: boolean; aci: number; renk: string }) {
  const st = useAnimatedStyle(() => { const s = saat.value - an; return { opacity: s < -95 || s > 190 ? 0 : s < 0 ? (s + 95) / 95 * 0.9 : (1 - s / 190) * 0.9, transform: [{ scaleX: ters ? -1 : 1 }, { rotate: sapla ? `${aci}deg` : `${Math.min(0, s) * 0.45}deg` }] }; });
  const b = agir ? 128 : 100;
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - b / 2 - (sapla ? 0 : (ters ? -0.4 : 0.4) * b), top: y - b / 2 - (sapla ? 0 : 0.14 * b) }, st]}>
    <Svg width={b} height={b} viewBox="-50 -50 100 100">{sapla ? <Path d="M-50 -2 L0 -4.5 L6 0 L0 4.5 L-50 2 Z" fill="#FFFFFF" opacity={0.75} />
      : <G><Path d="M-24 -40 Q30 -40 40 14 Q18 -22 -24 -40 Z" fill={renk} opacity={0.8} /><Path d="M-10 -38 Q30 -32 40 14" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity={0.9} /></G>}</Svg>
  </Animated.View>;
}
function Ok({ an, saat, x0, x1, y }: { an: number; saat: SharedValue<number>; x0: number; x1: number; y: number }) {
  const st = useAnimatedStyle(() => { const u = (saat.value - an + 110) / 110; return { opacity: u < 0 || u > 1.02 ? 0 : 1, transform: [{ translateX: x0 + (x1 - x0) * Math.max(0, Math.min(1, u)) }, { scaleX: x1 < x0 ? -1 : 1 }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: -20, top: y - 4 }, st]}><Svg width={40} height={8} viewBox="0 0 40 8"><Path d="M0 4 H34" stroke="#E9D8B0" strokeWidth="1.8" /><Path d="M32 0 L40 4 L32 8 Z" fill="#E4E8EA" /><Path d="M0 0 L7 4 L0 8 Z" fill="#B34A34" /></Svg></Animated.View>;
}
/** Temasta yükselen sayı. Sade modda yerinde durur. */
function Sayi({ n, an, omur, saat, x, y, kendi, sade }: { n: number; an: number; omur: number; saat: SharedValue<number>; x: number; y: number; kendi: boolean; sade: boolean }) {
  const st = useAnimatedStyle(() => { const u = (saat.value - an) / omur; if (sade) return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] }; return { opacity: u < 0 ? 0 : u > 1 ? 0 : u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1, transform: [{ translateY: -Math.min(1, Math.max(0, u)) * 18 }, { scale: u < 0.12 ? 0.6 + Math.max(0, u) * 6 : 1.32 - Math.min(0.32, (u - 0.12) * 2) }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - 40, top: y, width: 80, alignItems: "center" }, st]}>
    <Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: 24, color: kendi ? "#FF8A74" : "#FFE08A", textShadowColor: "#000", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }}>−{n}</Text>
  </Animated.View>;
}

interface KareProps { kayit: FigurKaydi; yuk: number; zemin: number; kor: SharedValue<Koreografi | null>; saat: SharedValue<number>; soluk: SharedValue<number>; taraf: YonTaraf; hal: SharedValue<FigurHali>; niyet: SharedValue<typeof BOS_NIYET>; niyetAc: SharedValue<number>; sade: boolean; yuklendi: () => void }
/** Atlas figürü: klip karesi saatten seçilir; gard döngüsü solukla akar, niyet rakibin hazırlanma karesinde durur. */
const Atlas = memo(function Atlas({ kayit, yuk, zemin, kor, saat, soluk, taraf, hal, niyet, niyetAc, sade, yuklendi }: KareProps) {
  const o = yuk / 124 / (kayit.ayakY / 134); // tasvirle aynı boyda dursun
  const G_ = kayit.kareG * o, Y_ = kayit.kareY * o, k = kayit.klipler, sutun = kayit.sutun;
  const son = Math.max(...Object.values(k).map((x) => (x ? x.ilk + x.adet : 0)));
  // Klibi olmayan düşüş gövdeyle anlatılır (yarım set de sahneye çıkar); bekleyen figür soluk alır, donmaz.
  const dususVar = !!k.dusus, kok = useAnimatedStyle(() => { const h = hal.value, nefes = Math.sin(soluk.value * Math.PI); return { transform: [{ translateX: h.x }, { translateY: dususVar ? 0 : h.y - zemin - Math.abs(h.don) * yuk * 0.0011 }, { rotate: `${(dususVar ? 0 : h.don) + (h.don ? 0 : (taraf === "sol" ? 0.7 : -0.7) * nefes)}deg` }, { scaleY: h.don ? 1 : 1 + 0.012 * nefes }] }; });
  const secim = useDerivedValue(() => {
    const kr = kor.value, t = kr ? oyunAni(kr.zaman, saat.value) : 1e9;
    let kare = -1, ad = "";
    if (kr) {
      const a = taraf === "sol" ? kr.sol : kr.sag, i = adimBul(a, t);
      if (i >= 0) {
        const x = a[i], klip = vurusKlibi(k, x.klip, kr.cesit);
        if (klip) ad = x.klip + i;
        if (klip) kare = x.temas === undefined ? klip.ilk + Math.min(klip.adet - 1, Math.floor((evre(x, t) / 2) * klip.adet)) : klipKaresi(klip, evre(x, t));
      }
    }
    if (kare < 0 && taraf === "sag" && niyet.value.var && niyetAc.value > 0.3 && !(kr && kr.olum)) { const n = niyetKaresi(kayit, niyet.value.oteki && soluk.value > 0.5 ? niyet.value.oteki : niyet.value.gorunen); const c = k[n.klip as FigurKlibi]; if (c) { kare = c.ilk + Math.round(n.kare * Math.min(1, niyetAc.value)); ad = "niyet"; } }
    if (kare < 0) { const c = hal.value.coker, d = (c > 0.45 && k.diz) || (c > 0.22 && k.yarali) || k.gard; kare = d.ilk + Math.min(d.adet - 1, Math.floor(soluk.value * d.adet)); ad = "durus" + d.ilk; }
    return { kare, ad };
  });
  // Klip değişince eski kare kısa sürede erir: hareketler birbirine sıçramadan bağlanır.
  const eski = useSharedValue(0), eri = useSharedValue(0);
  useAnimatedReaction(() => secim.value, (y, o) => { if (!sade && o && o.ad !== y.ad && Math.abs(o.kare - y.kare) > 1) { eski.value = o.kare; eri.value = 1; eri.value = withTiming(0, { duration: y.ad.startsWith("darbe") ? 50 : 110 }); } });
  const st = useAnimatedStyle(() => { const n = secim.value.kare; return { transform: [{ translateX: -(n % sutun) * G_ }, { translateY: -Math.floor(n / sutun) * Y_ }] }; });
  const eskiSt = useAnimatedStyle(() => { const n = eski.value; return { opacity: eri.value, transform: [{ translateX: -(n % sutun) * G_ }, { translateY: -Math.floor(n / sutun) * Y_ }] }; });
  const sayfa = { position: "absolute" as const, left: 0, top: 0, width: G_ * sutun, height: Y_ * (kayit.satir ?? Math.ceil(son / sutun)) };
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }, kok]}>
    <View style={{ width: 0, height: 0, transform: taraf === "sag" ? [{ scaleX: -1 }] : [] }}>
      <View style={{ position: "absolute", left: -kayit.ayakX * o, top: -kayit.ayakY * o, width: G_, height: Y_, overflow: "hidden" }}>
        {[st, eskiSt].map((x, i) => <Animated.View key={i} style={[sayfa, x]}><Image accessible={false} onLoadEnd={i ? undefined : yuklendi} source={kayit.kaynak} style={{ width: "100%", height: "100%" }} resizeMode="stretch" /></Animated.View>)}
      </View>
    </View>
  </Animated.View>;
});

function Cubuk({ oran, gec, renk, boy, ters }: { oran: SharedValue<number>; gec?: SharedValue<number>; renk: string; boy: number; ters?: boolean }) {
  const on = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, oran.value)) * 100}%` }));
  const iz = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, gec ? gec.value : 0)) * 100}%` }));
  const y = ters ? { right: 0 } : { left: 0 };
  return <View style={{ height: boy, borderRadius: boy / 2, backgroundColor: "rgba(8,5,3,0.78)", borderWidth: 1, borderColor: "rgba(238,223,194,0.28)", overflow: "hidden" }}>
    {gec && <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, backgroundColor: "#F3E2B8", opacity: 0.75 }, y, iz]} />}
    <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, backgroundColor: renk }, y, on]} />
  </View>;
}

/** Canın o andaki değeri: her temasta düşer (`gecikme` ile arkada kalan iz). */
function canAni(kor: Koreografi | null, anlar: number[], saat: number, son: number, taraf: YonTaraf, gecikme: number, sure: number): number {
  "worklet";
  if (!kor) return son;
  let kalan = 0;
  for (let i = 0; i < anlar.length; i++) { const d = taraf === "sol" ? kor.temaslar[i].sol : kor.temaslar[i].sag; if (d) { const u = Math.max(0, Math.min(1, (saat - anlar[i] - gecikme) / sure)); kalan += d * (1 - u); } }
  return son + kalan;
}

/** Ön kat: yere yatık sis ve karartılmış ot; kameradan yakın olduğu için dövüşçülerden hızlı akar. */
const OnSis = memo(function OnSis({ W, dunya, y, u, isik, kam }: { W: number; dunya: number; y: number; u: number; isik: string; kam: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: -kam.value * 1.35 }] })), en = W + (dunya - W) * 1.35, h = 46 * u, o: ReactNode[] = [];
  for (let i = 0; i < 9; i++) { const r = (k: number) => { const v = Math.sin(i * 53.1 + k * 71.7) * 7431.7; return v - Math.floor(v); }; o.push(<Ellipse key={i} cx={((i + r(1)) / 9) * en} cy={h * (0.3 + r(2) * 0.25)} rx={en * (0.09 + r(3) * 0.08)} ry={h * (0.16 + r(4) * 0.14)} fill="url(#sis)" />); }
  for (let i = 0; i < 16; i++) { const r = (k: number) => { const v = Math.sin(i * 31.9 + k * 17.3) * 5219.3; return v - Math.floor(v); }, x = ((i + r(1)) / 16) * en, b = (9 + r(2) * 13) * u; o.push(<Path key={`o${i}`} d={`M${x} ${h} q${-b * 0.2} ${-b * 0.7} ${-b * 0.6} ${-b} M${x + 2 * u} ${h} q${b * 0.05} ${-b * 0.8} ${b * 0.2} ${-b * 1.25} M${x + 4 * u} ${h} q${b * 0.2} ${-b * 0.5} ${b * 0.7} ${-b * 0.8}`} fill="none" stroke="#0A0603" strokeWidth={2.4 * u} strokeLinecap="round" opacity={0.85} />); }
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: y - 10 * u }, st]}><Svg width={en} height={h} viewBox={`0 0 ${en} ${h}`}><Defs><RadialGradient id="sis" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={isik} stopOpacity={0.16} /><Stop offset="1" stopColor={isik} stopOpacity={0} /></RadialGradient></Defs>{o}</Svg></Animated.View>;
});

/** Meydanın yeri: taş ve ot öbekleri; dövüşçüler kaydıkça akar, uçlarda sınır kazıkları durur. */
const Zemin = memo(function Zemin({ W, u, y, isik }: { W: number; u: number; y: number; isik: string }) {
  const o: ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const r = (k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9631.7; return v - Math.floor(v); }, x = ((i + r(1)) / 26) * W, z = 6 * u + (r(2) - 0.35) * 13 * u, b = (2.2 + r(3) * 3.4) * u;
    o.push(r(4) < 0.45 ? <Path key={i} d={`M${x} ${z} l${-b * 0.9} ${-b * 1.7} M${x} ${z} l${b * 0.1} ${-b * 2.3} M${x} ${z} l${b} ${-b * 1.5}`} stroke={isik} strokeWidth={Math.max(1, 0.7 * u)} strokeLinecap="round" opacity={0.42} /> : <Ellipse key={i} cx={x} cy={z} rx={b * 1.3} ry={b * 0.6} fill="#1C140C" stroke={isik} strokeWidth="0.6" strokeOpacity={0.4} opacity={0.85} />);
  }
  for (const s of [0, 1]) for (let i = 0; i < 2; i++) { const x = s ? W - (2 + i * 8) * u : (2 + i * 8) * u, h = (20 - i * 5) * u; o.push(<Path key={`k${s}${i}`} d={`M${x - 1.8 * u} ${7 * u} v${-h} l${1.8 * u} ${-3.5 * u} l${1.8 * u} ${3.5 * u} v${h} Z`} fill="#3A2716" stroke="#120B05" strokeWidth="1" />); }
  return <View pointerEvents="none" style={{ position: "absolute", left: 0, top: y - 24 * u }}><Svg width={W} height={42 * u} viewBox={`0 ${-24 * u} ${W} ${42 * u}`}>{o}</Svg></View>;
});

export const DuelArena = memo(function DuelArena({ genislik: W, yukseklik: H, mekan, sol, sag, no, vurus, bitti, niyet = null, sayisiz = false, atla = 0, sonCan = null, onHazir, onTemas, onBitti }: ArenaProps) {
  const sade = useSadeMod(), canli = useCanli();
  const hayvan = mekan.hayvan;
  const kiyS = sol.kiyafet ?? { ...OYUNCU_KIYAFET, zirhli: !!sol.zirhli, baslik: sol.zirhli ? "migfer" as const : OYUNCU_KIYAFET.baslik }, kiyR = sag.kiyafet ?? mekan.rakip;
  const kiySol = useMemo(() => kiyS, [kiyS.zirhli, kiyS.baslik, kiyS.kumas]); // eslint-disable-line react-hooks/exhaustive-deps
  const FH = Math.min(H * 0.55, W * 0.64), u = FH / 124, zemin = H - Math.max(16, H * 0.15), DUS = FH * 1.04 + 6; // DUS: düşenin ayağı kenardan en az bu kadar içeride; gövde baştan ayağa sahnede kalır
  // Meydan ekrandan geniştir; yer turdan tura taşınır (vuran ilerler, vurulan geriler), kamera ikisini izler.
  const mesS = VURUS_MESAFE[sol.silah] * u, mesR = VURUS_MESAFE[sag.silah] * u, dunya = W * DUNYA;
  const meydan = useRef<Meydan>(ilkMeydan(W, mesS, mesR, DUS));
  if (meydan.current.W !== W) { const m = meydan.current, o = W / m.W; meydan.current = { ...m, W, dunya, sol: m.sol * o, sag: m.sag * o, kam: m.kam * o }; }
  const ilk = useRef({ sol: meydan.current.sol, sag: meydan.current.sag, kam: meydan.current.kam }), ilkS = ilk.current.sol, ilkR = ilk.current.sag, ilkK = ilk.current.kam;
  const setS = figurSeti(sol.silah, sol), setR = hayvan ? null : figurSeti(sag.silah, { kalkan: sag.agir || sag.kalkan });
  const taraf: FigurTarafi = sol.kadin ? "oyuncu_k" : "oyuncu_e";
  const atlasS = useMemo(() => (setS ? figurBul(taraf, setS) : null), [setS, taraf]), atlasR = useMemo(() => (setR ? figurBul(sag.agir ? "rakip_agir" : "rakip", setR) : null), [setR, sag.agir]);

  // Tam sahne klipleri (varsa): figürler kapıya gelir, klip oynar, aynı duruşta figürlere erir.
  const figS = atlasS && setS ? `${taraf}-${setS}` as const : null, figR = atlasR && setR ? `${sag.agir ? "rakip_agir" : "rakip"}-${setR}` as const : null;
  const [klip, setKlip] = useState<{ no: number; k: KlipKaydi; kor: Koreografi | null } | null>(() => { const g = sade || vurus || bitti ? null : klipBul(figS, figR, "giris"); return g ? { no, k: g, kor: null } : null; });
  const [kapida, setKapida] = useState(!!klip), agirOynadi = useRef(false), klipte = useRef(!!klip);
  const [kor, setKor] = useState<{ k: Koreografi; anlar: number[]; no: number } | null>(null);
  const korS = useSharedValue<Koreografi | null>(null), anlarS = useSharedValue<number[]>([]), saat = useSharedValue(0);
  const soluk = useSharedValue(0), niyetS = useSharedValue(BOS_NIYET), niyetEski = useSharedValue(BOS_NIYET), niyetAc = useSharedValue(0);
  const canS = useSharedValue(sol.can), canR = useSharedValue(sag.can), azS = sol.azami, azR = sag.azami;
  const [yazi, setYazi] = useState({ sol: sol.can, sag: sag.can });
  const sonNo = useRef(no), oynayan = useRef(false), hizli = useRef(false), kalan = useRef<{ no: number; sayac: number }>({ no: -1, sayac: 0 });
  const geri = useRef({ onTemas, onBitti, niyet, sol: sol.can, sag: sag.can }); geri.current = { onTemas, onBitti, niyet, sol: sol.can, sag: sag.can };

  // Yara ve yorgunluk: can azaldıkça omuz düşer, soluk sıklaşır.
  const yorgunS = Math.max(0, Math.min(1, 1 - (yazi.sol / Math.max(1, azS)) * 1.35)), yorgunR = Math.max(0, Math.min(1, 1 - (yazi.sag / Math.max(1, azR)) * 1.35));
  const yS = useSharedValue(yorgunS), yR = useSharedValue(yorgunR);
  useEffect(() => { yS.value = withTiming(yorgunS, { duration: 500 }); yR.value = withTiming(yorgunR, { duration: 500 }); }, [yorgunS, yorgunR]); // eslint-disable-line react-hooks/exhaustive-deps
  const drS = useSharedValue(0); useEffect(() => { drS.value = sade ? sol.durus ?? 0 : withTiming(sol.durus ?? 0, { duration: 260 }); }, [sol.durus, sade]); // eslint-disable-line react-hooks/exhaustive-deps
  const solukMs = 1150 - Math.round(Math.max(yorgunS, yorgunR) * 4) * 95;
  useEffect(() => {
    if (!canli || bitti) { cancelAnimation(soluk); return; }
    soluk.value = withRepeat(withTiming(1, { duration: solukMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(soluk);
  }, [canli, solukMs, !!bitti]); // eslint-disable-line react-hooks/exhaustive-deps

  const niyetGoster = useCallback(() => {
    const n = geri.current.niyet;
    niyetS.value = n ? { gorunen: n.gorunen, oteki: n.oteki, var: true } : BOS_NIYET;
    niyetAc.value = 0; niyetAc.value = sade ? 1 : withDelay(60, withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }));
  }, [sade]); // eslint-disable-line react-hooks/exhaustive-deps
  const bittiOldu = useCallback((n: number) => {
    if (!oynayan.current || n !== sonNo.current) return;
    oynayan.current = false; niyetGoster(); geri.current.onBitti?.();
  }, [niyetGoster]);
  const temasOldu = useCallback((n: number, k: Koreografi, i: number) => {
    if (n !== sonNo.current) return;
    const t = k.temaslar[i], sonuncu = i === k.temaslar.length - 1;
    if (!hizli.current || sonuncu) temasSesi(t, k.bitiris);
    let s = geri.current.sol, r = geri.current.sag; for (let j = i + 1; j < k.temaslar.length; j++) { s += k.temaslar[j].sol; r += k.temaslar[j].sag; }
    setYazi({ sol: s, sag: r });
    if (i === 0) geri.current.onTemas?.();
  }, []);

  // Bir turu figürlerle başlatır; `sonda`: klip oynadı, yalnız son duruşa geçilir.
  const oynat = (k: Koreografi, n: number, sonda = false) => {
    const anlar = k.temaslar.map((t) => gercekAni(k.zaman, t.ms)); meydan.current = k.sonra;
    cancelAnimation(saat); kalan.current = { no: n, sayac: sonda ? anlar.length : 0 };
    saat.value = sonda || sade ? k.toplam : 0; anlarS.value = anlar; korS.value = k; setKor({ k, anlar, no: n });
    if (!sonda && !sade) saat.value = withTiming(k.toplam, { duration: k.toplam, easing: Easing.linear }, (tamam) => { "worklet"; if (tamam) scheduleOnRN(bittiOldu, n); });
  };
  const kapiyaGeldi = useCallback((n: number) => { if (n === sonNo.current) setKapida(true); }, []);
  const klipTemas = () => { const x = klip; if (!x?.kor || x.no !== sonNo.current) return; const k = kapidanCik(x.kor, kapiYeri(x.k, x.k.bit, W, H)); canS.value = geri.current.sol; canR.value = geri.current.sag; oynat(k, x.no, true); temasSesi(k.temaslar[k.temaslar.length - 1], k.bitiris); setYazi({ sol: geri.current.sol, sag: geri.current.sag }); geri.current.onTemas?.(); };
  const klipBitti = () => { const x = klip; setKlip(null); klipte.current = false; if (!x) return; if (!x.kor) niyetGoster(); else bittiOldu(x.no); };
  const klipYok = () => { const x = klip; setKlip(null); klipte.current = false; if (!x) return; if (!x.kor) niyetGoster(); else if (x.no === sonNo.current) oynat(x.kor, x.no); };
  useEffect(() => { if (!vurus && !klipte.current) niyetGoster(); return () => { cancelAnimation(saat); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (no === sonNo.current) return;
    sonNo.current = no;
    if (!vurus) { setYazi({ sol: sol.can, sag: sag.can }); canS.value = sol.can; canR.value = sag.can; niyetGoster(); return; }
    const kur = (m: Meydan) => koreografi({ v: vurus, no, solAzami: azS, sagAzami: azR, bitti, sagHayvan: !!hayvan, sagZirhli: kiyR.zirhli, solZirhli: kiyS.zirhli, solYay: sol.silah === "menzilli", sagYay: sag.silah === "menzilli", meydan: { ...m, mesSol: mesS, mesSag: mesR, dus: DUS } });
    cancelAnimation(saat); hizli.current = false; oynayan.current = true;
    niyetEski.value = niyetS.value; niyetAc.value = 0; canS.value = sol.can; canR.value = sag.can;
    const tk = sade ? null : turKlibi(vurus, bitti, agirOynadi.current, azS, azR), kl = tk && klipBul(figS, figR, tk);
    if (kl) {
      if (tk.adlar[0] === "agir") agirOynadi.current = true;
      const kapi = kapiyaGit(meydan.current, kapiYeri(kl, kl.bas, W, H)); canS.value = yazi.sol; canR.value = yazi.sag; // can, klibin temasında düşer
      klipte.current = true; setKapida(false); setKlip({ no, k: kl, kor: kur(kapi.sonra) });
      anlarS.value = []; korS.value = kapi; saat.value = 0; saat.value = withTiming(kapi.toplam, { duration: kapi.toplam, easing: Easing.linear }, (tamam) => { "worklet"; if (tamam) scheduleOnRN(kapiyaGeldi, no); });
      return;
    }
    if (klip) { setKlip(null); klipte.current = false; }
    const k = kur(meydan.current); oynat(k, no);
    if (sade) { temasSesi(k.temaslar[k.temaslar.length - 1], k.bitiris); setYazi({ sol: sol.can, sag: sag.can }); geri.current.onTemas?.(); bittiOldu(no); }
  }, [no]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!atla || !oynayan.current || !kor || sade || klipte.current) return;
    hizli.current = true; const n = sonNo.current;
    saat.value = withTiming(kor.k.toplam, { duration: ATLA_MS, easing: Easing.linear }, (tamam) => { "worklet"; if (tamam) scheduleOnRN(bittiOldu, n); });
  }, [atla]); // eslint-disable-line react-hooks/exhaustive-deps
  const temasBildir = useCallback((n: number) => {
    const s = kor; if (!s || sade) return;
    for (; kalan.current.no === s.no && kalan.current.sayac < n; kalan.current.sayac++) temasOldu(s.no, s.k, kalan.current.sayac);
  }, [kor, sade, temasOldu]);
  useAnimatedReaction(() => { let n = 0; for (const a of anlarS.value) if (saat.value >= a) n++; return n; }, (n, once) => { if (n && n !== once) scheduleOnRN(temasBildir, n); }, [temasBildir]);

  // Sonuç yazılınca çubuk ve sayı kayda geçen cana birlikte yürür (yere serilen canının dörtte biriyle kalkar).
  const doluyor = useSharedValue(false), solYaz = useCallback((n: number) => setYazi((y) => (y.sol === n ? y : { ...y, sol: n })), []);
  useEffect(() => {
    if (sonCan === null || sonCan === geri.current.sol) return;
    if (sade) { canS.value = sonCan; solYaz(sonCan); return; }
    doluyor.value = true; canS.value = withDelay(350, withTiming(sonCan, { duration: 800, easing: Easing.linear }));
  }, [sonCan, sade]); // eslint-disable-line react-hooks/exhaustive-deps
  useAnimatedReaction(() => (doluyor.value ? Math.round(canS.value) : -1), (n, once) => { if (n >= 0 && n !== once) scheduleOnRN(solYaz, n); }, [solYaz]);
  // Sahne hazır: arka plan ve figür kareleri yüklendi (gelmezse 1,5 sn sonra yine açılır).
  const bekleyen = useRef(1 + (atlasS ? 1 : 0) + (atlasR ? 1 : 0)), [hazir, setHazir] = useState(false), hazirBildir = useRef(onHazir); hazirBildir.current = onHazir;
  const yuklendi = useCallback(() => { if (--bekleyen.current === 0) setHazir(true); }, []);
  useEffect(() => { const z = setTimeout(() => setHazir(true), 1500); return () => clearTimeout(z); }, []);
  useEffect(() => { if (hazir) hazirBildir.current?.(); }, [hazir]);

  const oranS = useDerivedValue(() => canAni(korS.value, anlarS.value, saat.value, canS.value, "sol", 0, 90) / Math.max(1, azS));
  const oranR = useDerivedValue(() => canAni(korS.value, anlarS.value, saat.value, canR.value, "sag", 0, 90) / Math.max(1, azR));
  const gecS = useDerivedValue(() => canAni(korS.value, anlarS.value, saat.value, canS.value, "sol", 200, 260) / Math.max(1, azS));
  const gecR = useDerivedValue(() => canAni(korS.value, anlarS.value, saat.value, canR.value, "sag", 200, 260) / Math.max(1, azR));
  const nefesS = useSharedValue((sol.nefes ?? 0) / Math.max(1, sol.nefesAzami ?? 1));
  useEffect(() => { const h = (sol.nefes ?? 0) / Math.max(1, sol.nefesAzami ?? 1); nefesS.value = sade ? h : withTiming(h, { duration: 420 }); }, [sol.nefes, sol.nefesAzami, sade]); // eslint-disable-line react-hooks/exhaustive-deps

  const yayS = sol.silah === "menzilli", yayR = sag.silah === "menzilli";
  const halS = useDerivedValue<FigurHali>(() => {
    const k = korS.value, t = k ? oyunAni(k.zaman, saat.value) : 1e9, y = yS.value, n = soluk.value, ad = k ? adimAni(k, "sol", t, FH) * 24 : 0, dz = k ? dusukAni(k, "sol", t) : 0, dr = drS.value, sv = Math.max(0, -dr);
    const p = k ? tarafPozu(k.sol, t, k.cesit, yayS) : GARD, g = k ? govdeAni(k.solGovde, t) : { ileri: 0, egim: 0, coker: 0 };
    const dus = k && k.olum === "sol" ? dususAni(k.sol, t) : 0, bos = 1 - dus, x0 = k ? k.once.sol + g.ileri * k.olc.sol : ilkS;
    return { p: [p[0] + (n * 5 - 2 + y * 16 + dz * 20) * bos, p[1] + (n * 3 + dz * 12) * bos, p[2] + (y * 14 + dz * 30) * bos, p[3] + (n * 4 + y * 12 + dz * 24 - sv * 26) * bos, p[4] + (y * 9 + n * 2 + dz * 9) * bos, p[5] + ad, p[6] - ad], egim: g.egim + (y * 9 + n * 1.6 + dr * 6) * bos, coker: g.coker + (0.07 + Math.abs(dr) * 0.08 + y * 0.14 + n * (0.035 + y * 0.04)) * bos, x: x0 + dus * Math.max(0, (k ? k.sonra.sol : 0) - x0), don: dus * -84, y: zemin - dus * 5 * u };
  });
  const halR = useDerivedValue<FigurHali>(() => {
    const k = korS.value, t = k ? oyunAni(k.zaman, saat.value) : 1e9, ad = k ? adimAni(k, "sag", t, FH) * 24 : 0, dz = k ? dusukAni(k, "sag", t) : 0, y = yR.value, n = 1 - soluk.value, bit = !k || saat.value >= k.toplam;
    let p = k ? tarafPozu(k.sag, t, k.cesit, yayR) : GARD; const g = k ? govdeAni(k.sagGovde, t) : { ileri: 0, egim: 0, coker: 0 };
    let ek = 0, egik = 0;
    if (!(k && k.olum)) {
      const ni = bit ? niyetS.value : niyetEski.value, w = bit ? niyetAc.value : Math.max(0, 1 - t / 130);
      if (ni.var && w > 0) { p = karistir(p, niyetPozu(ni.gorunen, ni.oteki, 0.5 - 0.5 * Math.cos(n * Math.PI), yayR), w); ek = (ni.gorunen === "ozel" ? 0.16 : ni.gorunen === "savustur" ? 0.12 : 0.04) * w; egik = (ni.gorunen === "ozel" ? -7 : ni.gorunen === "hamle" ? 5 : -2) * w; }
    }
    const dus = k && k.olum === "sag" ? dususAni(k.sag, t) : 0, bos = 1 - dus, x0 = k ? k.once.sag - g.ileri * k.olc.sag : ilkR;
    // ters çizilen figürde açılar aynalanır; x ve düşüş yönü burada çevrilir
    return { p: [p[0] + (n * 5 - 2 + y * 16 + dz * 20) * bos, p[1] + (n * 3 + dz * 12) * bos, p[2] + (y * 14 + dz * 30) * bos, p[3] + (n * 4 + y * 12 + dz * 24) * bos, p[4] + (y * 9 + n * 2 + dz * 9) * bos, p[5] + ad, p[6] - ad], egim: g.egim + (egik + y * 9 + n * 1.6) * bos, coker: g.coker + (ek + 0.07 + y * 0.14 + n * (0.035 + y * 0.04)) * bos, x: x0 - dus * Math.max(0, x0 - (k ? k.sonra.sag : 0)), don: dus * 84, y: zemin - dus * 5 * u };
  });
  // Kamera: temasta kısa sarsıntı, ağır anda vurulan tarafa yakınlaşma.
  const kamera = useAnimatedStyle(() => {
    const k = korS.value; if (!k || sade) return { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const s = saat.value; let sx = 0, sy = 0; const an = anlarS.value;
    // itiş: temas anında kamera darbenin yönüne kayar, yavaşça toplanır
    if (an.length && k.odak) { const d = s - an[an.length - 1], w = d < 0 ? 0 : d < 60 ? d / 60 : Math.max(0, 1 - (d - 60) / 420); sx += (k.odak === "sag" ? -1 : 1) * W * 0.035 * k.itis * w * w; }
    for (let i = 0; i < an.length; i++) { const d = s - an[i]; if (d >= 0 && d < 240 && k.temaslar[i].dur) { const g = k.sars * (k.temaslar[i].agir ? 1 : 0.6) * (1 - d / 240); sx += Math.sin(d * 0.095 + 1) * g; sy += Math.cos(d * 0.12) * g * 0.6; } }
    const son = an.length ? an[an.length - 1] : 0;
    const gir = Math.max(0, Math.min(1, (s - son + 170) / 170)), cik = k.olum ? Math.max(0, Math.min(1, (k.toplam - s) / 420)) : Math.max(0, Math.min(1, (k.toplam - s) / 260));
    const z = k.yakin * gir * gir * (3 - 2 * gir) * cik, x = k.odak === "sol" ? k.once.sol - k.kam[0] : k.odak === "sag" ? k.once.sag - k.kam[0] : W / 2;
    return { transform: [{ translateX: sx + (W / 2 - x) * z * 1.6 }, { translateY: sy - H * 0.12 * z }, { scale: 1 + z }] };
  });
  // Yatay izleme: ilk temasa dek bekler, sonra yeni ortaya kayar; arka plan daha yavaş akar (derinlik).
  const kam = useDerivedValue(() => { const k = korS.value; if (!k) return ilkK; const an = anlarS.value[0] ?? 0, h = Math.max(0, Math.min(1, (saat.value - an) / Math.max(1, k.toplam - an))); const x = k.kam[0] + (k.kam[1] - k.kam[0]) * h * h * (3 - 2 * h); if (k.olum) return x;
    const lo = halR.value.x - W * 0.8, hi = halS.value.x - W * 0.2; return Math.max(0, Math.min(dunya - W, lo <= hi ? Math.max(lo, Math.min(hi, x)) : (lo + hi) / 2)); }); // savrulan kareden çıkmaz
  const dunyaSt = useAnimatedStyle(() => ({ transform: [{ translateX: -kam.value }] })), artSt = useAnimatedStyle(() => ({ transform: [{ translateX: -kam.value * 0.55 }] }));
  const golgeS = useAnimatedStyle(() => ({ transform: [{ translateX: halS.value.x }] })), golgeR = useAnimatedStyle(() => ({ transform: [{ translateX: halR.value.x }] }));
  const simsek = useAnimatedStyle(() => { const k = korS.value, an = anlarS.value; if (!k || sade || !(k.olum || k.bitiris) || !an.length) return { opacity: 0 }; const d = saat.value - an[an.length - 1]; return { opacity: d < 0 || d > 170 ? 0 : 0.42 * (1 - d / 170) }; });
  const karart = useAnimatedStyle(() => { const k = korS.value, an = anlarS.value; if (!k || sade || !k.olum || !an.length) return { opacity: 0 }; const s = saat.value, a = an[an.length - 1]; return { opacity: 0.45 * Math.max(0, Math.min(1, (s - a + 160) / 160)) * Math.max(0, Math.min(1, (k.toplam - s) / 500)) }; });

  const gosterK = kor && kor.no === no ? kor : null;
  const orta = zemin - FH * 0.62;
  // Tasvirde temas, vuran silahın üstündeki gerçek noktadır; atlasta sabit göğüs hizası.
  const nokta = (k: Koreografi, t: Temas) => {
    const kim: YonTaraf = t.kim === "sol" ? "sag" : "sol", yon = kim === "sol" ? 1 : -1, sabit = { x: yer(k, t), y: orta, ucX: yer(k, t), ucY: orta, aci: 0, iz: !(kim === "sol" ? atlasS : atlasR) };
    const at = kim === "sol" ? atlasS : atlasR; if (!at && (kim === "sol" ? yayS : yayR)) return sabit;
    const a = kim === "sol" ? k.sol : k.sag, ga = govdeAni(kim === "sol" ? k.solGovde : k.sagGovde, t.ms), gb = govdeAni(kim === "sol" ? k.sagGovde : k.solGovde, t.ms), i = a.findIndex((x) => x.temas === t.ms);
    const S = (g: { ileri: number }) => k.once.sol + g.ileri * k.olc.sol, R = (g: { ileri: number }) => k.once.sag - g.ileri * k.olc.sag, x0 = kim === "sol" ? S(ga) : R(ga), x1 = kim === "sol" ? R(gb) : S(gb), us = kim === "sag" && hayvan ? u * 1.12 : u, ara1 = Math.abs(x1 - x0) / us;
    if (at) { const uc = i < 0 ? undefined : vurusKlibi(at.klipler, a[i].klip, k.cesit)?.uc, o = FH / 124 / (at.ayakY / 134); if (!uc) return sabit; const x = x0 + yon * (uc[0] - at.ayakX) * o, y = zemin + (uc[1] - at.ayakY) * o; return { x: x - yon * 6 * u, y, ucX: x, ucY: y, aci: uc[2] ?? 0, iz: true }; }
    const poz = i < 0 ? tarafPozu(a, t.ms, k.cesit, false) : pozAni(a[i].klip, 1, k.cesit, a[i].guc, false, false);
    const n = silahNoktasi(poz, ga.egim, ga.coker + 0.07, kim === "sol" ? sol.silah : sag.silah, t.kim === "iki" ? ara1 / 2 : ara1 - (t.tur === "celik" || t.tur === "kalkan" ? 20 : 8));
    return { x: x0 + yon * n.x * us, y: zemin + n.y * us, ucX: x0 + yon * n.ucX * us, ucY: zemin + n.ucY * us, aci: n.aci, iz: true };
  };
  const yer = (k: Koreografi, t: Temas) => { const xs = k.once.sol, xr = k.once.sag; return t.kim === "iki" ? (xs + xr) / 2 : t.kim === "sag" ? xr - (t.tur === "celik" || t.tur === "bosluk" ? 24 : 6) * u : xs + (t.tur === "celik" || t.tur === "kalkan" || t.tur === "bosluk" ? 24 : 6) * u; };
  const dolu = "#DDB45A";
  return <View style={{ width: W, height: H, alignSelf: "center", borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: C.borderHi, backgroundColor: "#0B0805" }}>
    <Animated.View style={[StyleSheet.absoluteFill, kamera]}>
      <Animated.View style={[{ position: "absolute", left: -32, top: -20, width: W + (dunya - W) * 0.55 + 64, height: H + 40 }, artSt]}><Image accessible={false} source={mekan.gorsel} onLoadEnd={yuklendi} blurRadius={3} resizeMode="cover" style={{ width: "100%", height: "100%" }} /></Animated.View>
      <View style={[StyleSheet.absoluteFill, { left: -32, right: -32, top: -20, bottom: -20, backgroundColor: mekan.ton }]} />
      <LinearGradient colors={["rgba(6,4,2,0.55)", "rgba(6,4,2,0)", "rgba(10,6,3,0.25)", "rgba(10,6,3,0.92)"]} locations={[0, 0.34, 0.66, 1]} style={[StyleSheet.absoluteFill, { left: -32, right: -32, bottom: -20 }]} />
      {/* figürlerin ardından gelen ışık ve yerden kalkan sis: gövde arka plandan ayrılır */}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: zemin - FH * 1.35 }}><Svg width={W} height={FH * 1.6} viewBox="0 0 100 100" preserveAspectRatio="none"><Defs><RadialGradient id="ard" cx="50%" cy="52%" r="50%"><Stop offset="0" stopColor={mekan.isik} stopOpacity={0.3} /><Stop offset="0.55" stopColor={mekan.isik} stopOpacity={0.1} /><Stop offset="1" stopColor={mekan.isik} stopOpacity={0} /></RadialGradient></Defs><Ellipse cx="50" cy="52" rx="50" ry="50" fill="url(#ard)" /></Svg></View>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: dunya, height: H }, dunyaSt]}>
      <Zemin W={dunya} u={u} y={zemin} isik={mekan.isik} />
      {[golgeS, golgeR].map((g, i) => <Animated.View key={i} style={[{ position: "absolute", left: 0, top: zemin - 6 * u }, g]}><Svg width={80 * u} height={12 * u} viewBox="0 0 80 12" style={{ marginLeft: -40 * u }}><Ellipse cx="40" cy="6" rx="38" ry="5.4" fill="#000" opacity={0.28} /><Ellipse cx="40" cy="6" rx="26" ry="3.6" fill="#000" opacity={0.45} /></Svg></Animated.View>)}
      {atlasS ? <View style={{ position: "absolute", left: 0, top: zemin }}><Atlas kayit={atlasS} yuk={FH} zemin={zemin} kor={korS} saat={saat} soluk={soluk} taraf="sol" hal={halS} niyet={niyetS} niyetAc={niyetAc} sade={sade} yuklendi={yuklendi} /></View>
        : <Tasvir hal={halS} u={u} silah={sol.silah} k={kiySol} isik={mekan.isik} kalkan={!!sol.kalkan} kadin={sol.kadin} />}
      {atlasR ? <View style={{ position: "absolute", left: 0, top: zemin }}><Atlas kayit={atlasR} yuk={FH} zemin={zemin} kor={korS} saat={saat} soluk={soluk} taraf="sag" hal={halR} niyet={niyetS} niyetAc={niyetAc} sade={sade} yuklendi={yuklendi} /></View>
        : <Tasvir hal={halR} u={u * (hayvan ? 1.12 : sag.agir ? 1.06 : 1)} silah={sag.silah} k={kiyR} isik={mekan.isik} kalkan={!hayvan && !!sag.kalkan} hayvan={hayvan} ters />}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { left: -W, right: -W, backgroundColor: "#000" }, karart]} />
      {gosterK && !sade && gosterK.k.temaslar.map((t, i) => {
        const an = gosterK.anlar[i], n = nokta(gosterK.k, t), x = n.x, y = n.y;
        const vuranSilah = t.kim === "sol" ? sag.silah : sol.silah, kilic = t.tur !== "pence" && vuranSilah !== "menzilli" && vuranSilah !== "yumruk", altin = gosterK.k.bitiris, vuranKlip = (t.kim === "sol" ? gosterK.k.sag : gosterK.k.sol).find((q) => q.temas === t.ms)?.klip;
        return <View key={`${gosterK.no}-${i}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
          {gosterK.k.ok && i === gosterK.k.temaslar.length - 1 && <Ok an={an} saat={saat} x0={gosterK.k.ok === "sol" ? gosterK.k.once.sol + 20 : gosterK.k.once.sag - 20} x1={gosterK.k.ok === "sol" ? gosterK.k.once.sag : gosterK.k.once.sol} y={orta} />}
          {kilic && n.iz && t.kim !== "iki" && <Iz an={an} saat={saat} x={n.ucX} y={n.ucY} ters={t.kim === "sol"} agir={t.agir} sapla={vuranKlip === "hamle" && gosterK.k.cesit === 1} aci={n.aci + 90} renk={altin ? "#FFD25A" : mekan.isik} />}
          <Kivilcim t={t} an={an} saat={saat} x={x} y={y} tohum={gosterK.no * 5 + i} altin={altin} />
          {t.agir && <Toz an={an + (gosterK.k.olum && i === gosterK.k.temaslar.length - 1 ? 900 : 60)} saat={saat} x={t.kim === "sol" ? gosterK.k.once.sol - 10 : gosterK.k.once.sag + 10} y={zemin} renk={mekan.isik} buyuk={!!gosterK.k.olum} />}
        </View>;
      })}
      </Animated.View>
      <OnSis W={W} dunya={dunya} y={zemin} u={u} isik={mekan.isik} kam={kam} />
    </Animated.View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFF3D0" }, simsek]} />
    {klip && hazir && <DovusKlip key={klip.no} k={klip.k} kapida={kapida} atla={atla} onTemas={klipTemas} onYok={klipYok} onBitti={klipBitti} />}
    {gosterK && !klip && gosterK.k.temaslar.map((t, i) => <View key={`s${gosterK.no}-${i}`} pointerEvents="none" style={StyleSheet.absoluteFill}>
      {!sayisiz && t.sag > 0 && <Sayi n={t.sag} an={gosterK.anlar[i]} omur={Math.min(900, gosterK.k.toplam - gosterK.anlar[i])} saat={saat} x={gosterK.k.once.sag - gosterK.k.kam[0]} y={Math.max(48, zemin - FH * 1.2)} kendi={false} sade={sade} />}
      {!sayisiz && t.sol > 0 && <Sayi n={t.sol} an={gosterK.anlar[i]} omur={Math.min(900, gosterK.k.toplam - gosterK.anlar[i])} saat={saat} x={gosterK.k.once.sol - gosterK.k.kam[0]} y={Math.max(48, zemin - FH * 1.2)} kendi sade={sade} />}
    </View>)}
    {/* Üst bilgi: solda sen, sağda rakip; can teması karesinde düşer */}
    <View pointerEvents="none" style={{ position: "absolute", top: 8, left: 10, right: 10, flexDirection: "row", gap: 14 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}><Text numberOfLines={1} style={ust}>{sol.ad}</Text>{!sayisiz && <Text style={[ust, { color: "#FFFFFF" }]}>{Math.max(0, Math.round(yazi.sol))}</Text>}</View>
        <Cubuk oran={oranS} gec={gecS} renk="#5DAA6C" boy={9} />
        {sol.nefes !== undefined && <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <View style={{ flex: 1 }}><Cubuk oran={nefesS} renk="#7FB2D6" boy={6} /></View>
          <View style={{ flexDirection: "row", gap: 5, paddingRight: 2 }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 8, height: 8, transform: [{ rotate: "45deg" }], borderWidth: 1, borderColor: dolu, backgroundColor: i < (sol.ustunluk || 0) ? dolu : "rgba(8,5,3,0.6)" }} />)}</View>
        </View>}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: sayisiz ? "flex-end" : "space-between", alignItems: "baseline", gap: 6 }}>{!sayisiz && <Text style={[ust, { color: "#FFFFFF" }]}>{Math.max(0, Math.round(yazi.sag))}</Text>}<Text numberOfLines={1} style={[ust, { flexShrink: 1, textAlign: "right" }]}>{sag.ad}</Text></View>
        <Cubuk oran={oranR} gec={gecR} renk="#D0533F" boy={9} ters />
      </View>
    </View>
  </View>;
});
const ust = { fontFamily: F.display, fontSize: 13, lineHeight: 17, color: "#F6E8CB", textShadowColor: "#000", textShadowRadius: 5, flexShrink: 1 } as const;

/** Düşüşün ilerlemesi (0 ayakta, 1 yerde): hızlanarak iner, bir kez hafifçe seker. */
function dususAni(a: Koreografi["sol"], t: number): number {
  "worklet";
  for (let i = 0; i < a.length; i++) if (a[i].klip === "dusus") { const u = Math.max(0, Math.min(1, (t - a[i].bas) / (a[i].bit - a[i].bas))); return u < 0.72 ? (u / 0.72) * (u / 0.72) : 1 - 0.05 * Math.sin(((u - 0.72) / 0.28) * Math.PI); }
  return 0;
}
