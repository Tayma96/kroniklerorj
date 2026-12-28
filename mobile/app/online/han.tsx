// Hanın salonu (GET /v1/han?han=N + oda 90): handa oturunca görülen ilk ve tek ekran. Üstte hanın yaşayan içi ve konuşma
// yerleri (baş köşe + 8), altında dinleyenler, akan sohbet ve beş düğme. Yana kaydırınca öteki han; özel masa, pano ve
// hancı araçları alttan açılır. Seçilen han yerleşim başına cihazda hatırlanır, bütün çağrılar `han` ile gider.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { playSaz } from "../../lib/sound";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { parametre } from "../../lib/online/onizleme";
import { hanSecimiOku, hanSecimiYaz } from "../../lib/online/depo";
import { ekHataAnahtari, type EkHata } from "../../lib/online/ek-istemci";
import { belir, geriGit } from "../../lib/online/ui";
import { SALON_NO, hanNoCoz, useHanIstemci, type HanKarti, type HanOzeti } from "../../lib/online/han-veri";
import { useVitrin } from "../../lib/online/masa-oyun-veri";
import { hanKartAdi, hanSirala } from "../../lib/online/han-secici";
import { hanHavasi, icOlcusu } from "../../lib/online/han-ic";
import { HanMekani, useHanIsigi } from "../../lib/online/han-mekan";
import { AtesBaglami, DinleyenSirasi, SalonDuzeni, SazIsigi, salonAlti, salonYerNoktasi, yerleriDiz, type YerliSozu } from "../../lib/online/han-yer-ui";
import { masamBekliyor, masamiBirak, useHanOda } from "../../lib/online/han-oda";
import { GirisGosterisi, IkramUcusu, OdaAlti, Serit, mikDugmesi } from "../../lib/online/han-sohbet";
import { DurumSatiri, OdaBasi } from "../../lib/online/han-bas";
import { KurPaneli, OzelMasaSirasi, SofraPaneli } from "../../lib/online/han-ozel";
import { OrtakPaneller, SalonPanelleri } from "../../lib/online/han-panel";
import type { Dil } from "../../lib/online/protokol";

/** Seçili han yoksa (sunucu han_yok/han_gecersiz: sahibi bıraktı, yuva boşaldı) 1. hana dönülür. */
const HAN_GITTI: ReadonlySet<string> = new Set(["han_yok", "han_gecersiz"]);
/** Hanın gecesi cihazın saatinden: pencereler gündüz aydınlık, akşam lacivert. */
export const handaGece = () => { const p = parametre("saat"); if (p) return p === "gece"; const s = new Date().getHours(); return s < 7 || s >= 18; };

function HanEkran() {
  const router = useRouter();
  const { t, lang } = useI18n();
  const o = useOnline();
  const { han: hanParam } = useLocalSearchParams<{ han?: string }>();
  const paramHan = hanParam === undefined ? null : hanNoCoz(Array.isArray(hanParam) ? hanParam[0] : hanParam);
  const yerId = o.yerlesim?.yerlesim.id ?? null;
  // null: cihazdaki son seçim okunuyor (o sürede hiçbir han istenmez; yanlış hana girilmez).
  const [secili, setSecili] = useState<number | null>(paramHan);
  const istemci = useHanIstemci(secili ?? 1);
  const [ozet, setOzet] = useState<HanOzeti | null>(null);
  const [hanlar, setHanlar] = useState<HanKarti[]>([]);
  const [turAdi, setTurAdi] = useState<string | null>(null);
  const [hata, setHata] = useState<EkHata | null>(null);
  const [gitti, setGitti] = useState(false);
  const sira = useRef(0);

  useEffect(() => {
    if (secili !== null) return;
    let iptal = false;
    if (!yerId) {
      // Yerleşim kimliği gelene dek beklenir (kayıtlı seçim okunamaz); profil kesin yoksa ya da kimlik hiç gelmezse 1.
      if (!o.hazir) return;
      const z = setTimeout(() => { if (!iptal) setSecili(1); }, o.profil ? 4000 : 0);
      return () => { iptal = true; clearTimeout(z); };
    }
    void hanSecimiOku(yerId).then((n) => { if (!iptal) setSecili(n ?? 1); });
    return () => { iptal = true; };
  }, [yerId, o.hazir, !!o.profil]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paramHan !== null && paramHan !== secili) sec(paramHan); }, [paramHan]); // eslint-disable-line react-hooks/exhaustive-deps

  const yukle = useCallback(async () => {
    if (secili === null) return;
    const n = ++sira.current;
    const s = await istemci.han(lang as Dil);
    if (n !== sira.current) return; // başka han seçildi: eski yanıt atılır
    if (s.ok) { setOzet(s.deger); setHata(null); setTurAdi(s.deger.han.ad); setHanlar(s.deger.hanlar ?? []); }
    else if (HAN_GITTI.has(s.hata) && istemci.hanNo !== 1) { setGitti(true); if (yerId) void hanSecimiYaz(yerId, 1); setSecili(1); }
    else setHata(s.hata);
  }, [istemci, lang, secili]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (o.profil) void yukle(); }, [o.profil?.hesapId, yukle]); // eslint-disable-line react-hooks/exhaustive-deps

  const sec = (no: number) => {
    if (no === secili) return;
    if (yerId) void hanSecimiYaz(yerId, no);
    sira.current++; // yoldaki yanıt yok sayılır
    setOzet(null); setHata(null); setGitti(false); setSecili(no);
  };
  const kume = hanlar.map((k) => k.no).sort((x, y) => x - y).join(",");
  const kartSirasi = useMemo(() => hanSirala(hanlar).map((k) => k.no), [kume]); // eslint-disable-line react-hooks/exhaustive-deps

  // Salon her handa ayrı bir odadır: han değişince ekran baştan kurulur (eski hanın sohbeti görünmez).
  return <Salon key={secili ?? 0} hanNo={secili} ozet={ozet} hanlar={hanlar} kartSirasi={kartSirasi} turAdi={turAdi} yukHata={hata && !ozet ? t(ekHataAnahtari(hata)) : null} gitti={gitti} onHan={sec} onYukle={() => { void yukle(); }} onGeri={() => geriGit(router, "/online/sokak")} />;
}

function Salon({ hanNo: seciliHan, ozet, hanlar, kartSirasi, turAdi, yukHata, gitti, onHan, onYukle, onGeri }: {
  hanNo: number | null; ozet: HanOzeti | null; hanlar: HanKarti[]; kartSirasi: number[]; turAdi: string | null; yukHata: string | null; gitti: boolean; onHan: (no: number) => void; onYukle: () => void; onGeri: () => void;
}) {
  const router = useRouter(), ins = useSafeAreaInsets(), { width: en, height: boy } = useWindowDimensions();
  const hanNo = seciliHan ?? 1;
  // Aynı anda tek odada olunur: masaya geçince salonun bağlantısı bırakılır, dönünce yeniden kurulur.
  const [masada, setMasada] = useState(false);
  const oda = useHanOda({ no: SALON_NO, hanNo, salon: true, etkin: seciliHan !== null && !masada, ozet });
  const { t, rtl, d, m, masa, ben } = oda;
  const vitrin = useVitrin(!!oda.o.profil);
  const yenile = useRef(onYukle); yenile.current = onYukle;
  const ilk = useRef(true);
  useFocusEffect(useCallback(() => { setMasada(false); if (ilk.current) ilk.current = false; else yenile.current(); }, []));
  useEffect(() => { if (gitti) oda.setBilgi(t("onl.hs.hanGitti")); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ust = Math.max(icOlcusu(en, boy).eksenY, ins.top + 146), alti = salonAlti(en, boy, ust), hava = hanHavasi(hanNo), isik = useHanIsigi(oda.toplam);
  const kart = hanlar.find((k) => k.no === hanNo), baslik = kart && turAdi ? hanKartAdi(kart, turAdi, t) : ozet?.han.ad ?? t("onl.han.baslik");
  // Özel masadan dönüşte bağlantı kurulana dek salon boşalmış görünmesin: son görünen yerler durur.
  const sonMasa = useRef<typeof masa>(null);
  if (masa) sonMasa.current = { ...masa, koltuklar: masa.koltuklar.map((p) => (p?.hesap === ben ? null : p)) };
  const gorunen = masa ?? sonMasa.current;
  const yerler = useMemo(() => yerleriDiz(gorunen?.koltuklar ?? Array.from({ length: 9 }, () => null), gorunen?.npc), [gorunen]);
  // Boş hanın karşılaması: ocağın yanındaki yerli başını kaldırıp selam verir, ocağa bir odun atar. Oyuncu onun yerine oturunca yer verir.
  const zaman = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [soz, setSoz] = useState<YerliSozu | null>(null), selamlandi = useRef(false);
  const adim = d.ben?.ad ?? oda.o.profil?.ad;
  useEffect(() => {
    const n = masa?.npc?.[0];
    if (!n || !adim || selamlandi.current) return;
    selamlandi.current = true;
    if (oda.oturanlar.length) return;
    const z = [setTimeout(() => { setSoz({ id: n.id, selam: true, metin: applyParams(t("onl.sl.selam"), [adim]) }); }, 500), setTimeout(isik.harla, 1300), setTimeout(() => setSoz(null), 5600)];
    zaman.current.push(...z);
  }, [masa?.npc?.[0]?.id, adim]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => zaman.current.forEach(clearTimeout), []);
  const yerVer = (id: string) => { setSoz({ id, metin: t("onl.sl.yerVer") }); zaman.current.push(setTimeout(() => setSoz((s) => (s?.selam ? s : null)), 2600)); };
  const nokta = (h: string) => {
    const i = masa?.koltuklar.findIndex((p) => p?.hesap === h) ?? -1;
    if (i >= 0) return salonYerNoktasi(i, en, boy, ust, rtl);
    const k = oda.dinleyenler.findIndex((p) => p.hesap === h);
    return k < 0 ? null : { x: rtl ? en - 32 - Math.min(k, 5) * 44 : 32 + Math.min(k, 5) * 44, y: alti + 22 };
  };
  // Ozanın sazı: ezgi ve yerinden yükselen ışık.
  const [saz, setSaz] = useState<{ id: string; x: number; y: number } | null>(null);
  useEffect(() => {
    if (!d.sonSaz) return;
    playSaz();
    const n = nokta(d.sonSaz.hesap);
    if (n) setSaz({ id: d.sonSaz.id, ...n });
    const z = setTimeout(() => setSaz(null), 6200);
    return () => clearTimeout(z);
  }, [d.sonSaz?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Yana kaydırma: öteki han.
  const yanHan = (yon: 1 | -1) => { const i = kartSirasi.indexOf(hanNo), n = kartSirasi[(i + yon + kartSirasi.length) % kartSirasi.length]; if (kartSirasi.length > 1 && n !== undefined) { hap("tap"); onHan(n); } };
  const yanRef = useRef(yanHan); yanRef.current = yanHan;
  const kaydir = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 22 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 56) yanRef.current((g.dx < 0) !== rtl ? 1 : -1); },
  })).current;

  const masayaGit = (no: number, ek = "", han = hanNo) => { setMasada(true); router.push(`/online/han/${no}?han=${han}${ek}` as never); };
  const oyunlar = vitrin.liste?.filter((v) => v.han === hanNo) ?? [], oyun = oyunlar.find((v) => v.katilabilir); // salonda yalnız yer olan oyun çağırır; ötekiler "⋯" altında
  const cagri = d.davet;
  // Kurduğum masa boş kalınca kısa süre beni bekler.
  const [masam, setMasamNo] = useState<number | null>(null);
  const odak = useIsFocused();
  useEffect(() => { if (!odak) return; const bak = () => setMasamNo(masamBekliyor(hanNo)); bak(); const z = setInterval(bak, 15_000); return () => clearInterval(z); }, [hanNo, odak]);
  const kalan = yukHata ? <Serit metin={yukHata} rtl={rtl} renk="#F3B49A" eylem={t("onl.yenidenDene")} onEylem={onYukle} />
    : cagri ? <Serit simge="masa" rtl={rtl} metin={applyParams(t(cagri.kabul ? "onl.sl.yerAcildi" : "onl.sl.cagri"), [cagri.ad])} eylem={cagri.pay ? applyParams(t("onl.sl.oturPay"), [cagri.pay]) : t("onl.sl.masayaOtur")} onEylem={() => { m.davetKapat(); masayaGit(cagri.masa, `&otur=1&pay=${cagri.pay ?? 0}`); }} eylem2={t("onl.sl.sonra")} onEylem2={m.davetKapat} />
    : masam ? <Serit simge="masa" rtl={rtl} metin={t("onl.sl.masanDuruyor")} eylem={t("onl.sl.don")} onEylem={() => masayaGit(masam, "&otur=1")} eylem2={t("onl.kapat")} onEylem2={() => { masamiBirak(); setMasamNo(null); }} />
    : kart && !kart.acik ? <Serit ikon="house" metin={t("onl.hs.kapaliBant")} rtl={rtl} />
    : oyun ? <Serit simge="masa" rtl={rtl} metin={applyParams(t("onl.sl.zarMasasi"), [t("onl.mo.oyun." + oyun.oyun), oyun.oyuncu, oyun.enCok])} onPress={() => masayaGit(oyun.masa, "&oyun=katil")} /> : null;

  return <View style={{ flex: 1, overflow: "hidden", backgroundColor: "#0E0906" }}>
    <Animated.View entering={belir()} style={StyleSheet.absoluteFill}><HanMekani en={en} boy={boy} hanNo={hanNo} gece={handaGece()} mevsim={oda.o.yerlesim?.saat.mevsim} isik={isik} sessiz={!d.akis.some((a) => a.tur === "ileti")} /></Animated.View>
    <OdaAlti oda={oda} ust={alti} bos={d.bag === "acik" ? t("onl.sl.bosHan") : t("onl.han.baglaniyor")}
      orta={<>
        <DinleyenSirasi kisiler={oda.dinleyenler} toplam={oda.toplam} ben={ben} rtl={rtl} t={t} onKisi={(p) => oda.kartAc(p.hesap)} onHepsi={() => oda.panelAc("kisiler")} />
        <OzelMasaSirasi liste={d.ozelMasalar} rtl={rtl} t={t} ates={isik.ates} onAc={(n) => { onYukle(); oda.sofraAc(n); }} />
        <DurumSatiri oda={oda} onCik={onGeri} kalan={kalan} />
      </>}
      dugmeler={(yazAc) => [
        mikDugmesi(oda),
        { id: "ikram", simge: "ikram", ad: t("onl.sl.ikram"), kapali: !oda.acik, onPress: () => oda.armaganAc("ikram") },
        { id: "armagan", simge: "armagan", ad: t("onl.sl.armagan"), kapali: !oda.acik, onPress: () => oda.armaganAc("debdebe") },
        { id: "yaz", simge: "yaz", ad: t("onl.sl.yaz"), kapali: !oda.acik, onPress: yazAc },
        { id: "masa", simge: "masa", ad: t("onl.sl.masaKisa"), erisim: t("onl.sl.ozelMasa"), kapali: !oda.acik, onPress: () => { onYukle(); void vitrin.yukle(); oda.panelAc("masa"); } },
      ]} />
    <View {...kaydir.panHandlers} style={{ position: "absolute", left: 0, right: 0, top: 0, height: alti }}>
      <AtesBaglami.Provider value={isik.ates}><SalonDuzeni soz={soz} yerler={yerler} en={en} boy={boy} ust={ust} ben={ben} oturuyor={oda.oturuyor} isaretBul={masa ? oda.isaretBul : (p) => ({ ...oda.isaretBul(p), ses: "acik" })} vurgu={hava.vurgu} rtl={rtl} lang={oda.lang as Dil} t={t} dinle={oda.ses.duzeyDinle}
        onYer={(i, y) => { if (y.p) oda.kartAc(y.p.hesap); else if (!oda.oturuyor) { m.otur(i); if (y.npc) yerVer(y.npc.id); } }} /></AtesBaglami.Provider>
      {saz ? <SazIsigi key={saz.id} x={saz.x} y={saz.y} /> : null}
      <OdaBasi ust={ins.top + 2} baslik={baslik} alt={ozet?.yerlesim.ad ?? oda.o.yerlesim?.yerlesim.ad ?? ""} sahip={kart?.sahipKisi?.id} vurgu={hava.vurgu} rtl={rtl} geriEtiket={t("onl.geri")} dahaEtiket={t("onl.sl.daha")}
        onGeri={onGeri} onDaha={() => oda.panelAc("daha")} onBaslik={hanlar.length > 1 ? () => oda.panelAc("hanlar") : undefined} noktalar={{ sayi: kartSirasi.length, secili: Math.max(0, kartSirasi.indexOf(hanNo)) }} />
    </View>
    <IkramUcusu oda={oda} nokta={nokta} />
    <GirisGosterisi oda={oda} ust={alti - 10} />
    <SalonPanelleri oda={oda} ozet={ozet} hanlar={hanlar} kartSirasi={kartSirasi} turAdi={turAdi} vitrin={oyunlar} onHan={onHan} onMasa={masayaGit} onSaz={oda.sazCal} onSahip={(id) => router.push(`/online/oyuncu/${encodeURIComponent(id)}` as never)} />
    <KurPaneli oda={oda} ozet={ozet} onYukle={onYukle} onMasa={masayaGit} />
    <SofraPaneli oda={oda} ozet={ozet} onGit={masayaGit} />
    <OrtakPaneller oda={oda} />
    {oda.toren.katman}
  </View>;
}

export default function OnlineHan() {
  return onlineEkranAcik() ? <OnlineKapisi><HanEkran /></OnlineKapisi> : <OnlineYakinda />;
}
