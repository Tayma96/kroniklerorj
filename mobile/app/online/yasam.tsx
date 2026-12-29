// Çevrimiçi yaşam (ana sayfa). Düzen tek oyunculu ana sayfayla aynıdır: sahne, kimlik, altında ekranı dolduran "Son
// Gelişmeler" akışı (lib/online/akis-ui.tsx): yaptıkların ve sonucu, sana yapılanlar, yokken olanlar, kasabanın önemli
// haberleri. Kalan her şey başlıktaki en çok üç küçük düğmenin ve onların çekmecelerinin içindedir (yasam-cekmece.tsx).
// Mekânlar Sokak, geçim İşim, insanlar Çevrem, karakter Ben sekmesindedir; burada bağlantı ızgarası yoktur.
// Veri sunucudan (GET /v1/yerlesim, /v1/olaylar); tek oyunculu motor ya da kayıt okunmaz.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKokeGit } from "../../lib/online/gezinme";
import { useSimdi } from "../../lib/use-simdi";
import { useI18n, applyParams } from "../../lib/i18n";
import { C } from "../../lib/theme";
import { hap } from "../../lib/haptics";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { AltMenu, MENU_YUKSEKLIK, SonucPaneli, YerlesimBekle, sahneGorseli, useYerlesimEkrani } from "../../lib/online/yasam-ui";
import { EylemSonucu } from "../../lib/online/eylem-ui";
import { AnaZemin, ZEMIN } from "../../lib/sayfa/ana/zemin";
import { MkHero, MkIdentity } from "../../lib/sayfa/ana/paneller";
import type { AkisDugmesi } from "../../lib/sayfa/ana/akis-parca";
import { OnlineAkisi } from "../../lib/online/akis-ui";
import { HedefSatiri, InceSatir, YasamCekmeceleri, gerilimler, useAcilIsler, type Cekmece } from "../../lib/online/yasam-cekmece";
import { useBekleyenler } from "../../lib/online/bekleyen-ui";
import { useRehberVerisi, useSimdiOnerileri } from "../../lib/online/simdi-rehber";
import { useToplum } from "../../lib/online/toplum-durum";
import { BarinmaKarti } from "../../lib/online/barinma-ui";
import { hataAnahtari, istekTekrarMi } from "../../lib/online/hata";
import { NAM_IKON } from "../../lib/online/metin";
import { NAMLAR, type EylemYaniti, type OgrenmeGunu } from "../../lib/online/protokol";
import { sayi } from "../../lib/para";

const SAAT_MS = 3_600_000;
/** Sayfaya dönünce defter en sık bu aralıkla sessizce tazelenir. */
const YOKLA_MS = 20_000;
/** Bundan kısa ekranda sahne alçalır; yer akışa kalır. */
const KISA_EKRAN = 740;
/** Mevsim simgesi: tek oyunculu ana sayfanın sahne başlığıyla aynı. */
const MEVSIM_IKON: Record<string, string> = { kis: "flame", ilkbahar: "leaf", yaz: "sun", sonbahar: "wheat" };

function YasamEkran() {
  const router = useRouter();
  const { t, rtl, lang } = useI18n();
  const ins = useSafeAreaInsets();
  const o = useYerlesimEkrani();
  const toplum = useToplum();
  const y = o.yerlesim;
  const simdi = useSimdi(30_000);
  const kokeGit = useKokeGit();
  const [cekmece, setCekmece] = useState<Cekmece | null>(null);
  const [sonuc, setSonuc] = useState<EylemYaniti | null>(null);
  const [eylemHata, setEylemHata] = useState<string | null>(null);
  const ekranH = useWindowDimensions().height;
  const [govdeH, setGovdeH] = useState(0);
  const yoklandi = useRef(Date.now());

  useEffect(() => { if (y && !o.defter.length) void o.olaylarYukle(); }, [!!y]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Şimdi" önerisi teslim edilebilir siparişi gösterir (sessiz yükleme; hata ekranı kilitlemez).
  useEffect(() => { if (y && !o.siparisler) void o.siparisleriYukle(true); }, [!!y]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (y && !toplum.gelen) void toplum.gelenYukle(); }, [toplum.hesap, !!y]); // eslint-disable-line react-hooks/exhaustive-deps
  // Başka ekrandan dönünce defterin yeni satırları sessizce akışa eklenir.
  const yokla = useRef(() => {});
  yokla.current = () => { if (!o.defter.length || Date.now() - yoklandi.current < YOKLA_MS) return; yoklandi.current = Date.now(); void o.olaylarYokla(); };
  useFocusEffect(useCallback(() => { yokla.current(); }, []));

  useRehberVerisi();
  const oneriler = useSimdiOnerileri(t, () => {});
  const acil = useAcilIsler(y);
  const sonOlaylar = useMemo(() => (y ? [...y.donusKarti, ...o.defter] : []), [y, o.defter]);
  const bekleyen = useBekleyenler(sonOlaylar);
  const gerilim = useMemo(() => (y ? gerilimler(y, o.defter) : []), [y, o.defter]);

  if (!y) return <YerlesimBekle sekme="yasam" rtl={rtl} t={t} onGiris={() => router.replace("/online")} />;

  const ben = y.ben, og = ben.ogrenme, saat = y.saat;
  const kalan = Math.max(0, saat.sonrakiDonum - (saat.simdi + (simdi - o.yerlesimAlindi)));

  const mektep = async () => {
    setEylemHata(null);
    const s = await o.eylemYap({ tur: "mektep" });
    if (s.ok) { hap("success"); setSonuc(s.deger); } else if (!istekTekrarMi(s.hata)) { hap("error"); setEylemHata(t(hataAnahtari(s.hata))); setCekmece("gundem"); }
  };
  const hedefeGit = (g: OgrenmeGunu) => {
    if (g.sistem === "mektep") return void mektep();
    if (g.sistem === "dostluk") kokeGit("cevrem"); else if (g.sistem === "karar") kokeGit("karakter"); else router.push("/online/mahalle");
  };

  const sahne = sahneGorseli(y.yerlesim.tur, saat.mevsim);
  const kalanMetin = applyParams(t("onl.v.kalan"), [Math.floor(kalan / SAAT_MS), Math.floor((kalan % SAAT_MS) / 60_000)]);
  const meslek = o.meslekDurumu?.kayit.a || null;
  const rol = meslek ? t("onl.mes." + meslek) : applyParams(t("onl.ana.sakin"), [y.yerlesim.ad]);
  // Tek oyunculu ana sayfanın kimlik paneli: dört gösterge (akçe, takat, öğrenme günü ya da en bilinen namı, yeni aya kalan); yaş adın yanında yazar.
  const nam = NAMLAR.reduce((a, b) => ((ben.nam[b] ?? 0) > (ben.nam[a] ?? 0) ? b : a));
  const gostergeler = [
    { icon: "coins", label: t("onl.ana.akce"), value: sayi(ben.para, lang) },
    { icon: "flame", label: t("onl.ana.takat"), value: `${ben.takat.kalan}/${ben.takat.tavan}`, tone: ben.takat.kalan > 0 ? undefined : C.ember },
    og.suruyor ? { icon: "graduate-cap", label: t("onl.ana.gun"), value: `${og.gun}/${og.gunler.length}` } : { icon: NAM_IKON[nam] ?? "star", label: t("onl.nam." + nam), value: String(ben.nam[nam] ?? 0) },
    { icon: "hourglass", label: t("onl.ana.yeniAy"), value: kalanMetin },
  ];

  // Başlıktaki düğmeler: acil olan kırmızı ve adıyla; gelen kutusu yalnız bir şey beklerken; gündem hep yerinde.
  const gelenSay = toplum.bekleyen + bekleyen.length;
  const gundemSay = oneriler.filter((x) => x.id !== "gelen" && x.id !== "barinma").length + Number(gerilim.length > 0) + Number(y.oneriler.some((x) => x.gorus > 0));
  const dugmeler: AkisDugmesi<Cekmece>[] = [
    ...(acil.length ? [{ id: "acil" as const, icon: acil[0].icon, ad: acil[0].ad, alt: acil.map((x) => x.alt).join(" "), kirmizi: true }] : []),
    ...(gelenSay ? [{ id: "gelen" as const, icon: "scroll", ad: t("onl.akis.gelen"), alt: applyParams(t("onl.akis.gelenAlt"), [gelenSay], lang), kirmizi: false, sayi: gelenSay }] : []),
    { id: "gundem", icon: "compass", ad: t("home.gundem"), alt: gundemSay ? applyParams(t("home.alertsSub"), [gundemSay]) : t("home.istegeBagli"), kirmizi: false, sayi: gundemSay },
  ];

  return <View style={{ flex: 1, backgroundColor: ZEMIN, paddingBottom: MENU_YUKSEKLIK + ins.bottom }}>
    <AnaZemin source={sahne} />
    <ScrollView style={{ flex: 1 }} onLayout={(e) => setGovdeH(e.nativeEvent.layout.height)} contentContainerStyle={{ flexGrow: 1, minHeight: govdeH || undefined }}>
      {/* Sahne ve kimlik: tek oyunculu ana sayfayla aynı paneller (lib/sayfa/ana/paneller) */}
      <MkHero source={sahne} topInset={ins.top} seasonIcon={MEVSIM_IKON[saat.mevsim] ?? "sun"} rtl={rtl} kisalt={ekranH < KISA_EKRAN ? 56 : 0}
        title={y.yerlesim.ad} sub={`${t("onl.tur." + y.yerlesim.tur)}  •  ${t("onl.mevsim." + saat.mevsim)} ${saat.yil}`}
        onBook={() => router.push("/online/kronik")} bookLabel={t("onl.kr.baslik")} bookIcon="book" />
      <MkIdentity age={ben.yas} gender={ben.cinsiyet} name={ben.ad} role={rol} stats={gostergeler} rtl={rtl}
        portraitLabel={applyParams(t("onl.ya.benErisim"), [ben.ad, ben.yas])} onPortrait={() => kokeGit("karakter")} />
      <OnlineAkisi y={y} dugmeler={dugmeler} onDugme={(x) => setCekmece(x.id)} ust={<InceSatir y={y} onGundem={() => setCekmece("gundem")} />}
        alt={<HedefSatiri y={y} bekliyor={o.islem === "eylem"} onAc={() => setCekmece("gundem")} onGit={hedefeGit} />} />
    </ScrollView>
    <BarinmaKarti gizli />
    <YasamCekmeceleri y={y} acik={cekmece} setAcik={setCekmece} acil={acil} bekleyen={bekleyen} gerilim={gerilim} bekliyor={o.islem === "eylem"} hata={eylemHata} onHedef={hedefeGit} />
    <SonucPaneli icerik={sonuc} onKapat={() => setSonuc(null)} etiket={t("onl.ey.sonuc")} rtl={rtl} t={t} menu>
      {sonuc ? <EylemSonucu y={sonuc} rtl={rtl} t={t} lang={lang} onTamam={() => setSonuc(null)} /> : null}
    </SonucPaneli>
    <AltMenu aktif="yasam" rtl={rtl} t={t} rozet={{ ben: ben.ozellikPuani > 0 }} />
  </View>;
}

export default function OnlineYasam() {
  return onlineEkranAcik() ? <OnlineKapisi><YasamEkran /></OnlineKapisi> : <OnlineYakinda />;
}
