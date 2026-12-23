// Arka Sokak arayüzü: gece işi, kendi dosyası, ortaklık, iz sürme, hüner ağacı ve sonuç kartı. Ekranda aynı anda tek ana
// kart durur; bu dosya o kartları verir. Oran, döküm ve kapı nedenleri sunucudan gelir, istemci yalnız seçim yollar.
import { useState, type ReactNode } from "react";
import { View, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { ekHataAnahtari, type EkHata } from "./ek-istemci";
import { ayTarihi, kalemYaz } from "./metin";
import { AltinDugme, Cerceve, CizgiDugme, Madalyon, ONL, belir, hiza, yon } from "./ui";
import { SansHalkasi, SatirOku } from "./yasam-ui";
import { Secenekler, malAdi } from "./toplum-ui";
import { DokumListesi } from "./ucgen-ui";
import { IkiAdim } from "./siyaset-ui";
import type { KisiAdi } from "./protokol";
import type { AcikDosya, IzGorunumu, KapananDosya, KendiDosyam, SucAgaci, SucGanimet, SucGovdesi, SucKarari, SucOrtakligi, SucPlanGorunumu, YeraltiGorunumu, YeraltiYaniti } from "./suc-veri";

type Ceviri = (k: string) => string;
export type Yap = (g: SucGovdesi) => void;

const hataYaz = (t: Ceviri, h: string) => t(ekHataAnahtari(h as EkHata));
/** Sunucu bu istemcinin tanımadığı bir değer yollarsa ham anahtar değil boş metin görünür. */
const ad = (t: Ceviri, on: string, v: string) => { const k = `onl.sc.${on}.${v}`, m = t(k); return m === k ? "" : m; };
export const isAdi = (t: Ceviri, is: string) => ad(t, "is", is);
const isIkon = (is: string) => (is === "kese" ? "coins" : is === "ambar" ? "wheat" : "camel");
export function ganimetYaz(t: Ceviri, g: SucGanimet | null | undefined): string {
  const l = Object.entries(g?.mal ?? {}).map(([m, n]) => `${malAdi(t, m)} ×${n}`);
  if (g?.akce) l.unshift(applyParams(t("onl.sc.bedel.akce"), [g.akce]));
  return l.join(", ") || "—";
}
const bedelYaz = (t: Ceviri, b: { takat?: number; akce?: number; mal?: Record<string, number> }): string =>
  [b.takat ? applyParams(t("onl.sc.bedel.takat"), [b.takat]) : null, b.akce || Object.keys(b.mal ?? {}).length ? ganimetYaz(t, b) : null].filter(Boolean).join(" · ");

export function Yazi({ metin, rtl, renk = C.parchmentDim, boy = 14.5 }: { metin: string; rtl: boolean; renk?: string; boy?: number }) {
  return <Text style={{ fontFamily: F.serif, fontSize: boy, lineHeight: Math.round(boy * 1.36), color: renk, textAlign: hiza(rtl) }}>{metin}</Text>;
}
const Soru = ({ metin, rtl }: { metin: string; rtl: boolean }) =>
  <Text style={{ fontFamily: F.display, fontSize: 13.5, lineHeight: 19, color: C.goldBright, textAlign: hiza(rtl) }}>{metin}</Text>;

function KartBasi({ icon, baslik, alt, rtl, sag }: { icon: string; baslik: string; alt?: string; rtl: boolean; sag?: ReactNode }) {
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
    <Madalyon icon={icon} size={42} />
    <View style={{ flex: 1, gap: 2 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 16.5, lineHeight: 22, color: C.parchment, textAlign: hiza(rtl) }}>{baslik}</Text>
      {alt ? <Yazi metin={alt} rtl={rtl} boy={13.5} /> : null}
    </View>
    {sag}
  </View>;
}

/** Ana kartın altındaki ince satır: dokununca o iş ana karta geçer. */
export function InceSatir({ icon, baslik, alt, onPress, rtl, acik }: { icon: string; baslik: string; alt?: string; onPress: () => void; rtl: boolean; acik?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={alt ? `${baslik}: ${alt}` : baslik} accessibilityState={acik === undefined ? undefined : { expanded: acik }}
    onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => ({ minHeight: 52, flexDirection: yon(rtl), alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: "rgba(201,162,78,0.18)", backgroundColor: pressed ? ONL.basiliZemin : "transparent" })}>
    <GameIcon name={icon} size={19} color={C.gold} />
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{baslik}</Text>
      {alt ? <Yazi metin={alt} rtl={rtl} boy={13} /> : null}
    </View>
    {acik ? <GameIcon name="x" size={14} color={C.goldDim} /> : <SatirOku rtl={rtl} />}
  </Pressable>;
}

const KADEMELER = ["soguk", "ilik", "sicak", "kor"];
const KADEME_RENK: Record<string, string> = { soguk: C.sage, ilik: C.gold, sicak: C.ember, kor: C.blood };
/** Dosyanın ısısı: dört basamaklı çubuk ve adı (kesin sayı gösterilmez). */
function Isi({ kademe, gidis, t, rtl }: { kademe: string; gidis?: string; t: Ceviri; rtl: boolean }) {
  const n = KADEMELER.indexOf(kademe);
  const metin = applyParams(t("onl.sc.dosyaIsi"), [ad(t, "kd", kademe)]) + (gidis ? ` (${ad(t, "gd", gidis)})` : "");
  return <View accessible accessibilityLabel={metin} style={{ gap: 6 }}>
    <Yazi metin={metin} rtl={rtl} renk={C.parchment} />
    <View style={{ flexDirection: yon(rtl), gap: 4 }}>
      {KADEMELER.map((k, i) => <View key={k} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= n ? KADEME_RENK[kademe] ?? C.gold : "rgba(201,162,78,0.16)" }} />)}
    </View>
  </View>;
}

// ---------------------------------------------------------------- yeni iş

export function YeniIsKarti({ g, oyuncular, bekliyor, onYap }: { g: YeraltiGorunumu["gece"]; oyuncular: KisiAdi[]; bekliyor: boolean; onYap: Yap }) {
  const { t, rtl, lang } = useI18n();
  const [isId, setIs] = useState(() => (g.isler.find((x) => !x.engel) ?? g.isler[0])?.id ?? "kese");
  const [planId, setPlan] = useState("temkinli");
  const [usulId, setUsul] = useState("yok");
  const [mal, setMal] = useState("yok");
  const [kim, setKim] = useState<"npc" | "oyuncu">("npc");
  const [hedef, setHedef] = useState<string | null>(null);
  const [soz, setSoz] = useState("hayir");
  const [neden, setNeden] = useState(false);
  const is = g.isler.find((x) => x.id === isId) ?? g.isler[0];
  if (!is) return null;
  const davetli = is.kisi === 2 && kim === "oyuncu";
  const usul = davetli ? undefined : is.usuller.find((u) => u.id === usulId);
  const planlar = usul?.planlar ?? is.planlar;
  const plan: SucPlanGorunumu | undefined = planlar.find((p) => p.id === planId) ?? planlar[0];
  if (!plan) return null;
  const engel = is.engel ?? usul?.engel ?? null;
  const tekKisi = is.kisi === 1 || usul?.id === "tek" || usul?.id === "vekil";
  const sozVar = g.agac.dallar.some((d) => d.dugumler.some((x) => x.id === "agizBirligi" && x.hal === "alindi"));
  const pay = plan.ganimet.tur === "akce" ? applyParams(t("onl.sc.pay.akce"), [plan.ganimet.enAz, plan.ganimet.enCok]) : applyParams(t("onl.sc.pay.mal"), [plan.ganimet.enCok]);
  const git = () => {
    if (davetli) { if (hedef) onYap({ islem: "davet", hedef, plan: plan.id, ...(sozVar && soz === "evet" ? { soz: true } : {}) }); return; }
    onYap({ islem: "isle", is: is.id, plan: plan.id, ...(usul ? { usul: usul.id } : {}), ...(tekKisi ? {} : { ortak: "npc" as const }), ...(mal !== "yok" && is.mallar.includes(mal) ? { mal } : {}) });
  };
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <Secenekler secenekler={g.isler.map((x) => x.id)} secili={is.id} onSec={(x) => { setIs(x); setUsul("yok"); setMal("yok"); }} etiket={(x) => isAdi(t, x)} />
    <Yazi metin={ad(t, "isNe", is.id)} rtl={rtl} />
    {is.kisi === 2 && usul?.id !== "tek" && usul?.id !== "vekil" ? <Secenekler secenekler={["npc", "oyuncu"] as const} secili={kim} onSec={setKim} etiket={(x) => t("onl.sc.ortak." + x)} /> : null}
    <Secenekler secenekler={planlar.map((p) => p.id)} secili={plan.id} onSec={setPlan} etiket={(x) => ad(t, "plan", x)} />
    {!davetli && is.usuller.length ? <Secenekler secenekler={["yok", ...is.usuller.map((u) => u.id)]} secili={usul?.id ?? "yok"} onSec={setUsul} etiket={(x) => ad(t, "usul", x)} /> : null}
    {!davetli && is.mallar.length ? <>
      <Soru metin={t("onl.sc.malSec")} rtl={rtl} />
      <Secenekler secenekler={["yok", ...is.mallar]} secili={mal} onSec={setMal} etiket={(x) => (x === "yok" ? t("onl.sc.malFark") : malAdi(t, x))} />
    </> : null}
    {davetli ? <>
      <Yazi metin={t(oyuncular.length ? "onl.sc.ortakNot" : "onl.sc.ortakYok")} rtl={rtl} />
      {oyuncular.length ? <Secenekler secenekler={oyuncular.map((x) => x.id)} secili={hedef} onSec={setHedef} etiket={(x) => oyuncular.find((o) => o.id === x)?.ad ?? "—"} /> : null}
      {sozVar && oyuncular.length ? <Secenekler secenekler={["hayir", "evet"]} secili={soz} onSec={setSoz} etiket={(x) => t(x === "evet" ? "onl.sc.sozKes" : "onl.sc.sozsuz")} /> : null}
    </> : <>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
        <View accessible accessibilityLabel={`${t("onl.sc.sans")}: ${plan.sans.toplam}%`}><SansHalkasi yuzde={plan.sans.toplam} boyut={54} kilitli={!!engel} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Yazi metin={pay} rtl={rtl} renk={C.parchment} />
          <Yazi metin={applyParams(t("onl.sc.izBirakir"), [ad(t, "kd", plan.izKademe)])} rtl={rtl} boy={13.5} />
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: neden }} onPress={() => { hap("tap"); setNeden(!neden); }} style={{ minHeight: 44, justifyContent: "center" }}>
            <Text style={{ fontFamily: F.display, fontSize: 12.5, color: C.goldBright, textAlign: hiza(rtl), textDecorationLine: "underline" }}>{t(neden ? "onl.sc.nedenGizle" : "onl.sc.neden")}</Text>
          </Pressable>
        </View>
      </View>
      {neden ? <DokumListesi kalemler={plan.sans.kalemler} toplam={plan.sans.toplam} toplamEtiket={t("onl.sc.sans")} rtl={rtl} t={t} lang={lang} /> : null}
    </>}
    {davetli
      ? <AltinDugme etiket={t("onl.sc.davetEt")} icon="users" rtl={rtl} kapali={!hedef} bekliyor={bekliyor} onPress={git} />
      : <AltinDugme etiket={applyParams(t("onl.sc.cik"), [plan.takat])} icon="hood" rtl={rtl} kapali={!!engel} bekliyor={bekliyor} onPress={git} />}
    <Yazi metin={engel ? hataYaz(t, engel) : davetli && !hedef && oyuncular.length ? t("onl.sc.ortakSec") : applyParams(t("onl.sc.kalan"), [g.kalan])} rtl={rtl} boy={13} renk={engel ? C.emberSoft : C.parchmentMuted} />
  </Cerceve>;
}

// ---------------------------------------------------------------- ortaklık

export function OrtaklikKarti({ x, takat, kalan, bekliyor, onYap }: { x: SucOrtakligi; takat: number; kalan: number; bekliyor: boolean; onYap: Yap }) {
  const { t, rtl, lang } = useI18n();
  const [neden, setNeden] = useState(false);
  const gelen = x.durum === "davet" && !x.benden;
  const baslik = applyParams(t(x.durum === "kabul" ? "onl.sc.or.hazir" : gelen ? "onl.sc.or.gelen" : "onl.sc.or.giden"), [x.kisi.ad]);
  const bitis = applyParams(t("onl.sc.or.bitis"), [ayTarihi(t, x.bitis)]);
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <KartBasi icon="users" baslik={baslik} alt={`${ad(t, "plan", x.plan)} · ${bitis}`} rtl={rtl} sag={x.sans ? <SansHalkasi yuzde={x.sans.toplam} boyut={50} /> : undefined} />
    {x.soz ? <Yazi metin={t("onl.sc.or.sozlu")} rtl={rtl} /> : null}
    {gelen ? <Yazi metin={t("onl.sc.or.gelenNot")} rtl={rtl} /> : x.durum === "kabul" && !x.benden ? <Yazi metin={applyParams(t("onl.sc.or.bekle"), [x.kisi.ad])} rtl={rtl} /> : null}
    {gelen ? <AltinDugme etiket={t("onl.sc.or.kabul")} icon="users" rtl={rtl} bekliyor={bekliyor} onPress={() => onYap({ islem: "kabul", ortaklik: x.id })} /> : null}
    {x.durum === "kabul" && x.benden ? <>
      <AltinDugme etiket={applyParams(t("onl.sc.cik"), [takat])} icon="hood" rtl={rtl} kapali={kalan <= 0} bekliyor={bekliyor} onPress={() => onYap({ islem: "isle", ortaklik: x.id })} />
      {kalan <= 0 ? <Yazi metin={hataYaz(t, "suc_kota")} rtl={rtl} boy={13} renk={C.emberSoft} /> : null}
      {x.sans ? <CizgiDugme etiket={t(neden ? "onl.sc.nedenGizle" : "onl.sc.neden")} rtl={rtl} kucuk onPress={() => setNeden(!neden)} /> : null}
      {x.sans && neden ? <DokumListesi kalemler={x.sans.kalemler} toplam={x.sans.toplam} toplamEtiket={t("onl.sc.sans")} rtl={rtl} t={t} lang={lang} /> : null}
    </> : null}
    <CizgiDugme etiket={t(gelen ? "onl.sc.or.ret" : "onl.sc.or.vazgec")} rtl={rtl} kucuk kapali={bekliyor} onPress={() => onYap({ islem: gelen ? "ret" : "vazgec", ortaklik: x.id })} />
  </Cerceve>;
}

// ---------------------------------------------------------------- kendi dosyası

export function DosyaKarti({ d, bekliyor, onYap }: { d: KendiDosyam; bekliyor: boolean; onYap: Yap }) {
  const { t, rtl, lang } = useI18n();
  // Kadı çağırmışken hiçbir karar önceden seçili gelmez: ağır karar bilerek seçilir.
  const [secim, setSecim] = useState<string | null>(() => (d.durum === "celp" ? d.kararim : (d.kararlar.find((k) => !k.engel)?.id ?? null)));
  const [iz, setIz] = useState(d.izler[0] ?? "saat");
  const k = d.kararlar.find((x) => x.id === secim);
  const celp = d.durum === "celp";
  const not = d.sezi !== null ? t(d.sezi ? "onl.sc.sezi.evet" : "onl.sc.sezi.hayir") : t(d.kovalayan ? "onl.sc.kovalayan" : "onl.sc.sakin");
  const aciklama = !k ? null : applyParams(k.id === "itiraf" && d.soz ? t("onl.sc.kn.itiraf.soz") : t("onl.sc.kn." + k.id), [k.id === "teslim" ? ad(t, "derece", String(k.derece ?? 1)) : k.id === "siyril" ? `%${k.sans?.toplam ?? 0}` : ""]);
  const bedel = k ? bedelYaz(t, k.bedel) : "";
  const etiket = k ? ad(t, "k", k.id) + (bedel ? ` · ${bedel}` : "") : "";
  const gonder = () => { if (k) onYap({ islem: k.id as SucKarari, dosya: d.id, ...(k.id === "izSil" ? { iz } : {}) }); };
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <KartBasi icon={celp ? "scales" : isIkon(d.is)} baslik={celp ? t("onl.sc.celp") : isAdi(t, d.is)} rtl={rtl}
      alt={[celp ? isAdi(t, d.is) : null, d.ortak ? applyParams(t("onl.sc.or.kiminle"), [d.ortak.ad]) : null].filter(Boolean).join(" · ") || undefined} />
    {celp && d.hukumAy !== null ? <Yazi metin={applyParams(t("onl.sc.celpSure"), [ayTarihi(t, d.hukumAy)])} rtl={rtl} renk={C.parchment} />
      : d.durum === "yeni" ? <Yazi metin={t("onl.sc.duyulmadi")} rtl={rtl} renk={C.parchment} />
        : <><Isi kademe={d.kademe} gidis={d.gidis} t={t} rtl={rtl} /><Yazi metin={not} rtl={rtl} boy={13.5} /></>}
    {d.kararim ? <Yazi metin={applyParams(t("onl.sc.kn.kararim"), [ad(t, "k", d.kararim)])} rtl={rtl} renk={C.goldBright} boy={13.5} /> : null}
    {d.soz ? <Yazi metin={t("onl.sc.or.sozlu")} rtl={rtl} boy={13.5} /> : null}
    {d.kararlar.length ? <>
      <Soru metin={t("onl.sc.neYap")} rtl={rtl} />
      <Secenekler secenekler={d.kararlar.map((x) => x.id)} secili={secim} onSec={setSecim} etiket={(x) => ad(t, "k", x)} />
    </> : null}
    {k ? <Animated.View key={k.id} entering={belir()} style={{ gap: 12 }}>
      <Yazi metin={aciklama ?? ""} rtl={rtl} />
      {k.id === "izSil" && !k.engel && d.izler.length > 1 ? <>
        <Soru metin={t("onl.sc.hangiIz")} rtl={rtl} />
        <Secenekler secenekler={d.izler.filter((x) => x !== "nam")} secili={iz} onSec={setIz} etiket={(x) => ad(t, "iz", x)} />
      </> : null}
      {k.engel ? <Yazi metin={hataYaz(t, k.engel)} rtl={rtl} renk={C.emberSoft} boy={13.5} /> : null}
      {(k.id === "teslim" || k.id === "siyril") && !k.engel
        ? <IkiAdim etiket={etiket} uyari={k.id === "teslim" ? t(k.derece === 0 ? "onl.sc.teslimEmin.0" : "onl.sc.teslimEmin") : (k.sans?.kalemler ?? []).map((x) => `${kalemYaz(x, t, lang)} ${x.d > 0 ? "+" : ""}${x.d}`).join(" · ")} onayla={ad(t, "k", k.id)} vazgec={t("onl.sc.vazgec")} rtl={rtl} kapali={bekliyor} icon="scales" onPress={gonder} />
        : <AltinDugme etiket={etiket} rtl={rtl} kapali={!!k.engel || d.kararim === k.id} bekliyor={bekliyor} onPress={gonder} />}
    </Animated.View> : null}
  </Cerceve>;
}

// ---------------------------------------------------------------- iz sürme

/** Bir izin üç cevabı: elenen üstü çizili durur, geriye kalan tekse cevaptır. */
function Cevaplar({ iz, t, rtl, secili, onSec }: { iz: IzGorunumu; t: Ceviri; rtl: boolean; secili?: string; onSec?: (id: string) => void }) {
  return <View accessibilityRole={onSec ? "radiogroup" : undefined} style={{ gap: 6 }}>
    {iz.cevaplar.map((c) => {
      const sec = secili === c.id || (!onSec && iz.cozuldu && !c.elendi);
      const metin = ad(t, "c", c.id);
      return <Pressable key={c.id} accessibilityRole={onSec ? "radio" : "text"} accessibilityState={onSec ? { selected: sec, disabled: c.elendi } : undefined} disabled={!onSec || c.elendi}
        accessibilityLabel={c.elendi ? `${metin}: ${t("onl.sc.elendi")}` : metin} onPress={() => { hap("selection"); onSec?.(c.id); }}
        style={{ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: sec ? 2 : 1, borderColor: sec ? C.goldBright : "rgba(201,162,78,0.3)", backgroundColor: sec ? ONL.basiliZemin : "transparent" }}>
        <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: c.elendi ? C.parchmentMuted : C.parchment, textAlign: hiza(rtl), textDecorationLine: c.elendi ? "line-through" : "none" }}>{metin}</Text>
        {c.elendi ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchmentMuted }}>{t("onl.sc.elendi")}</Text> : sec ? <GameIcon name="check" size={16} color={C.goldBright} /> : null}
      </Pressable>;
    })}
  </View>;
}

function Kurgu({ d, takat, bekliyor, onYap, onKapat }: { d: AcikDosya; takat: number; bekliyor: boolean; onYap: Yap; onKapat: () => void }) {
  const { t, rtl } = useI18n();
  const izler = d.kurgu.izler.map((id) => d.izler.find((z) => z.id === id)).filter((z): z is IzGorunumu => !!z);
  const kesin = Object.fromEntries(izler.filter((z) => z.cozuldu).map((z) => [z.id, z.cevaplar.find((c) => !c.elendi)?.id ?? ""]));
  const sorulacak = izler.filter((z) => !z.cozuldu);
  const [secim, setSecim] = useState<Record<string, string>>({});
  const [adim, setAdim] = useState(0);
  const z = sorulacak[adim];
  const hepsi = { ...secim, ...kesin };
  if (z) return <Animated.View key={z.id} entering={belir()} style={{ gap: 12 }}>
    <Soru metin={`${applyParams(t("onl.sc.kurguAdim"), [adim + 1, sorulacak.length])} · ${ad(t, "soru", z.id)}`} rtl={rtl} />
    <Cevaplar iz={z} t={t} rtl={rtl} secili={secim[z.id]} onSec={(c) => { setSecim({ ...secim, [z.id]: c }); setAdim(adim + 1); }} />
    <CizgiDugme etiket={t(adim ? "onl.geri" : "onl.sc.vazgec")} rtl={rtl} kucuk onPress={() => (adim ? setAdim(adim - 1) : onKapat())} />
  </Animated.View>;
  return <Animated.View entering={belir()} style={{ gap: 12 }}>
    <Yazi metin={izler.map((x) => `${ad(t, "iz", x.id)}: ${ad(t, "c", hepsi[x.id] ?? "")}`).join(" · ")} rtl={rtl} renk={C.parchment} />
    <Yazi metin={t("onl.sc.kurguNot")} rtl={rtl} boy={13.5} />
    <AltinDugme etiket={applyParams(t("onl.sc.kurguGonder"), [takat])} icon="scroll" rtl={rtl} bekliyor={bekliyor} onPress={() => onYap({ islem: "kurgu", dosya: d.id, kurgu: hepsi })} />
    <CizgiDugme etiket={t("onl.sc.vazgec")} rtl={rtl} kucuk onPress={onKapat} />
  </Animated.View>;
}

const dosyaBasligi = (t: Ceviri, d: { is: string; basarili?: boolean }) => (d.basarili === false ? applyParams(t("onl.sc.d.bosa"), [isAdi(t, d.is)]) : ad(t, "d", d.is));

export function IzKarti({ d, hamle, bekliyor, onYap }: { d: AcikDosya; hamle: YeraltiGorunumu["asayis"]["hamle"]; bekliyor: boolean; onYap: Yap }) {
  const { t, rtl } = useI18n();
  const [izId, setIz] = useState(() => (d.izler.find((z) => !z.bitti && z.ehil) ?? d.izler.find((z) => !z.bitti) ?? d.izler[0])?.id ?? "saat");
  const [kurgu, setKurgu] = useState(false);
  const z = d.izler.find((x) => x.id === izId) ?? d.izler[0];
  const kadida = d.durum === "celp";
  const engel = !z ? null : z.bitti ? t("onl.sc.izBitti") : d.kalanHamle <= 0 ? hataYaz(t, "suc_hamle_bitti") : null;
  const hal = !z || engel ? null : z.susturuldu ? t("onl.sc.susturuldu") : z.bulanik ? t("onl.sc.bulanik") : z.ehil ? t("onl.sc.ehil") : null;
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <KartBasi icon={isIkon(d.is)} baslik={dosyaBasligi(t, d)} alt={d.basarili ? applyParams(t("onl.sc.kayip"), [ganimetYaz(t, d.kayip)]) : undefined} rtl={rtl} />
    <Isi kademe={d.kademe} t={t} rtl={rtl} />
    {kadida ? <Yazi metin={applyParams(t("onl.sc.kadida"), [ayTarihi(t, d.hukumAy ?? 0)])} rtl={rtl} renk={C.parchment} />
      : kurgu ? <Kurgu d={d} takat={hamle.kurguTakat} bekliyor={bekliyor} onYap={onYap} onKapat={() => setKurgu(false)} />
        : z ? <>
          <Secenekler secenekler={d.izler.map((x) => x.id)} secili={z.id} onSec={setIz} etiket={(x) => ad(t, "iz", x)} ikon={(x) => { const s = d.izler.find((i) => i.id === x); return s?.cozuldu ? "check" : s?.ehil && !s.bitti ? "star" : "eye"; }} />
          <Soru metin={ad(t, "soru", z.id)} rtl={rtl} />
          {z.cevaplar.length ? <Cevaplar iz={z} t={t} rtl={rtl} /> : null}
          {hal ? <Yazi metin={hal} rtl={rtl} boy={13.5} /> : null}
          <AltinDugme etiket={applyParams(t("onl.sc.izSur"), [hamle.takat])} icon="eye" rtl={rtl} kapali={!!engel} bekliyor={bekliyor} onPress={() => onYap({ islem: "izSur", dosya: d.id, iz: z.id })} />
          <Yazi metin={engel ?? applyParams(t("onl.sc.hamleKaldi"), [d.kalanHamle])} rtl={rtl} boy={13} renk={engel ? C.emberSoft : C.parchmentMuted} />
          {d.kurgu.tamam || d.kurgu.denendi ? <Yazi metin={d.kurgu.tamam ? t("onl.sc.kurguTamam") : hataYaz(t, "suc_kurgu_denendi")} rtl={rtl} boy={13} />
            : d.kurgu.izler.length ? <CizgiDugme etiket={t("onl.sc.kurgu")} icon="scroll" rtl={rtl} kucuk onPress={() => setKurgu(true)} /> : null}
        </> : null}
  </Cerceve>;
}
export const dosyaSatiri = (t: Ceviri, d: AcikDosya) => ({ baslik: dosyaBasligi(t, d), alt: applyParams(t("onl.sc.dosyaIsi"), [ad(t, "kd", d.kademe)]) });
export const kendiSatirim = (t: Ceviri, d: KendiDosyam) => ({ baslik: isAdi(t, d.is), alt: d.durum === "celp" ? t("onl.sc.celp") : d.durum === "yeni" ? t("onl.sc.duyulmadi") : applyParams(t("onl.sc.dosyaIsi"), [ad(t, "kd", d.kademe)]) });

const kisiAdiOku = (v: unknown): string => (typeof v === "string" ? v : typeof v === "object" && v !== null && typeof (v as { ad?: unknown }).ad === "string" ? (v as { ad: string }).ad : "—");
export function KapananSatiri({ x, t, rtl }: { x: KapananDosya; t: Ceviri; rtl: boolean }) {
  const son = x.durum === "hukum" ? (x.hukum.length ? x.hukum.map((h) => applyParams(t("onl.sc.son.hukum"), [kisiAdiOku(h.kisi), ad(t, "derece", String(h.derece))])).join(" · ") : t("onl.sc.son.yabanci")) : ad(t, "son", x.durum);
  return <View style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: "rgba(201,162,78,0.12)" }}>
    <Yazi metin={`${ayTarihi(t, x.ay)} · ${isAdi(t, x.is)}`} rtl={rtl} renk={C.parchment} />
    <Yazi metin={son + (x.aydinlatan ? ` · ${applyParams(t("onl.sc.son.aydinlatan"), [kisiAdiOku(x.aydinlatan)])}` : "")} rtl={rtl} boy={13.5} />
  </View>;
}

// ---------------------------------------------------------------- hüner ağacı

const DUGUM_IKON: Record<string, string> = {
  hafifAdim: "walk", temizIs: "gems", yerineKoyan: "undo", adsiz: "hood", gozKulak: "eye", agizBirligi: "speaker", sahteIz: "compass", perdeArkasi: "users",
  gozdagi: "fist", disDis: "shield", yolBilen: "map", namiYurur: "star",
};
/** Bir seferde tek dal: kök, çatal (iki yoldan biri) ve doruk alt alta; düğüme dokununca tek açıklama ve tek düğme. */
export function HunerAgaci({ a, bekliyor, onYap }: { a: SucAgaci; bekliyor: boolean; onYap: Yap }) {
  const { t, rtl } = useI18n();
  const [dalId, setDal] = useState(() => (a.dallar.find((d) => d.dugumler.some((x) => x.hal === "alindi")) ?? a.dallar[0])?.id ?? "inceEl");
  const [secili, setSecili] = useState<string | null>(null);
  const dal = a.dallar.find((d) => d.id === dalId) ?? a.dallar[0];
  if (!dal) return null;
  const dugum = (i: number) => {
    const x = dal.dugumler[i];
    if (!x) return null;
    const acik = secili === x.id, alindi = x.hal === "alindi", kapali = x.hal === "kapali" || x.hal === "once";
    const uyari = i === 0 ? t("onl.sc.ag.eminKok") : i === 3 ? t("onl.sc.ag.eminDoruk") : applyParams(t("onl.sc.ag.eminCatal"), [ad(t, "dg", dal.dugumler[i === 1 ? 2 : 1]?.id ?? "")]);
    return <View key={x.id} style={{ borderRadius: 10, borderWidth: acik || alindi ? 1.5 : 1, borderColor: alindi ? C.goldBright : acik ? ONL.frameHi : "rgba(201,162,78,0.28)", backgroundColor: alindi ? "rgba(42,31,19,0.9)" : "rgba(14,10,6,0.5)", padding: 10, gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={`${ad(t, "dg", x.id)}, ${ad(t, "ag.hal", x.hal) || t("onl.sc.ag.al")}`} onPress={() => { hap("tap"); setSecili(acik ? null : x.id); }}
        style={{ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
        <GameIcon name={alindi ? "check" : DUGUM_IKON[x.id] ?? "star"} size={20} color={alindi ? C.goldBright : kapali ? C.parchmentMuted : C.gold} />
        <Text style={{ flex: 1, fontFamily: F.display, fontSize: 14.5, lineHeight: 20, color: kapali ? C.parchmentMuted : C.parchment, textAlign: hiza(rtl) }}>{ad(t, "dg", x.id)}</Text>
      </Pressable>
      {acik ? <Animated.View entering={belir()} style={{ gap: 10 }}>
        <Yazi metin={ad(t, "da", x.id)} rtl={rtl} />
        {x.hal === "acik" ? <IkiAdim etiket={t("onl.sc.ag.al")} uyari={uyari} onayla={t("onl.sc.ag.al")} vazgec={t("onl.sc.vazgec")} yikici={false} rtl={rtl} kapali={bekliyor} onPress={() => onYap({ islem: "dugum", dugum: x.id })} />
          : <Yazi metin={ad(t, "ag.hal", x.hal)} rtl={rtl} boy={13.5} renk={alindi ? C.goldBright : C.emberSoft} />}
      </Animated.View> : null}
    </View>;
  };
  const basamak = (n: number, icerik: ReactNode) => <View style={{ gap: 6 }}>
    <Text style={{ fontFamily: F.display, fontSize: 12, color: C.goldDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.sc.ag.basamak"), [n])}</Text>
    {icerik}
  </View>;
  return <View style={{ gap: 14, paddingTop: 12 }}>
    <Secenekler secenekler={a.dallar.map((d) => d.id)} secili={dal.id} onSec={(d) => { setDal(d); setSecili(null); }} etiket={(d) => ad(t, "dal", d)} />
    {basamak(1, dugum(0))}
    {basamak(2, <>
      {dugum(1)}
      <Text style={{ fontFamily: F.serifItalic, fontSize: 13, color: C.parchmentMuted, textAlign: "center" }}>{t("onl.sc.ag.yaDa")}</Text>
      {dugum(2)}
    </>)}
    {basamak(3, dugum(3))}
    <Yazi metin={t("onl.sc.ag.not")} rtl={rtl} boy={13} renk={C.parchmentMuted} />
  </View>;
}

// ---------------------------------------------------------------- sonuç kartı

export interface SonucMetni { icon: string; baslik: string; neden: string; sirada?: string }
/** Hamlenin kartı: ne oldu, neden, sırada ne var. `kisi`: davet edilen ya da korkutulan tanığın adı. */
export function sonucMetni(t: Ceviri, g: SucGovdesi, y: YeraltiYaniti, kisi: string): SonucMetni | null {
  const s = y.sonuc;
  const m = (k: string, icon: string, p: (string | number)[] = [], sirada?: string): SonucMetni => ({ icon, baslik: t(`onl.sc.r.${k}`), neden: applyParams(t(`onl.sc.r.${k}.n`), p), ...(sirada ? { sirada } : {}) });
  if (g.islem === "davet") return m("davet", "users", [kisi]);
  if (g.islem === "kabul") return { icon: "users", baslik: t("onl.sc.r.kabul"), neden: applyParams(t("onl.sc.or.bekle"), [kisi]) };
  if (!s) return null;
  const izSirada = () => (s.kademe && typeof s.kalanHamle === "number" ? applyParams(t("onl.sc.r.iz.s"), [ad(t, "kd", s.kademe), s.kalanHamle]) : undefined);
  switch (s.tur) {
    case "oldu": return m("oldu", "hood", [ganimetYaz(t, s.ganimet)], t("onl.sc.r.is.s"));
    case "bosa": return m("bosa", "hood", [], t("onl.sc.r.is.s"));
    case "cekildi": return m("cekildi", "walk");
    case "izSil": return m("izSil", "eye", [ad(t, "iz", s.iz ?? "")]);
    case "yerineKoy": return m("yerineKoy", "undo", [ganimetYaz(t, s.bedel)]);
    case "gozdagi": return m("gozdagi", "fist", [kisi]);
    case "siyrildi": case "tutuldu": return m(s.tur, "walk", [s.can ?? 0]);
    case "sus": case "itiraf": return { icon: "scales", baslik: t("onl.sc.r." + s.tur), neden: t("onl.sc.r.karar.n") };
    case "teslim": return s.ceza?.derece === 0 ? { icon: "scales", baslik: t("onl.sc.r.teslim"), neden: applyParams(t("onl.sc.r.teslim.n0"), [s.ceza.akce]) } : s.ceza ? m("teslim", "scales", [ad(t, "derece", String(s.ceza.derece)), s.ceza.akce, s.ceza.sicil], t("onl.sc.r.teslim.s")) : null;
    case "iz": {
      const iz = ad(t, "iz", s.iz ?? "");
      const r = s.cevap ? m("cozuldu", "check", [iz, ad(t, "c", s.cevap)]) : s.yaniltici ? m("uydurma", "eye") : s.elenen?.length ? m("elendi", "eye", [iz, s.elenen.map((c) => ad(t, "c", c)).join(", ")]) : m("delil", "eye");
      const sirada = izSirada();
      return sirada ? { ...r, sirada } : r;
    }
    case "kurgu": return s.tutan === s.toplam ? m("kurguTam", "scroll") : { icon: "scroll", baslik: t((s.toplam ?? 0) - (s.tutan ?? 0) === 1 ? "onl.sc.r.kurguEksik" : "onl.sc.r.kurguYok"), neden: applyParams(t("onl.sc.r.kurgu.n"), [s.toplam ?? 0, s.tutan ?? 0]) };
    case "dugum": return { icon: "star", baslik: t("onl.sc.r.dugum"), neden: `${ad(t, "dg", s.dugum ?? "")}. ${ad(t, "da", s.dugum ?? "")}` };
    default: return null;
  }
}
export function SonucKarti({ s, puanVar, onTamam }: { s: SonucMetni; puanVar: boolean; onTamam: () => void }) {
  const { t, rtl } = useI18n();
  return <Animated.View entering={belir()} accessibilityLiveRegion="polite">
    <Cerceve ic={{ padding: 16, gap: 12 }}>
      <KartBasi icon={s.icon} baslik={s.baslik} rtl={rtl} />
      <Yazi metin={s.neden} rtl={rtl} renk={C.parchment} boy={15.5} />
      {s.sirada ? <Yazi metin={s.sirada} rtl={rtl} /> : null}
      {puanVar ? <Yazi metin={t("onl.sc.r.yeniPuan")} rtl={rtl} renk={C.goldBright} /> : null}
      <AltinDugme etiket={t("onl.sc.tamam")} rtl={rtl} onPress={onTamam} />
    </Cerceve>
  </Animated.View>;
}

export function IlkKart({ rol, onTamam }: { rol: "gece" | "asayis"; onTamam: () => void }) {
  const { t, rtl } = useI18n();
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(201,162,78,0.4)", backgroundColor: "rgba(14,10,6,0.6)" }}>
    <View style={{ flex: 1 }}><Yazi metin={t("onl.sc.ilk." + rol)} rtl={rtl} boy={14} /></View>
    <Pressable accessibilityRole="button" accessibilityLabel={t("onl.sc.tamam")} onPress={() => { hap("tap"); onTamam(); }} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
      <GameIcon name="check" size={20} color={C.goldBright} />
    </Pressable>
  </View>;
}
