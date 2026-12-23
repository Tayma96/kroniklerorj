// Yeraltı ağacı görünümü: üç sekme, bir seferde tek dal. Düğüme dokununca tek kısa açıklama ve tek düğme açılır.
import { useState } from "react";
import { View, Text } from "react-native";
import { DesignPressable as Pressable } from "./design-pressable";
import { GameIcon } from "./icons";
import { hap } from "./haptics";
import { playSkill } from "./sound";
import { C, F } from "./theme";
import { dugumAc, tovbeKalan } from "./game";
import { DALLAR, DUGUMLER, agacPuan, dugumKilidi, type DalId, type Dugum, type DugumId, type DugumYeri } from "./suc-agac";
import { Kart, KararSatiri, Metin, useSuc } from "./suc-ui";

const ONAY: Partial<Record<DugumYeri, string>> = { catal: "suc.ag.onay.catal", doruk: "suc.ag.onay.doruk", kopru: "suc.ag.onay.kopru" };
const SIRA: DugumYeri[] = ["kok", "govde", "catal", "usta", "doruk"];
export function AgacGorunumu() {
  const { state, apply, t, P, kapali, row } = useSuc(); const a = state.player.suc_agac; const d = a?.d || []; const puan = agacPuan(a);
  const [dal, setDal] = useState<DalId>("ince"); const [sec, setSec] = useState<DugumId | null>(null); const [onay, setOnay] = useState(false);
  const var_ = (id: DalId, yer: DugumYeri) => DUGUMLER.some((x) => x.dal === id && x.yer === yer && d.includes(x.id));
  // Köprü yalnız koşulu yaklaşınca görünür: bir dalda gövde açık, öbüründe en az kök açık.
  const kopruler = DUGUMLER.filter((x) => x.yer === "kopru" && x.iki!.includes(dal) && (d.includes(x.id) || (!d.some((q) => DUGUMLER.find((y) => y.id === q)!.yer === "kopru") && x.iki!.every((q) => var_(q, "kok")) && x.iki!.some((q) => var_(q, "govde")))));
  const neden = (x: Dugum) => { const k = dugumKilidi(a, x.id); return k === null ? "" : k === "govdeler" ? P("suc.ag.k.govdeler", [x.iki!.map((q) => t("suc.dal." + q)).join(" · ")]) : t("suc.ag.k." + k); };
  const dokun = (id: DugumId) => { hap("selection"); setOnay(false); setSec((x) => (x === id ? null : id)); };
  const ac = (x: Dugum) => { setOnay(false); playSkill(); apply((s) => dugumAc(s, x.id)); };
  const Dugme = ({ x }: { x: Dugum }) => {
    const acik = d.includes(x.id), k = dugumKilidi(a, x.id), hazir = k === null, secili = sec === x.id; const renk = acik ? C.gold : hazir ? C.parchment : C.parchmentMuted;
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: secili, selected: acik }} accessibilityLabel={[t("suc.dg." + x.id), acik ? t("suc.ag.k.acik") : neden(x)].filter(Boolean).join(". ")} onPress={() => dokun(x.id)}
        style={{ flex: 1, minHeight: 84, alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 8, borderWidth: secili ? 1.5 : 1, borderColor: secili || acik ? C.goldDim : C.border, backgroundColor: acik ? "rgba(201,168,76,0.10)" : "rgba(20,14,8,0.92)" }}>
        <GameIcon name={acik || hazir || k === "puan" || k === "once" ? x.icon : "x"} size={24} color={acik ? C.gold : hazir ? C.goldDim : C.parchmentMuted} />
        <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: renk, textAlign: "center" }}>{t("suc.dg." + x.id)}</Text>
      </Pressable>
    );
  };
  const Ayrinti = ({ x }: { x: Dugum }) => {
    const k = dugumKilidi(a, x.id); const agir = !!ONAY[x.yer]; const tovbe = tovbeKalan(state) > 0;
    return (
      <View style={{ paddingHorizontal: 4, paddingTop: 8 }}>
        <Metin tone={C.parchment}>{t(`suc.dg.${x.id}.d`)}</Metin>
        {k === "acik" ? <Metin mt={4} tone={C.gold}>{t("suc.ag.k.acik")}</Metin> : k !== null ? <Metin mt={4} tone={C.roseDim}>{neden(x)}</Metin>
          : tovbe ? <Metin mt={4} tone={C.roseDim}>{kapali(state, "tovbe")}</Metin>
          : onay ? <><Metin mt={6} tone={C.ember}>{t(ONAY[x.yer]!)}</Metin><KararSatiri ad={t("suc.ag.onayla")} ton={C.gold} onPress={() => ac(x)} /><KararSatiri ad={t("suc.ag.vaz")} onPress={() => setOnay(false)} /></>
          : <KararSatiri ad={t("suc.ag.ac")} ton={C.gold} onPress={() => (agir ? setOnay(true) : ac(x))} />}
      </View>
    );
  };
  const Cizgi = ({ yanan }: { yanan: boolean }) => <View style={{ alignSelf: "center", width: 2, height: 18, backgroundColor: yanan ? C.goldDim : C.border }} />;
  return (
    <View>
      <Metin tone={puan ? C.gold : C.parchment} bold>{P("suc.ag.puan", [puan, d.length])}</Metin>
      {!puan && <Metin mt={4}>{t("suc.ag.nasil")}</Metin>}
      <View accessibilityRole="tablist" style={{ flexDirection: row, gap: 6, marginTop: 12, marginBottom: 14 }}>
        {DALLAR.map((x) => (
          <Pressable key={x.id} accessibilityRole="tab" accessibilityState={{ selected: dal === x.id }} accessibilityLabel={t("suc.dal." + x.id)} onPress={() => { hap("tap"); setDal(x.id); setSec(null); setOnay(false); }}
            style={{ flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, borderBottomWidth: 2, borderBottomColor: dal === x.id ? C.gold : C.border }}>
            <GameIcon name={x.icon} size={18} color={dal === x.id ? C.gold : C.parchmentMuted} />
            <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, textAlign: "center", color: dal === x.id ? C.gold : C.parchmentMuted }}>{t("suc.dal." + x.id)}</Text>
          </Pressable>))}
      </View>
      {SIRA.map((yer, i) => { const ds = DUGUMLER.filter((x) => x.dal === dal && x.yer === yer); const s = ds.find((x) => x.id === sec); return (
        <View key={yer}>
          {i > 0 && <Cizgi yanan={var_(dal, SIRA[i - 1])} />}
          <View style={{ flexDirection: row, alignItems: ds.length > 1 ? "stretch" : "center", gap: 8, paddingHorizontal: ds.length > 1 ? 0 : 48 }}>
            {ds.map((x, j) => [j ? <View key="ya" style={{ justifyContent: "center" }}><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>{t("suc.ag.ya")}</Text></View> : null, <Dugme key={x.id} x={x} />])}
          </View>
          {s && <Ayrinti x={s} />}
        </View>); })}
      {kopruler.map((x) => <View key={x.id} style={{ marginTop: 22 }}><Metin size={13} bold tone={C.goldDim}>{`${t("suc.ag.kopruler")} · ${x.iki!.map((q) => t("suc.dal." + q)).join(" · ")}`}</Metin><View style={{ flexDirection: row, marginTop: 6 }}><Dugme x={x} /></View>{sec === x.id && <Ayrinti x={x} />}</View>)}
      <Metin mt={20} size={13}>{t("suc.ag.vasi")}</Metin>
    </View>
  );
}
