// Özel masa: salonla aynı dil, daha yakın. Ortada sofra ve çevresinde altı yer; altında sohbet ya da masa oyunu (Çanak
// Zarı, Dokuz Taş). Yemin, sözleşme, ittifak, ihbar ve meydan okuma kişiye dokununca açılır. Geri düğmesi salona döner.
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { applyParams, useI18n } from "../../../lib/i18n";
import { C, F } from "../../../lib/theme";
import { OnlineYakinda } from "../../../lib/online-yakinda";
import { OnlineKapisi } from "../../../lib/online/durum";
import { onlineEkranAcik } from "../../../lib/online/kapi";
import { geriGit, hiza } from "../../../lib/online/ui";
import { hanNoCoz, seciliKart, useHanIstemci, type HanOzeti } from "../../../lib/online/han-veri";
import { hanKartAdi } from "../../../lib/online/han-secici";
import { hanHavasi } from "../../../lib/online/han-ic";
import { HanMekani, useHanIsigi } from "../../../lib/online/han-mekan";
import { AtesBaglami, Beliren, DinleyenSirasi, MasaDuzeni, masaAlti, masaSirasiNoktasi, masaYerNoktasi, yerleriDiz } from "../../../lib/online/han-yer-ui";
import { useHanOda } from "../../../lib/online/han-oda";
import { IkramUcusu, OdaAlti, Serit, mikDugmesi } from "../../../lib/online/han-sohbet";
import { DurumSatiri, OdaBasi } from "../../../lib/online/han-bas";
import { MasaPanelleri, OrtakPaneller } from "../../../lib/online/han-panel";
import { MasaOyunPaneli, OyunSecici } from "../../../lib/online/masa-oyun-ui";
import { useOzelMasaSesi } from "../../../lib/ses-insan-kanca";
import { OdaPerdesi, OturPaneli } from "../../../lib/online/han-ozel";
import { CizgiDugme } from "../../../lib/online/ui";
import type { Dil } from "../../../lib/online/protokol";
import { handaGece } from "../han";

const tek = (p: string | string[] | undefined) => (Array.isArray(p) ? p[0] : p);
function masaNo(param: string | undefined): number {
  const n = Number(param);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : 1;
}

function MasaEkran() {
  const router = useRouter(), ins = useSafeAreaInsets(), { width: en, height: boy } = useWindowDimensions();
  const { lang } = useI18n();
  const p = useLocalSearchParams<{ masa?: string; han?: string; otur?: string; pay?: string; oyun?: string }>();
  const no = masaNo(tek(p.masa)), hanNo = hanNoCoz(tek(p.han));
  const istemci = useHanIstemci(hanNo);
  const [ozet, setOzet] = useState<HanOzeti | null>(null);
  const oda = useHanOda({ no, hanNo, salon: false, ozet });
  const { t, rtl, d, m, masa, ben, o } = oda;
  useEffect(() => {
    let iptal = false;
    if (o.profil) void istemci.han(lang as Dil).then((s) => { if (!iptal && s.ok) setOzet(s.deger); });
    return () => { iptal = true; };
  }, [istemci, lang, o.profil?.hesapId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Masayı kuran ya da çağrılan gelir gelmez oturur (tek deneme). Payı salondaki düğmede gördüyse sorulmaz.
  const oturNiyeti = useRef(tek(p.otur) === "1");
  useEffect(() => { if (oturNiyeti.current && oda.acik) { oturNiyeti.current = false; if (!oda.oturuyor) oda.otur(undefined, Number(tek(p.pay)) || 0); } }, [oda.acik]); // eslint-disable-line react-hooks/exhaustive-deps

  const ozel = masa?.ayar.tur === "ozel", davetli = !!ben && !!masa?.ayar.davet?.includes(ben);
  useOzelMasaSesi(ozel);
  // Masa sohbetle açılır. Oyunu açan ya da katılan tahtayı görür, istemeyen sohbette kalır; oyun kapanınca sofraya dönülür.
  const [oyunda, setOyunda] = useState(tek(p.oyun) === "katil");
  const oyunId = d.oyun?.id, acan = !!ben && d.oyun?.kurucu === ben, yerli = masa?.npc?.[0];
  useEffect(() => {
    if (d.bag !== "acik") return;
    if (!oyunId) setOyunda(false); else if (acan) { setOyunda(true); if (oda.panel === "oyunSec") oda.setPanel(null); }
  }, [oyunId, d.bag]); // eslint-disable-line react-hooks/exhaustive-deps
  const altYazi = [oyunda && d.oyun ? t("onl.mo.oyun." + d.oyun.tur) : oda.gizli ? t("onl.sl.gizliOda") : ozel ? t("onl.sl.ozelMasa") : applyParams(t("onl.sl.masaSatiri"), [no]), `${oda.oturanlar.length}/${masa?.koltuklar.length ?? 6}`, masa?.ayar.kavgaYasak ? t("onl.han.isaret.kavgaYasak") : null].filter(Boolean).join(" · ");
  const oyunAc = () => { if (d.oyun) setOyunda(!oyunda); else if (oda.oturuyor) oda.panelAc("oyunSec"); else oda.otur(); };
  const oynuyorum = !!ben && !!d.oyun?.oyuncular.some((x) => x.hesap === ben && !x.cekildi), katilabilir = !!d.oyun && d.oyun.asama === "bekleme" && !oynuyorum && d.oyun.oyuncular.length < d.oyun.enCok;
  const oyunSeridi = d.oyun && !oyunda && oda.oturuyor && d.oyun.asama !== "bitti" ? <Serit simge="zar" rtl={rtl} metin={applyParams(t(d.oyun.asama === "bekleme" ? "onl.sl.oyunAcildi" : "onl.sl.oyunSuruyor"), [t("onl.mo.oyun." + d.oyun.tur)])}
    eylem={t(katilabilir ? "onl.sl.katil" : oynuyorum ? "onl.sl.don" : "onl.sl.bak")} onEylem={() => { if (katilabilir) m.oyunKatil(); setOyunda(true); }} /> : null;

  const hava = hanHavasi(hanNo), sira = ins.top + 64, isik = useHanIsigi(4 + oda.toplam);
  const oynaniyor = !!d.oyun && d.oyun.asama !== "bekleme", suren = oyunda && (oynaniyor || (!!d.oyun && boy < 740)); // oyun beklerken herkes sofrada kalır (kısa ekranda kart sığsın diye üst sırada)
  const alti = suren ? sira + 78 : masaAlti(en, boy);
  const kart = ozet ? seciliKart(ozet) : null, hanAd = kart && ozet ? hanKartAdi(kart, ozet.han.ad, t) : t("onl.han.baslik");
  const yerler = useMemo(() => yerleriDiz(masa?.koltuklar ?? Array.from({ length: 6 }, () => null), masa?.npc), [masa]);
  const duzen = { yerler, en, boy, ben, oturuyor: oda.oturuyor, isaretBul: oda.isaretBul, vurgu: hava.vurgu, rtl, lang: oda.lang as Dil, t, dinle: oda.ses.duzeyDinle,
    onYer: (i: number, y: { p: { hesap: string } | null }) => { if (y.p) oda.kartAc(y.p.hesap); else if (!oda.oturuyor) oda.otur(i); } };
  const nokta = (h: string) => { const i = masa?.koltuklar.findIndex((x) => x?.hesap === h) ?? -1; return i < 0 ? null : suren ? masaSirasiNoktasi(i, en, sira, rtl) : masaYerNoktasi(i, en, boy, rtl); };
  const salona = () => geriGit(router, `/online/han?han=${hanNo}`);

  return <View style={{ flex: 1, overflow: "hidden", backgroundColor: "#0E0906" }}>
    <HanMekani en={en} boy={boy} hanNo={hanNo} gece={handaGece()} mevsim={o.yerlesim?.saat.mevsim} isik={isik} ozel sessiz={!d.akis.some((a) => a.tur === "ileti")} />
    <OdaPerdesi acik={oda.gizli} en={en} boy={masaAlti(en, boy) + 6} ates={isik.ates} />
    {suren && oynaniyor ? <Beliren stil={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(9,9,15,0.72)" }} /> : null}
    <OdaAlti oda={oda} ust={alti} bos={d.bag === "acik" ? t("onl.han.sessizMasa") : t("onl.han.baglaniyor")}
      orta={<>
        {!oyunda && oda.dinleyenler.length ? <DinleyenSirasi kisiler={oda.dinleyenler} toplam={oda.toplam} ben={ben} rtl={rtl} t={t} onKisi={(x) => oda.kartAc(x.hesap)} /> : null}
        <DurumSatiri oda={oda} onCik={salona} kalan={ozel && !oda.oturuyor && !davetli && !oda.basBen ? <Serit ikon="ring" metin={t("onl.han.ozelNot")} rtl={rtl} />
          : oda.borc ? <Serit simge="masa" rtl={rtl} metin={t("onl.sl.payNot")} eylem={applyParams(t("onl.sl.oturPay"), [oda.borc])} onEylem={oda.payOtur} />
          : oyunSeridi ? oyunSeridi
          : oda.oturuyor && !oyunda && oda.oturanlar.length < 2 ? <Serit simge="arti" metin={t("onl.sl.cagir")} rtl={rtl} onPress={() => oda.panelAc("cagir")} /> : null} />
      </>}
      yerine={oyunda ? <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 16 }}><Beliren key={oynaniyor ? "oyun" : "bekle"} kay={26}><MasaOyunPaneli m={m} ben={ben} oturuyor={oda.oturuyor} acik={oda.acik} rtl={rtl} t={t} kisiBul={(h) => oda.plakaBul(h)?.kisi} /></Beliren></ScrollView> : undefined}
      dugmeler={(yazAc) => [
        mikDugmesi(oda),
        { id: "ikram", simge: "ikram", ad: t("onl.sl.ikram"), kapali: !oda.acik || !oda.oturuyor, onPress: () => oda.armaganAc("ikram") },
        { id: "armagan", simge: "armagan", ad: t("onl.sl.armagan"), kapali: !oda.acik || !oda.oturuyor, onPress: () => oda.armaganAc("debdebe") },
        { id: "yaz", simge: "yaz", ad: t("onl.sl.yaz"), kapali: !oda.acik || !oda.oturuyor, onPress: yazAc },
        { id: "oyun", simge: "zar", ad: t("onl.sl.oyun"), erisim: t(oyunda ? "onl.sl.sohbetGec" : "onl.sl.oyunAc"), etkin: oyunda, kapali: !oda.acik, onPress: oyunAc },
      ]} />
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: alti }}>
      <AtesBaglami.Provider value={isik.ates}><MasaDuzeni {...duzen} sira={suren ? sira : undefined} /></AtesBaglami.Provider>
      <OdaBasi ust={ins.top + 2} baslik={oda.ozel ? applyParams(t("onl.sl.sofra"), [oda.ozel.sahipAd]) : hanAd} alt={altYazi} sahip={kart?.sahipKisi?.id} vurgu={hava.vurgu} rtl={rtl} geriEtiket={t("onl.sl.salonaDon")} dahaEtiket={t("onl.sl.daha")} onGeri={salona} onDaha={() => oda.panelAc("daha")} />
    </View>
    <IkramUcusu oda={oda} nokta={nokta} />
    <MasaPanelleri oda={oda} />
    <OturPaneli oda={oda} />
    <OyunSecici acik={oda.panel === "oyunSec" && !d.oyun} onKapat={() => oda.setPanel(null)} bekle={d.oyunBekle} rtl={rtl} t={t} onSec={(tur) => m.oyunAc(tur)}
      hata={d.oyunHata ? <Text accessibilityRole="alert" style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.ember, textAlign: hiza(rtl) }}>{t("onl.mo.hata." + d.oyunHata.kod)}</Text> : null}
      npc={yerli && oda.oturanlar.length < 2 ? <CizgiDugme etiket={applyParams(t("onl.mo.npc.oyna"), [yerli.adlar[lang as Dil] ?? yerli.adlar.tr])} icon="amphora" rtl={rtl} kapali={!oda.acik || d.oyunBekle} onPress={() => m.oyunNpc()} /> : null} />
    <OrtakPaneller oda={oda} />
    {oda.toren.katman}
  </View>;
}

export default function OnlineMasa() {
  return onlineEkranAcik() ? <OnlineKapisi><MasaEkran /></OnlineKapisi> : <OnlineYakinda />;
}
