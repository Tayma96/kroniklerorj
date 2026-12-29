// Ana sayfanın çekmeceleri: eskiden sayfada alt alta duran kutular burada, yalnız dokununca açılır.
//  Acil    : barınma sorunu, süresi bu ay dolan teklif, biten takat
//  Gelen   : yanıt bekleyen teklif, dostluk, davet, ısmarlama, iş
//  Gündem  : "Şimdi" önerileri, öğrenme dönemi, etkinlik, gerilimler, seni fark edenler, takat, barınma, kasabanın nabzı
// Ayrıca akışın başındaki ince duyuru satırı ile altındaki "bugünün hedefi" satırı.
import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { applyParams, useI18n } from "../i18n";
import type { Lang } from "../locale-data";
import { C, F } from "../theme";
import { MK } from "../mk-sus";
import { GameIcon } from "../icons";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { GameSheet } from "../home-hud";
import { MkPanel, MkPanelHeader } from "../sayfa/ana/paneller";
import { BarinmaKarti } from "./barinma-ui";
import { yerlesimBarinma } from "./barinma-veri";
import { BekleyenlerKarti, type Bekleyen } from "./bekleyen-ui";
import { useOnline } from "./durum";
import { NabizKarti } from "./ekonomi-ui";
import { EtkinlikBandi } from "./etkinlik-ui";
import { yerlesimEtkinlikleri } from "./etkinlik-veri";
import { SISTEM_IKON, isaretli, ozetYaz, ruhAnahtari, sebepAdi } from "./metin";
import { useDuyuru } from "./play-ui";
import { SimdiRehberi } from "./simdi-rehber";
import { useSiyasetHaberleri } from "./siyaset-ui";
import { SusluAd } from "./sus-ui";
import { useToplum } from "./toplum-durum";
import { GelenKutusuKarti } from "./toplum-ui";
import { kisiYolu } from "./toplum-veri";
import { Bant, Carpi, CizgiDugme, Madalyon, ONL, hiza, yon } from "./ui";
import {
  GorusOlcegi, KisiYuzu, OgrenmeSeridi, SatirOku, TakatGostergesi, acilisGunu, gorusRengi, gunDurumu, odulYaz, siradakiHedef, yuzBilgisi,
} from "./yasam-ui";
import type { Isaret, OgrenmeGunu, Olay, YerlesimDurumu } from "./protokol";

type Ceviri = (k: string) => string;
/** `barinma`: "Şimdi" önerisinden açılan barınma kartı (acil sayılmasa da). */
export type Cekmece = "acil" | "gelen" | "gundem" | "barinma";
/** Bir öğrenme günü kaç oyun ayı (sunucu yerlesim/ogrenme.ts GUN_BASINA_AY). */
const GUN_BASINA_AY = 2;
const GERILIM_EN_COK = 5;
const PANEL = { marginHorizontal: 0, marginTop: 14 };

export interface Gerilim { id: string; ad: string; gorus: number; isaret?: Isaret; oyuncu?: boolean; sebep?: string }
/** Açık gerilimler: bana kırgın ya da düşman işaretli kişiler (en çok 5, en kırgın önce); sebep defterdeki hamleden. */
export function gerilimler(y: YerlesimDurumu, defter: Olay[]): Gerilim[] {
  const liste = new Map<string, Gerilim>();
  for (const k of y.ben.tanidiklar) if ((k.gorus ?? 0) < 0 || k.isaret === "dusman") liste.set(k.id, { id: k.id, ad: k.ad, gorus: k.gorus ?? 0, isaret: k.isaret, oyuncu: k.oyuncu });
  for (const k of y.oneriler) if (k.gorus < 0 && !liste.has(k.id)) liste.set(k.id, { id: k.id, ad: k.ad, gorus: k.gorus });
  for (const o of [...y.donusKarti, ...defter]) {
    if (o.ozet.k !== "olay.hamle.laf") continue;
    const id = (o.ozet.p.kisi as { id?: string } | undefined)?.id;
    const g = id ? liste.get(id) : undefined;
    if (g && typeof o.ozet.p.sebep === "string") g.sebep = o.ozet.p.sebep;
  }
  return [...liste.values()].sort((a, b) => a.gorus - b.gorus).slice(0, GERILIM_EN_COK);
}

export interface AcilIs { id: "barinma" | "teklif" | "takat"; icon: string; ad: string; alt: string }
/** Acil işler, önceliğe göre: barınma, süresi bu ay dolan teklif, biten takat. */
export function useAcilIsler(y: YerlesimDurumu | null): AcilIs[] {
  const { t, lang } = useI18n(), toplum = useToplum();
  if (!y) return [];
  const liste: AcilIs[] = [], b = yerlesimBarinma(y);
  if (b?.acik && (b.konaklama?.yakindaBiter || b.durum === "uyari" || b.durum === "evsiz" || b.durum === "canKaybi")) liste.push({ id: "barinma", icon: "house", ad: t("onl.br.baslik"), alt: t("onl.sm.barinma") });
  const dolan = (toplum.gelen?.gelen ?? []).filter((x) => x.sonAy <= y.saat.oyunAyi).length;
  if (dolan) liste.push({ id: "teklif", icon: "scroll", ad: t("onl.akis.acil.teklif"), alt: applyParams(t("onl.akis.acil.teklifAlt"), [dolan], lang) });
  if (y.ben.takat.kalan <= 0 && y.ben.takat.tavan > 0) liste.push({ id: "takat", icon: "flame", ad: t("onl.ana.takat"), alt: t("onl.akis.acil.takatAlt") });
  return liste;
}

/** Bugünün (ya da seçilen günün) hedefi: ne yapılacak, ilerleme, ödül, kısayol. */
function GunHedefi({ g, bugun, rtl, t, lang, bekliyor, onGit }: { g: OgrenmeGunu; bugun: number; rtl: boolean; t: Ceviri; lang: Lang; bekliyor: boolean; onGit: () => void }) {
  const d = gunDurumu(g, bugun);
  const oran = g.gerekli > 0 ? Math.min(1, g.ilerleme / g.gerekli) : 0;
  const durumRenk = d === "tamam" ? C.sage : d === "kacti" ? C.ember : d === "bugun" ? C.goldBright : C.parchmentMuted;
  return <View style={{ gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: d === "bugun" ? "rgba(243,210,122,0.55)" : "rgba(201,162,78,0.25)", backgroundColor: "rgba(0,0,0,0.28)" }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
      <Madalyon icon={SISTEM_IKON[g.sistem] ?? "scroll"} size={44} aktif={d === "bugun"} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Text style={{ fontFamily: F.display, fontSize: 15.5, color: C.parchment }}>{t("onl.ogrenme.sistem." + g.sistem)}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1, color: durumRenk }}>{`${applyParams(t("onl.ya.gunN"), [acilisGunu(g)])} · ${t("onl.ya.durum." + d)}`}</Text>
        </View>
        <Text style={{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 21, color: C.parchmentDim, textAlign: hiza(rtl) }}>{ozetYaz(g.hedef, t, lang)}</Text>
      </View>
    </View>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
      <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: "rgba(201,162,78,0.16)", overflow: "hidden", flexDirection: yon(rtl) }}>
        <View style={{ width: `${Math.max(oran * 100, oran > 0 ? 6 : 0)}%`, backgroundColor: d === "tamam" ? C.sage : C.gold, borderRadius: 4 }} />
      </View>
      <Text style={{ fontFamily: F.display, fontSize: 12.5, color: C.parchment }}>{`${g.ilerleme}/${g.gerekli}`}</Text>
    </View>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <GameIcon name="medal" size={15} color={d === "tamam" ? C.sage : C.gold} />
      <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, color: C.parchmentDim, textAlign: hiza(rtl) }}>
        {applyParams(t(d === "tamam" ? "onl.ya.odulAlindi" : "onl.ya.odul"), [odulYaz(g.odul, t)])}
      </Text>
    </View>
    {d === "bugun" || d === "kacti" ? <CizgiDugme etiket={t("onl.ya.git." + g.sistem)} icon={SISTEM_IKON[g.sistem]} rtl={rtl} kucuk kapali={bekliyor} onPress={onGit} /> : null}
  </View>;
}

/** Akışın altındaki tek satır: bugünün hedefi ve düğmesi. Metne dokununca altı günün tamamı (Gündem) açılır. */
export function HedefSatiri({ y, bekliyor, onAc, onGit }: { y: YerlesimDurumu; bekliyor: boolean; onAc: () => void; onGit: (g: OgrenmeGunu) => void }) {
  const { t, rtl, lang } = useI18n(), og = y.ben.ogrenme;
  if (!og.suruyor) return null;
  const g = siradakiHedef(og.gunler), d = gunDurumu(g, og.gun), acik = d === "bugun" || d === "kacti";
  const metin = acik ? ozetYaz(g.hedef, t, lang) : t("onl.akis.hedefTamam");
  const ust = `${applyParams(t("onl.akis.hedef"), [acik ? acilisGunu(g) : og.gun])}${acik && g.gerekli > 1 ? ` · ${g.ilerleme}/${g.gerekli}` : ""}`;
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, minHeight: 56, paddingVertical: 6, paddingHorizontal: 10, borderTopWidth: 1, borderColor: "rgba(140,107,55,0.4)", backgroundColor: "rgba(201,162,78,0.07)" }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${ust}. ${metin}`} accessibilityHint={t("onl.akis.hedefAc")} onPress={() => { hap("tap"); onAc(); }}
      style={{ flex: 1, minWidth: 0, minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 9 }}>
      <GameIcon name={acik ? SISTEM_IKON[g.sistem] ?? "scroll" : "medal"} size={18} color={acik ? C.goldBright : C.sage} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 12.5, lineHeight: 16, color: MK.gold, textAlign: hiza(rtl) }}>{ust}</Text>
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: MK.ink, textAlign: hiza(rtl) }}>{metin}</Text>
      </View>
    </Pressable>
    {acik ? <Pressable accessibilityRole="button" accessibilityLabel={t("onl.ya.git." + g.sistem)} accessibilityState={{ disabled: bekliyor, busy: bekliyor }} disabled={bekliyor} onPress={() => { hap("tap"); onGit(g); }}
      style={({ pressed }) => ({ minHeight: 44, maxWidth: "46%", paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: ONL.frameHi, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? "rgba(201,162,78,0.3)" : "rgba(201,162,78,0.16)", opacity: bekliyor ? 0.6 : 1 })}>
      <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 12.5, lineHeight: 16, color: C.goldBright, textAlign: "center" }}>{t("onl.ya.git." + g.sistem)}</Text>
    </Pressable> : null}
  </View>;
}

/** Akışın başındaki ince satır: makam haberi, yönetim duyurusu ya da canlı etkinlik (sırayla, tek satır). Dokununca tamamı okunur. */
export function InceSatir({ y, onGundem }: { y: YerlesimDurumu; onGundem: () => void }) {
  const { t, rtl } = useI18n(), router = useRouter(), { duyuru, kapat } = useDuyuru(), haber = useSiyasetHaberleri(y.siyasetHaber).at(-1);
  const etkinlik = yerlesimEtkinlikleri(y).find((e) => !e.katildin);
  const [acik, setAcik] = useState(false);
  const s = haber ? { icon: "banner", metin: haber.metin, git: () => router.push("/online/siyaset"), ipucu: t("onl.sy.haber.git"), kapat: haber.kapat, kapatAd: t("onl.kapat") }
    : duyuru ? { icon: "scroll", metin: duyuru.metin, git: () => setAcik((v) => !v), ipucu: undefined, kapat, kapatAd: t("onl.play.duyuruKapat") }
    : etkinlik ? { icon: etkinlik.ikon, metin: `${t(`onl.etk.${etkinlik.tur}.ad`)} · ${t("onl.etk.katil")}`, git: onGundem, ipucu: undefined, kapat: null, kapatAd: "" } : null;
  if (!s) return null;
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", minHeight: 44, paddingLeft: rtl ? 0 : 14, paddingRight: rtl ? 14 : 0, borderBottomWidth: 1, borderColor: "rgba(140,107,55,0.3)", backgroundColor: "rgba(201,162,78,0.1)" }}>
    <Pressable accessibilityRole="button" accessibilityLabel={(duyuru && !haber ? t("onl.play.duyuru") + ": " : "") + s.metin} accessibilityHint={s.ipucu} accessibilityState={duyuru && !haber ? { expanded: acik } : undefined} onPress={() => { hap("tap"); s.git(); }}
      style={{ flex: 1, minWidth: 0, minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 9 }}>
      <GameIcon name={s.icon} size={15} color={C.goldBright} />
      <Text numberOfLines={acik ? 6 : 1} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl), paddingVertical: acik ? 6 : 0 }}>{s.metin}</Text>
    </Pressable>
    {s.kapat ? <Pressable accessibilityRole="button" accessibilityLabel={s.kapatAd} onPress={() => { hap("tap"); setAcik(false); s.kapat!(); }} style={{ width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}><Carpi size={12} color={C.parchmentDim} /></Pressable> : <View style={{ width: 14 }} />}
  </View>;
}

export function YasamCekmeceleri({ y, acik, setAcik, acil, bekleyen, gerilim, bekliyor, hata, onHedef }: {
  y: YerlesimDurumu; acik: Cekmece | null; setAcik: (c: Cekmece | null) => void; acil: AcilIs[]; bekleyen: Bekleyen[]; gerilim: Gerilim[]; bekliyor: boolean; hata: string | null; onHedef: (g: OgrenmeGunu) => void;
}) {
  const { t, rtl, lang } = useI18n(), router = useRouter(), o = useOnline(), toplum = useToplum();
  const [secGun, setSecGun] = useState<number | null>(null);
  const kapat = () => setAcik(null);
  const kisiyeGit = (id: string) => { kapat(); router.push(kisiYolu(id)); };
  const ben = y.ben, og = ben.ogrenme, gun = og.gunler.find((g) => g.gun === secGun) ?? siradakiHedef(og.gunler);
  const kacan = og.gunler.filter((g) => g.gun !== gun.gun && gunDurumu(g, og.gun) === "kacti"), fark = y.oneriler.filter((x) => x.gorus > 0);
  const takat = <MkPanel style={PANEL}><View style={{ padding: 14 }}><TakatGostergesi kalan={ben.takat.kalan} tavan={ben.takat.tavan} aylik={ben.takat.aylik} rtl={rtl} t={t} /></View></MkPanel>;
  // Çekmece açıkken iş çözülürse (oda tutuldu) kart ve sonucu yerinde kalır; kapanınca düşer.
  const acilde = useRef(new Map<AcilIs["id"], AcilIs>());
  if (acik !== "acil") acilde.current.clear();
  for (const x of acil) if (acik === "acil") acilde.current.set(x.id, x);
  const teklif = acilde.current.get("teklif"), ilkIs = [...acilde.current.values()][0];
  const ic = { fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: MK.muted, textAlign: hiza(rtl) } as const;

  return <>
    <GameSheet visible={acik === "acil" || acik === "barinma"} onClose={kapat} title={t(acik === "barinma" ? "onl.br.baslik" : "onl.akis.acil")} icon={acik === "barinma" ? "house" : ilkIs?.icon ?? "hourglass"}>
      {teklif ? <Pressable accessibilityRole="button" accessibilityLabel={teklif.alt} onPress={() => { hap("tap"); kapat(); router.push("/online/gelen"); }}
        style={({ pressed }) => ({ minHeight: 56, flexDirection: yon(rtl), alignItems: "center", gap: 12, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#C2553F", backgroundColor: pressed ? "rgba(122,30,20,0.5)" : "rgba(122,30,20,0.32)" })}>
        <Madalyon icon={teklif.icon} size={36} aktif /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{teklif.alt}</Text><SatirOku rtl={rtl} />
      </Pressable> : null}
      {acik === "barinma" || acilde.current.has("barinma") ? <BarinmaKarti /> : null}
      {acilde.current.has("takat") ? takat : null}
    </GameSheet>

    <GameSheet visible={acik === "gelen"} onClose={kapat} title={t("onl.akis.gelen")} icon="scroll">
      {!bekleyen.length && !toplum.bekleyen ? <Text style={{ ...ic, paddingVertical: 8 }}>{t("onl.akis.gelenBos")}</Text> : null}
      <GelenKutusuKarti ust={0} onGit={kapat} />
      <BekleyenlerKarti liste={bekleyen} onGit={kapat} />
    </GameSheet>

    <GameSheet visible={acik === "gundem"} onClose={kapat} title={t("home.gundem")} icon="compass">
      <SimdiRehberi onBarinma={() => setAcik("barinma")} onGit={kapat} />
      <View style={{ marginTop: 14 }}><EtkinlikBandi /></View>
      {/* Öğrenme dönemi: ne olduğu tek cümleyle, altı gün şeridi ve günün hedefi */}
      {og.suruyor ? <MkPanel style={PANEL}>
        <MkPanelHeader title={applyParams(t("onl.ana.donem"), [og.gun, og.gunler.length])} rtl={rtl} />
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 12 }}>
          <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: MK.muted, textAlign: hiza(rtl) }}>{applyParams(t("onl.v.donemNe"), [og.gunler.length, GUN_BASINA_AY], lang)}</Text>
          <OgrenmeSeridi ogrenme={og} rtl={rtl} t={t} secili={gun.gun} onSec={setSecGun} />
          <GunHedefi g={gun} bugun={og.gun} rtl={rtl} t={t} lang={lang} bekliyor={bekliyor} onGit={() => { kapat(); onHedef(gun); }} />
          {hata ? <Bant metin={hata} rtl={rtl} /> : null}
          {secGun === null && kacan.length ? <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("onl.ya.kacan"), [kacan.map((g) => t("onl.ogrenme.sistem." + g.sistem)).join(", ")])} onPress={() => { hap("selection"); setSecGun(kacan[0].gun); }}
            style={{ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: "rgba(120,52,24,0.35)", borderWidth: 1, borderColor: "rgba(214,120,72,0.55)" }}>
            <GameIcon name="hourglass" size={15} color={C.emberSoft} />
            <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.ya.kacan"), [kacan.map((g) => t("onl.ogrenme.sistem." + g.sistem)).join(", ")])}</Text>
          </Pressable> : null}
        </View>
      </MkPanel> : null}
      {/* Açık gerilimler */}
      <MkPanel style={PANEL}>
        <MkPanelHeader title={t("onl.ya.gerilimler")} rtl={rtl} />
        {gerilim.length ? <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 12 }}>
          {gerilim.map((g, i) => <View key={g.id} style={{ gap: 10, paddingTop: i ? 12 : 0, borderTopWidth: i ? 1 : 0, borderColor: "rgba(140,107,55,0.35)" }}>
            <Pressable accessibilityLabel={`${g.ad}: ${t(ruhAnahtari(g.gorus))} ${isaretli(g.gorus)}`} onPress={() => { hap("tap"); kisiyeGit(g.id); }} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
              <KisiYuzu id={g.id} ad={g.ad} boyut={46} isaret={g.isaret} oyuncu={g.oyuncu} {...yuzBilgisi(o.kisiler, g.id)} />
              <View style={{ flex: 1, gap: 5 }}>
                <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
                  <SusluAd id={g.id} ad={g.ad} satir={2} stil={{ flexShrink: 1, fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }} />
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: gorusRengi(g.gorus) }}>{isaretli(g.gorus)}</Text>
                </View>
                <GorusOlcegi deger={g.gorus} rtl={rtl} />
                <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>
                  {g.sebep ? applyParams(t("onl.ya.gerilimSebep"), [t(ruhAnahtari(g.gorus)), sebepAdi(t, g.sebep)]) : t(ruhAnahtari(g.gorus))}
                </Text>
              </View>
            </Pressable>
            <CizgiDugme etiket={t("onl.ya.gonlunuAl")} icon="family" rtl={rtl} kucuk onPress={() => kisiyeGit(g.id)} />
          </View>)}
        </View> : <Text style={{ fontFamily: F.serif, fontSize: 14, color: MK.muted, paddingHorizontal: 14, paddingBottom: 14, textAlign: hiza(rtl) }}>{t("onl.ya.gerilimBos")}</Text>}
      </MkPanel>
      {/* Seni fark edenler (öneriler) */}
      {fark.length ? <MkPanel style={PANEL}>
        <MkPanelHeader title={t("onl.ya.oneriler")} rtl={rtl} />
        <View style={{ paddingHorizontal: 12, paddingBottom: 10 }}>
          {fark.map((k, i) => <View key={k.id} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: "rgba(140,107,55,0.35)" }}>
            <Pressable accessibilityLabel={k.ad} onPress={() => kisiyeGit(k.id)} style={{ flex: 1, flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
              <KisiYuzu id={k.id} ad={k.ad} boyut={42} {...yuzBilgisi(o.kisiler, k.id)} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 14.5, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{k.ad}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 14, color: gorusRengi(k.gorus), textAlign: hiza(rtl) }}>{`${t(ruhAnahtari(k.gorus))} · ${isaretli(k.gorus)}`}</Text>
              </View>
            </Pressable>
            <Pressable accessibilityLabel={applyParams(t("onl.ki.ekleErisim"), [k.ad])} onPress={() => { hap("tap"); void o.tanidikIsaretle(k.id, "tanidik"); }}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: ONL.frameHi, backgroundColor: pressed ? "rgba(201,162,78,0.24)" : "rgba(201,162,78,0.12)", flexDirection: "row", alignItems: "center", gap: 6 })}>
              <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 20, color: C.goldBright }}>+</Text>
              <Text style={{ fontFamily: F.display, fontSize: 12, color: C.goldBright }}>{t("onl.ya.ekle")}</Text>
            </Pressable>
          </View>)}
        </View>
      </MkPanel> : null}
      {takat}
      <BarinmaKarti />
      <NabizKarti />
    </GameSheet>
  </>;
}
