// Debdebe armağanının sahnesi: masanın/sayfanın içinde oynayan 3-5 sn'lik an (pencere değildir; dokununca geçilir).
// Üst üste gelen armağanlar sıraya girer. Sade modda tek dolu kare gösterilir. Çizim armagan-ciz.ts'te, tek saatten okunur.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { Canvas, Picture, Skia, useImage } from "@shopify/react-native-skia";
import { applyParams, useI18n } from "../i18n";
import { C, F } from "../theme";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { npcPortreFrame } from "../npc-portre";
import { insanSesi } from "../ses-insan";
import { playEffect } from "../sound";
import { portreImage } from "../assets";
import { useSadeMod } from "../use-sade-mod";
import { ERIME, SURE, VEREN_PAY, armaganKaresi, armaganKaynagi, perde, sahneDuzeni, verenKaresi, type SahneTuru, type Yuz } from "./armagan-ciz";
import type { MasaAnonsu } from "./han-veri";
import { hiza, yon } from "./ui";
import type { Cinsiyet } from "./protokol";
import { KisiYuzu, basHarfler } from "./yasam-ui";
import { yuzDefteri } from "./yuz-defteri";
import { yuzPenceresi } from "./yuz-yeri";

type Ses = Parameters<typeof playEffect>[0];
/** Ürün → sahne ve sesleri [ses, ms]; hepsi var olan kısa sesler. */
const URUN: Record<string, { tur: SahneTuru; ses: [Ses, number][] }> = {
  armagan_gulsuyu: { tur: "gulsuyu", ses: [["su", 950]] },
  armagan_gulyagmuru: { tur: "gulyagmuru", ses: [["saz_vurgu", 250]] },
  armagan_sini: { tur: "sini", ses: [["cip_minnet", 1000]] },
  armagan_sancak: { tur: "sancak", ses: [["bolum_davul", 260], ["saz_vurgu", 1500]] },
  armagan_hilat: { tur: "hilat", ses: [["ney_nefes", 250], ["zafer", 1700]] },
};
export const torenliMi = (urun: string | undefined): boolean => !!urun && urun in URUN;
export const ONIZLEME_URUN = Object.keys(URUN);

export interface TorenKisisi { id?: string; ad: string; ben?: boolean; yas?: number; cinsiyet?: Cinsiyet }
export interface Toren {
  /** Aynı armağan iki yoldan (masa duyurusu, kendi yanıtım) gelirse bir kez oynar. */
  anahtar: string;
  urun: string;
  alan: TorenKisisi;
  veren: TorenKisisi;
  not?: string;
  /** Deneme: yalnız deneyene görünür, üstünde yazar. */
  dene?: boolean;
}
export const anonsToreni = (a: MasaAnonsu, ad: (h: string) => string, ben: string | null): Toren | null => a.tur === "debdebe" && a.olcek && torenliMi(a.oge) && a.hedef
  ? { anahtar: [a.oge, a.zaman, a.veren?.ad ?? a.kim, a.alan?.ad ?? a.hedef].join(":"), urun: a.oge, alan: { ad: a.alan?.ad ?? ad(a.hedef), ...(a.alan ? { id: a.alan.id } : {}), ben: a.hedef === ben }, veren: { ad: a.veren?.ad ?? ad(a.kim), ...(a.veren ? { id: a.veren.id } : {}), ben: a.kim === ben }, ...(a.not ? { not: a.not } : {}) }
  : null;

const KUYRUK_EN_COK = 6;
/** Sahne kuyruğu: `oynat` sıraya koyar (aynı anahtar bir kez), `katman` sayfanın üstüne konur; `bekle` iken (açık panel) durur. */
export function useToren(bekle = false): { oynat: (t: Toren) => void; dolu: boolean; katman: ReactNode } {
  const [kuyruk, setKuyruk] = useState<Toren[]>([]);
  const gorulen = useRef<string[]>([]);
  const oynat = useCallback((t: Toren) => {
    if (gorulen.current.includes(t.anahtar)) return;
    gorulen.current = [...gorulen.current.slice(-40), t.anahtar];
    setKuyruk((k) => (k.length >= KUYRUK_EN_COK ? k : [...k, t]));
  }, []);
  const bitti = useCallback(() => setKuyruk((k) => k.slice(1)), []);
  const ilk = kuyruk[0];
  return { oynat, dolu: !!ilk, katman: ilk && !bekle ? <ArmaganToreni key={ilk.anahtar} t={ilk} onBitti={bitti} /> : null };
}

/** Alanın ve verenin yüzü: kişi sayfasında ve listelerde görünen portrenin aynısı. */
function useYuz(alan: TorenKisisi): { yuz: Yuz | null; bekliyor: boolean } {
  const kayit = alan.yas === undefined && alan.id ? yuzDefteri(alan.id) : null;
  const yas = alan.yas ?? kayit?.yas, cins = alan.cinsiyet ?? kayit?.cinsiyet, tohum = alan.id ?? alan.ad;
  const bilinen = yas !== undefined && !!cins;
  const kare = bilinen && !alan.ben ? npcPortreFrame(yas, cins, tohum) : null;
  const im = useImage(bilinen ? ((kare?.source ?? portreImage(yas, cins)) as number) : null);
  const yuz = useMemo(() => {
    if (!im || !bilinen) return null;
    const sut = kare?.columns ?? 1, sat = kare?.rows ?? 1, w = im.width() / sut, h = im.height() / sat;
    if (!kare || sut > 1) { const boy = Math.min(w, h); return { resim: im, sx: (kare?.column ?? 0) * w + (w - boy) / 2, sy: (kare?.row ?? 0) * h + (h - boy) / 2, boy }; }
    return { resim: im, ...yuzPenceresi(w, h, yas, cins, tohum) };
  }, [im, bilinen, kare?.column, kare?.row, sut2(kare), yas, cins, tohum]); // eslint-disable-line react-hooks/exhaustive-deps
  return { yuz, bekliyor: bilinen && !im };
}
const sut2 = (k: { columns: number } | null) => k?.columns ?? 1;

/** 3B modelden alınmış nesneler (scripts/blender/armagan-sofra.py). */
const NESNE: Partial<Record<SahneTuru, number>> = { gulsuyu: require("../../assets/armagan/gulabdan.webp"), sini: require("../../assets/armagan/sini.webp") };
/** Verenin payı kademeyle büyür: madalyon yarıçapı ve ad boyu. */
const VEREN: Record<SahneTuru, { r: number; ad: number }> = { gulsuyu: { r: 19, ad: 17 }, gulyagmuru: { r: 24, ad: 19 }, sini: { r: 24, ad: 19 }, sancak: { r: 30, ad: 22 }, hilat: { r: 38, ad: 25 } };

/** Verenin altın halkalı portresi; ışığı sahneyle aynı saatten akar. */
function VerenMadalyonu({ kisi, tur, r, ms, bas }: { kisi: TorenKisisi; tur: SahneTuru; r: number; ms: SharedValue<number>; bas: number }) {
  const { yuz, bekliyor } = useYuz(kisi), kaynak = armaganKaynagi(), o = r * VEREN_PAY;
  const resim = useDerivedValue(() => {
    const p = Skia.PictureRecorder(), c = p.beginRecording(Skia.XYWHRect(0, 0, o * 2, o * 2)), g = Math.min(1, Math.max(0, (ms.value - bas) / 520));
    if (kaynak) verenKaresi(c, kaynak, yuz, r, tur, 1 - (1 - g) * (1 - g) * (1 - g), ms.value, 1);
    return p.finishRecordingAsPicture();
  }, [kaynak, yuz, r, tur, bas]);
  if (!kaynak) return <KisiYuzu id={kisi.id ?? kisi.ad} ad={kisi.ad} boyut={r * 2} ben={kisi.ben} />;
  return <View style={{ width: r * 2.2, height: r * 2.2, alignItems: "center", justifyContent: "center" }}>
    <Canvas style={{ position: "absolute", left: r * 1.1 - o, top: r * 1.1 - o, width: o * 2, height: o * 2 }}><Picture picture={resim} /></Canvas>
    {!yuz && !bekliyor ? <Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: r * 0.72, color: "#F0D490" }}>{basHarfler(kisi.ad)}</Text> : null}
  </View>;
}

export function ArmaganToreni({ t: k, onBitti }: { t: Toren; onBitti: () => void }) {
  const { t, rtl } = useI18n();
  const { width: W, height, fontScale } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const sade = useSadeMod();
  const { tur, ses } = URUN[k.urun] ?? URUN.armagan_gulsuyu!;
  const s = SURE[tur], olcek = Math.min(fontScale || 1, 1.4), buyuk = tur === "hilat" || tur === "sancak";
  const adBoy = (buyuk ? 30 : 24) * (Array.from(k.alan.ad).length > 16 ? 0.72 : 1);
  const v = VEREN[tur], verenAd = Math.max(13, Math.min(v.ad, (W - 52 - v.r * 2.2) / (Array.from(k.veren.ad).length * 0.74 * olcek)));
  const yaziBoy = Math.round((adBoy * 1.3 + 6 + Math.max((v.r * 2.3) / olcek, verenAd * 1.3 + 21) + (k.not ? 44 : 0) + (k.dene ? 22 : 0) + (tur === "hilat" ? 22 : 0)) * olcek) + 12;
  const d = useMemo(() => sahneDuzeni(tur, W, height, ins.top + 8, ins.bottom, yaziBoy), [tur, W, height, ins.top, ins.bottom, yaziBoy]);
  const boy = d.H + (tur === "hilat" ? 0 : ERIME);
  const kaynak = armaganKaynagi();
  const { yuz, bekliyor: yuzBekler } = useYuz(k.alan);
  const nesne = useImage(NESNE[tur] ?? null);
  const bekliyor = yuzBekler || (!!NESNE[tur] && !nesne);
  const [basladi, setBasladi] = useState(false);
  const ms = useSharedValue(0);
  const bitir = useRef(onBitti);
  bitir.current = onBitti;
  // Portre çözülünce (en geç 700 ms) başlar.
  useEffect(() => {
    if (basladi) return;
    if (!bekliyor) { setBasladi(true); return; }
    const z = setTimeout(() => setBasladi(true), 700);
    return () => clearTimeout(z);
  }, [basladi, bekliyor]);
  useEffect(() => {
    if (!basladi) return;
    const zaman: ReturnType<typeof setTimeout>[] = [];
    if (sade) { ms.value = s.dolu; zaman.push(setTimeout(() => bitir.current(), 4000)); }
    else {
      ms.value = 0;
      ms.value = withTiming(s.toplam, { duration: s.toplam, easing: Easing.linear });
      zaman.push(setTimeout(() => bitir.current(), s.toplam + 60));
    }
    for (const [id, an] of ses) zaman.push(setTimeout(() => playEffect(id), sade ? 0 : an));
    zaman.push(setTimeout(() => insanSesi("ooo"), sade ? 300 : 1900)); // masanın nidası
    hap("success");
    return () => { zaman.forEach(clearTimeout); cancelAnimation(ms); };
  }, [basladi]); // eslint-disable-line react-hooks/exhaustive-deps

  const resim = useDerivedValue(() => {
    const r = Skia.PictureRecorder(), c = r.beginRecording(Skia.XYWHRect(0, 0, d.W, boy));
    if (kaynak && basladi) armaganKaresi(c, kaynak, d, yuz, ms.value, nesne);
    return r.finishRecordingAsPicture();
  }, [kaynak, d, boy, yuz, nesne, basladi]);
  const bas = s.yazi;
  const yaziStil = useAnimatedStyle(() => {
    const g = Math.min(1, Math.max(0, (ms.value - bas) / 420)), e = 1 - (1 - g) * (1 - g);
    return { opacity: e * perde(tur, ms.value), transform: [{ translateY: (1 - e) * 14 }] };
  });
  const verenStil = useAnimatedStyle(() => {
    const g = Math.min(1, Math.max(0, (ms.value - bas - 260) / 460)), e = 1 - (1 - g) * (1 - g);
    return { opacity: e * perde(tur, ms.value), transform: [{ translateY: (1 - e) * 12 }] };
  });
  const notStil = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (ms.value - bas - 700) / 420)) * perde(tur, ms.value) }));
  const harfStil = useAnimatedStyle(() => ({ opacity: perde(tur, ms.value) * (tur === "sancak" ? Math.min(1, Math.max(0, (ms.value - 1250) / 450)) : 1) }));

  const cumle = applyParams(t("onl.toren." + tur), [k.veren.ad]);
  // Verenin adı kendi satırında, cümlenin kalanı altında ya da üstünde (dil sırası korunur).
  const [once = "", sonra = ""] = t("onl.toren." + tur).split("%1").map((x) => x.trim());
  const orta = { textAlign: "center" as const, writingDirection: rtl ? ("rtl" as const) : ("ltr" as const) };
  const golge = { textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } };
  return <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 50 }}>
    <Pressable accessibilityRole="button" accessibilityLiveRegion="polite" accessibilityLabel={[k.dene ? t("onl.toren.dene") : "", k.alan.ad, cumle, k.not ?? ""].filter(Boolean).join(". ")} accessibilityHint={t("onl.toren.gec")}
      onPress={() => bitir.current()} style={{ width: "100%", height: boy, overflow: "hidden" }}>
      {kaynak ? <Canvas pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: d.W, height: boy }}><Picture picture={resim} /></Canvas>
        : <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: d.W, height: d.H, backgroundColor: "rgba(14,8,6,0.95)" }}>
          <View style={{ position: "absolute", left: d.px - d.pr, top: d.py - d.pr }}><KisiYuzu id={k.alan.id ?? k.alan.ad} ad={k.alan.ad} boyut={d.pr * 2} ben={k.alan.ben} /></View>
        </View>}
      {kaynak && !yuz && !yuzBekler ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: d.px - d.pr, top: d.py - d.pr, width: d.pr * 2, height: d.pr * 2, alignItems: "center", justifyContent: "center" }, harfStil]}>
        <Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: d.pr * 0.62, color: "#F0D490" }}>{basHarfler(k.alan.ad)}</Text>
      </Animated.View> : null}
      <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.yazi }}>
        <Animated.View style={[{ gap: 2 }, yaziStil]}>
          {k.dene ? <Text maxFontSizeMultiplier={1.4} style={[{ fontFamily: F.serifItalic, fontSize: 13, color: C.parchmentDim }, orta, golge]}>{t("onl.toren.dene")}</Text> : null}
          <Text maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[{ fontFamily: F.display, fontSize: adBoy, lineHeight: adBoy * 1.3, color: "#F8DFA0" }, orta, golge]}>{k.alan.ad}</Text>
        </Animated.View>
        <Animated.View style={[{ marginTop: 6, flexDirection: yon(rtl), alignItems: "center", justifyContent: "center", gap: 10 }, verenStil]}>
          <VerenMadalyonu kisi={k.veren} tur={tur} r={v.r} ms={ms} bas={bas + 260} />
          <View style={{ flexShrink: 1 }}>
            {once ? <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }, golge]}>{once}</Text> : null}
            <Text maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[{ fontFamily: F.display, fontSize: verenAd, lineHeight: verenAd * 1.3, color: "#F3CF7C", textAlign: hiza(rtl) }, golge]}>{k.veren.ad}</Text>
            {sonra ? <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }, golge]}>{sonra}</Text> : null}
          </View>
        </Animated.View>
        <Animated.View style={notStil}>
          {tur === "hilat" ? <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim }, orta, golge]}>{t("onl.toren.tellal")}</Text> : null}
        </Animated.View>
        {k.not ? <Animated.View style={[{ marginTop: 2 }, notStil]}>
          <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={[{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: "#F3E3C0" }, orta, golge]}>{`“${k.not}”`}</Text>
        </Animated.View> : null}
      </View>
    </Pressable>
  </View>;
}
