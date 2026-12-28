// Suç ekranının parçaları: tek ana kart (fırsat / sonuç / zindan / ortağın sözü), kapalı başlıklar ve iki karar sahnesi.
// Hesap yapmaz: bütün oran, bedel ve nedenler motorun aynı fonksiyonlarından okunur.
import { anSun, useAnOynar } from "./an-sahnesi";
import { geceKisa } from "./canli/gece";
import { sucSesSus } from "./suc-ses";
import { useEffect, useState, type ReactNode } from "react";
import { View, Text, ScrollView, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignPressable as Pressable } from "./design-pressable";
import { GameIcon } from "./icons";
import { hap } from "./haptics";
import { GameButton } from "./ui";
import { playSneak } from "./sound";
import { YasayanSahne } from "./yasayan-sahne";
import { SAHNE_GORSEL, type SahneTema } from "./sahne-tema";
import { useI18n, applyParams, renderEvt, kucukHarf, yuzdeL, type EvtParam } from "./i18n";
import { professionNameL } from "./locale-data";
import { kisiAdi } from "./nufus";
import { C, F, T } from "./theme";
import { useGame } from "./store";
import { yon } from "./sayfa/karakter/parca";
import {
  CRIME_APPROACHES, CRIME_KINDS, CRIME_TYPES, buyukIsGorunur, buyukIsSartlari, crimeBlock, crimeHeat, crimeIntelFor, crimeIntelTargetName, crimeInvestigationInfo, crimeInvestigationMisdirectOdds,
  crimePlanDetay, crimeReq, crimeSceneOptions, crimeUnlocked, crimeVerdict, doCrime, elEtekBedeli, elEtekBlok, elEtekCek, elEtekGorunur, inJail, inflationFactor, kefaretOde, kefaretSecenekleri, layLow,
  misdirectInvestigation, nufusOf, ortakAdaylari, ortakAyril, ortakBilgisi, ortakBlok, ortakKatilir, ortakPayi, ortakTeklif, resolveCrimeScene, resolveTrial, sabikaLeke, scoutCrime, sicilEtkileri, sicilSonmeAyi,
  sucFirsati, sucKapaliSayi, sucKartYanit, sucSiradaki, trialDefenseOdds, trialEvidence, trialOrtak, trialSettlementCost, trialVerdict, trialWitnessInfo, underworldStanding, zindanKarar, zindanSecenekleri,
  crimeWatch, eskiDefter, eskiDefterBlok, ESKI_DEFTER_DELIL, gelecekKosul, kozBlok, kozKisi, kozKullan, nobetAdaylari, nobetBekle, ortakAnlas, ortakSozBlok, sucDugum, tarzBlok, tarzKalan, tarzlar, trialSahit, tuzakKisi,
  type CrimeApproach, type CrimeKind, type GameState, type OrtakSoz, type SucKalem,
} from "./game";
import { type TarzId } from "./suc-agac";

const isaretli = (v: number) => (v > 0 ? "+" + v : v < 0 ? "−" + -v : "0");
// Ekranın ortak dili: çeviri + yön + cinsiyet + yüzde.
export function useSuc() {
  const { t, tg, lang } = useI18n(); const { state, apply } = useGame(); const { row, ta, rtl } = yon(lang); const kadin = state?.player.gender === "kadın";
  const R = (k: string, p?: EvtParam[]) => renderEvt(k, "", p, lang, t, kadin);
  const P = (k: string, p: (string | number)[] = []) => applyParams(tg(k, kadin), p, lang);
  const yz = (x: number) => yuzdeL(Math.round(x * 100), lang);
  const kapali = (s: GameState, id: string) => P("suc.kapali." + id, [sucKapaliSayi(s, id)]);
  return { t, lang, row, ta, rtl, R, P, yz, kapali, state: state!, apply };
}

// ── Küçük parçalar ──
export function Metin({ children, tone = C.parchmentMuted, size = T.body, bold, mt = 0 }: { children: ReactNode; tone?: string; size?: number; bold?: boolean; mt?: number }) {
  const { lang } = useI18n(); const { ta } = yon(lang);
  return <Text style={{ fontFamily: bold ? F.display : F.serif, fontSize: size, lineHeight: Math.round(size * 1.42), color: tone, textAlign: ta, marginTop: mt }}>{children}</Text>;
}
export function Kart({ children, ton = C.border }: { children: ReactNode; ton?: string }) {
  return <Animated.View entering={FadeInDown.duration(220)} style={{ backgroundColor: "rgba(20,14,8,0.92)", borderWidth: 1, borderColor: ton, borderRadius: 8, padding: 14, marginBottom: 12 }}>{children}</Animated.View>;
}
// Kapalı başlık: tek satır; özet sağda, içerik yalnız açılınca kurulur.
export function Katlan({ icon, baslik, ozet, acik, onPress, children }: { icon: string; baslik: string; ozet?: string; acik: boolean; onPress: () => void; children: ReactNode }) {
  const { lang } = useI18n(); const { row, ta, rtl } = yon(lang);
  return (
    <View style={{ backgroundColor: "rgba(20,14,8,0.86)", borderWidth: 1, borderColor: C.border, borderRadius: 8, marginBottom: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={ozet ? `${baslik}. ${ozet}` : baslik} onPress={() => { hap("tap"); onPress(); }} style={{ minHeight: 52, flexDirection: row, alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
        <GameIcon name={icon} size={18} color={C.goldDim} />
        <Text style={{ flexShrink: 0, maxWidth: "58%", fontFamily: F.display, fontSize: 14, color: C.parchment, textAlign: ta }}>{baslik}</Text>
        <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: rtl ? "left" : "right" }}>{ozet || ""}</Text>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: 16, color: C.goldDim, transform: [{ rotate: acik ? "90deg" : rtl ? "180deg" : "0deg" }] }}>›</Text>
      </Pressable>
      {acik && <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>{children}</View>}
    </View>
  );
}
// Karar satırı: ad + tek açıklama; kapalıysa açıklamanın yerinde nedeni yazar.
export function KararSatiri({ ad, sag, alt, neden, onPress, ton = C.parchment }: { ad: string; sag?: string; alt?: string; neden?: string; onPress: () => void; ton?: string }) {
  const { lang } = useI18n(); const { row, ta, rtl } = yon(lang); const dis = !!neden;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: dis }} accessibilityLabel={[ad, sag, neden || alt].filter(Boolean).join(". ")} disabled={dis} onPress={() => { hap("selection"); onPress(); }}
      style={({ pressed }) => ({ borderWidth: 1, borderColor: pressed ? C.goldDim : C.border, backgroundColor: C.surface, borderRadius: 6, paddingVertical: 10, paddingHorizontal: 12, marginTop: 8 })}>
      <View style={{ flexDirection: row, alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontFamily: F.display, fontSize: 14, lineHeight: 20, color: dis ? C.parchmentMuted : ton, textAlign: ta }}>{ad}</Text>
        {!!sag && <Text style={{ fontFamily: F.display, fontSize: 14, color: dis ? C.parchmentMuted : C.gold, textAlign: rtl ? "left" : "right" }}>{sag}</Text>}
      </View>
      {!!(neden || alt) && <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: dis ? C.roseDim : C.parchmentMuted, textAlign: ta, marginTop: 2 }}>{neden || alt}</Text>}
    </Pressable>
  );
}
function MetinDugme({ children, onPress, a11y }: { children: string; onPress: () => void; a11y?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={a11y || children} onPress={() => { hap("tap"); onPress(); }} style={{ alignItems: "center", paddingVertical: 8, marginTop: 4 }}><Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldDim, textAlign: "center" }}>{children}</Text></Pressable>;
}
function AnaDugme({ children, onPress }: { children: string; onPress: () => void }) {
  return <GameButton accessibilityLabel={children} haptic="advance" onPress={onPress} style={{ marginTop: 12 }}><Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 21, color: C.inkOnGold, textAlign: "center" }}>{children}</Text></GameButton>;
}
export function Dokum({ kal }: { kal: SucKalem[] }) {
  const { R, row, ta } = useSuc();
  return <View style={{ marginTop: 6 }}>{kal.map((x, i) => (
    <View key={i} accessible accessibilityLabel={`${R(x.k, x.p)} ${isaretli(x.v)}`} style={{ flexDirection: row, gap: 8, paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: "rgba(74,56,32,0.45)" }}>
      <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: ta }}>{R(x.k, x.p)}</Text>
      <Text style={{ fontFamily: F.display, fontSize: 13, color: x.v > 0 ? C.sage : x.v < 0 ? C.blood : C.parchmentMuted }}>{isaretli(x.v)}</Text>
    </View>))}</View>;
}

// ── Yaklaşım seçimi: üç satır, ortak anahtarı ve isteyene üç sütunlu döküm ──
export function YaklasimSecimi({ kind, buyuk = false, bitti }: { kind: CrimeKind; buyuk?: boolean; bitti?: () => void }) {
  const { state, apply, t, P, R, yz, row, ta } = useSuc(); const [ortakli, setOrtakli] = useState(true); const [dokum, setDokum] = useState(false); const [usul, setUsul] = useState<TarzId | undefined>(), oynar = useAnOynar();
  useEffect(() => { playSneak(); }, []); // hazırlık açıldı
  const ortak = ortakKatilir(state, kind); const birlikte = buyuk || ortakli; const ct = CRIME_TYPES[kind]; const inf = inflationFactor(state); const pay = ortak && birlikte ? ortakPayi(ortak, state.player) : 0; const { lang } = useI18n();
  const planlar = CRIME_APPROACHES.map((yol) => ({ yol, d: crimePlanDetay(state, kind, yol, birlikte, buyuk, usul) }));
  const usuller = buyuk ? [] : tarzlar(state, kind, birlikte); const genelBlok = usul ? tarzBlok(state, kind, usul, birlikte) : null; const tuzak = usul === "cifte" ? tuzakKisi(state) : undefined;
  const yolNeden = (yol: CrimeApproach) => { const b = crimeBlock(state, kind, yol) || (usul ? tarzBlok(state, kind, usul, birlikte, yol) : null); return !b ? undefined : b === "tarzAra" ? P("suc.kapali.tarzAra", [tarzKalan(state, usul!)]) : P("suc.kapali." + b, [sucKapaliSayi(state, b)]); };
  // Ev ve dükkân işi gece sokakta oynar (lib/canli/gece.tsx): iş önce kayda geçer, sokak yalnız sonucu gösterir. Yankesicilik ve yol soygunu sokak işi değildir.
  const isle = (yol: CrimeApproach) => {
    const r = doCrime(state, kind, yol, birlikte, buyuk, usul), son = r.player.suc_son, hedef = kind === "konak_soygunu" ? "konak" : kind === "dukkan_soyma" ? "dukkan" : null;
    const an = oynar && hedef && son && son !== state.player.suc_son && r.player.last_crime_turn === state.turn, uygula = () => apply((s) => doCrime(s, kind, yol, birlikte, buyuk, usul));
    if (!an) { uygula(); return; }
    sucSesSus(); uygula(); // önce kayıt, sonra gösteri
    anSun({ key: `gece:${state.turn}`, gorsel: "mahzen", ikon: "hood", baslik: t("suc.is." + kind), gece: { hedef, iyi: son.son === "basari", yazi: t("suc.son." + son.son), kisa: geceKisa(`${state.seed}:${state.player.generation || 1}`) && !buyuk } });
  };
  const aralik = (l: number) => [ct.lootMin, ct.lootMax].map((x) => Math.round(x * inf * l * (1 - pay)));
  const adlar = [...new Map(planlar.flatMap((x) => x.d.kalemler).filter((x) => Math.abs(x.v) >= 0.5).map((x) => [x.k, x])).values()];
  return (
    <View style={{ marginTop: 4 }}>
      {ortak && !buyuk && (
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: ortakli }} accessibilityLabel={P("suc.yol.ortakli", [kisiAdi(ortak, lang), yz(ortakPayi(ortak, state.player))])} onPress={() => { hap("tap"); setOrtakli((x) => !x); }} style={{ flexDirection: row, alignItems: "center", gap: 10 }}>
          <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: C.goldDim, backgroundColor: ortakli ? C.goldDim : "transparent", alignItems: "center", justifyContent: "center" }}>{ortakli && <GameIcon name="check" size={13} color={C.inkOnGold} />}</View>
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: ta }}>{P("suc.yol.ortakli", [kisiAdi(ortak, lang), yz(ortakPayi(ortak, state.player))])}</Text>
        </Pressable>
      )}
      {usuller.length > 0 && (
        <View style={{ marginTop: 6 }}>
          <View accessibilityRole="radiogroup" accessibilityLabel={t("suc.tarz.bas")} style={{ flexDirection: row, flexWrap: "wrap", gap: 6 }}>
            {[{ id: undefined as TarzId | undefined, blok: null as string | null }, ...usuller].map((u) => { const on = usul === u.id; const ad = t("suc.tarz." + (u.id || "olagan")); return (
              <Pressable key={ad} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={ad} onPress={() => { hap("tap"); setUsul(u.id); }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: on ? C.goldDim : C.border, backgroundColor: on ? "rgba(201,168,76,0.12)" : "transparent" }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: on ? C.gold : u.blok ? C.parchmentMuted : C.parchmentDim }}>{ad}</Text>
              </Pressable>); })}
          </View>
          {usul && <Metin size={14} mt={4} tone={genelBlok ? C.roseDim : C.parchmentMuted}>{genelBlok ? (genelBlok === "tarzAra" ? P("suc.kapali.tarzAra", [tarzKalan(state, usul)]) : t("suc.kapali." + genelBlok)) : P(`suc.tarz.${usul}.d`, [tuzak ? kisiAdi(tuzak, lang) : ""])}</Metin>}
        </View>
      )}
      {planlar.map(({ yol, d }) => { const [a, b] = aralik(d.loot); return <KararSatiri key={yol} ad={t("crime.plan." + yol)} sag={yz(d.success)} alt={P("suc.yol.satir", [a, b, d.heatGain])} neden={yolNeden(yol)} onPress={() => { bitti?.(); isle(yol); }} />; })}
      <MetinDugme onPress={() => setDokum((x) => !x)}>{t(dokum ? "suc.son.gizle" : "suc.son.dokum")}</MetinDugme>
      {dokum && (
        <View>
          <View style={{ flexDirection: row, gap: 4, paddingBottom: 4 }}><View style={{ flex: 1 }} />{CRIME_APPROACHES.map((y) => <View key={y} accessible accessibilityLabel={t("crime.plan." + y)} style={{ width: 42, alignItems: "center" }}><GameIcon name={YOL_IKON[y]} size={16} color={C.goldDim} /></View>)}</View>
          {adlar.map((x) => { const v = planlar.map((p) => Math.round(p.d.kalemler.filter((q) => q.k === x.k).reduce((a, q) => a + q.v, 0))); return (
            <View key={x.k} accessible accessibilityLabel={`${R(x.k, x.p)}: ${v.map((n, i) => `${t("crime.plan." + CRIME_APPROACHES[i])} ${isaretli(n)}`).join(", ")}`} style={{ flexDirection: row, gap: 4, paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: "rgba(74,56,32,0.45)" }}>
              <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: ta }}>{R(x.k, x.p)}</Text>
              {v.map((n, i) => <Text key={i} style={{ width: 42, textAlign: "center", fontFamily: F.display, fontSize: 13, color: x.k === "suc.kal.is" ? C.parchmentDim : n > 0 ? C.sage : n < 0 ? C.blood : C.goldDim }}>{x.k === "suc.kal.is" ? n : isaretli(n)}</Text>)}
            </View>); })}
        </View>
      )}
    </View>
  );
}
export const YOL_IKON: Record<string, string> = { sessiz: "hood", hile: "speaker", zor: "crossed-swords" };

// ── ANA KART: ayın fırsatı ──
export function FirsatKarti() {
  const { state, apply, t, P, R, yz } = useSuc(); const [sec, setSec] = useState(false); const f = sucFirsati(state); if (!f) return null;
  const c = state.player.crime_case; const yanlis = crimeInvestigationMisdirectOdds(state);
  if (f.tur === "iz" || f.tur === "dosya") return (
    <Kart ton={C.goldDim}>
      <Metin bold tone={C.gold} size={16}>{t("suc.ay." + f.tur)}</Metin>
      <Metin mt={6} tone={C.parchment}>{f.tur === "iz" ? P("suc.ay.iz.d", [crimeHeat(state.player)]) : P("suc.ay.dosya.d", [Math.round(c?.evidence || 0), Math.max(1, c?.left || 1)])}</Metin>
      {f.tur === "dosya" && yanlis >= 0.4 ? <AnaDugme onPress={() => apply(misdirectInvestigation)}>{P("suc.btn.sahteIz", [yz(yanlis)])}</AnaDugme> : <AnaDugme onPress={() => apply(layLow)}>{t("suc.btn.iz")}</AnaDugme>}
      {f.tur === "dosya" && yanlis >= 0.4 && <MetinDugme onPress={() => apply(layLow)}>{t("suc.btn.iz")}</MetinDugme>}
    </Kart>
  );
  const buyuk = f.tur === "buyuk"; const d = crimePlanDetay(state, f.is, f.yol, true, buyuk); const ct = CRIME_TYPES[f.is], inf = inflationFactor(state), h = crimeVerdict(state, f.is, false, buyuk);
  const or = ortakKatilir(state, f.is), kalan = 1 - (or ? ortakPayi(or, state.player) : 0); // hazırlık ekranıyla aynı hesap: ortağın payı düşülmüş
  if (f.tur === "sakin") return (
    <Kart ton={C.goldDim}>
      <Metin bold tone={C.gold} size={16}>{t("suc.ay.sakin")}</Metin>
      <Metin mt={6} tone={C.parchment}>{t("suc.ay.sakin.d" + ["", "1", "2"][state.turn % 3])}</Metin>
      <AnaDugme onPress={() => apply((s) => scoutCrime(s, f.is))}>{P("suc.btn.kesif", [t("suc.is." + f.is)])}</AnaDugme>
    </Kart>
  );
  return (
    <Kart ton={C.goldDim}>
      <Metin size={13} tone={C.goldDim} bold>{t(buyuk ? "suc.ay.buyuk" : "suc.ay.is")}</Metin>
      <Metin bold tone={C.gold} size={19} mt={2}>{t("suc.is." + f.is)}</Metin>
      {f.kosul && <Metin mt={6} tone={C.parchment}>{R(f.kosul.k, f.kosul.p)}</Metin>}
      <Metin mt={6}>{P("suc.ay.ozet", [Math.round(ct.lootMin * inf * d.loot * kalan), Math.round(ct.lootMax * inf * d.loot * kalan), yz(d.success)])}</Metin>
      <Metin>{h.ay > 0 ? P(h.oran >= 1 ? "suc.ay.riskKesin" : "suc.ay.riskAy", [h.ceza, h.ay, yz(h.oran)]) : P("suc.ay.risk", [h.ceza])}</Metin>
      <GelecekSatiri />
      {sec ? <YaklasimSecimi kind={f.is} buyuk={buyuk} /> : <AnaDugme onPress={() => setSec(true)}>{t("suc.btn.hazirlan")}</AnaDugme>}
    </Kart>
  );
}

// Göz Kulak: gelecek ayın nöbeti tek satır.
function GelecekSatiri() {
  const { state, t, P, lang } = useSuc(); const g = gelecekKosul(state); if (!g || !g.nobet) return null;
  return <Metin tone={C.goldDim}>{P("suc.ag.gelecek", [[`${kisiAdi(g.nobet, lang)} (${kucukHarf(t("suc.kos.ad.nobet." + g.grup), lang)})`, g.mevsim ? t("suc.ag.mevsim." + g.mevsim) : ""].filter(Boolean).join(" · ")])}</Metin>;
}
// Sabırlı El: birikmiş ayı verip nöbeti seç.
function SabirSatiri() {
  const { state, apply, t, P, lang } = useSuc(); const [acik, setAcik] = useState(false); const ad = nobetAdaylari(state, lang); if (!ad.length) return null; const su = crimeWatch(state);
  return (
    <View>
      <KararSatiri ad={P("suc.ag.sabir", [state.player.suc_agac!.sb || 0])} alt={t("suc.ag.sabir.d")} onPress={() => setAcik((x) => !x)} />
      {acik && ad.filter((x) => x.id !== su?.id).map((x) => <KararSatiri key={x.id} ad={x.ad} alt={t("suc.kos.ad.nobet." + x.grup)} onPress={() => { setAcik(false); apply((s) => nobetBekle(s, x.id)); }} />)}
    </View>
  );
}

// ── ANA KART: son işin sonucu ──
const ANLATI = /^(evj\.crimeWin|crimesc\.(hide|run|bribe)|suc\.kes\.(hazir|yar|cekil)|suc\.agac\.(plan|perde)|suc\.durusma|trial\.(def|wit|settle|bow|sahit)|jail\.sentenced)/;
export function SonucIcerik() {
  const { state, t, P, R, yz } = useSuc(); const [dokum, setDokum] = useState(false); const r = state.player.suc_son; if (!r) return null;
  const iyi = r.son === "basari" || r.son === "atlatti" || r.son === "beraat"; const ev = [...state.history].reverse().find((e) => e.k && ANLATI.test(e.k));
  const anlati = r.son === "basari" ? (ev?.k === "evj.crimeWin" && ev.p ? (R("suc.son.anlati", [ev.p[3] ?? "", ev.p[4] ?? ""]) || "").trim() : "") : ev && ev.k !== "evj.crimeWin" ? R(ev.k!, ev.p) : "";
  const sira = sucSiradaki(state); const bilen = r.bilen || [];
  return (
    <View>
      <Metin bold tone={iyi ? C.sage : C.ember} size={19}>{P("suc.son." + r.son)}{r.kaz ? "  " + P("suc.son.kaz", [r.kaz]) : ""}</Metin>
      <Metin size={14}>{r.dos ? t("suc.is." + r.is) : P("suc.son.satir", [t("suc.is." + r.is), t("crime.plan." + r.yol), yz(r.oran / 100)])}</Metin>
      {!!anlati && <Metin mt={8} tone={C.parchment}>{anlati}</Metin>}
      {!r.dos && <Metin mt={8} tone={C.gold}>{P("suc.son.belirleyen", [R(r.et.k, r.et.p) + (r.et.v ? ` (${isaretli(r.et.v)})` : "")])}</Metin>}
      {(bilen.length ? bilen : r.son === "basari" ? [{ k: "suc.bil.kimse", p: undefined }] : []).slice(-2).map((b, i) => <Metin key={i}>{R(b.k, b.p)}</Metin>)}
      <Metin>{R(sira.k, sira.p)}</Metin>
      {!r.dos && <MetinDugme onPress={() => setDokum((x) => !x)}>{t(dokum ? "suc.son.gizle" : "suc.son.dokum")}</MetinDugme>}
      {dokum && !r.dos && <Dokum kal={r.kal} />}
    </View>
  );
}

// ── ANA KART: ortağın bekleyen sözü ──
export function OrtakSozu() {
  const { state, apply, t, P, R, kapali, lang } = useSuc(); const x = state.player.suc_kart; const k = x ? nufusOf(state).k[x.id] : undefined; if (!x || !k) return null; const ad = kisiAdi(k, lang);
  const minnet = x.tur === "minnet";
  return (
    <Kart ton={C.goldDim}>
      <Metin bold tone={C.gold} size={16}>{ad}</Metin>
      <Metin mt={6} tone={C.parchment}>{R("suc.kapi." + x.tur, [ad, x.tutar])}</Metin>
      <KararSatiri ad={P(minnet ? "suc.or.al" : "suc.or.ver", [x.tutar])} neden={!minnet && state.player.money < x.tutar ? kapali(state, "akce") : undefined} onPress={() => apply((s) => sucKartYanit(s, true))} />
      <KararSatiri ad={t(minnet ? "suc.or.helal" : "suc.or.reddet")} onPress={() => apply((s) => sucKartYanit(s, false))} />
    </Kart>
  );
}

// ── ANA KART: zindan ayı ──
export function ZindanKarti() {
  const { state, apply, t, P, yz, kapali, lang } = useSuc(); const pop = nufusOf(state).k; const os = zindanSecenekleri(state); if (!os.length) return null;
  return (
    <Kart ton={C.goldDim}>
      <Metin bold tone={C.gold} size={16}>{t("jail.title")}</Metin>
      <Metin mt={4} tone={C.parchment}>{P("jail.left", [state.player.jail!.left])}</Metin>
      {os.map((o) => { const k = o.kisi ? pop[o.kisi] : undefined; if (o.id === "bag" && !k) return null; return (
        <KararSatiri key={o.id} ad={o.id === "bag" ? P("zin.bag", [kisiAdi(k!, lang)]) : t("zin." + o.id)} alt={P(`zin.${o.id}.d`, [o.kazanc ?? yz(o.oran)])} neden={o.kapali ? kapali(state, o.kapali) : undefined} onPress={() => apply((s) => zindanKarar(s, o.id))} />); })}
    </Kart>
  );
}

// ── BÜTÜN İŞLER ──
export function IsListesi() {
  const { state, apply, t, P, yz, lang, row } = useSuc(); const [acik, setAcik] = useState<CrimeKind | "buyuk" | null>(null); const p = state.player; const genel = crimeBlock(state, "yankesicilik");
  const ac = (k: CrimeKind | "buyuk") => { hap("selection"); setAcik((x) => (x === k ? null : k)); };
  return (
    <View>
      <SabirSatiri />
      {CRIME_KINDS.map((k) => {
        const kilit = !crimeUnlocked(p, k); const dis = kilit || !!genel; const intel = crimeIntelFor(state, k); const hedef = crimeIntelTargetName(state, k, lang);
        const en = dis ? 0 : Math.max(...CRIME_APPROACHES.filter((y) => !crimeBlock(state, k, y)).map((y) => crimePlanDetay(state, k, y).success));
        return (
          <View key={k}>
            <KararSatiri ad={t("suc.is." + k)} sag={dis ? undefined : yz(en)} alt={t(`crime.${k}.d`)} neden={kilit ? P("suc.lockReq", [crimeReq(p, k), underworldStanding(p)]) : genel ? P("suc.kapali." + genel, [sucKapaliSayi(state, genel)]) : undefined} onPress={() => ac(k)} />
            {acik === k && !dis && (
              <View style={{ paddingHorizontal: 4, paddingTop: 6 }}>
                {intel ? <Metin size={14} tone={C.sage}>{P(`crime.scout.ready.${intel.quality}`, [intel.expires - state.turn + 1])}{hedef ? " · " + hedef : ""}</Metin>
                  : <KararSatiri ad={t("crime.scout")} alt={t(p.crime_intel ? "crime.scout.replace" : "crime.scout.d")} onPress={() => { setAcik(null); apply((s) => scoutCrime(s, k)); }} />}
                <YaklasimSecimi kind={k} bitti={() => setAcik(null)} />
              </View>
            )}
          </View>
        );
      })}
      {buyukIsGorunur(p) && (() => { const ss = buyukIsSartlari(state); const tam = ss.every((x) => x.ok) && !genel; return (
        <View>
          <KararSatiri ad={t("suc.buyuk")} alt={t("suc.buyuk.d")} ton={C.gold} onPress={() => ac("buyuk")} />
          {acik === "buyuk" && <View style={{ paddingHorizontal: 4, paddingTop: 8 }}>
            {ss.map((x) => <View key={x.k} style={{ flexDirection: row, alignItems: "center", gap: 8 }}><GameIcon name={x.ok ? "check" : "hourglass"} size={14} color={x.ok ? C.sage : C.goldDim} /><View style={{ flex: 1 }}><Metin size={14} tone={x.ok ? C.sage : C.parchmentMuted}>{P(x.k, x.p as number[] | undefined)}</Metin></View></View>)}
            {tam && <YaklasimSecimi kind="konak_soygunu" buyuk bitti={() => setAcik(null)} />}
          </View>}
        </View>); })()}
    </View>
  );
}

// ── ORTAK ──
export function OrtakBolumu() {
  const { state, apply, t, P, yz, kapali, lang } = useSuc(); const [sec, setSec] = useState<string | null>(null); const [bitir, setBitir] = useState(false); const o = ortakBilgisi(state, lang); const yolAd = (y: string) => kucukHarf(t("crime.plan." + y), lang);
  if (o) return (
    <View>
      <Metin bold tone={C.gold} size={16}>{o.ad}</Metin>
      <Metin mt={2} tone={C.parchment}>{P("suc.or.durum", [yolAd(o.yol), yz(o.pay / 100), o.is])}</Metin>
      <Metin>{P("suc.or.sadakat", [o.sad, yz(o.ele)])}</Metin>
      <Metin>{o.durum === "zindan" ? P("suc.or.zindan", [o.ay]) : o.durum === "uzak" ? t("suc.or.uzak") : t("suc.or.hafif")}</Metin>
      {sucDugum(state.player, "agiz_birligi") && <View style={{ marginTop: 10 }}>
        <Metin bold size={14} tone={C.goldDim}>{t("suc.ag.soz")}</Metin>
        {(["pay", "sus", "kac"] as OrtakSoz[]).map((x) => { const on = state.player.suc_ortak?.soz === x, b = ortakSozBlok(state); return <KararSatiri key={x} ad={t("suc.ag.soz." + x)} sag={on ? t("suc.ag.k.acik") : undefined} ton={on ? C.gold : C.parchment} alt={t(`suc.ag.soz.${x}.d`)} neden={b && !on ? kapali(state, b) : undefined} onPress={() => apply((s) => ortakAnlas(s, x))} />; })}
      </View>}
      {bitir ? <KararSatiri ad={t("suc.or.ayril")} ton={C.ember} neden={state.pendingScene ? kapali(state, "sahne") : undefined} onPress={() => { setBitir(false); apply(ortakAyril); }} /> : <MetinDugme onPress={() => setBitir(true)}>{t("suc.or.ayril")}</MetinDugme>}
    </View>
  );
  const blok = ortakBlok(state); if (blok) return <Metin>{kapali(state, blok)}</Metin>;
  const ad = ortakAdaylari(state, lang); if (!ad.length) return <Metin>{t("suc.or.adayYok")}</Metin>;
  return (
    <View>
      <Metin>{t("suc.or.ara")}</Metin>
      {ad.map((a) => (
        <View key={a.id}>
          <KararSatiri ad={a.ad} sag={yz(a.yuzde / 100)} alt={`${professionNameL(a.meslek, lang, a.g === "kadın")} · ${P("suc.or.aday2", [yolAd(a.yol), yz(a.pay / 100)])}`} onPress={() => setSec((x) => (x === a.id ? null : a.id))} />
          {sec === a.id && <View style={{ paddingHorizontal: 4, paddingTop: 4 }}>
            <Dokum kal={a.kalemler.map((x) => ({ k: x.k, v: x.v }))} />
            <Metin mt={6} size={14}>{t("suc.or.uyari")}</Metin>
            <KararSatiri ad={P("suc.or.teklif", [yz(a.yuzde / 100)])} ton={C.gold} onPress={() => { setSec(null); apply((s) => ortakTeklif(s, a.id)); }} />
          </View>}
        </View>
      ))}
    </View>
  );
}

// ── İZ, DOSYA, SİCİL ve çıkış ──
export function SicilBolumu() {
  const { state, apply, t, P, yz, kapali, lang, row, ta } = useSuc(); const [etki, setEtki] = useState(false); const [onay, setOnay] = useState(false); const p = state.player; const heat = crimeHeat(p); const inv = crimeInvestigationInfo(state, lang); const leke = sabikaLeke(p, state.turn);
  const blok = p.dead ? "olu" : inJail(p) ? "zindan" : state.pendingScene ? "sahne" : p.last_crime_turn === state.turn ? "ay" : null; const eb = elEtekBlok(state); const db = eskiDefterBlok(state), koz = kozKisi(state), kb = kozBlok(state); const pop = nufusOf(state).k;
  return (
    <View>
      <Metin tone={C.parchment}>{t(heat >= 75 ? "crime.heat.severe" : heat >= 45 ? "crime.heat.high" : heat >= 20 ? "crime.heat.medium" : "crime.heat.low")}</Metin>
      {(heat > 0 || inv) && <KararSatiri ad={t("suc.btn.iz")} alt={t("crime.layLow.d")} neden={blok ? kapali(state, blok) : undefined} onPress={() => apply(layLow)} />}
      {inv && <View style={{ marginTop: 14 }}>
        <Metin bold tone={C.ember} size={14}>{t("crime.investigation.title")} · {inv.evidence}/100</Metin>
        <Metin mt={2} tone={C.parchment}>{P("crime.investigation.investigator", [inv.investigatorName])}</Metin>
        <Metin>{P("crime.investigation.case", [t("suc.is." + inv.kind), inv.witnessCount])}</Metin>
        <KararSatiri ad={P("crime.investigation.misdirect", [yz(crimeInvestigationMisdirectOdds(state))])} alt={t("crime.investigation.misdirect.d")} neden={blok ? kapali(state, blok) : undefined} onPress={() => apply(misdirectInvestigation)} />
        {db !== "yok" && <KararSatiri ad={t("suc.ag.defter")} alt={P("suc.ag.defter.d", [t("suc.is." + (inv.kind === "konak_soygunu" ? "soygun" : "dukkan_soyma")), ESKI_DEFTER_DELIL])} neden={db ? kapali(state, db) : undefined} onPress={() => apply(eskiDefter)} />}
      </View>}
      {koz && <KararSatiri ad={P("suc.ag.koz", [kisiAdi(koz, lang)])} alt={t("suc.ag.koz.d")} neden={kb ? kapali(state, kb) : undefined} onPress={() => apply(kozKullan)} />}
      <View style={{ marginTop: 14 }}>
        <Metin tone={leke ? C.ember : C.parchmentMuted}>{leke ? P("suc.si.kademe", [leke, sicilSonmeAyi(state)]) : t("suc.si.temiz")}</Metin>
        {leke > 0 && <>
          <MetinDugme onPress={() => setEtki((x) => !x)}>{t("suc.si.etki")}</MetinDugme>
          {etki && sicilEtkileri(state).map((e) => <View key={e.k} style={{ flexDirection: row, gap: 8, paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: "rgba(74,56,32,0.45)" }}><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: ta }}>{t(e.k)}</Text><Text style={{ fontFamily: F.display, fontSize: 13, color: e.iyi ? C.sage : C.blood }}>{e.v}</Text></View>)}
          {kefaretSecenekleri(state).map((o) => { const ad = o.kisi && pop[o.kisi] ? kisiAdi(pop[o.kisi], lang) : ""; return <KararSatiri key={o.id} ad={o.id === "hayir" ? P("suc.si.hayir", [o.bedel]) : ad ? P("suc.si." + o.id, o.id === "helal" ? [ad, o.bedel] : [ad]) : t(`suc.si.${o.id}Yok`)} neden={o.kapali ? kapali(state, o.kapali) : undefined} onPress={() => apply((s) => kefaretOde(s, o.id))} />; })}
        </>}
      </View>
      {elEtekGorunur(state) && <View style={{ marginTop: 14 }}>
        <KararSatiri ad={P("suc.si.eletek", [elEtekBedeli(state)])} alt={t("suc.si.eletek.d")} neden={eb ? kapali(state, eb) : undefined} onPress={() => setOnay((x) => !x)} />
        {onay && !eb && !!p.suc_agac?.d.length && <Metin mt={6} size={14} tone={C.ember}>{t("suc.ag.eletek")}</Metin>}
        {onay && !eb && <KararSatiri ad={t("suc.si.eletek.onay")} ton={C.ember} onPress={() => { setOnay(false); apply(elEtekCek); }} />}
      </View>}
    </View>
  );
}

// ── KARAR SAHNELERİ ──
function Sahne({ baslik, resim, children }: { baslik: string; resim?: SahneTema; children: ReactNode }) {
  const insets = useSafeAreaInsets(); const en = Math.min(440, useWindowDimensions().width - 32) - 3;
  return (
    <View accessibilityViewIsModal style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.78)", justifyContent: "center", paddingHorizontal: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }}>
      <Animated.View entering={FadeInDown.duration(220)} style={{ width: "100%", maxWidth: 440, maxHeight: "100%", alignSelf: "center", backgroundColor: C.card, borderWidth: 1.5, borderColor: C.goldDim, borderRadius: 8, overflow: "hidden" }}>
        {resim ? <View style={{ height: 118 }}><YasayanSahne source={SAHNE_GORSEL[resim]} width={en} height={118} /><LinearGradient colors={["rgba(16,11,6,0)", C.card]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 52 }} /></View> : null}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 18, lineHeight: 25, color: C.gold, textAlign: "center", marginBottom: 8 }}>{baslik}</Text>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
const KES_AD: Record<string, string> = { saklan: "crimesc.hide", rusvet: "crimesc.bribe", kac: "crimesc.run", hazir: "crimesc.hazir", yar: "crimesc.yar", cekil: "crimesc.cekil" };
export function KesintiSahnesi() {
  const { state, apply, t, P, R, yz, kapali } = useSuc(); if (state.pendingScene?.kind !== "crime") return null; const r = state.player.suc_son;
  return (
    <Sahne baslik={t("crimesc.title")}>
      <Metin tone={C.parchment}>{t("crimesc.text")}</Metin>
      {r && <Metin mt={6} tone={C.ember}>{P("suc.kes.neden", [R(r.et.k, r.et.p) + (r.et.v ? ` (${isaretli(r.et.v)})` : "")])}</Metin>}
      {crimeSceneOptions(state).map((o) => (
        <KararSatiri key={o.id} ad={t(KES_AD[o.id])} alt={[o.id === "rusvet" ? P("suc.kes.rusvet", [o.bedel || 0, yz(o.iz), yz(o.sizma || 0)]) : o.id === "cekil" ? P("suc.kes.cekil", [yz(o.iz)]) : P("suc.kes.oran", [yz(o.oran), yz(o.iz)]), o.ganimet ? P("suc.kes.kaz", [o.ganimet]) : "", o.yara ? P("suc.kes.yara", o.yara) : ""].filter(Boolean).join(". ")}
          neden={o.kapali ? kapali(state, o.kapali) : undefined} onPress={() => apply((s) => resolveCrimeScene(s, o.id))} />
      ))}
    </Sahne>
  );
}
export function DurusmaSahnesi() {
  const { state, apply, t, P, yz, kapali, lang } = useSuc(); if (state.pendingScene?.kind !== "trial") return null;
  const e = trialEvidence(state, lang), w = trialWitnessInfo(state, lang), u = trialSettlementCost(state), h = trialVerdict(state), y = trialVerdict(state, true), o = trialOrtak(state), sh = trialSahit(state); const k = o ? nufusOf(state).k[o.id] : undefined;
  return (
    <Sahne baslik={t("trial.title")} resim="kadi_divan">
      <Metin tone={C.parchment}>{P("trial.case", [t(`trial.level.${e.level}`), e.witnessCount])}</Metin>
      {e.victimName && <Metin>{P("trial.case.victim", [e.victimName])}</Metin>}
      {!!e.witnessNames.length && <Metin>{P("trial.case.people", [e.witnessNames.join(lang === "ar" ? "، " : ", ")])}</Metin>}
      <KararSatiri ad={P("trial.defBtn.odds", [yz(trialDefenseOdds(state))])} alt={P(h.ay <= 0 ? "suc.dur.kayipPara" : h.oran >= 1 ? "suc.dur.kayipKesin" : "suc.dur.kayip", [h.ceza, yz(h.oran), h.ay])} onPress={() => apply((s) => resolveTrial(s, "savun"))} />
      <KararSatiri ad={w ? P("trial.witBtn.named", [w.name, yz(w.chance)]) : t("trial.witBtn")} alt={t("suc.dur.tanik")} neden={w ? undefined : t("trial.witBtn.none")} onPress={() => apply((s) => resolveTrial(s, "tanik"))} />
      {o && k && <KararSatiri ad={P("suc.dur.ortak." + o.tavir, [kisiAdi(k, lang), yz(o.oran)])} alt={P(`suc.dur.ortak.${o.tavir}.d`)} onPress={() => apply((s) => resolveTrial(s, "ortak"))} />}
      {sh && <KararSatiri ad={P("suc.dur.sahit", [sh.bedel, yz(sh.oran)])} alt={t("suc.dur.sahit.d")} neden={state.player.money < sh.bedel ? kapali(state, "akce") : undefined} onPress={() => apply((s) => resolveTrial(s, "sahit"))} />}
      {u != null && <KararSatiri ad={P("trial.settleBtn", [u])} alt={t("suc.dur.uzlas")} neden={state.player.money < u ? kapali(state, "akce") : undefined} onPress={() => apply((s) => resolveTrial(s, "uzlas"))} />}
      <KararSatiri ad={t("trial.bowBtn")} alt={P(y.ay <= 0 ? "suc.dur.boyunPara" : y.oran >= 1 ? "suc.dur.boyunKesin" : "suc.dur.boyun", [y.ceza, yz(y.oran), y.ay])} onPress={() => apply((s) => resolveTrial(s, "boyun"))} />
    </Sahne>
  );
}
