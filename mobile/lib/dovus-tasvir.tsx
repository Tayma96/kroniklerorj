// Mafsallı dövüş tasviri: atlas yokken (ve hayvanlarda) çizilen figür. Her uzuv mafsalından döner; ayaklar hep yere basar.
// Figür sağa bakar. Ölçü birimi: ayaktan tepeye 124 birim; `u` bir birimin pikselidir.
import { memo } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
import type { RakipSilah } from "./combat";
import type { Kiyafet, Mekan } from "./dovus-mekan";
import type { Poz } from "./dovus-koreografi";

export type ElSilah = RakipSilah | "yumruk";
/** Figürün bir karelik hâli. `don` bütün gövdenin ayak ucundan dönüşü (düşüş), `x` piksel. */
export interface FigurHali { p: Poz; egim: number; coker: number; x: number; don: number; y: number }

const INK = "#120A05", TEN = "#C08A5E", DERI = "#4A2F18", ODUN = "#8A5A2B", CELIK = "#D8DCDD", CELIK2 = "#8F979B";
const BUT = 26, BALDIR = 27, GOVDE = 43;
const KAY = 0.0174533;

/** Pivotu merkezde olan kare çizim yüzeyi. */
function Yuz({ s, u, children }: { s: number; u: number; children: React.ReactNode }) {
  return <Svg width={s * u} height={s * u} viewBox={`${-s / 2} ${-s / 2} ${s} ${s}`}>{children}</Svg>;
}
const kare = (s: number, u: number, x: number, y: number) => ({ position: "absolute" as const, width: s * u, height: s * u, left: (x - s / 2) * u, top: (y - s / 2) * u });

function Silah({ tur, sus, isik }: { tur: ElSilah; sus: string; isik: string }) {
  switch (tur) {
    case "hizli": return <G><Path d="M-1.8 -5 H1.8 V2 H-1.8 Z" fill={DERI} stroke={INK} strokeWidth="0.8" /><Path d="M-4.5 2 H4.5 V4 H-4.5 Z" fill={sus} stroke={INK} strokeWidth="0.7" /><Path d="M-2.4 4 L2.4 4 L1 22 L0 25 L-1 22 Z" fill={CELIK} stroke={INK} strokeWidth="0.8" /></G>;
    case "ezici": return <G><Path d="M-1.6 -12 H1.6 V32 H-1.6 Z" fill={ODUN} stroke={INK} strokeWidth="0.8" /><Path d="M-6 27 L6 27 L8 33 L6 40 L-6 40 L-8 33 Z" fill={CELIK2} stroke={INK} strokeWidth="1" /><Path d="M-8 33 L-12 33.5 M8 33 L12 33.5 M0 40 L0 45 M-5.5 39 L-8 43 M5.5 39 L8 43" stroke={CELIK} strokeWidth="2" strokeLinecap="round" /><Path d="M-5 29 L-6.6 33 L-5 38" fill="none" stroke={isik} strokeWidth="1" opacity="0.8" /></G>;
    case "delici": return <G><Path d="M-1.4 -30 H1.4 V50 H-1.4 Z" fill={ODUN} stroke={INK} strokeWidth="0.7" /><Path d="M-3.6 48 L3.6 48 L0 63 Z" fill={CELIK} stroke={INK} strokeWidth="0.9" /><Path d="M-3 45 H3 V48 H-3 Z" fill={sus} /></G>;
    case "menzilli": return <G><Path d="M-32 -3 Q-20 11 0 9 Q20 11 32 -3" fill="none" stroke={ODUN} strokeWidth="3.4" strokeLinecap="round" /><Path d="M-32 -3 L0 -8 L32 -3" fill="none" stroke="#EFE3C6" strokeWidth="0.8" /><Path d="M0 -9 V18" stroke="#CDB98F" strokeWidth="1.2" /><Path d="M-2 17 L2 17 L0 23 Z" fill={CELIK} /></G>;
    case "asa": return <G><Path d="M-1.7 -34 H1.7 V46 H-1.7 Z" fill={ODUN} stroke={INK} strokeWidth="0.8" /><Circle cx="0" cy="47" r="3.6" fill={ODUN} stroke={INK} strokeWidth="0.9" /></G>;
    case "sancak": return <G><Path d="M-1.5 -30 H1.5 V58 H-1.5 Z" fill={ODUN} stroke={INK} strokeWidth="0.7" /><Path d="M-3 57 L3 57 L0 69 Z" fill={CELIK} stroke={INK} strokeWidth="0.9" /><Path d="M1 28 Q14 30 24 24 L21 34 L27 42 Q14 50 1 54 Z" fill={sus} stroke={INK} strokeWidth="1" /><Circle cx="11" cy="39" r="4" fill="none" stroke="#E9D9A8" strokeWidth="1.4" /></G>;
    case "yumruk": return null;
    case "pence": return null;
    default: return <G><Path d="M-1.8 -7 H1.8 V2 H-1.8 Z" fill={DERI} stroke={INK} strokeWidth="0.8" /><Circle cx="0" cy="-8" r="2.4" fill={sus} stroke={INK} strokeWidth="0.7" /><Path d="M-7 1.5 Q0 4.5 7 1.5 L7 4 Q0 7 -7 4 Z" fill={sus} stroke={INK} strokeWidth="0.8" /><Path d="M-2.6 5 L2.6 5 Q4.6 28 0.6 49 Q-3 30 -2.6 5 Z" fill={CELIK} stroke={INK} strokeWidth="0.9" /><Path d="M0.8 7 Q2.2 28 0.4 45" fill="none" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.8" /></G>;
  }
}

function Bas({ k, isik, kadin }: { k: Kiyafet; isik: string; kadin?: boolean }) {
  return <G>
    {kadin && <Path d="M-6 -16 Q-13 -8 -11 4 L-3 6 L-2 -6 Z" fill={k.koyu} stroke={INK} strokeWidth="0.9" />}
    <Path d="M-3 -4 H4 V3 H-3 Z" fill={TEN} stroke={INK} strokeWidth="0.8" />
    <Path d="M-7 -11 Q-7 -19 1 -19 Q8 -18 8 -12 L9.6 -8.6 L8 -8 Q8 -3 3 -2.6 Q-6 -2 -7 -11 Z" fill={TEN} stroke={INK} strokeWidth="1" />
    {!kadin && <Path d="M-4 -5 Q2 -8 8 -6.6 Q7 -1 3 0 Q-2 0 -4 -5 Z" fill={k.baslik === "kalpak" ? "#B9AE9C" : "#2A1A10"} />}
    <Circle cx="5" cy="-11.4" r="1" fill={INK} />
    {k.baslik === "migfer" ? <G><Path d="M-8.6 -11 Q-8 -23 0 -26 Q8.6 -23 9 -12.6 L4 -13.6 L-8.6 -10 Z" fill={CELIK2} stroke={INK} strokeWidth="1.1" /><Path d="M0 -26 V-33" stroke={INK} strokeWidth="1.8" /><Path d="M0 -33 Q-7 -33 -10 -27 Q-5 -29 0 -29 Z" fill={k.sus} /><Path d="M-8.6 -10 Q-10 -3 -7 3 L-2 3 L-4 -10 Z" fill={CELIK2} stroke={INK} strokeWidth="0.8" /><Path d="M-7 -13 Q-6.4 -21 -0.6 -24" fill="none" stroke={isik} strokeWidth="1.3" /></G>
      : k.baslik === "kalpak" ? <G><Path d="M-8.6 -12 Q-9 -24 0 -25 Q9 -24 9 -13 Q0 -10 -8.6 -12 Z" fill={k.koyu} stroke={INK} strokeWidth="1.1" /><Path d="M-9 -15.5 Q0 -12 9.4 -16 L9.2 -11 Q0 -8 -8.8 -10.4 Z" fill={k.sus} stroke={INK} strokeWidth="0.8" /><Path d="M-7.4 -15 Q-7 -22 -1 -23.6" fill="none" stroke={isik} strokeWidth="1.2" /></G>
      : k.baslik === "kukulet" ? <G><Path d="M-10 4 Q-13 -20 0 -23 Q8 -22 9 -14 Q3 -15 1 -10 Q-1 -2 2 5 Z" fill={k.koyu} stroke={INK} strokeWidth="1.1" /><Path d="M1 -8 Q6 -9 9 -7 L8 -2 Q3 0 1 -2 Z" fill={k.kumas} stroke={INK} strokeWidth="0.7" /><Path d="M-9.4 -4 Q-10 -18 -1 -21.4" fill="none" stroke={isik} strokeWidth="1.2" /></G>
      : <G><Path d="M-9 -12 Q-11 -22 0 -24 Q11 -23 10 -14 Q0 -10.4 -9 -12 Z" fill={k.bez ?? "#D9CDB4"} stroke={INK} strokeWidth="1.1" /><Path d="M-8 -14 Q0 -20 9 -18 M-9 -17 Q-1 -23 7 -21.6" fill="none" stroke={INK} strokeOpacity="0.45" strokeWidth="0.9" /><Path d="M-2 -24 Q0 -28 3 -23.6 Z" fill={k.sus} stroke={INK} strokeWidth="0.7" /><Path d="M-8 -12.6 L-14 -4 L-10 -4 L-5 -11 Z" fill={k.bez ?? "#D9CDB4"} stroke={INK} strokeWidth="0.8" /><Path d="M-8.4 -14 Q-8.6 -20 -2 -22.6" fill="none" stroke={isik} strokeWidth="1.2" /></G>}
  </G>;
}

function Govde({ k, isik, kadin }: { k: Kiyafet; isik: string; kadin?: boolean }) {
  const etek = kadin ? 30 : 21;
  return <G>
    {/* pelerin arkada, etek önde: ikisi de gövdeyle döner */}
    <Path d={`M-6 -40 Q-22 -16 -19 ${etek - 4} L-10 ${etek - 8} Q-8 -14 0 -38 Z`} fill={k.koyu} stroke={INK} strokeWidth="1" />
    <Path d={`M-10 -2 Q-14 10 -13 ${etek} Q0 ${etek + 4} 13 ${etek - 1} Q13 8 10 -2 Z`} fill={k.kumas} stroke={INK} strokeWidth="1.1" />
    <Path d={`M2 0 L4 ${etek + 2}`} stroke={k.koyu} strokeWidth="1.4" />
    <Path d="M-10 0 Q-13 -26 -7 -41 Q0 -45 8 -41 Q14 -26 10 0 Z" fill={k.kumas} stroke={INK} strokeWidth="1.2" />
    {k.zirhli ? <G><Path d="M-9.4 -6 Q-11.6 -26 -6.4 -38 Q0 -42 7.4 -38 Q12.4 -26 9.4 -6 Z" fill={CELIK2} stroke={INK} strokeWidth="1" /><Path d="M-10.4 -14 H10.6 M-11 -22 H11.4 M-9.6 -30 H10.4" stroke={INK} strokeWidth="0.9" opacity="0.7" /><Path d="M-4 -38 V-6 M3.4 -38 V-6" stroke={INK} strokeWidth="0.6" opacity="0.55" /></G>
      : <G><Path d="M1 -42 Q5 -26 3 -2 L7 -2 Q10 -24 6 -41 Z" fill={k.koyu} opacity="0.75" /><Path d="M0 -36 H-4 M0 -29 H-5 M0 -22 H-5" stroke={k.sus} strokeWidth="1.2" /></G>}
    <Path d="M-11 -6 Q0 -2 11 -6 L11 0 Q0 4 -11 0 Z" fill={k.sus} stroke={INK} strokeWidth="0.9" />
    <Path d="M2 1 L5 12 L1 11 L-1 2 Z" fill={k.sus} stroke={INK} strokeWidth="0.7" />
    <Path d="M-9.6 -8 Q-11.8 -28 -6.4 -39.4" fill="none" stroke={isik} strokeWidth="1.5" strokeLinecap="round" />
  </G>;
}

function HayvanGovde({ k, isik, goz }: { k: Kiyafet; isik: string; goz: boolean }) {
  return <G>
    <Path d="M-14 6 L-20 0 L-15 -4 L-22 -12 L-16 -15 L-21 -24 L-14 -27 L-15 -36 Q-4 -46 8 -42 Q18 -30 16 -8 Q15 8 4 12 Q-8 13 -14 6 Z" fill={k.kumas} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    <Path d="M8 -30 Q14 -14 8 4 Q2 8 0 2 Q4 -14 8 -30 Z" fill={k.sus} opacity="0.4" />
    <Path d="M-19.6 -11 L-14.6 -14.4 L-19 -23 L-12.6 -26.6 L-13 -35 Q-6 -41.6 2 -42" fill="none" stroke={isik} strokeWidth="1.4" strokeLinejoin="round" />
    {goz && <Path d="M-12 -30 L-6 -24 M-14 -18 L-7 -14" stroke={k.koyu} strokeWidth="2" />}
  </G>;
}
function HayvanBas({ k, isik, goz }: { k: Kiyafet; isik: string; goz: boolean }) {
  return <G>
    <Path d="M-9 -16 Q-12 -24 -6 -25 Q-1 -24 -1 -18 Z" fill={k.kumas} stroke={INK} strokeWidth="1.1" />
    <Path d="M-11 0 Q-13 -16 0 -19 Q9 -20 12 -12 L24 -7 Q27 -3 23 -1 L14 0 L21 3 Q14 10 4 7 Q-7 9 -11 0 Z" fill={k.kumas} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    <Path d="M13 0 L15 3.4 L17 0.4 L19 3.6 L21 0.6" fill="none" stroke="#F3E6C8" strokeWidth="1.7" />
    <Circle cx="24" cy="-5" r="2.2" fill={INK} />
    <Circle cx="9" cy="-10.6" r={goz ? 2.6 : 1.7} fill={goz ? "#FFD25A" : "#2A1608"} stroke={INK} strokeWidth="0.6" />
    <Path d="M-10.6 -3 Q-11 -14 -2 -17" fill="none" stroke={isik} strokeWidth="1.4" />
  </G>;
}

function Uzuv({ boy, en, renk, isik, el }: { boy: number; en: number; renk: string; isik?: string; el?: "ten" | "pence" | "cizme" }) {
  const a = en / 2, b = a * 0.78;
  return <G>
    <Path d={`M${-a} -3 Q${-a} -6 0 -6 Q${a} -6 ${a} -3 L${b} ${boy} Q0 ${boy + 3} ${-b} ${boy} Z`} fill={renk} stroke={INK} strokeWidth="1.1" />
    {isik && <Path d={`M${-a + 0.6} -1 L${-b + 0.6} ${boy - 1}`} stroke={isik} strokeWidth="1.1" opacity="0.85" strokeLinecap="round" />}
    {el === "ten" && <G><Path d={`M${-b - 0.6} ${boy - 5} H${b + 0.6} V${boy} H${-b - 0.6} Z`} fill={DERI} stroke={INK} strokeWidth="0.7" /><Circle cx="0" cy={boy + 2} r="3.9" fill={TEN} stroke={INK} strokeWidth="1" /></G>}
    {el === "pence" && <G><Ellipse cx="0" cy={boy + 1} rx={a + 1.4} ry="5" fill={renk} stroke={INK} strokeWidth="1" /><Path d={`M-4 ${boy + 4} l-1 7 M0 ${boy + 5} l0 8 M4 ${boy + 4} l1 7`} stroke="#F3E6C8" strokeWidth="1.8" strokeLinecap="round" /></G>}
    {el === "cizme" && <Path d={`M${-b - 1} ${boy - 9} H${b + 1} L${b + 1} ${boy - 3} L${b + 8} ${boy} Q${b + 9} ${boy + 2} ${b + 7} ${boy + 2} H${-b - 1} Z`} fill={DERI} stroke={INK} strokeWidth="1.1" />}
  </G>;
}

/** İki bacağın dizi: çöktükçe bükülür; kalça, uzakta kalan ayak yere değecek kadar iner. */
export function bacakHesap(p: Poz, coker: number): { a1: number; d1: number; a2: number; d2: number; kalca: number } {
  "worklet";
  const d1 = 10 + coker * 74, d2 = 14 + coker * 62;
  const a1 = p[5] - d1 * 0.62, a2 = p[6] - d2 * 0.36;
  const boy = (a: number, d: number) => BUT * Math.cos(a * KAY) + BALDIR * Math.cos((a + d) * KAY);
  return { a1, d1, a2, d2, kalca: Math.max(boy(a1, d1), boy(a2, d2)) };
}

const SILAH_BOY: Record<ElSilah, number> = { kesici: 47, hizli: 24, ezici: 41, delici: 61, menzilli: 12, asa: 47, sancak: 66, yumruk: 3, pence: 10 };
/** Vuruş mesafesi (birim): bu uzaklıkta silahın ucu rakibin gövdesine değer, arkasından çıkmaz. */
export const VURUS_MESAFE: Record<ElSilah, number> = { kesici: 78, hizli: 58, ezici: 74, delici: 90, menzilli: 90, asa: 78, sancak: 92, yumruk: 44, pence: 46 };
/** Verilen pozda silahın değdiği nokta (birim; ayak ucundan öne +x, aşağı +y). `hedef`: rakibin gövdesine olan yatay uzaklık. */
export function silahNoktasi(p: Poz, egim: number, coker: number, silah: ElSilah, hedef: number): { x: number; y: number; ucX: number; ucY: number; aci: number } {
  const don = (a: number, x: number, y: number): [number, number] => [x * Math.cos(a * KAY) - y * Math.sin(a * KAY), x * Math.sin(a * KAY) + y * Math.cos(a * KAY)];
  const a1 = egim + p[0], a2 = a1 + p[1], a3 = a2 + p[2], o = don(egim, -3, 7 - GOVDE), k1 = don(a1, 0, 19), k2 = don(a2, 0, 19), u = don(a3, 0, 1), b = SILAH_BOY[silah];
  const x = o[0] + k1[0] + k2[0], y = o[1] + k1[1] + k2[1] - bacakHesap(p, coker).kalca, l = u[0] > 0.15 ? Math.max(3, Math.min(b, (hedef - x) / u[0])) : b * 0.7;
  return { x: x + u[0] * l, y: y + u[1] * l, ucX: x + u[0] * b, ucY: y + u[1] * b, aci: a3 };
}

interface Props { hal: SharedValue<FigurHali>; u: number; silah: ElSilah; k: Kiyafet; isik: string; kalkan: boolean; kadin?: boolean; hayvan?: Mekan["hayvan"]; ters?: boolean }
export const Tasvir = memo(function Tasvir({ hal, u, silah, k, isik, kalkan, kadin, hayvan, ters }: Props) {
  // Kök görünüm sıfır boyludur; ayak ucuna konur, içindekiler ona göre yerleşir.
  const S = 132, sB = S * u;
  const kok = useAnimatedStyle(() => { const h = hal.value; return { transform: [{ translateX: h.x }, { translateY: h.y }, { rotate: `${h.don}deg` }] }; });
  const kalca = useAnimatedStyle(() => { const b = bacakHesap(hal.value.p, hal.value.coker); return { transform: [{ translateY: -b.kalca * u }] }; });
  const but1 = useAnimatedStyle(() => ({ transform: [{ rotate: `${bacakHesap(hal.value.p, hal.value.coker).a1}deg` }] }));
  const but2 = useAnimatedStyle(() => ({ transform: [{ rotate: `${bacakHesap(hal.value.p, hal.value.coker).a2}deg` }] }));
  const bal1 = useAnimatedStyle(() => ({ transform: [{ rotate: `${10 + hal.value.coker * 74}deg` }] }));
  const bal2 = useAnimatedStyle(() => ({ transform: [{ rotate: `${14 + hal.value.coker * 62}deg` }] }));
  const govde = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.egim}deg` }] }));
  const bas = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.p[4] - hal.value.egim * 0.5}deg` }] }));
  const kol = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.p[0]}deg` }] }));
  const onkol = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.p[1]}deg` }] }));
  const el = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.p[2]}deg` }] }));
  const arka = useAnimatedStyle(() => ({ transform: [{ rotate: `${hal.value.p[3]}deg` }] }));
  const kumas = k.kumas, kolRenk = hayvan ? k.kumas : k.zirhli ? CELIK2 : k.kumas, kolEn = hayvan ? 14 : 10;
  const orta = (s: number) => kare(s, u, S / 2, S / 2);
  const ucta = (s: number, y: number) => kare(s, u, S / 2, S / 2 + y);
  const bacak = (st: object, bs: object, renk: string, on: boolean) => <Animated.View style={[kare(S, u, on ? 2 : -3, 0), st]}>
    <View style={orta(76)}><Yuz s={76} u={u}><Uzuv boy={BUT} en={hayvan ? 19 : 13} renk={renk} isik={on ? undefined : isik} /></Yuz></View>
    <Animated.View style={[ucta(76, BUT), bs]}><Yuz s={76} u={u}><Uzuv boy={BALDIR} en={hayvan ? 14 : 10} renk={renk} isik={on ? undefined : isik} el={hayvan ? "pence" : "cizme"} /></Yuz></Animated.View>
  </Animated.View>;
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }, kok]}>
    <View style={{ width: 0, height: 0, transform: ters ? [{ scaleX: -1 }] : [] }}>
      <Animated.View style={[{ position: "absolute", width: 0, height: 0 }, kalca]}>
        {bacak(but2, bal2, k.koyu, false)}
        <Animated.View style={[kare(S, u, 0, 0), { zIndex: 1 }, govde]}>
          {/* arka kol (kalkan) gövdenin ardında */}
          <Animated.View style={[kare(92, u, S / 2 + 5, S / 2 - GOVDE + 8), arka]}><Yuz s={92} u={u}>
            <Uzuv boy={17} en={kolEn - 1} renk={k.koyu} isik={isik} />
            <G transform="translate(0 17) rotate(-46)"><Uzuv boy={15} en={kolEn - 2} renk={k.koyu} isik={isik} el={hayvan ? "pence" : "ten"} /></G>
          </Yuz></Animated.View>
          <View style={orta(116)}><Yuz s={116} u={u}>{hayvan ? <HayvanGovde k={k} isik={isik} goz={hayvan === "canavar"} /> : <Govde k={k} isik={isik} kadin={kadin} />}</Yuz></View>
          <Animated.View style={[kare(80, u, S / 2 + 2, S / 2 - GOVDE - (hayvan ? 2 : 0)), bas]}><Yuz s={80} u={u}>{hayvan ? <HayvanBas k={k} isik={isik} goz={hayvan === "canavar"} /> : <Bas k={k} isik={isik} kadin={kadin} />}</Yuz></Animated.View>
        </Animated.View>
        <View style={{ position: "absolute", width: 0, height: 0, zIndex: 2 }}>{bacak(but1, bal1, kumas, true)}</View>
        <Animated.View style={[kare(S, u, 0, 0), { zIndex: 3 }, govde]}>
          <Animated.View style={[kare(S, u, S / 2 - 3, S / 2 - GOVDE + 7), kol]}>
            <View style={orta(60)}><Yuz s={60} u={u}><Uzuv boy={19} en={kolEn} renk={kolRenk} isik={isik} /></Yuz></View>
            <Animated.View style={[ucta(S, 19), onkol]}>
              <Animated.View style={[ucta(S, 19), el]}><Yuz s={S} u={u}><Silah tur={silah} sus={k.sus} isik={isik} /></Yuz></Animated.View>
              <View style={orta(60)}><Yuz s={60} u={u}><Uzuv boy={17} en={kolEn - 1} renk={kolRenk} isik={isik} el={hayvan ? "pence" : "ten"} /></Yuz></View>
            </Animated.View>
          </Animated.View>
          {/* kalkan kolun ucunda, gövdenin önünde görünür */}
          {kalkan && <Animated.View style={[kare(92, u, S / 2 + 5, S / 2 - GOVDE + 8), arka]}><Yuz s={92} u={u}><G transform="translate(0 17) rotate(-46) translate(0 15)">
            <Ellipse cx="0" cy="2" rx="16" ry="10" fill={k.koyu} stroke={INK} strokeWidth="1.4" /><Ellipse cx="0" cy="2" rx="12" ry="7" fill="none" stroke={k.sus} strokeWidth="1.4" /><Ellipse cx="0" cy="2" rx="4" ry="3" fill={CELIK} stroke={INK} strokeWidth="1" />
          </G></Yuz></Animated.View>}
        </Animated.View>
      </Animated.View>
    </View>
  </Animated.View>;
});

/** Kartlarda rakibin büstü: tek çizim, hareketsiz. */
export const RakipBusti = memo(function RakipBusti({ k, isik, hayvan, boy }: { k: Kiyafet; isik: string; hayvan?: Mekan["hayvan"]; boy: number }) {
  return <Svg width={boy} height={boy} viewBox={hayvan ? "-30 -72 66 66" : "-28 -80 60 60"}>
    {hayvan ? <G><HayvanGovde k={k} isik={isik} goz={hayvan === "canavar"} /><G transform="translate(2 -45)"><HayvanBas k={k} isik={isik} goz={hayvan === "canavar"} /></G></G>
      : <G><Govde k={k} isik={isik} /><G transform="translate(2 -43)"><Bas k={k} isik={isik} /></G></G>}
  </Svg>;
});
