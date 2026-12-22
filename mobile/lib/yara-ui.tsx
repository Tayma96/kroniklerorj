// Yaralı oyuncunun iyileşme yolu: yaranın durumu (korunuyor mu, ölüm ihtimali var mı) ve tek dokunuşla hekim ya da şifalı ot.
// Yenilgi ekranında, savaş sayfasında ve cephe/kan davası sonrasında aynı panel kullanılır; eylemler hekim ve pazar ile aynı motor çağrılarıdır.
import { View, Text } from "react-native";
import { DesignPressable as Pressable } from "./design-pressable";
import { GameState, YARA_ESIK, yaraHali, healerCost, visitHealer, buyItem, buyPrice, useItem } from "./game";
import { ITEMS } from "./world";
import { useGame } from "./store";
import { useI18n, applyParams } from "./i18n";
import { GameIcon } from "./icons";
import { hap } from "./haptics";
import { playCoin } from "./sound";
import { C, F } from "./theme";

const esyaKullan = useItem; // motor işlevi (React kancası değil)

/** `durum`: gösterilecek hâl (yenilgi ekranında sonucun önizlemesi). `once`: iyileşmeden önce yapılacak kayıt (yenilgiyi yazmak). */
export function YaraYolu({ durum, once }: { durum?: GameState; once?: () => void }) {
  const { state, apply } = useGame(); const { t, lang, rtl } = useI18n();
  const s = durum ?? state; if (!s) return null;
  const p = s.player; if (p.dead || p.age < 13 || p.health >= 100) return null;
  const hal = yaraHali(s); const satir = rtl ? "row-reverse" as const : "row" as const;
  const hekim = healerCost(s), geldi = p.healer_turn === s.turn;
  const eldeki = ["sifa", "iksir"].find((id) => (p.inventory[id] || 0) > 0); const ot = eldeki ?? "sifa", fiyat = eldeki ? 0 : buyPrice(s, ot);
  const esyaAd = (id: string) => { const v = t("it." + id); return v === "it." + id ? ITEMS[id].name : v; };
  const hekimAcik = !geldi && p.money >= hekim, otAcik = p.money >= fiyat;
  const dugme = (ikon: string, metin: string, acik: boolean, bas: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={metin} accessibilityState={{ disabled: !acik }} disabled={!acik} onPress={() => { hap("tap"); once?.(); bas(); }}
      style={{ flexGrow: 1, flexBasis: 130, minHeight: 44, flexDirection: satir, alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 5, borderWidth: 1, borderColor: acik ? "rgba(201,168,76,0.55)" : C.border, backgroundColor: acik ? "rgba(201,168,76,0.12)" : C.card }}>
      <GameIcon name={ikon} size={15} color={acik ? C.gold : C.parchmentMuted} />
      <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: acik ? C.parchment : C.parchmentMuted, textAlign: "center" }}>{metin}</Text>
    </Pressable>
  );
  return <View accessibilityLiveRegion="polite" style={{ gap: 8 }}>
    {hal && <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: hal.tur === "koruma" ? C.parchmentDim : C.ember, textAlign: rtl ? "right" : "left" }}>{hal.tur === "koruma" ? applyParams(t("yara.koruma"), [hal.ay], lang) : applyParams(t("yara." + hal.tur), [YARA_ESIK])}</Text>}
    <View style={{ flexDirection: satir, flexWrap: "wrap", gap: 8 }}>
      {dugme("healing", geldi ? t("yara.hekimOldu") : applyParams(t("yara.hekim"), [hekim]), hekimAcik, () => apply((x) => visitHealer(x)))}
      {dugme("herbs", eldeki ? applyParams(t("yara.otKullan"), [esyaAd(ot), ITEMS[ot].heal || 0]) : applyParams(t("yara.otAl"), [fiyat, ITEMS[ot].heal || 0]), otAcik, () => { if (!eldeki) playCoin(); apply((x) => esyaKullan(eldeki ? x : buyItem(x, ot), ot)); })}
    </View>
    {!hekimAcik && !otAcik && <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: C.parchmentMuted, textAlign: rtl ? "right" : "left" }}>{t("yara.parasiz")}</Text>}
  </View>;
}

/** Sayfa içi yaralı kartı: can eşiğin altındaysa görünür. `ek`: o sayfanın bu hâle özgü tek cümlesi (ayrı uyarı kutusu açılmaz). */
export function YaraKarti({ ek }: { ek?: string } = {}) {
  const { state } = useGame(); const { t, rtl } = useI18n();
  if (!state || state.player.age < 13 || !yaraHali(state)) return null;
  return <View style={{ backgroundColor: "rgba(38,14,11,0.9)", borderWidth: 1, borderColor: "rgba(168,52,52,0.45)", borderRadius: 5, padding: 12, marginBottom: 12, gap: 6 }}>
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
      <GameIcon name="saglik" size={15} color={C.blood} />
      <Text style={{ flex: 1, fontFamily: F.display, fontSize: 14, color: C.parchment, textAlign: rtl ? "right" : "left" }}>{applyParams(t("yara.baslik"), [Math.round(state.player.health)])}</Text>
    </View>
    {ek ? <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: rtl ? "right" : "left" }}>{ek}</Text> : null}
    <YaraYolu />
  </View>;
}
