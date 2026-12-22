// Ortak derde ve şenliğe katkı: ambardaki maldan mal ve adet seçilir, derdin kaç puan alacağı önceden görünür.
// Kabul edilen mallar, adet tavanı ve çarpanlar sunucudan; kesin puanı sunucu yazar (hak ekleri yalnız artırır).
import { useState } from "react";
import { View, Text } from "react-native";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { CizgiDugme, hiza, yon } from "./ui";
import { ayFarki, malAdi, Secenekler } from "./toplum-ui";
import { AdetSecici } from "./tezgah-ui";
import { MALLAR, MAL_IKON } from "./meslek-veri";
import type { Envanter, MalId, YerlesimDurumu } from "./protokol";
import type { OrtakDertIstegi, SenlikIstegi, ToplulukDert, ToplulukDurumu, ToplulukSenlik } from "./toplum-veri";

const MAL_TURLERI = ["erzak", "malzeme", "alet"] as const;
type MalTuru = (typeof MAL_TURLERI)[number];
const ADET_EN_COK = 10;
/** Sunucuyla aynı yuvarlama (ortak-dert.ts): puan = max(1, taban × çarpan). */
const puanla = (ham: number, carpan: number) => Math.max(1, Math.round(ham * carpan));
const eldeki = (env: Envanter | null, mallar: readonly string[]) => mallar.filter((m) => (env?.[m] ?? 0) > 0) as MalId[];

function useStil() {
  const { rtl } = useI18n();
  return {
    satir: { fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) } as const,
    baslik: { fontFamily: F.display, fontSize: 13.5, color: C.goldBright, textAlign: hiza(rtl) } as const,
  };
}

/** Ambardan mal ve adet; `onizleme` seçime göre bir cümle. Uygun mal yoksa hangi malların kabul edildiği yazar. */
function MalVer({ mallar, envanter, enCok, kapali, onizleme, onVer }: { mallar: readonly string[]; envanter: Envanter | null; enCok: number; kapali: boolean; onizleme?: (mal: MalId, adet: number) => string; onVer: (mal: MalId, adet: number) => void }) {
  const { t, rtl } = useI18n();
  const st = useStil();
  const [sec, setSec] = useState<MalId | null>(null);
  const [adet, setAdet] = useState(1);
  const var_ = eldeki(envanter, mallar);
  if (!var_.length) return <Text style={st.satir}>{applyParams(t("onl.kt.malYok"), [mallar.map((m) => malAdi(t, m)).join(", ")])}</Text>;
  const mal = sec && var_.includes(sec) ? sec : var_[0]!;
  const cok = Math.min(enCok, envanter?.[mal] ?? 1);
  const n = Math.min(adet, cok);
  return <View style={{ gap: 8 }}>
    <Secenekler secenekler={var_} secili={mal} onSec={(m) => { setSec(m); setAdet(1); }} etiket={(m) => applyParams(t("onl.kt.malAdet"), [malAdi(t, m), envanter?.[m] ?? 0])} ikon={(m) => MAL_IKON[m]} />
    <AdetSecici etiket={t("onl.kt.adet")} deger={n} cok={cok} onDegis={setAdet} rtl={rtl} t={t} />
    {onizleme ? <Text accessibilityLiveRegion="polite" style={{ ...st.satir, color: C.sage }}>{onizleme(mal, n)}</Text> : null}
    <CizgiDugme etiket={applyParams(t("onl.kt.ver"), [malAdi(t, mal), n])} icon="hand-heart" rtl={rtl} kapali={kapali} onPress={() => onVer(mal, n)} />
  </View>;
}

/** Açık dertte katkı: emek düğmeleri (puanıyla) ve ambardan mal. Hak ya da takat bittiyse nedeni yazar. */
export function DertKatkisi({ d, o, y, envanter, mesgul, onKatki }: { d: ToplulukDert; o: ToplulukDurumu["ortakDert"]; y: YerlesimDurumu | null; envanter: Envanter | null; mesgul: boolean; onKatki: (g: Omit<OrtakDertIstegi, "dert" | "istekNo">) => void }) {
  const { t, rtl } = useI18n();
  const st = useStil();
  const turler = MAL_TURLERI.filter((x) => o.uygunKatkilarim.includes(x));
  // Elinde malı olan ilk tür açık gelir.
  const [tur, setTur] = useState<MalTuru | null>(null);
  const k = o.kurallar;
  const carpan = (x: string) => d.carpanlar?.[x] ?? 1;
  const secili = tur ?? turler.find((x) => eldeki(envanter, k.mallar?.[x] ?? []).length) ?? turler[0] ?? null;
  const neden = (d.benim?.kalan ?? 0) <= 0 ? t("onl.kt.hakYok") : y && y.ben.takat.kalan < (k.takat ?? 1) ? t("onl.kt.takatYok") : null;
  if (neden) return <Text style={{ ...st.satir, color: C.parchmentMuted }}>{neden}</Text>;
  const ana = y?.ben.meslek?.a;
  const kademe = ana ? y?.ben.meslek?.s[ana]?.kd ?? 0 : 0;
  const emekPuani = (x: string) => (k.emek && d.carpanlar ? puanla(x === "elEmegi" ? k.emek.elEmegi : k.emek.taban + k.emek.kademe * kademe, carpan(x)) : null);
  const emekler = o.uygunKatkilarim.filter((x) => !(MAL_TURLERI as readonly string[]).includes(x));
  const kalan = Math.max(0, d.esik - d.puan);
  return <View style={{ gap: 10 }}>
    <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 6 }}>
      {emekler.map((x) => {
        const p = emekPuani(x);
        return <CizgiDugme key={x} etiket={`${t("onl.topluluk.katki." + x)}${p === null ? "" : ` · +${p}`}`} icon="hand-heart" rtl={rtl} kucuk kapali={mesgul} onPress={() => onKatki({ katki: x })} />;
      })}
    </View>
    {secili ? <View style={{ gap: 8, paddingTop: 8, borderTopWidth: 1, borderColor: C.border }}>
      <Text accessibilityRole="header" style={st.baslik}>{t("onl.kt.malBaslik")}</Text>
      <Secenekler secenekler={turler} secili={secili} onSec={setTur} etiket={(x) => t("onl.topluluk.katki." + x)} />
      <MalVer key={secili} mallar={k.mallar?.[secili] ?? []} envanter={envanter} enCok={k.adetEnCok ?? ADET_EN_COK} kapali={mesgul}
        onizleme={(m, n) => applyParams(t("onl.kt.puan"), [puanla(MALLAR[m].taban * n, carpan(secili)), kalan])}
        onVer={(mal, adet) => onKatki({ katki: secili, mal, adet })} />
    </View> : null}
  </View>;
}

/** Şenlikte katkı: sofraya yemek, meydana süs ya da hayır akçesi. İlanda ne zaman açılacağı yazar. */
export function SenlikKatkisi({ s, d, y, envanter, mesgul, onKatki }: { s: ToplulukSenlik; d: ToplulukDurumu; y: YerlesimDurumu | null; envanter: Envanter | null; mesgul: boolean; onKatki: (g: Omit<SenlikIstegi, "istekNo">) => void }) {
  const { t, rtl } = useI18n();
  const st = useStil();
  const [tur, setTur] = useState<SenlikIstegi["katki"]>("yemek");
  const [tutar, setTutar] = useState(5);
  const k = d.senlik.kurallar;
  const muted = { ...st.satir, color: C.parchmentMuted };
  if (s.durum !== "acik") return <Text style={muted}>{applyParams(t("onl.kt.senlikIlan"), [ayFarki(t, s.acilis, y?.saat.oyunAyi ?? s.acilis)])}</Text>;
  if (s.benim.kalan <= 0) return <Text style={muted}>{t("onl.kt.senlikHakYok")}</Text>;
  if (y && y.ben.takat.kalan < (k.takat ?? 1)) return <Text style={muted}>{t("onl.kt.takatYok")}</Text>;
  const enAz = k.hayir?.enAz ?? 1;
  const enCok = Math.min(k.hayir?.enCok ?? 50, y?.ben.para ?? 50);
  const n = Math.max(enAz, Math.min(tutar, enCok));
  return <View style={{ gap: 9 }}>
    <Text style={st.satir}>{s.benim.sayi > 0 ? t("onl.kt.senlikTekrar") : applyParams(t("onl.kt.senlikOdul"), [k.odul?.gonul ?? 4, k.odul?.nam ?? 2])}</Text>
    <Secenekler secenekler={["yemek", "sus", "hayir"] as const} secili={tur} onSec={setTur} etiket={(x) => t("onl.kt.senlik." + x)} />
    {tur === "hayir" ? (enCok >= enAz ? <View style={{ gap: 8 }}>
      <AdetSecici etiket={t("onl.kt.akce")} deger={n} en={enAz} cok={enCok} onDegis={setTutar} rtl={rtl} t={t} />
      <CizgiDugme etiket={`${t("onl.topluluk.senlik.hayir")} · ${n}`} icon="coins" rtl={rtl} kapali={mesgul} onPress={() => onKatki({ katki: "hayir", tutar: n })} />
    </View> : <Text style={muted}>{t("onl.kt.akceYok")}</Text>)
      : <MalVer key={tur} mallar={tur === "yemek" ? d.ortakDert.kurallar.mallar?.erzak ?? [] : k.susMallari ?? []} envanter={envanter} enCok={k.adetEnCok ?? ADET_EN_COK} kapali={mesgul} onVer={(mal, adet) => onKatki({ katki: tur, mal, adet })} />}
  </View>;
}
