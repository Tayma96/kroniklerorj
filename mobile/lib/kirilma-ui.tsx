// Kader kırılması arayüzü (radikal sonuçlar, aşama 3): ay sahnesindeki büyük karar ve ana sayfadaki "hâlin" satırı.
// İçerik kayıttan türetilir (motor: kirilmaTeklif, kirilmaHaber, halOf); her seçenek ne kazandırdığını ve neyi kapattığını
// tek cümleyle söyler. Sayı yerine cümle; şans görünür.
import { View, Text } from "react-native";
import { GameIcon } from "./icons";
import { useGame } from "./store";
import { useI18n, renderEvt, type EvtParam } from "./i18n";
import { KERVAN_YARA, kirilmaTeklif, kirilmaHaber, halOf, nufusOf, knParam, ORTAK_SURE, type GameState, type KirSahne } from "./game";
import { MK } from "./mk-sus";
import { F } from "./theme";

const kisiP = (s: GameState, id?: string): EvtParam => { const k = id ? nufusOf(s).k[id] : undefined; return k ? knParam(k) : { sfx: "kir.kervanbasi" }; };
interface Secenek { etiket: string; yol: string; sans?: number }
// Sahnenin metni ve seçenekleri (dil bağımsız anahtar + parametre; çeviri arayüzde).
export function kirSahneIcerik(s: GameState, tip: KirSahne, kisi: string | undefined, r: (k: string, p?: EvtParam[]) => string): { baslik: string; metin: string; secenekler: Secenek[] } | null {
  const kp = kisiP(s, kisi);
  if (tip === "teklif" || tip === "ikinci") {
    const tk = kirilmaTeklif(s, tip === "ikinci");
    return { baslik: r(`kir.${tip}.t`), metin: r(`kir.${tip}.x`, [kp, tk.sans]), secenekler: [
      { etiket: r("kir.teklif.c0", [tk.buyuk]), yol: r("kir.teklif.y0") },
      { etiket: r("kir.teklif.c1", [tk.kucuk]), yol: r("kir.teklif.y1") },
      { etiket: r("kir.teklif.c2"), yol: r("kir.teklif.y2") },
    ] };
  }
  if (tip === "haber") {
    const h = kirilmaHaber(s); if (!h) return null;
    return { baslik: r("kir.haber.t"), metin: r(h.iyi ? "kir.haber.iyi.x" : "kir.haber.kotu.x", [kp]), secenekler: [
      { etiket: r("kir.haber.c0", [h.geri]), yol: r("kir.haber.y0") },
      { etiket: r("kir.haber.c1"), yol: r("kir.haber.y1") },
      { etiket: r("kir.haber.c2"), yol: r("kir.haber.y2", [Math.min(KERVAN_YARA, Math.max(0, Math.round(s.player.health) - 1))]), sans: h.yetis },
    ] };
  }
  const a = (s.player.kirilmalar || []).find((k) => k.id === "ortaklik" && k.faz === "alacakli"); if (!a) return null;
  return { baslik: r("kir.alacakli.t"), metin: r("kir.alacakli.x", [kp, a.borc || 0]), secenekler: [0, 1, 2].map((i) => ({ etiket: r(`kir.alacakli.c${i}`), yol: r(`kir.alacakli.y${i}`) })) };
}

// Hayatın hâli: süren kırılmalar tek satırda (kervan yolda, kâtiplik, kaçaklık, tüccar). Yoksa hiç görünmez.
export function MkHal() {
  const { state } = useGame(), { t, lang } = useI18n();
  if (!state || state.player.dead) return null;
  const hal = halOf(state); if (!hal.length) return null;
  const rtl = lang === "ar", female = state.player.gender === "kadın";
  const r = (k: string, p?: EvtParam[]) => renderEvt(k, "", p, lang, t, female);
  const satir = hal.map((k) => {
    const kalan = k.bitis != null ? k.bitis - state.turn : 0;
    if (k.id === "ortaklik") return { key: "o", icon: "compass", agir: k.faz === "alacakli", txt: k.faz === "alacakli" ? r("kir.hal.alacakli") : r("kir.hal.ortaklik", [Math.max(1, ORTAK_SURE - (state.turn - k.t))]) };
    if (k.id === "katip") return { key: "k", icon: "scroll", agir: true, txt: r("kir.hal.katip", [kalan]) };
    if (k.id === "kacak") return { key: "c", icon: "hood", agir: true, txt: r("kir.hal.kacak", [{ pl: k.yer || "" }, kalan]) };
    return { key: "t", icon: "scales", agir: false, txt: r("kir.hal.tuccar") };
  });
  return <View accessibilityRole="summary" accessibilityLabel={`${t("kir.hal.baslik")}: ${satir.map((x) => x.txt).join(", ")}`} style={{ marginHorizontal: MK.side, marginBottom: 10, flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
    <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1.2, color: MK.muted }}>{t("kir.hal.baslik")}</Text>
    {satir.map((x) => <View key={x.key} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, paddingVertical: 4, paddingHorizontal: 9, borderRadius: 4, borderWidth: 1, borderColor: x.agir ? "rgba(224,138,122,0.55)" : MK.frame, backgroundColor: "rgba(18,13,8,0.88)" }}>
      <GameIcon name={x.icon} size={13} color={x.agir ? "#E08A7A" : MK.gold} />
      <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: "#F4E8CF" }}>{x.txt}</Text>
    </View>)}
  </View>;
}
