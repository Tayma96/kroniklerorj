// Akışın ortak parçaları: tek oyunculu ana sayfa (hayat-akisi.tsx) ve Kronikler Online ana sayfası (lib/online/akis-ui.tsx)
// aynı pencereyi, başlığı, satırı, çipi ve küçük düğmeyi buradan çizer. Yaprak dosyadır: oyun motoru ya da kayıt okunmaz.
import { type ReactNode, type RefObject } from "react";
import { ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { DesignPressable as Pressable } from "../../design-pressable";
import { GameIcon } from "../../icons";
import { hap } from "../../haptics";
import { playTap } from "../../sound";
import { C, F } from "../../theme";
import { MK } from "../../mk-sus";
import { sayi as binlik } from "../../para";
import { MkPanel } from "./paneller";

export type Etki = { icon: string; ad: string; v: number };
export type AkisSatiri = { key: string; icon: string; renk: string; metin: string; soz: boolean; buyuk: boolean; kac: number; etki: Etki[] };
const ARTI = "#8FD07A", EKSI = "#E8796A";

/** Çipteki kısa sayı. */
export function kisaSayi(n: number, lang: string) {
  if (Math.abs(n) < 10000) return binlik(n, lang);
  return new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(n).replace(/[\s ]/g, "");
}

export type AkisDugmesi<Id extends string = string> = { id: Id; icon: string; ad: string; alt: string; kirmizi: boolean; sayi?: number };
/** Başlıktaki küçük düğmeler: bekleyen işler ana sayfada satır tutmaz. İlk kırmızı olan adıyla yazar. */
export function AkisDugmeleri<Id extends string>({ items, onSec, rtl }: { items: AkisDugmesi<Id>[]; onSec: (x: AkisDugmesi<Id>) => void; rtl: boolean }) {
  const ilk = items.find((x) => x.kirmizi)?.id;
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 2 }}>{items.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.ad}. ${x.alt}`} onPress={() => { hap("tap"); playTap(); onSec(x); }}
    style={({ pressed }) => ({ minWidth: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
    <View style={{ height: 32, minWidth: 32, paddingHorizontal: x.id === ilk ? 9 : 0, borderRadius: 16, borderWidth: 1, borderColor: x.kirmizi ? "#C2553F" : "rgba(201,162,78,0.55)", backgroundColor: x.kirmizi ? "rgba(122,30,20,0.62)" : "rgba(14,10,6,0.55)", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "center", gap: 5 }}>
      <GameIcon name={x.icon} size={16} color={x.kirmizi ? "#F6B79B" : MK.gold} />
      {x.id === ilk ? <Text numberOfLines={1} style={{ maxWidth: 92, fontFamily: F.serif, fontSize: 13.5, lineHeight: 17, color: "#FBE3D2" }}>{x.ad}</Text> : null}
    </View>
    {x.sayi && x.sayi > 1 ? <View pointerEvents="none" style={{ position: "absolute", top: 1, right: 1, minWidth: 17, height: 17, paddingHorizontal: 3, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: C.goldBright }}><Text style={{ fontFamily: F.display, fontSize: 12, lineHeight: 15, color: "#2A190A" }}>{x.sayi}</Text></View> : null}
  </Pressable>)}</View>;
}

/** Akış satırı. `git`: dokununca işin yerine ya da kişiye götürür; `resim`: simge yerine küçük yüz; `soluk`: seni doğrudan ilgilendirmeyen haber. */
export function AkisSatir({ r, canli, yeni, rtl, lang, git, ipucu, resim, soluk = false, ikili = false }: { /** üç çip iki sütuna dizilir (satır uzamaz) */ ikili?: boolean; r: AkisSatiri; canli: boolean; yeni: boolean; rtl: boolean; lang: string; git?: () => void; ipucu?: string; resim?: ReactNode; soluk?: boolean }) {
  const row = rtl ? "row-reverse" as const : "row" as const, renk = soluk ? MK.muted : r.buyuk ? C.goldBright : canli ? MK.ink : "#CDBE9F";
  const etki = r.etki.filter((x) => x.v);
  const etiket = [r.metin, r.kac > 1 ? `×${r.kac}` : "", ...etki.map((x) => `${x.ad} ${x.v > 0 ? "+" : "−"}${Math.abs(x.v)}`)].filter(Boolean).join(". ");
  const govde = <>
    <View style={{ width: 18, alignItems: "center", paddingTop: 2 }}>{resim ? <View style={{ width: 26, height: 26, marginTop: -4 }}>{resim}</View> : <GameIcon name={r.icon} size={15} color={soluk ? MK.muted : r.buyuk ? C.goldBright : canli ? r.renk : MK.muted} />}</View>
    <Text numberOfLines={r.soz ? 3 : undefined} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: soluk ? 14 : 15, lineHeight: soluk ? 19 : 20, color: renk, textAlign: rtl ? "right" : "left" }}>{r.metin}{r.kac > 1 ? <Text style={{ color: MK.gold }}>{`  ×${r.kac}`}</Text> : null}</Text>
    {etki.length ? <View style={ikili && etki.length > 2 ? { flexDirection: row, flexWrap: "wrap", justifyContent: "flex-end", width: 86, columnGap: 8, rowGap: 1 } : { alignItems: rtl ? "flex-start" : "flex-end", gap: 1 }}>{etki.slice(0, 3).map((x) => <View key={x.icon} style={{ flexDirection: row, alignItems: "center", gap: 3, height: 20 }}>
      <GameIcon name={x.icon} size={12} color={MK.gold} />
      <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: x.v > 0 ? ARTI : EKSI }}>{x.v > 0 ? "+" : "−"}{kisaSayi(Math.abs(x.v), lang)}</Text>
    </View>)}</View> : null}
  </>;
  const ic = git
    ? <Pressable accessibilityRole="button" accessibilityLabel={etiket} accessibilityHint={ipucu} onPress={() => { hap("tap"); playTap(); git(); }}
      style={({ pressed }) => ({ flexDirection: row, alignItems: "center", gap: 9, minHeight: 44, paddingVertical: 4, borderRadius: 6, backgroundColor: pressed ? "rgba(201,162,78,0.1)" : "transparent" })}>{govde}</Pressable>
    : <View accessible accessibilityLabel={etiket} style={{ flexDirection: row, gap: 9, paddingVertical: 4 }}>{govde}</View>;
  return yeni ? <Animated.View entering={FadeInDown.duration(360)}>{ic}</Animated.View> : ic;
}

/** Yaş değişince iri yaş satırı, altında ay adı. */
export function AkisAyBasligi({ yas, ay, canli = false, sag, rtl }: { yas?: string | null; ay: string; canli?: boolean; sag?: ReactNode; rtl: boolean }) {
  const row = rtl ? "row-reverse" as const : "row" as const;
  return <View style={{ marginTop: yas ? 10 : 7 }}>
    {yas ? <View style={{ flexDirection: row, alignItems: "center", gap: 9, marginBottom: 2 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 23, color: C.goldBright }}>{yas}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(201,162,78,0.35)" }} />
    </View> : null}
    <View style={{ flexDirection: row, alignItems: "center", gap: 8, minHeight: 24 }}>
      <Text style={{ flexGrow: 1, fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: canli ? MK.gold : MK.muted, textAlign: rtl ? "right" : "left" }}>{ay}</Text>
      {sag}
    </View>
  </View>;
}

/** Akışın ortasındaki sönük, dokunulur satır ("Daha eskisi defterde" gibi). */
export function AkisBagi({ metin, onPress, kapali }: { metin: string; onPress: () => void; kapali?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={metin.replace(/[‹›]/g, "").trim()} disabled={kapali} onPress={() => { hap("tap"); playTap(); onPress(); }} style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: MK.muted, textAlign: "center" }}>{metin}</Text></Pressable>;
}

/** Pencerenin kendisi: başlık, sağında düğmeler, altında kendi içinde kayan akış. Yüksekliği yalnız boş alandan gelir; uzun hayat sayfayı büyütmez. */
export function AkisPenceresi({ baslik, dugmeler, kaydir, onBoyut, onKaydir, rtl, ustSatir, alt, ust = 0, baslikSatir = 1, children }: { baslik: string; /** dar ekranda başlık kaç satıra inebilir */ baslikSatir?: number; dugmeler: ReactNode; kaydir: RefObject<ScrollView | null>; onBoyut: () => void; onKaydir?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void; rtl: boolean; /** Başlıkla akış arasında duran ince satır. */ ustSatir?: ReactNode; /** Akışın altında duran ince satır. */ alt?: ReactNode; /** Üst boşluk (sayfanın kimlik panelinden sonra). */ ust?: number; children: ReactNode }) {
  return <MkPanel style={{ ...(ust ? { marginTop: ust } : {}), marginBottom: 8, flex: 1, minHeight: 230 }}>
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, minHeight: 46, paddingLeft: rtl ? 6 : 14, paddingRight: rtl ? 14 : 6, borderBottomWidth: 1, borderColor: "rgba(140,107,55,0.4)" }}>
      <Text accessibilityRole="header" numberOfLines={baslikSatir} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 17, lineHeight: 22, color: MK.gold, textAlign: rtl ? "right" : "left" }}>{baslik}</Text>
      {dugmeler}
    </View>
    {ustSatir}
    <View style={{ flex: 1 }}><ScrollView ref={kaydir} nestedScrollEnabled style={StyleSheet.absoluteFill} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: 12 }} onContentSizeChange={onBoyut} onScroll={onKaydir} scrollEventThrottle={onKaydir ? 100 : undefined}>
      {children}
    </ScrollView>
    <LinearGradient pointerEvents="none" colors={["rgba(20,14,8,0.85)", "rgba(20,14,8,0)"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14 }} /></View>
    {alt}
  </MkPanel>;
}
