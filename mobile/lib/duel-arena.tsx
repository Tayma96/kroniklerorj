// Dövüş arenası: Karagöz perdesi. Arkadan aydınlatılmış perde önünde iki renkli tasvir (oyuncu solda, rakip sağda).
// Motor (lib/combat.ts) değişmez; arena yalnız son turun sonucunu (log) canlandırır.
import { useEffect, useRef, memo } from "react";
import { View, Text, Image, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence, withDelay, withRepeat, cancelAnimation, Easing } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
import type { BattleState, Move, RakipSilah } from "./combat";
import { MOVES } from "./combat";
import { GameIcon } from "./icons";
import { useSadeMod } from "./use-sade-mod";
import { useCanli } from "./use-canli";
import { SAHNE_GORSEL } from "./sahne-tema";
import { C, F } from "./theme";

const FIG_W = 96, FIG_H = 150, ARM = 92;

// Tasvirin gövdesi (sağa bakar): sivri miğfer, kaftan, pelerin, bacaklar. Deri tasvir gibi renkli, koyu konturlu.
function Body({ fill, trim }: { fill: string; trim: string }) {
  const ink = "#1A0F08";
  return <Svg width={FIG_W} height={FIG_H} viewBox="0 0 100 160">
    <Path d="M44 62 Q26 92 28 132 L40 130 Q40 94 51 64 Z" fill={trim} stroke={ink} strokeWidth="1.4" opacity={0.92} />
    <Path d="M39 150 L45 104 L53 104 L48 150 Z" fill={fill} stroke={ink} strokeWidth="1.4" />
    <Path d="M57 150 L55 104 L63 104 L69 150 Z" fill={fill} stroke={ink} strokeWidth="1.4" />
    <Path d="M35 150 L50 150 L49 154 L33 154 Z M55 150 L71 150 L73 154 L56 154 Z" fill={ink} />
    <Path d="M36 108 Q33 72 44 58 L61 58 Q71 72 68 108 Z" fill={fill} stroke={ink} strokeWidth="1.6" />
    <Path d="M37 92 L67 92 L67 97 L37 97 Z" fill={trim} stroke={ink} strokeWidth="1" />
    <Circle cx="44" cy="76" r="1.6" fill={trim} /><Circle cx="52" cy="80" r="1.6" fill={trim} /><Circle cx="60" cy="76" r="1.6" fill={trim} />
    <Circle cx="53" cy="45" r="10" fill={fill} stroke={ink} strokeWidth="1.5" />
    <Path d="M41 44 Q53 16 65 44 Z" fill={trim} stroke={ink} strokeWidth="1.5" />
    <Path d="M53 19 L53 10" stroke={ink} strokeWidth="2" />
    <Circle cx="58" cy="45" r="1.4" fill={ink} />
  </Svg>;
}

// Hayvan gövdesi (sağa bakar): arka ayakları üstünde kalkmış, kürklü, miğfersiz ve kaftansız.
function BeastBody({ fill, trim }: { fill: string; trim: string }) {
  const ink = "#1A0F08";
  return <Svg width={FIG_W} height={FIG_H} viewBox="0 0 100 160">
    <Path d="M30 128 Q22 146 28 152 L46 152 L46 128 Z" fill={fill} stroke={ink} strokeWidth="1.5" />
    <Path d="M52 128 L54 152 L74 152 Q78 144 68 128 Z" fill={fill} stroke={ink} strokeWidth="1.5" />
    <Path d="M28 150 l-3 5 M34 152 l-1 5 M40 152 l0 5 M58 152 l1 5 M65 152 l2 5 M72 151 l4 4" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
    <Path d="M30 68 L22 74 L27 80 L18 88 L25 94 L18 104 L26 110 L22 122 L32 136 Q50 144 68 134 Q80 112 72 84 Q68 66 58 60 L40 60 Z" fill={fill} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
    <Path d="M52 82 Q66 92 64 116 Q60 128 52 130 Q46 106 52 82 Z" fill={trim} opacity={0.35} />
    <Path d="M36 48 Q32 38 38 34 Q44 34 45 40 Z M54 38 Q56 31 62 33 Q65 38 60 44 Z" fill={fill} stroke={ink} strokeWidth="1.4" />
    <Path d="M36 62 Q32 46 46 40 Q58 36 66 46 L80 52 Q84 56 80 60 L70 62 L78 65 Q70 72 58 70 Q44 74 36 62 Z" fill={fill} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
    <Path d="M70 62 L72 65 L74 62.5 L76 65 L78 62" fill="none" stroke="#F3E6C8" strokeWidth="1.6" />
    <Circle cx="80" cy="54" r="2.4" fill={ink} /><Circle cx="62" cy="50" r="2.2" fill="#F3D27A" stroke={ink} strokeWidth="0.8" />
  </Svg>;
}

// Elde tutulan: kuşanılan silahın sınıfı (kesici kılıç, hızlı hançer, ezici gürz/balta, delici mızrak, menzilli yay),
// silahsızsa yumruk, hayvanda pençe; dervişte asa, sancaktarda sancak. Görsel varlık eklemeden aynı SVG kolda çizilir.
export type ElSilah = RakipSilah | "yumruk";
const STEEL = "#E9E2D0", WOOD = "#8A5A2B";
function Weapon({ kind, trim, ink }: { kind: ElSilah; trim: string; ink: string }) {
  switch (kind) {
    case "hizli": return <G>
      <Path d="M71 53 L74 51 L75 63 L72 64 Z" fill={trim} stroke={ink} strokeWidth="1" />
      <Path d="M74 57 L88 42 L89 45 L77 60 Z" fill={STEEL} stroke={ink} strokeWidth="1.2" />
    </G>;
    case "ezici": return <G>
      <Path d="M72 59 L92 37 L95 40 L75 62 Z" fill={WOOD} stroke={ink} strokeWidth="1.2" />
      <Circle cx="94" cy="37" r="6.5" fill="#6E6A62" stroke={ink} strokeWidth="1.4" />
      <Path d="M94 28 L94 31 M101 37 L98 37 M94 46 L94 43 M87 37 L90 37" stroke={ink} strokeWidth="2" />
    </G>;
    case "delici": return <G>
      <Path d="M58 72 L95 30 L97 32 L60 74 Z" fill={WOOD} stroke={ink} strokeWidth="1.1" />
      <Path d="M93 27 L100 20 L99 31 Z" fill={STEEL} stroke={ink} strokeWidth="1.2" />
    </G>;
    case "menzilli": return <G>
      <Path d="M78 30 Q96 57 78 84" fill="none" stroke={WOOD} strokeWidth="3.2" />
      <Path d="M78 30 L78 84" stroke="#F3E6C8" strokeWidth="0.9" />
    </G>;
    case "yumruk": return <Circle cx="74" cy="57" r="5" fill={trim} stroke={ink} strokeWidth="1.3" />;
    case "asa": return <G>
      <Path d="M55 78 L93 26 L96 28 L58 80 Z" fill={WOOD} stroke={ink} strokeWidth="1.2" />
      <Path d="M94 27 Q88 18 95 15 Q103 14 101 22 Q99 26 95 24" fill="none" stroke={WOOD} strokeWidth="3" strokeLinecap="round" />
    </G>;
    case "sancak": return <G>
      <Path d="M56 76 L91 26 L93 28 L58 78 Z" fill={WOOD} stroke={ink} strokeWidth="1.1" />
      <Path d="M90 25 L98 13 L97 28 Z" fill={STEEL} stroke={ink} strokeWidth="1.2" />
      <Path d="M89 30 Q76 22 66 30 Q62 38 50 34 L58 44 L52 52 Q66 56 74 46 L79 45 Z" fill="#7A1F1A" stroke={ink} strokeWidth="1.2" />
      <Path d="M70 36 a5 5 0 1 0 4 7 a4 4 0 1 1 -4 -7 Z" fill={trim} />
    </G>;
    case "pence": return <G>
      <Path d="M73 52 Q82 46 86 38 M75 57 Q86 53 91 46 M74 62 Q85 62 90 56" fill="none" stroke="#F3E6C8" strokeWidth="2.4" strokeLinecap="round" />
    </G>;
    default: return <G>
      <Path d="M70 52 L74 50 L76 66 L72 67 Z" fill={trim} stroke={ink} strokeWidth="1" />
      <Path d="M74 57 L99 30 L100 33 L77 60 Z" fill={STEEL} stroke={ink} strokeWidth="1.2" />
    </G>;
  }
}
// Kol + elindeki (omuz, kutunun ortasında; dönme omuz çevresinde olur). Savuştururken kalkan görünür.
function Arm({ fill, trim, shield, weapon }: { fill: string; trim: string; shield: boolean; weapon: ElSilah }) {
  const ink = "#1A0F08";
  return <Svg width={ARM} height={ARM} viewBox="0 0 100 100">
    <G>
      <Path d="M50 47 L72 54 L70 61 L49 55 Z" fill={fill} stroke={ink} strokeWidth="1.4" />
      <Weapon kind={weapon} trim={trim} ink={ink} />
    </G>
    {shield && <G>
      <Circle cx="66" cy="62" r="15" fill={trim} stroke={ink} strokeWidth="1.8" />
      <Circle cx="66" cy="62" r="5" fill={fill} stroke={ink} strokeWidth="1.2" />
    </G>}
  </Svg>;
}

type Exchange = { kind: "pHit" | "eHit" | "tie" | "recover"; block: boolean } | null;
function lastExchange(bs: BattleState): Exchange {
  for (let i = bs.log.length - 1; i >= 0; i--) {
    const k = bs.log[i].k;
    if (k === "cb.log.win") return { kind: "pHit", block: false };
    if (k === "cb.log.loseOpen") return { kind: "eHit", block: false };
    if (k === "cb.log.loseBlock") return { kind: "eHit", block: true };
    if (k === "cb.log.tie") return { kind: "tie", block: false };
    if (k === "war.log.recover") return { kind: "recover", block: false };
    if (k === "cb.log.start" || k === "cb.log.volley") return null;
  }
  return null;
}

// Tasvir arena dışında tanımlı ve memo'lu: her turda SVG gövde baştan kurulmaz (düşük cihazda kare kaybı olmasın).
// Animasyonlu stiller paylaşılan değerlere bağlı olduğundan yeniden çizim gerekmeden akar.
type FigProps = { fill: string; trim: string; shield: boolean; weapon: ElSilah; armStyle: object; flashStyle: object };
const Figure = memo(function Figure({ fill, trim, shield, weapon, armStyle, flashStyle }: FigProps) {
  return <View style={{ width: FIG_W, height: FIG_H }}>
    {weapon === "pence" ? <BeastBody fill={fill} trim={trim} /> : <Body fill={fill} trim={trim} />}
    <Animated.View style={[{ position: "absolute", left: 56 - ARM / 2, top: 58 - ARM / 2 }, armStyle]}>
      <Arm fill={fill} trim={trim} shield={shield} weapon={weapon} />
    </Animated.View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FF4A2A", borderRadius: 30 }, flashStyle]} />
  </View>;
});

function Bar({ value, max, color, height = 6 }: { value: number; max: number; color: string; height?: number }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return <View style={{ height, borderRadius: height / 2, backgroundColor: "rgba(26,15,8,0.55)", overflow: "hidden", borderWidth: 1, borderColor: "rgba(26,15,8,0.8)" }}>
    <View style={{ width: `${pct}%`, height: "100%", backgroundColor: color }} />
  </View>;
}

export function DuelArena({ bs, youLabel, intentLabel, breathLabel, moveLabel, orLabel, desperateLabel, pWeapon, eWeapon, kisa = false }: { kisa?: boolean; bs: BattleState; youLabel: string; intentLabel: string; breathLabel: string; moveLabel: (m: Move) => string; orLabel: (a: Move, b: Move) => string; desperateLabel: string; pWeapon: ElSilah; eWeapon: ElSilah }) {
  const reduced = useSadeMod(), canli = useCanli();
  const { width } = useWindowDimensions();
  const W = Math.min(width - 24, 460), H = kisa ? 196 : width < 430 ? 262 : 236; // kısa ekranda (≤760 px) perde alçalır, figürler küçülür: niyet ve düğmeler hep görünür · dar ekranda üst bilgiler iki satıra iner, niyet rozeti figürün üstünde kalır
  const K = kisa ? 0.72 : 1, FW = FIG_W * K, FH = FIG_H * K;
  const olcek = { width: FIG_W, height: FIG_H, transform: [{ translateX: (FW - FIG_W) / 2 }, { translateY: (FH - FIG_H) / 2 }, { scale: K }] };
  const gap = W * 0.16; // figürlerin kenara uzaklığı
  const pX = useSharedValue(0), eX = useSharedValue(0), pArm = useSharedValue(-25), eArm = useSharedValue(-25);
  const pFlash = useSharedValue(0), eFlash = useSharedValue(0), spark = useSharedValue(0), bob = useSharedValue(0);
  const pFall = useSharedValue(0), eFall = useSharedValue(0);
  const lastRound = useRef(bs.round);
  const block = useRef(false);

  useEffect(() => {
    bob.value = 0;
    if (!canli) return;
    bob.value = withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, false);
    return () => cancelAnimation(bob);
  }, [canli]);

  useEffect(() => {
    if (bs.round === lastRound.current) return;
    lastRound.current = bs.round;
    const ex = lastExchange(bs);
    if (!ex || reduced) return;
    block.current = ex.block;
    const lunge = gap * 0.9;
    const strike = (x: typeof pX, arm: typeof pArm, dir: 1 | -1) => {
      x.value = withSequence(withTiming(dir * lunge, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 280 }));
      arm.value = withSequence(withTiming(70, { duration: 170 }), withTiming(-25, { duration: 300 }));
    };
    const reel = (x: typeof pX, flash: typeof pFlash, dir: 1 | -1) => {
      x.value = withSequence(withDelay(150, withTiming(dir * 16, { duration: 80 })), withTiming(0, { duration: 220 }));
      flash.value = withSequence(withDelay(150, withTiming(1, { duration: 60 })), withTiming(0, { duration: 280 }));
    };
    if (ex.kind === "pHit") { strike(pX, pArm, 1); reel(eX, eFlash, 1); }
    else if (ex.kind === "eHit") { strike(eX, eArm, -1); if (!ex.block) reel(pX, pFlash, -1); else pArm.value = withSequence(withTiming(-60, { duration: 150 }), withTiming(-25, { duration: 320 })); }
    else if (ex.kind === "tie") { strike(pX, pArm, 1); strike(eX, eArm, -1); }
    else { pX.value = withSequence(withTiming(-18, { duration: 200 }), withTiming(0, { duration: 400 })); strike(eX, eArm, -1); reel(pX, pFlash, -1); }
    spark.value = withSequence(withDelay(140, withTiming(1, { duration: 70 })), withTiming(0, { duration: 300 }));
  }, [bs.round]);

  useEffect(() => {
    if (!bs.over) { pFall.value = 0; eFall.value = 0; return; }
    const fall = (v: typeof pFall) => { v.value = reduced ? 1 : withDelay(380, withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) })); };
    fall(bs.won ? eFall : pFall);
  }, [bs.over, bs.won]);

  const pStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pX.value }, { translateY: bob.value * -2 + pFall.value * 30 }, { rotate: `${-pFall.value * 78}deg` }], opacity: 1 - pFall.value * 0.35 }));
  const eStyle = useAnimatedStyle(() => ({ transform: [{ translateX: eX.value }, { translateY: (1 - bob.value) * -2 + eFall.value * 30 }, { rotate: `${eFall.value * 78}deg` }], opacity: 1 - eFall.value * 0.35 }));
  const pArmStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${pArm.value}deg` }] }));
  const eArmStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${eArm.value}deg` }] }));
  const pFlashStyle = useAnimatedStyle(() => ({ opacity: pFlash.value * 0.55 }));
  const eFlashStyle = useAnimatedStyle(() => ({ opacity: eFlash.value * 0.55 }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: spark.value, transform: [{ scale: 0.5 + spark.value * 0.9 }] }));

  const PL = { fill: "#2F6A63", trim: "#D9A441" }, EN = eWeapon === "pence" ? { fill: "#5A3A22", trim: "#B98A54" } : { fill: "#8A2E24", trim: "#E2B65A" };
  // Oyuncunun gördüğü niyet: net ise tek hamle, belirsizse iki aday (gerçek hamle gizli kalır).
  const intent = MOVES.find((m) => m.id === (bs.intentShown ?? bs.enemyIntent));
  const alt = bs.intentAlt ? MOVES.find((m) => m.id === bs.intentAlt) : undefined;
  const intentText = intent ? (alt ? orLabel(intent.id, alt.id) : moveLabel(intent.id)) : "";
  const showShield = bs.lastMove === "savustur";
  const figTop = H - FH - 18;
  const dar = W < 340;

  return <View style={{ width: W, height: H, alignSelf: "center", borderRadius: 10, overflow: "hidden", borderWidth: 3, borderColor: "#5A3A1C" }}>
    {/* Perde: arkadan vuran kandil ışığı, uzakta soluk sahne */}
    <LinearGradient colors={["#F6DFA8", "#E9C47E", "#B9853F"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
    <Image accessible={false} source={SAHNE_GORSEL.gurbet_yol} resizeMode="cover" style={[StyleSheet.absoluteFill, { opacity: 0.16 }]} />
    <LinearGradient pointerEvents="none" start={{ x: 0.5, y: 0.35 }} end={{ x: 0.5, y: 1 }} colors={["rgba(90,50,20,0)", "rgba(90,50,20,0.45)"]} style={StyleSheet.absoluteFill} />
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 6, borderColor: "rgba(60,35,15,0.25)", borderRadius: 6 }]} />
    {/* Zemin gölgeleri */}
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Ellipse cx={gap + FW / 2} cy={H - 16} rx={34} ry={6} fill="rgba(40,22,8,0.35)" />
      <Ellipse cx={W - gap - FW / 2} cy={H - 16} rx={34} ry={6} fill="rgba(40,22,8,0.35)" />
    </Svg>

    {/* Üst bilgiler: sende can+nefes+üstünlük, rakipte can+niyet */}
    <View style={{ position: "absolute", top: 8, left: 10, width: W * 0.42 }}>
      <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 12, color: "#2A170A" }}>{youLabel} · {Math.max(0, Math.round(bs.playerHp))}</Text>
      <Bar value={bs.playerHp} max={bs.playerMax} color="#3F8E58" />
      <View style={{ height: 4 }} />
      <Bar value={bs.breath ?? 100} max={bs.breathMax ?? 100} color="#4E7FA6" height={4} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 4, rowGap: 2, marginTop: 4 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 14, color: "#3B230E", maxWidth: "100%" }}>{breathLabel}</Text>
        <View style={{ flexDirection: "row", gap: 4, paddingHorizontal: 2 }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 8, height: 8, transform: [{ rotate: "45deg" }], borderWidth: 1, borderColor: "#3B230E", backgroundColor: i < (bs.momentum || 0) ? "#B8341F" : "transparent" }} />)}</View>
      </View>
    </View>
    <View style={{ position: "absolute", top: 8, right: 10, width: W * 0.42, alignItems: "flex-end" }}>
      <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 12, lineHeight: 15, color: "#2A170A", textAlign: "right" }}>{bs.enemyName} · {Math.max(0, Math.round(bs.enemyHp))}</Text>
      <View style={{ alignSelf: "stretch" }}><Bar value={bs.enemyHp} max={bs.enemyMax} color="#B8341F" /></View>
    </View>

    {/* Rakibin niyeti: başının üstünde */}
    {/* Kısa rozet (hamle adı); niyetin hikâyeli satırı düğmelerin üstünde, hep görünür (kısa ekranda rozet yerine yalnız o). Dar ekranda sol bilgilere taşmasın diye yalnız ad. */}
    {!kisa && !bs.over && intent && <View accessible accessibilityLabel={`${intentLabel} ${intentText}${bs.desperate ? " · " + desperateLabel : ""}`} style={{ position: "absolute", bottom: H - figTop + 2, right: dar ? 8 : gap - 6, maxWidth: W * (dar ? 0.48 : 0.44), flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: "rgba(26,15,8,0.82)", borderWidth: 1, borderColor: bs.desperate ? "#E05A30" : "#C9A24E" }}>
      <GameIcon name={bs.desperate ? "flame" : alt ? "hourglass" : intent.icon} size={14} color={bs.desperate ? "#FF9C6A" : "#F3D27A"} />
      <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 14, color: "#F6EAD0", flexShrink: 1 }}>{bs.desperate ? `${intentText} · ${desperateLabel}` : intentText}</Text>
    </View>}

    {/* Figürler */}
    <Animated.View style={[{ position: "absolute", left: gap, top: figTop, width: FW, height: FH }, pStyle]}><View style={olcek}><Figure fill={PL.fill} trim={PL.trim} shield={showShield} weapon={pWeapon} armStyle={pArmStyle} flashStyle={pFlashStyle} /></View></Animated.View>
    <Animated.View style={[{ position: "absolute", right: gap, top: figTop, width: FW, height: FH }, eStyle]}>
      <View style={olcek}><View style={{ transform: [{ scaleX: -1 }] }}><Figure fill={EN.fill} trim={EN.trim} shield={false} weapon={eWeapon} armStyle={eArmStyle} flashStyle={eFlashStyle} /></View></View>
    </Animated.View>

    {/* Kıvılcım: çarpışma noktası */}
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: W / 2 - 22, top: figTop + 30, width: 44, height: 44 }, sparkStyle]}>
      <Svg width={44} height={44} viewBox="0 0 44 44">
        <Path d="M22 0 L25 17 L44 22 L25 27 L22 44 L19 27 L0 22 L19 17 Z" fill="#FFF3B0" stroke="#E07A1F" strokeWidth="1.2" />
      </Svg>
    </Animated.View>
  </View>;
}
