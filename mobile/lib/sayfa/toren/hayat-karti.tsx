// Hayat Kartı: bir ömrün paylaşılan 4:5 yüzü. Seçimlerin yalnız başlığı yazılır; sonuç, yay sonu ve ölüm sebebi yazılmaz
// (lib/roman.ts kuralı). Kart resme çekildiği için yazı ölçeği sabittir; ekran okuyucu bütün kartı tek cümlede okur.
import { useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { portreImage } from "../../assets";
import { currentCalendar } from "../../calendar";
import { deathEpithet, izBaslik, kariyerXp, onemliIzler, type GameState } from "../../game";
import { applyParams, lakapliAd, renderEvt, useI18n, type EvtParam } from "../../i18n";
import { GameIcon } from "../../icons";
import { careerTitleL, type Lang } from "../../locale-data";
import { SAHNE_GORSEL } from "../../sahne-tema";
import { C, F } from "../../theme";

type T = (k: string) => string;
export interface KartAni { yas: number | null; metin: string }
/** En çok üç an: önce en çok yankılanan seçimlerin başlığı, yer kalırsa ömrün durakları (taç, meslek, ilk evlat, evlilik). */
export function kartAnlari(s: GameState, lang: Lang, t: T): KartAni[] {
  const p = s.player, kad = p.gender === "kadın", yasi = (tur: number) => Math.max(0, p.age - Math.floor(Math.max(0, s.turn - tur) / 12));
  const out: KartAni[] = onemliIzler(s.hafiza, 3).filter((x) => izBaslik(x)).map((x) => ({ yas: yasi(x.t), metin: renderEvt("kart.secim", "", [izBaslik(x) as EvtParam, { sfx: "yanki.et." + x.et }], lang, t, kad) }));
  const ilk = p.child_meta?.find((m) => Number.isFinite(m.born)), durak: KartAni[] = [
    ...(p.crowned ? [{ yas: null, metin: t("kart.tac") }] : []),
    ...(p.profession !== "işsiz" ? [{ yas: null, metin: applyParams(t("kart.meslek"), [careerTitleL(p.profession, kariyerXp(p), lang, kad)], lang) }] : []),
    ...(ilk ? [{ yas: yasi(ilk.born), metin: applyParams(t("kart.evlat"), [ilk.n], lang) }] : []),
    ...(p.spouse_name && p.married_turn != null ? [{ yas: yasi(p.married_turn), metin: applyParams(t("kart.evlilik"), [p.spouse_name], lang) }] : []),
  ];
  for (const d of durak) if (out.length < 3 && !out.some((x) => x.metin === d.metin)) out.push(d);
  return out.sort((a, b) => (a.yas ?? 999) - (b.yas ?? 999));
}
const MESLEK_SAHNE: Record<string, keyof typeof SAHNE_GORSEL> = { demirci: "atolye_demirci", "çiftçi": "hasat", "çoban": "hasat", "tüccar": "pazar_yeri", asker: "gurbet_yol", "avcı": "gurbet_yol", katip: "yazi_masasi", "şifacı": "medrese", "müzisyen": "komsu_sofra", "hancı": "komsu_sofra", "fırıncı": "mahalle_sokak", marangoz: "is_ambar", "dokumacı": "lonca_avlu", kuyumcu: "lonca_avlu", "balıkçı": "nehir" };
const sahneOf = (s: GameState) => SAHNE_GORSEL[s.player.crowned ? "konak_avlu" : MESLEK_SAHNE[s.player.profession] || (s.player.age < 13 ? "mahalle_sokak" : "tellal_meydan")];

/** Ölenin sıfatı; kadınsa dişil biçimi (ep.<id>.f) varsa o. */
export function sifat(id: string, kadin: boolean, t: T): string {
  if (!id) return "";
  const fk = "ep." + id + ".f", fv = t(fk);
  return kadin && fv !== fk ? fv : t("ep." + id);
}

function Muhur({ boy }: { boy: number }) {
  return <View style={{ width: boy, height: boy, alignItems: "center", justifyContent: "center" }}>
    <Svg width={boy} height={boy} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
      <Path d="M50 3C61 1 66 9 76 11 88 14 90 24 92 34 95 44 99 51 95 61 92 72 91 82 80 87 70 91 64 98 52 96 41 98 33 94 24 89 13 84 9 77 7 66 3 56 2 46 7 36 9 25 13 16 23 12 33 8 39 4 50 3Z" fill="#7E1D18" />
      <Path d="M50 9C60 8 65 14 74 17 83 21 85 28 87 37" stroke="#B9443A" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx="50" cy="50" r="33" fill="#6A1511" stroke="#A33A31" strokeWidth={2} />
    </Svg>
    <View style={{ position: "relative", zIndex: 1 }}><GameIcon name="flame" size={boy * 0.42} color="#E8A08C" /></View>
  </View>;
}

export function HayatKarti({ state, w }: { state: GameState; w: number }) {
  const { t, lang, rtl } = useI18n(), p = state.player, k = w / 360, kad = p.gender === "kadın";
  const v = useMemo(() => {
    const yil = currentCalendar(state.turn).year, ep = p.dead ? sifat(deathEpithet(state), kad, t) : "";
    return { ad: lakapliAd(p.name, p.lakap, kad, t), alt: ep || (p.profession !== "işsiz" ? careerTitleL(p.profession, kariyerXp(p), lang, kad) : ""),
      yillar: `${yil - p.age} – ${p.dead ? yil : t("kart.suruyor")}`, anlar: kartAnlari(state, lang, t) };
  }, [state, lang]);
  const n = Array.from(v.ad).length, punto = Math.round((n <= 15 ? 27 : n <= 22 ? 23 : n <= 34 ? 20 : 17) * k), yazi = (b: number) => Math.max(12, Math.round(b * k)), row = rtl ? "row-reverse" as const : "row" as const, S = { allowFontScaling: false } as const;
  const golge = { textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } };
  return <View accessible accessibilityRole="image" accessibilityLabel={`${t("toren.kart")}. ${v.ad}. ${v.alt}. ${v.yillar}. ${v.anlar.map((a) => (a.yas != null ? `${a.yas}: ` : "") + a.metin).join(". ")}`} style={{ width: w, height: Math.round(w * 1.25), backgroundColor: "#110A05", overflow: "hidden", borderRadius: 12 }}>
    <Image source={sahneOf(state)} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, width: w, height: w * 0.72, opacity: 0.88 }} />
    <LinearGradient colors={["rgba(17,10,5,0.28)", "rgba(17,10,5,0.12)", "rgba(17,10,5,0.86)", "#110A05"]} locations={[0, 0.34, 0.78, 1]} style={{ position: "absolute", top: 0, left: 0, width: w, height: w * 0.73 }} />
    <View pointerEvents="none" style={{ position: "absolute", top: 9 * k, left: 9 * k, right: 9 * k, bottom: 9 * k, borderWidth: 1, borderColor: "rgba(221,180,90,0.62)", borderRadius: 7 }} />
    <View pointerEvents="none" style={{ position: "absolute", top: 13 * k, left: 13 * k, right: 13 * k, bottom: 13 * k, borderWidth: 1, borderColor: "rgba(221,180,90,0.22)", borderRadius: 5 }} />
    <View style={{ flex: 1, alignItems: "center", paddingTop: 26 * k, paddingHorizontal: 28 * k, paddingBottom: 20 * k }}>
      <View style={{ width: 132 * k, height: 132 * k, borderRadius: 66 * k, borderWidth: 3 * k, borderColor: C.gold, padding: 3 * k, backgroundColor: "#1A1007" }}><Image source={portreImage(p.age, kad ? "kadın" : "erkek")} style={{ width: "100%", height: "100%", borderRadius: 60 * k }} /></View>
      <Text {...S} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={[{ fontFamily: F.display, fontSize: punto, lineHeight: Math.round(punto * 1.24), color: "#FBEFD2", textAlign: "center", marginTop: 8 * k }, golge]}>{v.ad}</Text>
      {!!v.alt && <Text {...S} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[{ fontFamily: F.serifItalic, fontSize: yazi(17), lineHeight: yazi(21), color: C.goldBright, textAlign: "center" }, golge]}>{v.alt}</Text>}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 * k, marginTop: 4 * k }}>
        <View style={{ width: 34 * k, height: 1, backgroundColor: C.goldDim }} /><Text {...S} style={{ fontFamily: F.display, fontSize: yazi(14), lineHeight: yazi(19), color: C.parchmentDim }}>{rtl ? `\u2067${v.yillar}\u2069` : v.yillar}</Text><View style={{ width: 34 * k, height: 1, backgroundColor: C.goldDim }} />
      </View>
      <View style={{ flex: 1, alignSelf: "stretch", justifyContent: "center", gap: 6 * k }}>
        {v.anlar.length ? v.anlar.map((a, i) => <View key={i} style={{ flexDirection: row, alignItems: "center", gap: 10 * k }}>
          <View style={{ width: 30 * k, height: 30 * k, borderRadius: 15 * k, borderWidth: 1, borderColor: "rgba(221,180,90,0.55)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(221,180,90,0.10)" }}>{a.yas != null ? <Text {...S} style={{ fontFamily: F.display, fontSize: yazi(13), lineHeight: yazi(17), color: C.goldBright }}>{a.yas}</Text> : <GameIcon name="star" size={13 * k} color={C.goldBright} />}</View>
          <Text {...S} numberOfLines={n > 22 ? 1 : 2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ flex: 1, fontFamily: F.serif, fontSize: yazi(16), lineHeight: yazi(19), color: C.parchment, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }}>{a.metin}</Text>
        </View>) : <Text {...S} style={{ fontFamily: F.serifItalic, fontSize: yazi(16), lineHeight: yazi(21), color: C.parchmentDim, textAlign: "center" }}>{t("kart.bos")}</Text>}
      </View>
      <View style={{ flexDirection: row, alignItems: "center", alignSelf: "stretch", gap: 10 * k }}>
        <Muhur boy={42 * k} />
        <View style={{ flex: 1 }}>
          <Text {...S} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: F.display, fontSize: yazi(14), lineHeight: yazi(18), color: C.gold, textAlign: rtl ? "right" : "left" }}>{`Kronikler · ${t("sin.baslik")}`}</Text>
          <Text {...S} numberOfLines={1} style={{ fontFamily: F.serif, fontSize: yazi(13), lineHeight: yazi(16), color: C.parchmentMuted, textAlign: rtl ? "right" : "left" }}>{applyParams(t("kart.nesil"), [p.generation || 1], lang)}</Text>
        </View>
      </View>
    </View>
  </View>;
}
