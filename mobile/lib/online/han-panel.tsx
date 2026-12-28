// Hanın alttan açılan panelleri: kişi, kime (ikram/armağan), butonlu eylem, şikâyet, handakiler, özel masa, çağırma,
// "daha fazlası", pano ve hanlar. Salon ve özel masa aynı panelleri kullanır (oda: han-oda.ts).
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { AltinDugme, CizgiDugme, ONL, hiza, yon } from "./ui";
import { AltPanel, Baslik2, Rozet } from "./yasam-ui";
import { SusluAd } from "./sus-ui";
import { useSus } from "./sus-defteri";
import { SART_EN_UZUN, SIKAYET_NEDENLERI, harfSayisi, tekSatir, type HanKarti, type HanOzeti, type Plaka, type SikayetNedeni } from "./han-veri";
import { EYLEM_IKON, Not, SecimOgesi } from "./han-ui";
import { ArmaganCekmecesi } from "./han-armagan";
import { OdaYuzu, YerPortresi } from "./han-yer-ui";
import { Simge, type HanSimgesi } from "./han-simge";
import { EYLEM_FORM, salondaGorulenler, type HanOda, type SecimEylemi } from "./han-oda";
import { oyuncuKimligiMi } from "./toplum-veri";
import { HanPanosu } from "./han-pano";
import { HanSecici, hanKartAdi } from "./han-secici";
import { CanliMasalar } from "./masa-oyun-ui";
import type { VitrinSatiri } from "./masa-oyun-veri";

const OTURANA: SecimEylemi[] = ["sozlesme", "ittifak", "meydanOku", "yemin", "ihbar"];
const MASA_KISI = 5;

const baslikStil = (rtl: boolean) => ({ fontFamily: F.display, fontSize: 17, color: C.parchment, textAlign: hiza(rtl), paddingEnd: 36 }) as const;
const notStil = (rtl: boolean) => ({ fontFamily: F.serifItalic, fontSize: 13.5, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }) as const;

/** Yuvarlak eylem: simge ve altında kısa ad. */
function Yuvar({ ikon, simge, ad, onPress, kapali = false, vurgu = false, uyari = false }: { ikon?: string; simge?: HanSimgesi; ad: string; onPress: () => void; kapali?: boolean; vurgu?: boolean; uyari?: boolean }) {
  const renk = vurgu ? "#2A190A" : uyari ? C.ember : C.goldBright;
  return <Pressable accessibilityRole="button" accessibilityLabel={ad} accessibilityState={{ disabled: kapali }} disabled={kapali} onPress={() => { hap("tap"); onPress(); }}
    style={({ pressed }) => ({ flex: 1, minWidth: 64, alignItems: "center", gap: 6, opacity: kapali ? 0.4 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
    <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: uyari ? "rgba(214,110,70,0.7)" : vurgu ? "#FFE9A8" : "rgba(226,182,90,0.6)", backgroundColor: vurgu ? "#E2B65A" : "rgba(14,10,6,0.6)" }}>
      {simge ? <Simge ad={simge} boyut={25} renk={renk} /> : <GameIcon name={ikon ?? "star"} size={23} color={renk} />}
    </View>
    <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 12, lineHeight: 15, color: C.parchment, textAlign: "center" }}>{ad}</Text>
  </Pressable>;
}
/** Menü satırı: simge, ad, isteğe bağlı alt satır ve sağda durum. */
function Satir({ ikon, simge, ad, alt, sag, rtl, kapali = false, anahtar, onPress }: { ikon?: string; simge?: HanSimgesi; ad: string; alt?: string; sag?: ReactNode; rtl: boolean; kapali?: boolean; anahtar?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole={anahtar === undefined ? "button" : "switch"} accessibilityState={{ disabled: kapali, ...(anahtar === undefined ? {} : { checked: anahtar }) }} accessibilityLabel={[ad, alt].filter(Boolean).join(". ")} disabled={kapali}
    onPress={() => { hap("tap"); onPress(); }} style={({ pressed }) => ({ flexDirection: yon(rtl), alignItems: "center", gap: 12, minHeight: 52, opacity: kapali ? 0.45 : pressed ? 0.7 : 1 })}>
    <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(226,182,90,0.12)" }}>
      {simge ? <Simge ad={simge} boyut={21} renk={C.goldBright} /> : <GameIcon name={ikon ?? "star"} size={19} color={C.goldBright} />}
    </View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14.5, color: C.parchment, textAlign: hiza(rtl) }}>{ad}</Text>
      {alt ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentDim, textAlign: hiza(rtl) }}>{alt}</Text> : null}
    </View>
    {anahtar === undefined ? sag : <View style={{ width: 46, height: 26, borderRadius: 13, padding: 3, backgroundColor: anahtar ? "#C9A24E" : "rgba(255,255,255,0.14)", alignItems: anahtar !== rtl ? "flex-end" : "flex-start" }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: anahtar ? "#FFF3CF" : "#A99A78" }} /></View>}
  </Pressable>;
}
/** Portre ızgarası: kişi seçmek için (kime, çağırma, handakiler). */
function KisiIzgarasi({ kisiler, secili, ben, rtl, onSec }: { kisiler: Plaka[]; ben?: string | null; secili?: ReadonlySet<string>; rtl: boolean; onSec: (p: Plaka) => void }) {
  return <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", rowGap: 12 }}>
    {kisiler.map((p) => <KisiKaresi key={p.hesap} p={p} ben={p.hesap === ben} secili={secili?.has(p.hesap)} onPress={() => onSec(p)} />)}
  </View>;
}
function KisiKaresi({ p, secili, ben, onPress }: { p: Plaka; ben?: boolean; secili?: boolean; onPress: () => void }) {
  const s = useSus(p.kisi);
  return <Pressable accessibilityRole="button" accessibilityLabel={p.ad} accessibilityState={{ selected: !!secili }} onPress={() => { hap("tap"); onPress(); }} style={({ pressed }) => ({ width: "25%", alignItems: "center", gap: 5, opacity: pressed ? 0.7 : 1 })}>
    <View style={{ borderRadius: 34, padding: 3, borderWidth: 2, borderColor: secili ? C.goldBright : "transparent" }}>
      <OdaYuzu p={p} boyut={52} ben={!!ben} sus={s} />
      {secili ? <View style={{ position: "absolute", right: 0, bottom: 0, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: C.goldBright }}><GameIcon name="check" size={12} color="#2A190A" /></View> : null}
    </View>
    <Text numberOfLines={1} style={{ maxWidth: 78, fontFamily: F.serif, fontSize: 13, color: secili ? C.goldBright : C.parchment, textAlign: "center" }}>{p.ad}</Text>
  </Pressable>;
}

function KisiPaneli({ oda }: { oda: HanOda }) {
  const { t, rtl, kisi, ben, masa, m, ses, acik, d, toplum } = oda;
  const router = useRouter();
  const [onay, setOnay] = useState<null | "at" | "engelle">(null);
  useEffect(() => setOnay(null), [kisi?.hesap]);
  const benim = !!kisi && kisi.hesap === ben, i = kisi ? oda.isaretBul(kisi) : null;
  const oturur = !!kisi && oda.oturanlar.some((p) => p.hesap === kisi.hesap), sira = kisi && masa ? masa.sira.findIndex((p) => p.hesap === kisi.hesap) : -1;
  const id = kisi?.kisi && oyuncuKimligiMi(kisi.kisi) ? kisi.kisi : null, bag = id ? toplum.profil(id)?.bag ?? null : null;
  const korunan = !!kisi?.hanci && !oda.hanciBen, sozVerir = oda.yonetir || oda.basBen;
  const git = (yol: string) => { oda.kartKapat(); router.push(yol as never); };
  const yap = (is: () => unknown) => () => { is(); oda.kartKapat(); };
  return <AltPanel acik={!!kisi} onKapat={oda.kartKapat} etiket={kisi ? (benim ? t("onl.han.kendiKoltugun") : kisi.ad) : ""} rtl={rtl} t={t}>
    {kisi && i ? <>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 16, paddingEnd: 36, paddingTop: 6 }}>
        <YerPortresi p={kisi} boyut={68} ben={benim} i={i} dinle={ses.duzeyDinle} mikGoster={oturur} />
        <View accessibilityRole="header" style={{ flex: 1, gap: 7 }}>
          <SusluAd id={kisi.kisi} ad={kisi.ad} satir={2} stil={{ fontFamily: F.display, fontSize: 18, color: benim ? C.goldBright : C.parchment, textAlign: hiza(rtl) }} />
          <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 6 }}>
            {typeof kisi.nam === "number" ? <Rozet icon="medal" metin={applyParams(t("onl.han.isaret.nam"), [kisi.nam])} renk={C.goldBright} /> : null}
            {i.bas && !oda.salon ? <Rozet icon="crown" metin={t("onl.han.masaBasi")} renk={C.goldBright} /> : null}
            {i.hanci ? <Rozet icon="house" metin={t("onl.han.isaret.hanci")} renk={C.goldBright} /> : null}
            {i.ozan ? <Rozet icon="lyre" metin={t("onl.han.isaret.ozan")} renk={C.goldBright} /> : null}
            {i.mudavim ? <Rozet icon="amphora" metin={t("onl.han.isaret.mudavim")} renk={C.sage} /> : null}
            {!oturur && sira < 0 ? <Rozet metin={t("onl.sl.dinliyor")} renk={C.parchmentMuted} /> : null}
            {sira >= 0 ? <Rozet icon="hourglass" metin={applyParams(t("onl.han.isaret.sirada"), [sira + 1])} /> : null}
            {i.soz ? <Rozet icon="star" metin={t("onl.han.isaret.soz")} renk={C.goldBright} /> : null}
            {i.ses === "kesik" ? <Rozet icon="speaker" metin={t("onl.ses.plaka.kesik")} renk={C.ember} /> : null}
          </View>
        </View>
      </View>

      {benim ? <View style={{ flexDirection: yon(rtl), gap: 8 }}>
        <Yuvar ikon="hood" ad={t("onl.sl.kunye")} onPress={() => git("/online/oyuncu/ben")} />
        {oturur && ses.gorunur ? <Yuvar simge={ses.mik ? "mik" : "mikKapali"} ad={t(ses.mik ? "onl.ses.mikKapat" : "onl.ses.mikAc")} vurgu={ses.mik} kapali={!acik || oda.benKesik || oda.susturuldu} onPress={yap(ses.mikDegistir)} /> : null}
        {!oda.salon && oturur ? <Yuvar ikon={EYLEM_IKON.yemin} ad={t("onl.han.eylem.yemin")} kapali={!acik} onPress={() => oda.eylemAc("yemin")} /> : null}
        {oturur || sira >= 0 ? <Yuvar ikon="walk" ad={t("onl.sl.kendinKalk")} kapali={!acik} onPress={yap(m.kalk)} /> : null}
      </View> : <>
        <View style={{ flexDirection: yon(rtl), gap: 8 }}>
          <Yuvar ikon="hood" ad={t("onl.sl.kunye")} kapali={!id} onPress={() => { if (id) git(`/online/oyuncu/${id}`); }} />
          <Yuvar ikon="family" ad={t(bag === "dost" ? "onl.sl.dostun" : bag === "istekGonderildi" ? "onl.sl.dostBekliyor" : bag === "istekGeldi" ? "onl.tp.dostluk.kabul" : "onl.sl.dost")} kapali={!id || bag === "dost" || bag === "istekGonderildi" || !!toplum.islem?.startsWith("dostluk")} onPress={() => { if (id) void oda.dostlukIste(id); }} />
          <Yuvar simge="armagan" vurgu ad={t("onl.sl.armagan")} kapali={!acik || (!oda.salon && !oda.oturuyor)} onPress={() => oda.armaganAc("debdebe", kisi.hesap)} />
          <Yuvar simge="ikram" ad={t("onl.sl.ikram")} kapali={!acik || (!oda.salon && !oda.oturuyor)} onPress={() => oda.armaganAc("ikram", kisi.hesap)} />
        </View>

        {!oda.salon && oda.oturuyor ? <>
          <Baslik2 metin={t("onl.sl.muhabbet")} rtl={rtl} ust={2} />
          <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
            {(oturur ? OTURANA : (["ihbar"] as SecimEylemi[])).map((e) => <View key={e} style={{ width: "47%", flexGrow: 1 }}>
              <CizgiDugme etiket={t("onl.han.eylem." + e)} icon={EYLEM_IKON[e]} rtl={rtl} kucuk kapali={!acik || (e === "meydanOku" && !!masa?.ayar.kavgaYasak)} onPress={() => oda.eylemAc(e, kisi.hesap)} />
            </View>)}
          </View>
          {masa?.ayar.kavgaYasak && oturur ? <Text style={[notStil(rtl), { color: C.ember }]}>{t("onl.han.kavgaYasakNot")}</Text> : null}
        </> : null}

        {i.soz && sozVerir ? <View style={{ flexDirection: yon(rtl), gap: 8 }}>
          <View style={{ flex: 1 }}><AltinDugme esit etiket={t("onl.ses.sozVer")} icon="star" rtl={rtl} kapali={!acik || !oda.bosVar} onPress={yap(() => m.sozVer(kisi.hesap))} /></View>
          <View style={{ flex: 1 }}><CizgiDugme esit etiket={t("onl.ses.reddet")} rtl={rtl} kapali={!acik} onPress={yap(() => m.sozVer(kisi.hesap, false))} /></View>
        </View> : null}

        {korunan && oda.yonetir ? <Text style={notStil(rtl)}>{t("onl.han.hanci.korunanNot")}</Text> : null}
        {oda.yonetir && !korunan ? <>
          <Baslik2 metin={t(oda.hanciBen ? "onl.han.hanci.baslik" : "onl.han.moderasyon")} rtl={rtl} ust={2} />
          {onay === "at" ? <View style={{ gap: 8 }}>
            <Text accessibilityRole="alert" style={[notStil(rtl), { color: C.ember }]}>{`${applyParams(t(oda.salon ? "onl.sl.cikarOnay" : "onl.han.atOnay"), [kisi.ad])} ${t(oda.salon ? "onl.sl.cikarNot" : oda.hanciBen ? "onl.han.hanci.atNot" : "onl.han.atNot")}`}</Text>
            <View style={{ flexDirection: yon(rtl), gap: 8 }}>
              <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.han.vazgec")} rtl={rtl} kucuk onPress={() => setOnay(null)} /></View>
              <View style={{ flex: 1 }}><CizgiDugme etiket={t(oda.salon ? "onl.sl.cikar" : "onl.han.masadanCikar")} icon="walk" rtl={rtl} kucuk yikici kapali={!acik} onPress={yap(() => m.at(kisi.hesap))} /></View>
            </View>
          </View> : <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
            {ses.gorunur && oturur ? <View style={{ width: "47%", flexGrow: 1 }}>{ses.kesik(kisi.hesap)
              ? <CizgiDugme etiket={t("onl.ses.sesiniAc")} icon="speaker" rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.sesAc(kisi.hesap))} />
              : <CizgiDugme etiket={t("onl.sl.sesiniKes")} icon="speaker" rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.sesKapat(kisi.hesap))} />}</View> : null}
            {!oda.salon && oda.basBen && sira >= 0 ? <View style={{ width: "47%", flexGrow: 1 }}><CizgiDugme etiket={t("onl.han.oneAl")} icon="hourglass" rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.oneAl(kisi.hesap))} /></View> : null}
            {!oda.salon && oda.basBen && masa?.ayar.tur === "ozel" ? <View style={{ width: "47%", flexGrow: 1 }}>{masa.ayar.davet?.includes(kisi.hesap)
              ? <CizgiDugme etiket={t("onl.han.davetKaldir")} icon="ring" rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.davet(kisi.hesap, true))} />
              : <CizgiDugme etiket={t("onl.han.davetEt")} icon="ring" rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.davet(kisi.hesap))} />}</View> : null}
            <View style={{ width: "47%", flexGrow: 1 }}><CizgiDugme etiket={t(oda.salon ? "onl.sl.cikar" : "onl.han.masadanCikar")} icon="walk" rtl={rtl} kucuk kapali={!acik} onPress={() => setOnay("at")} /></View>
          </View>}
        </> : null}

        {onay === "engelle" && id ? <View style={{ gap: 8 }}>
          <Text accessibilityRole="alert" style={[notStil(rtl), { color: C.ember }]}>{t("onl.tp.engel.engelleAlt")}</Text>
          <View style={{ flexDirection: yon(rtl), gap: 8 }}>
            <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.han.vazgec")} rtl={rtl} kucuk onPress={() => setOnay(null)} /></View>
            <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sl.engelle")} icon="shield" rtl={rtl} kucuk yikici kapali={!!toplum.islem} onPress={() => { void oda.engelle(id); }} /></View>
          </View>
        </View> : <View style={{ flexDirection: yon(rtl), gap: 8 }}>
          <View style={{ flex: 1 }}>{d.sessiz.includes(kisi.hesap)
            ? <CizgiDugme esit etiket={t("onl.sl.sesAc")} rtl={rtl} kucuk kapali={!acik} onPress={yap(() => m.susturKaldir(kisi.hesap))} />
            : <CizgiDugme esit etiket={t("onl.sl.sustur")} rtl={rtl} kucuk kapali={!acik} onPress={yap(() => { if (m.sustur(kisi.hesap)) oda.setBilgi(t("onl.han.sessizNot")); })} />}</View>
          {id ? <View style={{ flex: 1 }}><CizgiDugme esit etiket={t("onl.sl.engelle")} rtl={rtl} kucuk onPress={() => setOnay("engelle")} /></View> : null}
          <View style={{ flex: 1 }}><CizgiDugme esit etiket={t("onl.sl.bildir")} rtl={rtl} kucuk onPress={() => oda.panelAc("rapor", kisi.hesap)} /></View>
        </View>}
      </>}
    </> : null}
  </AltPanel>;
}

function Hata({ oda }: { oda: HanOda }) {
  const metin = oda.panelHata ?? (oda.d.hata && oda.d.bag !== "kapandi" ? oda.hata(oda.d.hata.kod) : null);
  return metin ? <Text accessibilityRole="alert" style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.ember, textAlign: hiza(oda.rtl) }}>{metin}</Text> : null;
}

function EylemPaneli({ oda }: { oda: HanOda }) {
  const { t, rtl, eylemTur: tur, hedef, masa } = oda, acik = oda.panel === "eylem";
  const [sart, setSart] = useState("");
  useEffect(() => { if (acik) setSart(""); }, [acik, tur, hedef?.hesap]);
  const masada = !hedef || !!oda.plakaBul(hedef.hesap), yasak = tur === "meydanOku" && !!masa?.ayar.kavgaYasak, uzun = harfSayisi(tekSatir(sart)) > SART_EN_UZUN;
  return <AltPanel acik={acik} onKapat={() => oda.setPanel(null)} etiket={t("onl.han.eylem." + tur)} rtl={rtl} t={t}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingEnd: 36 }}>
      <GameIcon name={EYLEM_IKON[tur] ?? "scroll"} size={20} color={C.goldBright} />
      <Text accessibilityRole="header" numberOfLines={2} style={{ flex: 1, fontFamily: F.display, fontSize: 17, color: C.parchment, textAlign: hiza(rtl) }}>{hedef ? applyParams(t("onl.han.eylemBaslik"), [t("onl.han.eylem." + tur), hedef.ad]) : t("onl.han.eylem." + tur)}</Text>
    </View>
    <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.han.eylemAcik." + tur)}</Text>
    {tur === "meydanOku" ? <Text style={[notStil(rtl), yasak ? { color: C.ember } : null]}>{t(yasak ? "onl.han.kavgaYasakNot" : "onl.han.meydanSart")}</Text> : null}
    {tur === "yemin" ? <Text style={notStil(rtl)}>{t(oda.o.yerlesim?.ben.muhurlu ? "onl.han.yeminMuhurlu" : "onl.han.yeminMuhursuz")}</Text> : null}
    {EYLEM_FORM[tur].sart ? <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1, color: C.gold, textAlign: hiza(rtl) }}>{t("onl.han.sart")}</Text>
      <TextInput value={sart} onChangeText={(v) => setSart(v.replace(/[\r\n]+/g, " "))} multiline maxLength={SART_EN_UZUN * 2} accessibilityLabel={t("onl.han.sart")} placeholder={t("onl.han.sartIpucu." + tur)} placeholderTextColor={C.parchmentMuted}
        style={{ minHeight: 64, borderRadius: 8, borderWidth: 1, borderColor: ONL.frameHi, backgroundColor: "rgba(14,10,6,0.9)", color: C.parchment, fontFamily: F.serif, fontSize: 15.5, padding: 10, textAlign: hiza(rtl), textAlignVertical: "top" }} />
      <Text style={{ fontFamily: F.serif, fontSize: 12, color: uzun ? C.ember : C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.han.harfKaldi"), [Math.max(0, SART_EN_UZUN - harfSayisi(tekSatir(sart))), SART_EN_UZUN])}</Text>
    </View> : null}
    <Not metin={applyParams(t("onl.han.kayitNotu"), [oda.oturanlar.length])} rtl={rtl} icon="scroll-open" />
    {!masada && hedef ? <Text style={notStil(rtl)}>{applyParams(t("onl.han.ag.hedefGitti"), [hedef.ad])}</Text> : null}
    <Hata oda={oda} />
    <AltinDugme etiket={t("onl.han.eylem." + tur)} icon={EYLEM_IKON[tur]} rtl={rtl} bekliyor={oda.bekliyor}
      kapali={!oda.oturuyor || !masada || (EYLEM_FORM[tur].hedef === "zorunlu" && !hedef) || yasak || (EYLEM_FORM[tur].sart && (!tekSatir(sart) || uzun))} onPress={() => { void oda.eylemGonder(sart); }} />
  </AltPanel>;
}

function RaporPaneli({ oda }: { oda: HanOda }) {
  const { t, rtl, hedef } = oda, acik = oda.panel === "rapor";
  const [neden, setNeden] = useState<SikayetNedeni>("kufur"), [aciklama, setAciklama] = useState("");
  useEffect(() => { if (acik) setAciklama(""); }, [acik, hedef?.hesap]);
  return <AltPanel acik={acik} onKapat={() => { oda.setPanel(null); oda.setRaporBekliyor(false); }} etiket={t("onl.han.sikayet")} rtl={rtl} t={t}>
    <Text accessibilityRole="header" style={baslikStil(rtl)}>{hedef ? applyParams(t("onl.han.sikayetBaslik"), [hedef.ad]) : t("onl.han.sikayet")}</Text>
    <View style={{ gap: 6 }}>{SIKAYET_NEDENLERI.map((n) => <SecimOgesi key={n} bicim="satir" metin={t("onl.han.neden." + n)} secili={neden === n} rtl={rtl} onPress={() => setNeden(n)} />)}</View>
    <TextInput value={aciklama} onChangeText={setAciklama} multiline maxLength={200} accessibilityLabel={t("onl.han.aciklama")} placeholder={t("onl.han.aciklama")} placeholderTextColor={C.parchmentMuted}
      style={{ minHeight: 60, borderRadius: 8, borderWidth: 1, borderColor: ONL.frameHi, backgroundColor: "rgba(14,10,6,0.9)", color: C.parchment, fontFamily: F.serif, fontSize: 15.5, padding: 10, textAlign: hiza(rtl), textAlignVertical: "top" }} />
    <Not metin={t("onl.han.sikayetNot")} rtl={rtl} icon="shield" />
    <Hata oda={oda} />
    <AltinDugme etiket={t("onl.han.sikayetGonder")} icon="shield" rtl={rtl} bekliyor={oda.raporBekliyor} kapali={!oda.acik} onPress={() => oda.raporGonder(neden, aciklama)} />
  </AltPanel>;
}

/** Bütün odalarda ortak paneller. */
export function OrtakPaneller({ oda }: { oda: HanOda }) {
  const { t, rtl } = oda, digerleri = oda.kisiler.filter((p) => p.hesap !== oda.ben), ikram = oda.sekme === "ikram";
  const baskalari = oda.oturanlar.filter((p) => p.hesap !== oda.ben).length;
  return <>
    <KisiPaneli oda={oda} />
    <EylemPaneli oda={oda} />
    <RaporPaneli oda={oda} />
    <AltPanel acik={oda.panel === "kime"} onKapat={() => oda.setPanel(null)} etiket={t(ikram ? "onl.sl.kimeIkram" : "onl.sl.kimeArmagan")} rtl={rtl} t={t}>
      <Text accessibilityRole="header" style={baslikStil(rtl)}>{t(ikram ? "onl.sl.kimeIkram" : "onl.sl.kimeArmagan")}</Text>
      {digerleri.length ? <KisiIzgarasi kisiler={digerleri} rtl={rtl} onSec={(p) => oda.armaganAc(oda.sekme, p.hesap)} /> : <Text style={notStil(rtl)}>{t("onl.sl.kimseYok")}</Text>}
      {ikram ? <>
        <CizgiDugme etiket={t("onl.sl.ziyafet")} icon="bread" rtl={rtl} kapali={!oda.acik || oda.bekliyor || !oda.oturuyor || baskalari < 2} onPress={() => { void oda.ziyafetVer(); }} />
        <Text style={notStil(rtl)}>{!oda.oturuyor || baskalari < 2 ? t("onl.sl.ziyafetNot") : t("onl.han.ziyafetNot")}</Text>
      </> : null}
      <Hata oda={oda} />
    </AltPanel>
    <ArmaganCekmecesi acik={oda.panel === "armagan"} oturum={oda.panelNo} ilkSekme={oda.sekme} onKapat={() => oda.setPanel(null)} hedef={oda.hedef} hedefMasada={!!oda.hedef && !!oda.plakaBul(oda.hedef.hesap)} masa={oda.no} istemci={oda.istemci}
      menu={oda.menu} onMenu={oda.onMenu} para={oda.o.yerlesim?.ben.para} oturuyor={oda.salon || oda.oturuyor} rtl={rtl} t={t} han={oda.hanNo} onSonuc={oda.armaganSonucu} onDene={oda.armaganDene} />
  </>;
}

/** Salonun panelleri: handakiler, özel masa (kur ya da geç), daha fazlası, pano, hanlar. */
export function SalonPanelleri({ oda, ozet, hanlar, kartSirasi, turAdi, vitrin, onHan, onMasa, onSahip, onSaz }: {
  oda: HanOda; ozet: HanOzeti | null; hanlar: HanKarti[]; kartSirasi: number[]; turAdi: string | null; vitrin: VitrinSatiri[]; onHan: (no: number) => void; onMasa: (no: number, ek?: string, han?: number) => void; onSahip: (id: string) => void; onSaz: () => void;
}) {
  const { t, rtl } = oda, kapat = () => oda.setPanel(null);
  const [secili, setSecili] = useState<ReadonlySet<string>>(new Set());
  const [hepsi, setHepsi] = useState(false);
  useEffect(() => { if (oda.panel === "masa") { setSecili(new Set()); setHepsi(false); } }, [oda.panel]);
  const digerleri = oda.kisiler.filter((p) => p.hesap !== oda.ben);
  const degistir = (p: Plaka) => setSecili((s) => { const y = new Set(s); if (!y.delete(p.hesap) && y.size < MASA_KISI) y.add(p.hesap); return y; });
  const davet = [...secili].filter((h) => oda.plakaBul(h));
  // Yalnız insanın olduğu ya da davetli olunan masa görünür; girilebilen önde.
  const tum = ozet?.masalar.filter((m) => m.ayar.acik) ?? [];
  const satirlar = tum.filter((m) => m.oturan > 0 || m.davetli).sort((p, q) => Number(p.ayar.tur === "ozel" && !p.davetli) - Number(q.ayar.tur === "ozel" && !q.davetli)).slice(0, 5);
  return <>
    <AltPanel acik={oda.panel === "kisiler"} onKapat={kapat} etiket={t("onl.sl.handakiler")} rtl={rtl} t={t}>
      <Text accessibilityRole="header" style={baslikStil(rtl)}>{`${t("onl.sl.handakiler")} · ${oda.toplam}`}</Text>
      {oda.oturanlar.length ? <><Baslik2 metin={t("onl.sl.konusanlar")} rtl={rtl} ust={2} /><KisiIzgarasi ben={oda.ben} kisiler={oda.oturanlar} rtl={rtl} onSec={(p) => oda.kartAc(p.hesap)} /></> : null}
      {oda.dinleyenler.length ? <><Baslik2 metin={t("onl.sl.dinleyenler")} rtl={rtl} ust={2} /><KisiIzgarasi ben={oda.ben} kisiler={oda.dinleyenler} rtl={rtl} onSec={(p) => oda.kartAc(p.hesap)} /></> : null}
    </AltPanel>

    <AltPanel acik={oda.panel === "masa"} onKapat={kapat} etiket={t("onl.sl.ozelMasa")} rtl={rtl} t={t}>
      {satirlar.length ? <>
        <Text accessibilityRole="header" style={baslikStil(rtl)}>{t("onl.sl.masalar")}</Text>
        <View>{satirlar.map((m) => {
          const oyun = vitrin.find((v) => v.masa === m.no), kapali = m.ayar.tur === "ozel" && !m.davetli;
          return <Satir key={m.no} simge="masa" rtl={rtl} ad={applyParams(t("onl.sl.masaSatiri"), [m.no])}
            alt={[`${m.oturan}/${ozet?.koltuk ?? 6}`, m.tanidik ? applyParams(t("onl.han.tanidikVar"), [m.tanidik]) : null, m.davetli ? t("onl.sl.davetlisin") : kapali ? t("onl.sl.yalnizDavet") : null, m.ayar.kilitli ? t("onl.han.kilitli") : null, oyun ? t("onl.mo.oyun." + oyun.oyun) : null].filter(Boolean).join(" · ")}
            kapali={kapali} sag={kapali ? <GameIcon name="shield" size={16} color={C.parchmentMuted} /> : <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldBright }}>{t("onl.sl.git")}</Text>}
            onPress={() => { kapat(); onMasa(m.no, oyun?.katilabilir ? "&oyun=katil" : m.oturan < (ozet?.koltuk ?? 6) ? "&otur=1" : ""); }} />;
        })}</View>
      </> : null}
      <Text accessibilityRole="header" style={baslikStil(rtl)}>{t("onl.sl.masaKur")}</Text>
      <Text style={notStil(rtl)}>{t("onl.sl.masaKurNot")}</Text>
      {digerleri.length ? <><Baslik2 metin={t("onl.sl.kimiCagir")} rtl={rtl} ust={0} />{hepsi ? <ScrollView nestedScrollEnabled style={{ maxHeight: 310, marginHorizontal: -8 }} contentContainerStyle={{ paddingTop: 10, paddingHorizontal: 8 }}><KisiIzgarasi kisiler={digerleri} secili={secili} rtl={rtl} onSec={degistir} /></ScrollView> : <KisiIzgarasi kisiler={digerleri.slice(0, 8)} secili={secili} rtl={rtl} onSec={degistir} />}{digerleri.length > 8 && !hepsi ? <CizgiDugme etiket={applyParams(t("onl.sl.hepsi"), [digerleri.length])} icon="family" rtl={rtl} kucuk onPress={() => setHepsi(true)} /> : null}</> : null}
      <Hata oda={oda} />
      <AltinDugme etiket={davet.length ? applyParams(t("onl.sl.kurN"), [davet.length]) : t("onl.sl.masaKur")} icon="ring" rtl={rtl} bekliyor={oda.bekliyor} kapali={!oda.acik} onPress={() => { void oda.masaKur(davet).then((n) => { if (n !== null) onMasa(n, "&otur=1"); }); }} />
    </AltPanel>

    <AltPanel acik={oda.panel === "daha"} onKapat={kapat} etiket={t("onl.sl.daha")} rtl={rtl} t={t}>
      <View style={{ paddingTop: 4 }}>
        {oda.d.ben?.ozan ? <Satir simge="saz" ad={t("onl.sl.sazCal")} rtl={rtl} kapali={!oda.acik || !oda.oturuyor} onPress={() => { kapat(); onSaz(); }} /> : null}
        <Satir ikon="scroll-open" ad={t("onl.sl.pano")} rtl={rtl} onPress={() => oda.panelAc("pano")} />
        <Satir simge="zar" ad={t("onl.mo.vitrin.baslik")} rtl={rtl} onPress={() => oda.panelAc("oyunlar")} />
        {hanlar.length > 1 ? <Satir ikon="house" ad={t("onl.sl.hanlar")} rtl={rtl} onPress={() => oda.panelAc("hanlar")} /> : null}
        <Satir simge="kisiler" ad={t("onl.sl.handakiler")} rtl={rtl} onPress={() => oda.panelAc("kisiler")} />
        {oda.ses.gorunur && !oda.oturuyor && (oda.masa?.ayar.kilitli || oda.sozIstedim) ? <Satir ikon="star" ad={t(oda.sozIstedim ? "onl.ses.sozGeri" : "onl.ses.sozIste")} rtl={rtl} kapali={!oda.acik} onPress={() => { kapat(); if (oda.sozIstedim) oda.m.sozGeri(); else oda.m.sozIste(); }} /> : null}
        {oda.oturuyor ? <Satir ikon="walk" ad={t("onl.sl.kendinKalk")} rtl={rtl} kapali={!oda.acik} onPress={() => { kapat(); oda.m.kalk(); }} /> : null}
        {oda.hanciBen ? <Satir ikon="shield" ad={t("onl.sl.kilitle")} rtl={rtl} anahtar={!!oda.masa?.ayar.kilitli} kapali={!oda.acik || oda.kilitBekle} onPress={oda.kilitle} /> : null}
      </View>
      {oda.hanciBen ? <Text style={notStil(rtl)}>{t("onl.han.hanci.not")}</Text> : null}
      <Text style={notStil(rtl)}>{t("onl.sl.notSohbet")}</Text>
    </AltPanel>

    <AltPanel acik={oda.panel === "pano"} onKapat={kapat} etiket={t("onl.sl.pano")} rtl={rtl} t={t}>{oda.panel === "pano" ? <HanPanosu istemci={oda.istemci} /> : null}</AltPanel>

    <AltPanel acik={oda.panel === "oyunlar"} onKapat={kapat} etiket={t("onl.mo.vitrin.baslik")} rtl={rtl} t={t}>
      {oda.panel === "oyunlar" ? <CanliMasalar hanlar={hanlar} turAdi={turAdi} etkin rtl={rtl} t={t} onAc={(h, masa, katil) => { kapat(); onMasa(masa, katil ? "&oyun=katil" : "", h); }} /> : null}
    </AltPanel>

    <AltPanel acik={oda.panel === "hanlar"} onKapat={kapat} etiket={t("onl.sl.hanlar")} rtl={rtl} t={t}>
      {turAdi && hanlar.length > 1 ? <HanSecici hanlar={hanlar} sira={kartSirasi} secili={oda.hanNo} turAdi={turAdi} rtl={rtl} t={t} onSec={(n) => { kapat(); onHan(n); }} onSahip={(id) => { kapat(); onSahip(id); }} />
        : <Text style={baslikStil(rtl)}>{hanlar[0] && turAdi ? hanKartAdi(hanlar[0], turAdi, t) : turAdi ?? ""}</Text>}
    </AltPanel>
  </>;
}

/** Özel masanın panelleri: salondan çağırma ve masa düzeni. */
export function MasaPanelleri({ oda }: { oda: HanOda }) {
  const { t, rtl, masa, m } = oda, kapat = () => oda.setPanel(null);
  const [secili, setSecili] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => { if (oda.panel === "cagir") setSecili(new Set()); }, [oda.panel]);
  const adaylar = salondaGorulenler(oda.hanNo).filter((p) => !oda.plakaBul(p.hesap)).slice(0, 24);
  const bos = masa?.koltuklar.filter((p) => !p).length ?? 0;
  const degistir = (p: Plaka) => setSecili((s) => { const y = new Set(s); if (!y.delete(p.hesap) && y.size < Math.min(MASA_KISI, bos)) y.add(p.hesap); return y; });
  const ayar = masa?.ayar;
  return <>
    <AltPanel acik={oda.panel === "cagir"} onKapat={kapat} etiket={t("onl.sl.cagir")} rtl={rtl} t={t}>
      <Text accessibilityRole="header" style={baslikStil(rtl)}>{t("onl.sl.kimiCagir")}</Text>
      {adaylar.length ? <KisiIzgarasi kisiler={adaylar} secili={secili} rtl={rtl} onSec={degistir} /> : <Text style={notStil(rtl)}>{t("onl.sl.kimseYok")}</Text>}
      <Hata oda={oda} />
      {adaylar.length ? <AltinDugme etiket={applyParams(t("onl.sl.cagirN"), [secili.size])} icon="ring" rtl={rtl} bekliyor={oda.bekliyor} kapali={!oda.acik || !secili.size} onPress={() => { void oda.masayaCagir([...secili]); }} /> : null}
    </AltPanel>
    <AltPanel acik={oda.panel === "daha"} onKapat={kapat} etiket={t("onl.sl.daha")} rtl={rtl} t={t}>
      <View style={{ paddingTop: 4 }}>
        <Satir simge="arti" ad={t("onl.sl.cagir")} rtl={rtl} kapali={!oda.acik || !oda.oturuyor || !bos} onPress={() => oda.panelAc("cagir")} />
        {oda.ses.gorunur && !oda.oturuyor ? <Satir ikon="star" ad={t(oda.sozIstedim ? "onl.ses.sozGeri" : "onl.ses.sozIste")} rtl={rtl} kapali={!oda.acik} onPress={() => { kapat(); if (oda.sozIstedim) m.sozGeri(); else m.sozIste(); }} /> : null}
        {oda.oturuyor ? <Satir ikon={EYLEM_IKON.yemin} ad={t("onl.han.eylem.yemin")} rtl={rtl} kapali={!oda.acik} onPress={() => oda.eylemAc("yemin")} /> : null}
        {oda.oturuyor || oda.siradaYer >= 0 ? <Satir ikon="walk" ad={t("onl.sl.kendinKalk")} rtl={rtl} kapali={!oda.acik} onPress={() => { kapat(); m.kalk(); }} /> : null}
      </View>
      {ayar && (oda.basBen || oda.hanciBen) ? <>
        <Baslik2 metin={t(oda.basBen ? "onl.sl.masaDuzeni" : "onl.han.hanci.baslik")} rtl={rtl} ust={0} />
        <View>
          {oda.basBen ? <Satir simge="masa" ad={t("onl.han.ayar.ozel")} rtl={rtl} anahtar={ayar.tur === "ozel"} kapali={!oda.acik} onPress={() => m.ayar({ tur: ayar.tur === "ozel" ? "acik" : "ozel" })} /> : null}
          <Satir ikon="shield" ad={t("onl.han.ayar.kilitli")} rtl={rtl} anahtar={!!ayar.kilitli} kapali={!oda.acik || oda.kilitBekle || (!!ayar.hk && !oda.hanciBen)} onPress={oda.kilitle} />
          {oda.basBen ? <Satir simge="mik" ad={t("onl.han.ayar.sesli")} rtl={rtl} anahtar={!!ayar.sesli} kapali={!oda.acik} onPress={() => m.ayar({ sesli: !ayar.sesli })} /> : null}
          {oda.basBen ? <Satir ikon="crossed-swords" ad={t("onl.han.ayar.kavgaYasak")} rtl={rtl} anahtar={!!ayar.kavgaYasak} kapali={!oda.acik} onPress={() => m.ayar({ kavgaYasak: !ayar.kavgaYasak })} /> : null}
        </View>
        <Text style={notStil(rtl)}>{t(oda.hanciBen ? "onl.han.hanci.kilitNot" : ayar.hk ? "onl.han.hanci.kilitliNot" : "onl.han.ayarNot")}</Text>
      </> : null}
      <Text style={notStil(rtl)}>{`${t("onl.sl.notSohbet")} ${t("onl.han.notKayit")}`}</Text>
    </AltPanel>
  </>;
}
