import { useState } from "react";
import { DesignPressable as Pressable } from "./design-pressable";
import { View, Text } from "react-native";
import { useGame } from "./store";
import { useI18n, applyParams } from "./i18n";
import { playerArmyWar, canJoinArmy, joinArmy, canServeArmy, serveArmy, DefenseOrder, canCommandDefense, commandDefense, defenseOrderCost, canMeydan, meydanBaslat, meydanBirak, meydanHali, meydanRol, meydanTarafi } from "./game";
import { FrontMove } from "./army";
import { ganimetParcalari, ParcaResim, PayKararlari, PaySonucu } from "./ganimet-ui";
import { router } from "expo-router";
import { GameIcon } from "./icons";
import { GameButton } from "./ui";
import { C, F } from "./theme";

const HAMLE_SIMGE: Record<FrontMove, string> = { hold: "shield", advance: "crossed-swords", rescue: "healing" };
const EMIR_SIMGE: Record<DefenseOrder, string> = { ikmal: "wheat", siper: "castle", kesif: "eye" };

function Cubuk({ ad, deger, renk }: { ad: string; deger: number; renk: string }) {
  return <View accessible accessibilityLabel={`${ad} ${deger}/100`} style={{ marginTop: 6 }}>
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>{ad}</Text><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim }}>{deger}</Text></View>
    <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(0,0,0,0.45)", overflow: "hidden", marginTop: 2 }}><View style={{ width: `${Math.max(0, Math.min(100, deger))}%`, height: "100%", backgroundColor: renk }} /></View>
  </View>;
}

export function ArmyFront() {
  const { state, apply } = useGame();
  const { t, lang } = useI18n();
  const [bilgi, setBilgi] = useState(false);
  if (!state) return null;
  const war = playerArmyWar(state), rtl = lang === "ar", satir = rtl ? "row-reverse" as const : "row" as const, hiza = { textAlign: rtl ? "right" as const : "left" as const };
  const text = (key: string, params: (string | number)[]) => applyParams(t(key), params);
  const card = { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 14 };
  if (!war) return <View style={card}>
    <Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 15, ...hiza }}>{t("army.title")}</Text>
    <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 15, lineHeight: 22, marginTop: 6, ...hiza }}>{t(state.mpRealm ? "army.multiplayer" : "md.baris")}</Text>
  </View>;
  const duty = war.service, sefer = state.crownCampaign?.armies === war ? state.crownCampaign : null;
  const rounds = duty?.actionTurn === state.turn ? duty.rounds : 0;
  const canAct = canServeArmy(state), joinable = canJoinArmy(state), ay = sefer ? sefer.month : war.month;
  const rol = meydanRol(state), hal = rol ? meydanHali(state) : null, cikabilir = canMeydan(state);
  const satirlar = [t("army.scale"), t("md.kural"), t(state.player.crowned ? "ww.defense" : "army.eligibility"), ...(["hold", "advance", "rescue"] as const).map(x => `${t("army.move." + x)}: ${t("army.help." + x)}`)];
  return <View style={card}>
    <View style={{ flexDirection: satir, alignItems: "center", gap: 8 }}>
      <Text style={{ flex: 1, fontFamily: F.display, color: C.parchment, fontSize: 15, ...hiza }}>{t("army.title")}</Text>
      <View accessible accessibilityLabel={text("md.ay", [ay])} style={{ flexDirection: satir, gap: 4 }}>{[1, 2, 3].map(i => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: C.goldDim, backgroundColor: i <= ay ? C.goldDim : "transparent" }} />)}</View>
      <Pressable accessibilityLabel={t("md.bilgi")} accessibilityState={{ expanded: bilgi }} onPress={() => setBilgi(x => !x)} style={{ minHeight: 44, minWidth: 44, alignItems: "center" }}><GameIcon name="scroll" size={18} color={bilgi ? C.goldBright : C.parchmentMuted} /></Pressable>
    </View>
    {bilgi && <View style={{ gap: 6, marginBottom: 6 }}>{satirlar.map((x, i) => <Text key={i} style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 14, lineHeight: 20, ...hiza }}>{x}</Text>)}</View>}
    <View style={{ flexDirection: satir, gap: 16, marginTop: 4 }}>
      {(["a", "b"] as const).map(side => { const army = war[side], renk = side === meydanTarafi(state, war) ? "#3E93A3" : C.ember, yarali = (army.wounded || 0) + (army.evacuated || 0);
        return <View key={side} style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: satir, alignItems: "center", gap: 6 }}><GameIcon name="banner" size={16} color={renk} /><Text style={{ flex: 1, fontFamily: F.display, color: renk, fontSize: 13, lineHeight: 17, ...hiza }}>{t("beylik." + (side === "a" ? war.attacker : war.defender))}</Text></View>
          <View accessible accessibilityLabel={`${t("md.asker")} ${army.troops}${yarali ? `, ${t("md.yarali")} ${yarali}` : ""}`} style={{ flexDirection: satir, alignItems: "baseline", gap: 6, marginTop: 4 }}><Text style={{ fontFamily: F.display, fontSize: 20, color: C.parchment }}>{army.troops}</Text>{!!yarali && <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>{t("md.yarali")} {yarali}</Text>}</View>
          <Cubuk ad={t("md.moral")} deger={Math.round(army.morale)} renk={renk} />
          <Cubuk ad={t("md.ikmal")} deger={Math.round(side === "a" && sefer ? sefer.supplies ?? army.supplies : army.supplies)} renk={C.goldDim} />
        </View>; })}
    </View>
    {(war.peace || war.winner) && <Text style={{ fontFamily: F.serifItalic, color: C.gold, fontSize: 15, marginTop: 10, textAlign: "center" }}>{war.peace ? t("dp.negotiated") : text("md.galip", [t("beylik." + (war.winner === "a" ? war.attacker : war.defender))])}</Text>}
    {hal && <View style={{ marginTop: 12, gap: 8 }}>
      <View style={{ flexDirection: satir, alignItems: "center", justifyContent: "center", gap: 7 }}><GameIcon name="crossed-swords" size={16} color={C.ember} /><Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 14, color: C.gold }}>{hal === "bitti" ? t("md.title") : t(hal === "yakin" ? "md.yakin" : "md.acik")}</Text></View>
      {(hal === "surer" || hal === "acik" && cikabilir) && <>
        <GameButton onPress={() => { if (hal === "acik") apply(meydanBaslat); router.push("/meydan"); }} icon="banner" rtl={rtl}><Text style={{ fontFamily: F.display, fontSize: 15, color: C.inkOnGold, textAlign: "center" }}>{t(hal === "acik" ? "md.cik" : "md.don")}</Text></GameButton>
        <Pressable accessibilityLabel={`${t("cm.birak")}. ${t("cm.birak.a")}`} onPress={() => apply(meydanBirak)} style={{ minHeight: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.borderHi, borderRadius: 6, paddingHorizontal: 10 }}><Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment }}>{t("cm.birak")}</Text><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>{t("cm.birak.a")}</Text></Pressable>
      </>}
      {hal === "bitti" && !!war.meydan?.son && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment, textAlign: "center" }}>{t("md.son." + war.meydan.son.galip)} · {text("cm.ozet", war.meydan.son.dusen || [Math.round(war.meydan.son.kayip * 100), Math.round(war.meydan.son.dkayip * 100)])}</Text>}
      {hal === "bitti" && !!war.meydan?.gan && <View style={{ flexDirection: satir, justifyContent: "center", gap: 4 }}>{ganimetParcalari(war.meydan.gan).map(([k, n]) => <View key={k} accessible accessibilityLabel={k === "sancak" ? t("sv.g.sancak") : `${n} ${t("sv.g." + k)}`} style={{ alignItems: "center", flex: 1, maxWidth: 60 }}><ParcaResim ad={k} boy={42} /><Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 18, color: C.parchment }}>{k === "sancak" ? " " : n}</Text></View>)}</View>}
      {hal === "bitti" && !!war.meydan?.pay && (war.meydan.karar ? <PaySonucu state={state} /> : <PayKararlari state={state} apply={apply} />)}
      {hal === "acik" && !cikabilir && <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: "center" }}>{rounds >= 1 ? t("md.gorevBitti") : text("md.sart", [15])}</Text>}
    </View>}
    {!war.winner && state.player.crowned && war === state.realmArmyWar && <View style={{ flexDirection: satir, flexWrap: "wrap", gap: 6, marginTop: 12 }}>
      {(["ikmal", "siper", "kesif"] as DefenseOrder[]).map(order => { const olur = canCommandDefense(state, order), bedel = text("ww.coins", [defenseOrderCost(state, order)]); return <Pressable key={order} accessibilityLabel={`${t("ww.order." + order)} · ${bedel}`} accessibilityState={{ disabled: !olur }} disabled={!olur} onPress={() => apply(s => commandDefense(s, order))} style={({ pressed }) => ({ flexGrow: 1, flexBasis: "30%", minHeight: 56, padding: 8, borderWidth: 1, borderColor: pressed ? C.gold : C.borderHi, backgroundColor: pressed ? C.cardHi : "transparent", borderRadius: 6, alignItems: "center", justifyContent: "center", gap: 3, opacity: olur ? 1 : 0.45 })}>
        <GameIcon name={EMIR_SIMGE[order]} size={16} color={C.gold} /><Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 13, textAlign: "center" }}>{t("ww.order." + order)}</Text><Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 13 }}>{bedel}</Text>
      </Pressable>; })}
    </View>}
    {!war.winner && !state.player.crowned && (!duty ? <View style={{ marginTop: 12, gap: 6 }}>
      <GameButton disabled={!joinable} onPress={() => apply(joinArmy)} icon="shield" rtl={rtl}><Text style={{ fontFamily: F.display, fontSize: 15, color: C.inkOnGold, textAlign: "center" }}>{t("army.join")}</Text></GameButton>
      {!joinable && <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 14, textAlign: "center" }}>{state.player.tutsak ? state.player.tutsak.soz ? text("sv.esir.soz", [state.player.tutsak.soz]) : t("sv.esir.kisa") : text("md.sart", [25])}</Text>}
    </View> : !(hal === "acik" && cikabilir) && hal !== "surer" && hal !== "bitti" && <View style={{ marginTop: 12, gap: 6 }}>
      <View style={{ flexDirection: satir, alignItems: "center", gap: 8 }}>
        <Text style={{ fontFamily: F.display, color: C.goldDim, fontSize: 13 }}>{text("md.temas", [rounds])}</Text>
        {canAct && <Text style={{ flex: 1, fontFamily: F.serifItalic, color: C.ember, fontSize: 14, ...hiza }}>{t("army.enemy." + duty.enemy)}</Text>}
      </View>
      {canAct ? (["hold", "advance", "rescue"] as FrontMove[]).map(move => <Pressable key={move} accessibilityLabel={`${t("army.move." + move)}. ${t("army.help." + move)} ${t("army.gain." + move)}`} onPress={() => apply(s => serveArmy(s, move))} style={({ pressed }) => ({ minHeight: 54, flexDirection: satir, alignItems: "center", gap: 10, padding: 9, borderWidth: 1, borderRadius: 6, borderColor: pressed ? C.gold : C.borderHi, backgroundColor: pressed ? C.cardHi : "transparent" })}>
        <GameIcon name={HAMLE_SIMGE[move]} size={18} color={C.gold} />
        <View style={{ flex: 1 }}><Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 13, ...hiza }}>{t("army.move." + move)}</Text><Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 13, lineHeight: 18, ...hiza }}>{t("army.gain." + move)}</Text></View>
      </Pressable>) : <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 14, textAlign: "center" }}>{rounds >= 3 ? t("md.gorevBitti") : text("md.sart", [15])}</Text>}
      {duty.last && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.serifItalic, color: C.parchment, fontSize: 14, textAlign: "center" }}>{text("md.er.son", [t("army.move." + duty.last.move), duty.last.hurt])}</Text>}
    </View>)}
  </View>;
}
