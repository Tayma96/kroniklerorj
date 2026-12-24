// Meydan muharebesi ekranı: düzen, işaret, emir, çarpışma ve akıbet aynı canlı sahnede akar; araya pencere girmez.
// Hesap önce biter ve kayda geçer (lib/meydan.ts), sahne onu oynatır. Dokununca sona sarar; sade modda durağandır.
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Image, LayoutChangeEvent, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlendMode, Canvas, Picture, Skia, useImage, type SkHostRect, type SkRSXform } from "@shopify/react-native-skia";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { useGame } from "./store";
import { useI18n, applyParams } from "./i18n";
import { canMeydan, cepheBecerisi, cepheKoruma, meydanBaslat, meydanEmir, meydanIkmal, meydanKesif, meydanManga, meydanRol, playerArmyWar, ricatUstaligi } from "./game";
import { currentCalendar } from "./calendar";
import { DUZEN_KARSI, DUZENLER, EMIRLER, PAY, emirKilit, erYaraAraligi, gorunenKollar, ortSaf, ricatOrani, safhaSayisi, yinelendi, type Duzen, type Emir, type Meydan, type Niyet, type Safha } from "./meydan";
import { AGIR, akis, DIK, kameraAn, kareHesapla, sahneKur, SURE, TEMAS, TEMAS_ANI, TEMAS_SON, type Sahne, type SahneTuru } from "./meydan-sahne";
import type { FrontMove } from "./army";
import { kisiAdi } from "./nufus";
import { DesignPressable } from "./design-pressable";
import { GameIcon } from "./icons";
import { GameButton } from "./ui";
import { useSadeMod } from "./use-sade-mod";
import { hap } from "./haptics";
import { playClash, playDefeat, playHooves, playTap, playThud, playVictory, playWarDrum } from "./sound";
import { C, F } from "./theme";

const EMIR_SIMGE: Record<Emir, string> = { ok: "bow", hat: "shield", hucum: "crossed-swords", kanat: "compass", ricat: "undo", yedek: "banner" };
const NIYET_SIMGE: Record<Niyet, string> = { hucum: "crossed-swords", ok: "bow", hat: "shield", kanat: "compass", ricat: "undo" };
const ER_SIMGE: Record<FrontMove, string> = { hold: "shield", advance: "crossed-swords", rescue: "healing" };
// Aynı sonuç, düşmanın hamlesine göre başka görünür; satır sahnede olanı söyler.
const sonucAdi = (s: Safha) => s.emir === "hucum" && s.niyet === "ricat" && s.sonuc === "zayif" ? "hucum.tuzak" : s.emir === "hat" && s.niyet === "ricat" ? "hat.yem" : s.emir === "ok" && s.niyet === "ok" && s.sonuc === "zayif" ? "hat.zayif" : s.emir === "yedek" && s.niyet !== "kanat" && s.sonuc === "ustun" ? "yedek.denk" : `${s.emir}.${s.sonuc}`;
const SONUC_RENK = { ustun: C.sage, denk: C.goldDim, zayif: C.blood } as const;
const ZEMIN = {
  ova: { bahar: require("../assets/meydan/ova-bahar.webp"), yaz: require("../assets/meydan/ova-yaz.webp"), kis: require("../assets/meydan/ova-kis.webp") },
  tepe: { bahar: require("../assets/meydan/tepe-bahar.webp"), yaz: require("../assets/meydan/tepe-yaz.webp"), kis: require("../assets/meydan/tepe-kis.webp") },
  dere: { bahar: require("../assets/meydan/dere-bahar.webp"), yaz: require("../assets/meydan/dere-yaz.webp"), kis: require("../assets/meydan/dere-kis.webp") },
  orman: { bahar: require("../assets/meydan/orman-bahar.webp"), yaz: require("../assets/meydan/orman-yaz.webp"), kis: require("../assets/meydan/orman-kis.webp") },
};

// Parça havuzu arayüz iş parçacığında bir kez kurulur; karede yeni nesne ayrılmaz.
interface Havuz { kare: number[]; src: SkHostRect[]; dst: SkRSXform[]; renk: Float32Array[] }
function havuz(): Havuz {
  "worklet";
  const g = globalThis as unknown as { __meydanHavuz?: Havuz };
  if (!g.__meydanHavuz) { const renk: Float32Array[] = []; for (let i = 0; i <= 20; i++) renk.push(Skia.Color(`rgba(255,255,255,${i / 20})`)); g.__meydanHavuz = { kare: [], src: [], dst: [], renk }; }
  return g.__meydanHavuz;
}

const MeydanAlani = memo(function MeydanAlani({ sahne, zaman, saat, sis, en, boy }: { sahne: Sahne; zaman: SharedValue<number>; saat: SharedValue<number>; sis: SharedValue<number>; en: number; boy: number }) {
  const yaprak = useImage(require("../assets/meydan/birlik.webp"));
  const tik = useDerivedValue(() => Math.floor(saat.value * 12) / 12); // boşta saniyede 12 kare yeter
  const resim = useDerivedValue(() => {
    const kayit = Skia.PictureRecorder(), tuval = kayit.beginRecording(Skia.XYWHRect(0, 0, en, boy));
    if (yaprak) {
      const h = havuz(), n = kareHesapla(sahne, zaman.value, tik.value, sis.value, en, boy, h.kare), k = h.kare;
      while (h.src.length < n) { h.src.push(Skia.XYWHRect(0, 0, 1, 1)); h.dst.push(Skia.RSXform(1, 0, 0, 0)); }
      const renk: Float32Array[] = [];
      for (let i = 0; i < n; i++) { const o = i * 9; h.src[i].setXYWH(k[o], k[o + 1], k[o + 2], k[o + 3]); h.dst[i].set(k[o + 4], k[o + 5], k[o + 6], k[o + 7]); renk.push(h.renk[Math.max(0, Math.min(20, Math.round(k[o + 8] * 20)))]); }
      if (n) tuval.drawAtlas(yaprak, h.src.slice(0, n), h.dst.slice(0, n), Skia.Paint(), BlendMode.Modulate, renk);
    }
    return kayit.finishRecordingAsPicture();
  }, [sahne, yaprak, en, boy]);
  return <Canvas style={{ position: "absolute", left: 0, top: 0, width: en, height: boy }} pointerEvents="none"><Picture picture={resim} /></Canvas>;
});

/** Zemin ile birlikleri birlikte taşır: çarpışmada yaklaşma ve isabet sarsıntısı. */
function Kamera({ sahne, zaman, en, boy, children }: { sahne: Sahne; zaman: SharedValue<number>; en: number; boy: number; children: ReactNode }) {
  const bak = useAnimatedStyle(() => { const a = kameraAn(sahne, zaman.value, en, boy); return { transform: [{ translateX: a.x }, { translateY: a.y }, { scale: a.k }] }; }, [sahne, en, boy]);
  return <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: en, height: boy }, bak]}>{children}</Animated.View>;
}

/** Üç kolun düzeni tek çubukta: genişlik asker payı, dolgu düzen. Temas anında, çarpışmayla birlikte iner. */
function SafCubugu({ ad, renk, duzen, once, sonra, no, zaman, ters, gizli }: { ad: string; renk: string; duzen: Duzen; once: readonly number[]; sonra: readonly number[]; no: number; zaman: SharedValue<number>; ters?: boolean; gizli?: number[] }) {
  const { t } = useI18n(), sayi = Math.round(ortSaf(sonra, duzen));
  return <View accessible accessibilityLabel={`${ad}. ${t("md.moral")} ${sayi}/100`} style={{ flex: 1, minWidth: 0 }}>
    <View style={{ flexDirection: ters ? "row-reverse" : "row", alignItems: "baseline", gap: 6 }}>
      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.display, fontSize: 13, color: renk }}>{ad}</Text>
      <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment }}>{sayi}</Text>
    </View>
    <View style={{ flexDirection: "row", gap: 2, marginTop: 3 }}>
      {[0, 1, 2].map(k => <Kol key={k} pay={PAY[duzen][k]} once={gizli?.includes(k) ? 0 : once[k]} sonra={gizli?.includes(k) ? 0 : sonra[k]} no={no} zaman={zaman} renk={renk} sisli={!!gizli?.includes(k)} />)}
    </View>
  </View>;
}
function Kol({ pay, once, sonra, no, zaman, renk, sisli }: { pay: number; once: number; sonra: number; no: number; zaman: SharedValue<number>; renk: string; sisli: boolean }) {
  const dolu = useAnimatedStyle(() => { const f = Math.max(0, Math.min(1, (zaman.value - no - TEMAS) / (TEMAS_SON - TEMAS))); return { width: `${Math.max(0, Math.min(100, once + (sonra - once) * f))}%` as const }; }, [once, sonra, no]);
  return <View style={{ flex: sisli ? 27 : pay, height: 9, borderRadius: 2, overflow: "hidden", backgroundColor: sisli ? "#3A3D3A" : sonra <= 0 ? "#4A1712" : "rgba(0,0,0,0.55)", borderWidth: 1, borderColor: sonra <= 0 && !sisli ? C.blood : C.border }}>
    <Animated.View style={[{ height: "100%", backgroundColor: renk }, dolu]} />
  </View>;
}

/** Düzenin küçük resmi: üç kolun yeri ve kalınlığı, arkada yedek. */
function DuzenResmi({ duzen, renk }: { duzen: Duzen; renk: string }) {
  const ileri = duzen === "hilal" ? [0, 7, 0] : duzen === "kama" ? [8, 0, 8] : duzen === "sol" ? [0, 4, 7] : duzen === "sag" ? [7, 4, 0] : [3, 3, 3];
  return <View style={{ width: 46, height: 30 }}>
    {[0, 1, 2].map(k => <View key={k} style={{ position: "absolute", left: k * 16, top: ileri[k], width: 14, height: 3 + PAY[duzen][k] / 4.4, borderRadius: 1.5, backgroundColor: renk }} />)}
    <View style={{ position: "absolute", left: 23 - PAY[duzen][3] / 3, bottom: 0, width: PAY[duzen][3] / 1.5, height: 4, borderRadius: 1.5, backgroundColor: renk, opacity: 0.55 }} />
  </View>;
}

const kart = (basili: boolean, secili: boolean, kapali: boolean, bekliyor: boolean) => ({
  minHeight: 50, borderRadius: 7, borderWidth: 1.5, paddingHorizontal: 9, paddingVertical: 6, justifyContent: "center" as const,
  borderColor: secili ? C.goldBright : basili ? C.gold : kapali ? C.border : C.borderHi, backgroundColor: basili || secili ? C.cardHi : kapali ? C.bg : C.card,
  opacity: bekliyor && !kapali ? 0.8 : 1, // kilitli emir solar ama okunur: yazı kendi soluk rengini kullanır transform: [{ scale: basili ? 0.97 : 1 }],
});

export function MeydanEkrani({ acik, onKapat }: { acik: boolean; onKapat: () => void }) {
  const sade = useSadeMod();
  return <Modal visible={acik} animationType={sade ? "none" : "fade"} onRequestClose={onKapat} statusBarTranslucent>{acik && <Sahne_ onKapat={onKapat} />}</Modal>;
}

function Sahne_({ onKapat }: { onKapat: () => void }) {
  const { state, apply } = useGame(), { t, lang } = useI18n(), sade = useSadeMod(), pay = useSafeAreaInsets();
  const rtl = lang === "ar", yaz = (k: string, p: (string | number)[]) => applyParams(t(k), p), hiza = { textAlign: rtl ? "right" as const : "left" as const, writingDirection: rtl ? "rtl" as const : "ltr" as const };
  const savas = state ? playerArmyWar(state) : null, kayit = savas?.meydan;
  const [duzen, setDuzen] = useState<Duzen>("denk"), [secti, setSecti] = useState(false);
  const [gor, setGor] = useState(kayit?.gunluk.length ?? 0), [faz, setFaz] = useState<SahneTuru | "bitti">(kayit?.son ? "bitti" : "bekle");
  const [carpti, setCarpti] = useState(false), [olcu, setOlcu] = useState({ en: 0, boy: 0 });
  const zaman = useSharedValue(kayit ? kayit.gunluk.length + (kayit.son ? 1 : 0) : 0), saat = useSharedValue(0), sis = useSharedValue(kayit ? 0 : 1);
  const sayac = useRef<ReturnType<typeof setTimeout>[]>([]), izler = useRef<Record<number, { b: readonly number[]; d: readonly number[] }>>({}), sonBekle = useRef<Sahne | null>(null);
  // Düzen seçilirken meydan henüz açılmadı: sahne aynı saf hesapla önden kurulur, kayda yazılmaz.
  const onizleme = useMemo(() => !kayit && state ? playerArmyWar(meydanBaslat(state, duzen))?.meydan : undefined, [kayit, state, duzen]);
  const m: Meydan | undefined = kayit ?? onizleme, basladi = !!kayit, rol = kayit?.rol ?? (state ? meydanRol(state) : null);
  const kesif = state && !kayit ? meydanKesif(state) : 2, gizli = useMemo(() => [0, 1, 2].filter(k => !gorunenKollar(kesif).includes(k)), [kesif]);
  const mevsim = state ? currentCalendar(state.turn).season : "Yaz", zemin = mevsim === "Kış" ? "kis" : mevsim === "İlkbahar" ? "bahar" : "yaz";
  const gizliIlk = useRef<number[]>([]); // sis kalkarken beliren kollar
  const oynuyor = faz === "safha" || faz === "son";

  if (m && basladi && !izler.current[m.gunluk.length]) izler.current[m.gunluk.length] = { b: m.saf, d: m.dsaf };
  const sahne = useMemo(() => {
    if (!m) return null;
    const s = sahneKur(m, gor, faz === "bitti" ? "son" : faz, { kis: zemin === "kis", isaretli: basladi, onceki: sonBekle.current, gizli: basladi ? gizliIlk.current : gizli.map(k => k + 4) });
    if (faz === "bekle") sonBekle.current = s;
    return s;
  }, [m, gor, faz, zemin, basladi, gizli]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (sade) { cancelAnimation(saat); saat.value = 0; return; }
    saat.value = withRepeat(withTiming(600, { duration: 600000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(saat);
  }, [sade, saat]);
  useEffect(() => () => { sayac.current.forEach(clearTimeout); cancelAnimation(zaman); cancelAnimation(sis); }, [zaman, sis]);

  const carp = (s: Safha | undefined, tur: SahneTuru) => {
    setCarpti(true);
    if (tur === "son" || !s) return;
    if (s.emir === "hucum" || s.niyet === "hucum" || s.emir === "kanat" || s.niyet === "kanat" || s.emir === "ricat" || s.emir === "yedek") { playClash(); hap(s.sonuc === "zayif" ? "warning" : "heavy"); } else { playThud(); hap("tap"); }
  };
  const bitir = (tur: SahneTuru) => { sayac.current = []; if (tur === "safha") { setGor(g => g + 1); setFaz("bekle"); } else setFaz("bitti"); };
  // Kayıttaki her yeni safha sırayla oynar; hızlı dokunuş sırayı bozmaz.
  useEffect(() => {
    if (!m || !basladi || faz !== "bekle") return;
    const tur: SahneTuru | null = gor < m.gunluk.length ? "safha" : m.son ? "son" : null; if (!tur) return;
    const s = m.gunluk[gor], sure = tur === "son" ? 2600 : SURE * AGIR;
    setCarpti(false); setFaz(tur);
    if (tur === "son") { if (m.son!.galip === "biz") playVictory(); else if (m.son!.galip === "dusman") playDefeat(); hap(m.son!.galip === "biz" ? "success" : "warning"); }
    else if (["hucum", "kanat", "ricat", "yedek"].includes(s.emir) || s.niyet === "hucum" || s.niyet === "kanat") playHooves();
    if (sade) { zaman.value = gor + 1; carp(s, tur); sayac.current = [setTimeout(() => bitir(tur), 60)]; return; }
    zaman.value = gor; zaman.value = withTiming(gor + 1, { duration: sure, easing: tur === "son" ? Easing.linear : akis });
    sayac.current = [setTimeout(() => carp(s, tur), sure * (tur === "son" ? TEMAS : TEMAS_ANI)), setTimeout(() => bitir(tur), sure + 40)];
    if (tur === "son" && m.son!.galip === "biz") sayac.current.push(setTimeout(() => { playThud(); hap("heavy"); }, sure * DIK)); // sancak toprağa saplanır
  }, [m, basladi, faz, gor, sade]); // eslint-disable-line react-hooks/exhaustive-deps
  const gec = () => {
    if (!oynuyor || !sayac.current.length) return;
    sayac.current.forEach(clearTimeout); const tur = faz as SahneTuru; if (!carpti) carp(m?.gunluk[gor], tur);
    zaman.value = withTiming(gor + 1, { duration: 200, easing: Easing.out(Easing.quad) }); sayac.current = [setTimeout(() => bitir(tur), 230)];
  };

  if (!state || !savas || !m || !rol) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center", padding: 24 }}><GameButton onPress={onKapat}>{t("md.kapat")}</GameButton></View>;
  const basla = () => { gizliIlk.current = gizli.map(k => k + 4); playWarDrum(); hap("heavy"); sis.value = withTiming(0, { duration: sade ? 0 : 700 }); setGor(0); setFaz("bekle"); apply(s => meydanBaslat(s, duzen)); };
  const ordu = savas[m.taraf];
  const son = izler.current[gor + (faz === "safha" ? 1 : 0)] ?? { b: m.saf, d: m.dsaf }, once = faz === "safha" ? izler.current[gor] ?? son : son, no = faz === "safha" ? gor : gor - 1;
  const ikmal = meydanIkmal(state, savas), p = state.player, toplam = safhaSayisi(m), secilebilir = basladi && faz === "bekle" && gor === m.gunluk.length && !m.son;
  const goster = faz === "safha" ? (carpti ? m.gunluk[gor] : undefined) : m.gunluk[gor - 1], yurur = faz === "safha" ? m.gunluk[gor] : undefined;
  const sonucSatiri = (s: Safha) => t("md.s." + sonucAdi(s)) + (s.kirD?.length ? " " + yaz("md.kirD", [s.kirD.map(k => t("md.kol." + k)).join(", ")]) : s.kirB?.length ? " " + yaz("md.kirB", [s.kirB.map(k => t("md.kol." + k)).join(", ")]) : "");
  const isaret = m.isaret.length > 1 ? yaz("md.isaret.iki", m.isaret.map(n => t("md.niyet." + n))) : t("md.isaret." + m.isaret[0]);
  const es = m.yoldas ? state.pop?.k[m.yoldas] : undefined, yoldas = es && m.yoldas && m.yoldasHal ? { ad: kisiAdi(es, lang), hal: m.yoldasHal } : null;
  const olc = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - olcu.en) > 1 || Math.abs(height - olcu.boy) > 1) setOlcu({ en: width, boy: height }); };
  const kenar = Math.max(olcu.en, olcu.boy), aksam = Math.min(1, gor / toplam), gece = (faz === "son" || faz === "bitti") && m.son?.galip === "yok";

  return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: pay.top, paddingBottom: pay.bottom }}>
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", paddingHorizontal: 12, minHeight: 44, gap: 8 }}>
      <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 15, color: C.gold, ...hiza }}>{t("md.title")}</Text>
      <View accessible accessibilityLabel={yaz("md.safha", [Math.min(gor + 1, toplam), toplam])} style={{ flexDirection: "row", gap: 4 }}>
        {Array.from({ length: toplam }, (_, i) => { const s = i < gor || i === gor && carpti && faz === "safha" ? m.gunluk[i] : undefined, simdi = basladi && i === gor && !m.son;
          return <View key={i} style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: s ? SONUC_RENK[s.sonuc] : simdi ? C.gold : C.border, backgroundColor: s ? SONUC_RENK[s.sonuc] + "33" : "transparent" }}>{s && <GameIcon name={EMIR_SIMGE[s.emir]} size={12} color={C.parchment} />}</View>; })}
      </View>
      <DesignPressable accessibilityLabel={t("md.kapat")} onPress={onKapat} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><GameIcon name="x" size={18} color={C.parchmentDim} /></DesignPressable>
    </View>
    <View style={{ flexDirection: "row", gap: 14, paddingHorizontal: 12, paddingBottom: 6 }}>
      <SafCubugu ad={t("md.biz")} renk="#3E93A3" duzen={m.duzen} once={once.b} sonra={son.b} no={no} zaman={zaman} />
      <SafCubugu ad={t("md.dusman")} renk={C.ember} duzen={m.dusman} once={once.d} sonra={son.d} no={no} zaman={zaman} ters gizli={basladi ? undefined : gizli} />
    </View>
    <View onLayout={olc} style={{ flex: 1, minHeight: 170 }}>
    <Pressable accessibilityRole={oynuyor ? "button" : undefined} accessibilityLabel={oynuyor ? t("md.gec") : undefined} disabled={!oynuyor} onPress={gec} style={{ flex: 1, overflow: "hidden", borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.borderHi, backgroundColor: "#2A2417" }}>
      {olcu.en > 0 && sahne && <>
        <Kamera sahne={sahne} zaman={zaman} en={olcu.en} boy={olcu.boy}>
          <Image source={ZEMIN[m.arazi][zemin]} fadeDuration={0} resizeMode="cover" style={{ position: "absolute", left: (olcu.en - kenar) / 2, top: (olcu.boy - kenar) / 2, width: kenar, height: kenar }} />
          {mevsim === "Sonbahar" && <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(150,70,20,0.16)" }} />}
          <MeydanAlani sahne={sahne} zaman={zaman} saat={saat} sis={sis} en={olcu.en} boy={olcu.boy} />
        </Kamera>
        {/* Gün ilerledikçe ışık kızıla döner; gece ayırdıysa çöker */}
        <LinearGradient pointerEvents="none" colors={gece ? ["rgba(12,18,40,0.62)", "rgba(10,12,26,0.5)"] : [`rgba(${196 - 30 * aksam},${104 - 36 * aksam},34,${0.12 + 0.26 * aksam})`, `rgba(60,20,8,${0.02 + 0.2 * aksam})`]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
        <View pointerEvents="none" style={{ position: "absolute", left: 8, right: 8, top: 6, flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between" }}>
          <Etiket metin={t("md.arazi." + m.arazi)} />
          {rol === "er" ? <Etiket metin={yaz("md.manga", [t("md.kol." + (m.kol ?? 1))])} altin /> : !basladi && gizli.length ? <Etiket metin={t("md.sis")} /> : <View />}
        </View>
        {yurur && <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 8, alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, borderWidth: 1.5, borderColor: carpti ? SONUC_RENK[yurur.sonuc] : C.borderHi, backgroundColor: "rgba(14,10,6,0.86)" }}>
            <GameIcon name={EMIR_SIMGE[yurur.emir]} size={15} color={C.goldBright} />
            <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment }}>{t("md.emir." + yurur.emir)}</Text>
            {carpti && <><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim }}>{yurur.sonuc === "ustun" ? ">" : yurur.sonuc === "zayif" ? "<" : "="}</Text><GameIcon name={NIYET_SIMGE[yurur.niyet]} size={15} color={C.ember} /><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim }}>{t("md.niyet." + yurur.niyet)}</Text></>}
          </View>
        </View>}
      </>}
    </Pressable></View>
    <ScrollView style={{ flexGrow: 0, maxHeight: "62%" }} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, gap: 8 }}>
      {!basladi ? <>
        {rol === "komutan" ? <>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 6 }}>
            {DUZENLER.map(d => <DesignPressable key={d} accessibilityState={{ selected: d === duzen }} accessibilityLabel={`${t("md.duzen." + d)}. ${yaz("md.karsi", [t("md.duzen." + DUZEN_KARSI[d])])}`} onPress={() => { playTap(); setSecti(true); setDuzen(d); }} style={({ pressed }) => ({ ...kart(pressed, d === duzen, false, false), width: "31.8%", flexGrow: 1, alignItems: "center", gap: 3, paddingHorizontal: 4 })}>
              <DuzenResmi duzen={d} renk={d === duzen ? C.goldBright : C.parchmentMuted} />
              <Text style={{ textAlign: "center", fontFamily: F.display, fontSize: 13, lineHeight: 16, color: d === duzen ? C.goldBright : C.parchment }}>{t("md.duzen." + d)}</Text>
            </DesignPressable>)}
          </View>
          <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: "center" }}>{yaz("md.karsi", [t("md.duzen." + DUZEN_KARSI[duzen])])}</Text>
        </> : null}
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.gold, textAlign: "center" }}>{t(rol === "er" ? "md.kazanc.er" : "md.kazanc.komutan")}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: "center" }}>{t(rol === "er" ? "md.risk.er" : "md.risk.komutan")}</Text>
        <GameButton onPress={basla} disabled={!canMeydan(state)} icon={rol === "er" ? "shield" : "banner"} rtl={rtl}><Text style={{ fontFamily: F.display, fontSize: 15, color: C.inkOnGold, textAlign: "center" }}>{t(rol === "er" ? "md.gir" : "md.kur")}</Text></GameButton>
      </> : faz === "bitti" && m.son ? <>
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.display, fontSize: 20, textAlign: "center", color: m.son.galip === "biz" ? C.goldBright : m.son.galip === "dusman" ? C.blood : C.frost }}>{t("md.son." + m.son.galip)}</Text>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 6 }}>
          <Sayi ad={t("md.kayip")} deger={`%${Math.round(m.son.kayip * 100)}`} renk="#5FB2C1" /><Sayi ad={t("md.dkayip")} deger={`%${Math.round(m.son.dkayip * 100)}`} renk={C.ember} />
          {rol === "er" ? <Sayi ad={t("md.can")} deger={String(Math.round(p.health))} renk={C.sage} /> : <Sayi ad={t("md.yarali")} deger={String(ordu.wounded || 0)} renk={C.parchmentDim} />}
        </View>
        <View accessible style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "center", gap: 6 }}>
          {m.gunluk.map((s, i) => <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 6, borderWidth: 1.5, borderColor: SONUC_RENK[s.sonuc] }}><GameIcon name={EMIR_SIMGE[s.emir]} size={14} color="#5FB2C1" /><GameIcon name={NIYET_SIMGE[s.niyet]} size={14} color={C.ember} /></View>)}
        </View>
        <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchmentDim, textAlign: "center" }}>{t(`md.son.${m.son.galip}.a`)}{yoldas ? " " + yaz("md.yoldas." + yoldas.hal, [yoldas.ad]) : ""}</Text>
        <GameButton onPress={onKapat}><Text style={{ fontFamily: F.display, fontSize: 15, color: C.inkOnGold, textAlign: "center" }}>{t("md.kapat")}</Text></GameButton>
      </> : <>
        <View style={{ minHeight: 62, justifyContent: "center", gap: 3 }}>
          {goster && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.serif, fontSize: faz === "safha" ? 15 : 13, lineHeight: faz === "safha" ? 20 : 17, color: faz === "safha" ? C.parchment : C.parchmentMuted, ...hiza }}>{sonucSatiri(goster)}{goster.er ? " " + yaz("md.er.son", [t("army.move." + goster.er.hamle), goster.er.yara]) : ""}</Text>}
          {secilebilir && <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 7 }}>
            {m.isaret.map(n => <GameIcon key={n} name={NIYET_SIMGE[n]} size={17} color={C.ember} />)}
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: C.gold, ...hiza }}>{isaret}</Text>
          </View>}
          {secilebilir && gor === 0 && !p.zafer && !p.bozgun && <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, ...hiza }}>{t("md.ipucu")}</Text>}
          {secilebilir && yoldas?.hal === "dustu" && <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.emberSoft, ...hiza }}>{yaz("md.yoldas.dustu", [yoldas.ad])}</Text>}
        </View>
        {rol === "komutan" ? <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 6 }}>
          {EMIRLER.map(e => { const kilit = emirKilit(m, e, ikmal), yine = !kilit && yinelendi(m, e), alt = kilit ? t("md.kilit." + kilit) : yine ? t("md.yine") : e === "ricat" ? yaz("md.emir.ricat.a", ["%" + Math.round(ricatOrani(m, ricatUstaligi(p)) * 100)]) : t(`md.emir.${e}.a`);
            return <DesignPressable key={e} disabled={!secilebilir || !!kilit} accessibilityState={{ disabled: !secilebilir || !!kilit, busy: oynuyor }} accessibilityLabel={`${t("md.emir." + e)}. ${alt}`} onPress={() => { playTap(); apply(s => meydanEmir(s, e)); }} style={({ pressed }) => ({ ...kart(pressed, false, !!kilit, !secilebilir), width: "48.5%", flexGrow: 1 })}>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
                <GameIcon name={EMIR_SIMGE[e]} size={16} color={kilit ? C.parchmentMuted : e === "ricat" ? C.emberSoft : C.gold} />
                <Text style={{ flex: 1, fontFamily: F.display, fontSize: 14, color: kilit ? C.parchmentMuted : C.parchment, ...hiza }}>{t("md.emir." + e)}</Text>
              </View>
              <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 17, color: kilit ? C.parchmentMuted : yine ? C.emberSoft : C.parchmentDim, ...hiza }}>{alt}</Text>
            </DesignPressable>; })}
        </View> : (["hold", "advance", "rescue"] as FrontMove[]).map(h => { const [lo, hi] = erYaraAraligi(m, h, cepheKoruma(p), cepheBecerisi(p));
          return <DesignPressable key={h} disabled={!secilebilir} accessibilityState={{ disabled: !secilebilir, busy: oynuyor }} accessibilityLabel={`${t("army.move." + h)}. ${t("md.er." + h)}. ${yaz("md.er.can", [lo, hi])}`} onPress={() => { playTap(); apply(s => meydanManga(s, h)); }} style={({ pressed }) => ({ ...kart(pressed, h === "rescue" && secilebilir && yoldas?.hal === "dustu", false, !secilebilir), flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 10 })}>
            <GameIcon name={ER_SIMGE[h]} size={19} color={C.gold} />
            <View style={{ flex: 1 }}><Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment, ...hiza }}>{t("army.move." + h)}</Text><Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 17, color: C.parchmentDim, ...hiza }}>{t("md.er." + h)}</Text></View>
            <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.emberSoft }}>{yaz("md.er.can", [lo, hi])}</Text>
          </DesignPressable>; })}
        <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: "center" }}>{rol === "komutan" ? `${t("md.ikmal")} ${Math.round(ikmal)} · ` : ""}{t("md.can")} {Math.round(p.health)}</Text>
      </>}
    </ScrollView>
  </View>;
}
function Etiket({ metin, altin }: { metin: string; altin?: boolean }) { return <View style={{ borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: "rgba(14,10,6,0.72)", borderWidth: 1, borderColor: altin ? C.gold : C.border, maxWidth: "62%" }}><Text style={{ fontFamily: F.serif, fontSize: 13, color: altin ? C.goldBright : C.parchmentDim }}>{metin}</Text></View>; }
function Sayi({ ad, deger, renk }: { ad: string; deger: string; renk: string }) { return <View accessible accessibilityLabel={`${ad} ${deger}`} style={{ flex: 1, alignItems: "center", paddingVertical: 6, paddingHorizontal: 4, borderRadius: 6, borderWidth: 1, borderColor: C.border, backgroundColor: C.card }}><Text style={{ fontFamily: F.display, fontSize: 18, color: renk }}>{deger}</Text><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: "center" }}>{ad}</Text></View>; }
