// Debdebe mağazası ve ücretsiz Dene sahneleri. Gerçek satın alma, mağaza makbuz doğrulaması bağlanana kadar kapalıdır.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import { useI18n, applyParams } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, Cerceve, CizgiDugme, GeriDugme, Madalyon, SonucSeridi, geriGit, hiza, yon } from "../../lib/online/ui";
import { AltPanel, Baslik2, Hap, KisiYuzu, OnlineSayfa, SayfaBasi, Yukleniyor, YerlesimBekle, sahneGorseli } from "../../lib/online/yasam-ui";
import { useDebdebeIstemci, type DebdebeGorunumu, type DenePaketi, type DebdebeUrun } from "../../lib/online/debdebe-veri";
import { ekHataAnahtari } from "../../lib/online/ek-istemci";
import { hap } from "../../lib/haptics";
import { istekNoUret } from "../../lib/online/depo";
import { sayi } from "../../lib/para";
import { torenliMi, useToren } from "../../lib/online/armagan-toreni";
import { BalonZemini, MasaSusuResmi, SusluAd, TabelaAdi, balonStili } from "../../lib/online/sus-ui";
import { debdebeIkon } from "../../lib/online/han-ui";
import type { Sus } from "../../lib/online/sus-defteri";
import type { Cinsiyet } from "../../lib/online/protokol";

function urunAdi(t: (k: string) => string, id: string) {
  const k = "onl.db.urun." + id;
  const v = t(k);
  return v === k ? id.replaceAll("_", " ") : v;
}
/** Denenen görünüşün oyundaki gerçek çizimi: kendi portren, adın, balonun, koltuğun ya da işletmenin tabelasıyla. */
function UrunOnizleme({ urun, yuva, ben, rtl, t }: { urun: string; yuva?: string; ben: { id: string; ad: string; yas: number; cinsiyet: Cinsiyet }; rtl: boolean; t: (k: string) => string }) {
  const adStil = { fontFamily: F.display, fontSize: 20, lineHeight: 27, color: C.parchment, textAlign: "center" as const };
  const yuz = (sus: Sus, boyut = 104) => <KisiYuzu id={ben.id} ad={ben.ad} boyut={boyut} yas={ben.yas} cinsiyet={ben.cinsiyet} ben sus={sus} />;
  const kutu = (ic: ReactNode) => <View style={{ alignItems: "center", justifyContent: "center", gap: 16, minHeight: 190, paddingVertical: 22, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: "rgba(201,162,78,0.35)", backgroundColor: "rgba(14,9,5,0.9)" }}>{ic}</View>;
  if (yuva === "balon") return kutu(<View style={{ maxWidth: "88%", borderRadius: 10, borderWidth: 1.5, borderColor: balonStili(urun)!.kenar, paddingHorizontal: 12, paddingVertical: 9, gap: 3 }}>
    <BalonZemini id={urun} />
    <Text style={{ fontFamily: F.display, fontSize: 13, color: balonStili(urun)!.ad, textAlign: hiza(rtl) }}>{ben.ad}</Text>
    <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 22, color: balonStili(urun)!.yazi, textAlign: hiza(rtl) }}>{t("onl.db.ornekSoz")}</Text>
  </View>);
  if (yuva === "masaSusu") return kutu(<View style={{ alignItems: "center", justifyContent: "center", width: 130, height: 118 }}>
    {urun === "masa_hali" ? <View style={{ position: "absolute", transform: [{ rotate: "45deg" }, { scale: 0.86 }] }}><MasaSusuResmi id={urun} boyut={112} /></View> : null}
    {yuz({}, 84)}
    {urun !== "masa_hali" ? <View style={{ position: "absolute", left: 6, bottom: 6 }}><MasaSusuResmi id={urun} boyut={48} /></View> : null}
  </View>);
  if (yuva === "hanSusu") return kutu(<View style={{ width: "86%" }}><TabelaAdi tabela={urun} rtl={rtl} esne={false}><Text style={{ ...adStil, fontSize: 18 }}>{t("onl.mk.tur.han")}</Text></TabelaAdi></View>);
  const sus: Sus = yuva === "cerceve" ? { cerceve: urun } : yuva === "nisan" ? { nisan: urun } : yuva === "sancak" ? { sancak: urun } : {};
  return kutu(<>{yuz(sus)}<SusluAd sus={sus} ad={ben.ad} orta stil={adStil} /></>);
}
function DebdebeEkran() {
  const router = useRouter();
  const { t, rtl, lang } = useI18n();
  const o = useOnline();
  const y = o.yerlesim;
  const ist = useDebdebeIstemci();
  const [veri, setVeri] = useState<DebdebeGorunumu | null>(null);
  const [secili, setSecili] = useState("");
  const [dene, setDene] = useState<DenePaketi | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const toren = useToren();
  const yukle = useCallback(async () => {
    const r = await ist.oku();
    if (!r.ok) { setHata(t(ekHataAnahtari(r.hata))); return; }
    setVeri(r.deger); setHata(null);
    setSecili((onceki) => onceki && r.deger.katalog.some((x) => x.id === onceki) ? onceki : r.deger.katalog[0]?.id ?? "");
  }, [ist, t]);
  useEffect(() => { void yukle(); }, [yukle]);
  const deneAc = async (id: string) => {
    setSecili(id); setDene(null); setHata(null); setYukleniyor(true);
    const r = await ist.dene(id);
    setYukleniyor(false);
    if (!r.ok) { setHata(t(ekHataAnahtari(r.hata))); hap("error"); return; }
    // Armağan bu sayfada, bir han figüranına verilir gibi oynar; gerçek oyuncu sahneye alınmaz.
    if (torenliMi(id)) {
      const f = r.deger.sahneler.flatMap((x) => x.figuranlar)[0];
      toren.oynat({ anahtar: istekNoUret(), urun: id, alan: { id: f?.id ?? "figuran", ad: f?.ad ?? "", yas: 28, cinsiyet: f?.kadin ? "kadın" : "erkek" }, veren: y ? { id: y.ben.id, ad: y.ben.ad, ben: true, yas: y.ben.yas, cinsiyet: y.ben.cinsiyet } : { ad: "" }, dene: true });
      return;
    }
    setDene(r.deger); hap("success");
  };
  const kusan = async (hedefUrun: DebdebeUrun) => {
    if (!hedefUrun.yuva) return;
    setYukleniyor(true); setHata(null); setBilgi(null);
    const r = await ist.kusan({ yuva: hedefUrun.yuva, urun: hedefUrun.id, sira: 0, istekNo: istekNoUret() });
    setYukleniyor(false);
    if (!r.ok) { setHata(t(ekHataAnahtari(r.hata))); hap("error"); return; }
    setBilgi(t("onl.db.kusandi")); await yukle(); hap("success");
  };
  const levha = async () => {
    if (!veri) return;
    setYukleniyor(true); setHata(null);
    const r = await ist.levhaGorunur(!veri.ben.levhaGorunur);
    setYukleniyor(false);
    if (!r.ok) { setHata(t(ekHataAnahtari(r.hata))); return; }
    setVeri({ ...veri, ben: { ...veri.ben, levhaGorunur: r.deger.levhaGorunur } });
    setBilgi(t("onl.db.levhaKaydedildi"));
  };
  if (!y) return <YerlesimBekle rtl={rtl} t={t} onGiris={() => router.replace("/online")} />;
  // Armağanlar başta; kısaltma yalnız mağaza açıkken.
  const urunler = (veri?.katalog ?? []).filter((x) => veri?.acik || x.tur !== "kisaltma").sort((a, b) => Number(b.tur === "armagan") - Number(a.tur === "armagan"));
  const denenen = veri?.katalog.find((x) => x.id === dene?.urun);
  // Dene'nin sonucu dokunulan üründen uzakta kalmasın: alttan açılan panelde gösterilir.
  const denePaneli = <AltPanel acik={!!dene} onKapat={() => setDene(null)} etiket={t("onl.db.deneBaslik")} rtl={rtl} t={t}>
    {dene ? <>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, color: C.goldBright, fontSize: 18, textAlign: "center" }}>{t("onl.db.deneBaslik")}</Text>
      <Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 15, textAlign: "center" }}>{urunAdi(t, dene.urun)}</Text>
      <UrunOnizleme urun={dene.urun} yuva={denenen?.yuva} ben={y.ben} rtl={rtl} t={t} />
      {denenen?.yuva ? <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 14.5, lineHeight: 20, textAlign: "center" }}>{t("onl.db.nerede." + denenen.yuva)}</Text> : null}
    </> : null}
  </AltPanel>;
  return <OnlineSayfa gorsel={sahneGorseli(y.yerlesim.tur, y.saat.mevsim)} oran={0.3} rtl={rtl} t={t} alt={<><SonucSeridi hata={veri ? hata : null} bilgi={bilgi} onBilgiSil={() => setBilgi(null)} rtl={rtl} />{denePaneli}{toren.katman}</>}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/karakter")} />
      <View style={{ flex: 1 }} />
      <Hap icon="coins" metin={sayi(y.ben.para, lang)} erisim={applyParams(t("onl.ya.paraErisim"), [y.ben.para])} />
    </View>
    <View style={{ marginTop: 8, marginBottom: 14 }}>
      <SayfaBasi ust={t("onl.db.ust")} baslik={t("onl.db.baslik")} alt={t("onl.db.alt")} rtl={rtl} />
    </View>
    {!veri ? hata ? <Bant metin={hata} rtl={rtl} eylem={t("onl.yenidenDene")} onEylem={() => { setHata(null); void yukle(); }} /> : <Yukleniyor metin={t("onl.db.yukleniyor")} /> : <>
      <Cerceve ic={{ padding: 12, gap: 8 }}>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <Text style={{ flex: 1, fontFamily: F.display, color: C.goldBright, textAlign: hiza(rtl) }}>{veri.ben.seviye ? t("onl.db.seviye." + veri.ben.seviye) : t("onl.db.seviye.yok")}</Text>
          <Text style={{ fontFamily: F.serif, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.sahip"), [veri.ben.sahip.length])}</Text>
        </View>
        <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12.5, textAlign: hiza(rtl) }}>{veri.ben.ayan.etkin ? t("onl.db.ayanEtkin") : t("onl.db.ayanYok")}</Text>
        <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12.5, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.sezonOzet"), [veri.sezon.sezon, veri.sezon.seviye, veri.sezon.enYuksek, veri.sezon.puan])}</Text>
        <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12.5, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.gunluk"), [veri.sezon.bugun.kazanilan, veri.sezon.bugun.tavan])}</Text>
        <CizgiDugme etiket={veri.ben.levhaGorunur ? t("onl.db.levhaKapat") : t("onl.db.levhaAc")} icon="award" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void levha()} />
      </Cerceve>
      <Baslik2 metin={t("onl.db.sezonDefteri")} rtl={rtl} />
      <View style={{ gap: 8 }}>{veri.sezon.oduller.map((o) => <Cerceve key={o.seviye + o.iz + o.urun} ic={{ padding: 10, gap: 4 }}>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontFamily: F.display, color: C.goldBright, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.sezonOdul"), [o.seviye])}</Text>
          <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12, textAlign: hiza(rtl) }}>{t("onl.db.iz." + o.iz)}</Text>
        </View>
        <Text style={{ fontFamily: F.display, color: C.parchment, textAlign: hiza(rtl) }}>{urunAdi(t, o.urun)}</Text>
        <Text style={{ fontFamily: F.serif, color: o.sahip ? C.sage : o.acik ? C.gold : C.parchmentMuted, fontSize: 12, textAlign: hiza(rtl) }}>{t(o.sahip ? "onl.db.odulSahip" : o.acik ? "onl.db.odulAcik" : "onl.db.odulKilitli")}</Text>
      </Cerceve>)}</View>
      <Baslik2 metin={t("onl.db.katalog")} rtl={rtl} sag={<Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold, textAlign: hiza(rtl) }}>{urunler.length}</Text>} />
      <Text style={{ marginBottom: 8, fontFamily: F.serif, color: C.parchmentDim, fontSize: 13, lineHeight: 18, textAlign: hiza(rtl) }}>{t("onl.db.satinAlKapali")}</Text>
      <View style={{ gap: 8 }}>
        {urunler.map((x) => {
          const seciliMi = x.id === secili;
          const sahipMi = veri.ben.sahip.includes(x.id);
          const stok = veri.ben.stok[x.id] ?? 0;
          return <Cerceve key={x.id} aktif={seciliMi} ic={{ padding: 11, gap: 7 }}>
            <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
              <Madalyon icon={x.tur === "ayan" ? "crown" : x.tur === "sezon" ? "book-open" : x.tur === "armagan" ? debdebeIkon(x.id) : x.tur === "kisaltma" ? "hourglass" : "sparkles"} size={36} aktif={sahipMi} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 14, textAlign: hiza(rtl) }}>{urunAdi(t, x.id)}</Text>
                <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12, textAlign: hiza(rtl) }}>{t("onl.db.tur." + x.tur)}{x.yuva ? " · " + t("onl.db.yuva." + x.yuva) : ""}</Text>
              </View>
              {sahipMi ? <Text style={{ fontFamily: F.display, color: C.sage, fontSize: 12, textAlign: hiza(rtl) }}>{t("onl.db.sahipOl")}</Text> : stok > 0 ? <Text style={{ fontFamily: F.display, color: C.gold, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.stok"), [stok])}</Text> : null}
            </View>
            {x.tur === "armagan" ? <Text style={{ fontFamily: F.serif, color: C.parchment, fontSize: 14, lineHeight: 19, textAlign: hiza(rtl) }}>{t("onl.armg.ne." + x.id)}</Text> : null}
            {x.fiyat ? <Text style={{ fontFamily: F.serif, color: C.gold, fontSize: 12, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.fiyatReferans"), [x.fiyat.usd.toFixed(2), x.fiyat.tl.toFixed(2)])}</Text> : null}
            {x.kisaltmaDk ? <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.kisaltmaDk"), [x.kisaltmaDk])}</Text> : null}
            {x.kisaltmaOran ? <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.kisaltmaOran"), [Math.round(x.kisaltmaOran * 100)])}</Text> : null}
            {x.teveccuh ? <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 12, textAlign: hiza(rtl) }}>{applyParams(t("onl.db.teveccuh"), [x.teveccuh])}</Text> : null}
            <View style={{ flexDirection: yon(rtl), gap: 7 }}>
              {x.yuva || x.tur === "armagan" ? <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.db.dene")} icon="eye" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void deneAc(x.id)} /></View> : null}
              {sahipMi && x.yuva ? <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.db.kusan")} icon="shirt" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => { setSecili(x.id); void kusan(x); }} /></View> : null}
            </View>
          </Cerceve>;
        })}
      </View>
      <View style={{ marginTop: 14, marginBottom: 8 }}><CizgiDugme etiket={t("onl.db.levha")} icon="trophy" rtl={rtl} kucuk onPress={() => router.push("/online/levha")} /></View>
      <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, fontSize: 12, textAlign: hiza(rtl) }}>{t("onl.db.kutuYok")}</Text>
    </>}
  </OnlineSayfa>;
}
export default function OnlineDebdebe() { return onlineEkranAcik() ? <OnlineKapisi><DebdebeEkran /></OnlineKapisi> : <OnlineYakinda />; }
