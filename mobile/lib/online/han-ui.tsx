// Han ekranlarının görsel parçaları: sıcak ışıklı han sayfası, isim plakası (Debdebe çerçevesi için yer), anons şeridi
// (ikram, armağan, Debdebe türlerine ayrı süs), ikram ikonları. Görsel dil yasam-ui.tsx ile aynıdır.
import { View, Text } from "react-native";
import { GameIcon } from "../icons";
import { C, F } from "../theme";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { ONL, hiza, yon } from "./ui";
import { ekHataAnahtari, type EkHata } from "./ek-istemci";
import type { IkramId, MasaAnonsu } from "./han-veri";

type Ceviri = (k: string) => string;

export const IKRAM_IKON: Record<IkramId, string> = { ekmek: "bread", serbet: "amphora", yemek: "herbs", gulSuyu: "potion" };
export const EYLEM_IKON: Record<string, string> = { yemin: "prayer-beads", sozlesme: "scales", ittifak: "family", ihbar: "hood", meydanOku: "crossed-swords", kabul: "ring", atma: "walk" };
/** Debdebe armağanlarının ikonları (tek harita; "armagan_" öneki atılır, bilinmeyen kimlik "gems"). */
const DEBDEBE_IKON: Record<string, string> = { gulsuyu: "potion", gulyagmuru: "leaf", sini: "bread", sancak: "banner", hilat: "wool" };
export const debdebeIkon = (id: string) => DEBDEBE_IKON[id.replace(/^armagan_/, "").toLowerCase()] ?? "gems";
/** Han ekranlarının hata anahtarı: han bağlamında anlamı başka olan ortak kodlar burada özelleşir. */
export function hanHataAnahtari(kod: EkHata): string {
  if (kod === "stok_yok") return "onl.han.ag.stokYok";
  if (kod === "yetki_yok") return "onl.han.h.yetkiYok";
  return ekHataAnahtari(kod);
}

/** Bilgi notu (parşömen kutusu). */
export function Not({ metin, rtl, icon = "scroll" }: { metin: string; rtl: boolean; icon?: string }) {
  return <View style={{ flexDirection: yon(rtl), gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,162,78,0.3)", backgroundColor: "rgba(14,10,6,0.82)" }}>
    <GameIcon name={icon} size={16} color={C.gold} />
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{metin}</Text>
  </View>;
}

/** Plakadaki ses durumu (Faz 16): konuşuyor (ışık halkası), mikrofon açık, masa başı sesini kesti. */
export type PlakaSesi = "konusuyor" | "acik" | "kesik";

/** Anons öğesinin adı: ikram menüsü, bilinen armağan/Debdebe öğesi ya da genel ad. */
export function ogeAdi(a: MasaAnonsu, t: Ceviri): string {
  const anahtar = a.tur === "ikram" ? "onl.han.ikram." + a.oge : a.tur === "debdebe" ? "onl.db.urun." + a.oge : "onl.han.oge." + a.oge;
  const v = t(anahtar);
  return v === anahtar ? t("onl.han.oge.genel") : v;
}

/**
 * Ortak seçim öğesi (radyo): "satir" biçimi liste satırı (şikâyet nedeni), "hucre" biçimi ikon + ad + fiyat ızgara hücresi
 * (armağan). Kapalı öğe seçilemez; nedeni `erisim` etiketinde söylenir.
 */
export function SecimOgesi({ bicim, metin, secili, kapali = false, erisim, icon, fiyat, ek, rtl, onPress }: {
  bicim: "satir" | "hucre"; metin: string; secili: boolean; kapali?: boolean; erisim?: string; icon?: string; fiyat?: string; ek?: string; rtl: boolean; onPress: () => void;
}) {
  const kenar = secili ? C.goldBright : bicim === "hucre" ? "rgba(168,130,63,0.5)" : "rgba(168,130,63,0.4)";
  const zemin = secili ? "rgba(90,64,24,0.55)" : "rgba(14,10,6,0.58)";
  return <Pressable accessibilityRole="radio" accessibilityState={{ selected: secili, disabled: kapali }} accessibilityLabel={erisim ?? metin} disabled={kapali}
    onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => (bicim === "hucre"
      ? { width: "48%", flexGrow: 1, minHeight: 96, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: kenar, backgroundColor: zemin, opacity: kapali ? 0.55 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }
      : { flexDirection: yon(rtl), alignItems: "center", gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: kenar, backgroundColor: zemin, opacity: kapali ? 0.55 : 1 })}>
    {bicim === "hucre" ? <>
      <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: secili ? C.goldBright : ONL.frame, backgroundColor: "rgba(0,0,0,0.3)" }}>
        <GameIcon name={icon ?? "gems"} size={20} color={secili ? C.goldBright : C.gold} />
      </View>
      <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 12.5, lineHeight: 15, color: C.parchment, textAlign: "center" }}>{metin}</Text>
      {fiyat ? <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 15, color: C.goldBright, textAlign: "center" }}>{fiyat}</Text> : null}
      {ek ? <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 14, color: C.parchmentDim, textAlign: "center" }}>{ek}</Text> : null}
    </> : <>
      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: secili ? C.goldBright : C.goldDim, alignItems: "center", justifyContent: "center" }}>
        {secili ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.goldBright }} /> : null}
      </View>
      <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{metin}</Text>
    </>}
  </Pressable>;
}
