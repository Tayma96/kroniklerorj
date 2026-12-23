// Arka Sokak: gece işleri ve iz sürme (GET/POST /v1/yeralti). İki rol aynı anda açılmaz: oyuncunun hâline uyan rol açık,
// öbürü tek kapalı satırdır. Açık rolde tek ana kart durur; öteki işler altında ince satırdır ve dokununca karta geçer.
import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useI18n, applyParams } from "../../lib/i18n";
import { C } from "../../lib/theme";
import { SAHNE_GORSEL } from "../../lib/sahne-tema";
import { hap } from "../../lib/haptics";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, GeriDugme, SonucSeridi, geriGit, yon } from "../../lib/online/ui";
import { BosKart, OnlineSayfa, SayfaBasi, TakatHapi, YerlesimBekle, Yukleniyor, useYerlesimEkrani } from "../../lib/online/yasam-ui";
import { isaretli } from "../../lib/online/metin";
import { istekNoUret, sucIlkGoruldu, sucIlkIsaretle } from "../../lib/online/depo";
import { ekHataAnahtari, type EkHata } from "../../lib/online/ek-istemci";
import { useSucIstemci, type SucGovdesi, type YeraltiGorunumu } from "../../lib/online/suc-veri";
import {
  DosyaKarti, HunerAgaci, IlkKart, InceSatir, IzKarti, KapananSatiri, OrtaklikKarti, SonucKarti, Yazi, YeniIsKarti, dosyaSatiri, kendiSatirim, sonucMetni, type SonucMetni,
} from "../../lib/online/suc-ui";

type Rol = "gece" | "asayis";
/** İz sürmeye yatkın meslekler (sunucudaki IZ_KURALLARI): bu oyuncuya önce iz sürme açılır. */
const IZCI = ["asker", "katip", "divan", "arabulucu", "hanci"];
const DEGISIM = ["is", "tesebbus", "hukum", "iade"];

/** Gecede öne çıkacak iş: kadı çağrısı, gelen davet, hazır ortak, sıcak dosya; hiçbiri yoksa yeni iş. */
function geceSirasi(g: YeraltiGorunumu["gece"]): string[] {
  const d = (f: (x: YeraltiGorunumu["gece"]["dosyalar"][number]) => boolean) => g.dosyalar.filter(f).map((x) => x.id);
  const o = (f: (x: YeraltiGorunumu["gece"]["ortaklik"][number]) => boolean) => g.ortaklik.filter(f).map((x) => x.id);
  const sira = [
    ...d((x) => x.durum === "celp"), ...o((x) => x.durum === "davet" && !x.benden), ...o((x) => x.durum === "kabul" && x.benden),
    ...d((x) => x.durum === "acik" && (x.kademe === "sicak" || x.kademe === "kor")), "yeni", ...d(() => true), ...o(() => true),
  ];
  return [...new Set(sira)];
}

function YeraltiEkran() {
  const router = useRouter();
  const { t, rtl, lang } = useI18n();
  const o = useYerlesimEkrani();
  const ist = useSucIstemci();
  const y = o.yerlesim;
  const [g, setG] = useState<YeraltiGorunumu | null>(null);
  const [yukHata, setYukHata] = useState<EkHata | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [sonuc, setSonuc] = useState<{ s: SonucMetni; puan: number } | null>(null);
  const [secilenRol, setRol] = useState<Rol | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  const [agac, setAgac] = useState(false);
  const [kapanan, setKapanan] = useState(false);
  const [ilk, setIlk] = useState<Record<Rol, boolean>>({ gece: false, asayis: false });

  const yukle = useCallback(async () => {
    const r = await ist.oku(lang);
    if (r.ok) { setG(r.deger); setYukHata(null); } else setYukHata(r.hata);
  }, [ist, lang]);
  useEffect(() => { void yukle(); }, [yukle]);
  useEffect(() => {
    void Promise.all([sucIlkGoruldu("gece"), sucIlkGoruldu("asayis")]).then(([a, b]) => setIlk({ gece: !a, asayis: !b }));
  }, []);

  const kisiler = useMemo(() => (y?.harita ?? []).flatMap((m) => m.kisiler), [y]);
  const oyuncular = useMemo(() => kisiler.filter((k) => k.oyuncu && k.id !== y?.ben.id).map((k) => ({ id: k.id, ad: k.ad })), [kisiler, y?.ben.id]);

  const yap = async (govde: SucGovdesi) => {
    if (bekliyor) return;
    setBekliyor(true); setHata(null);
    const puan = g?.gece.agac.puan ?? 0;
    const r = await ist.yap(govde, istekNoUret());
    if (!r.ok) {
      setBekliyor(false); hap("error"); setHata(t(ekHataAnahtari(r.hata)));
      // Kapı bu arada kapanmış olabilir (ay döndü, dosya kapandı): ekran sunucuya göre tazelenir.
      void yukle();
      return;
    }
    hap("success");
    const kim = govde.islem === "davet" ? govde.hedef : r.deger.sonuc?.tanik?.i;
    const ortak = "ortaklik" in govde ? g?.gece.ortaklik.find((x) => x.id === govde.ortaklik)?.kisi.ad : undefined;
    const s = sonucMetni(t, govde, r.deger, ortak ?? kisiler.find((k) => k.id === kim)?.ad ?? t("onl.sc.iz.tanik"));
    setSonuc(s ? { s, puan } : null);
    if (govde.islem !== "izSur" && govde.islem !== "kurgu") setSecili(null);
    await Promise.all([yukle(), o.yerlesimYukle(true)]);
    setBekliyor(false);
  };

  if (!y) return <YerlesimBekle rtl={rtl} t={t} onGiris={() => router.replace("/online")} />;

  const meslek = o.meslekDurumu?.kayit.a ?? "";
  const varsayilan: Rol = !g ? "gece" : g.gece.dosyalar.length || g.gece.ortaklik.length ? "gece" : !g.asayis.engel && (IZCI.includes(meslek) || g.asayis.dosyalar.some((d) => d.katkim > 0)) ? "asayis" : "gece";
  const rol = secilenRol ?? varsayilan;
  const degistir = () => { setRol(rol === "gece" ? "asayis" : "gece"); setSecili(null); setSonuc(null); setHata(null); };

  const durumSatiri = (() => {
    if (!g) return undefined;
    const k = g.kasaba, l = DEGISIM.map((id) => [id, k.degisim[id] ?? 0] as const).filter(([, d]) => d !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const toplam = l.reduce((x, [, d]) => x + d, 0);
    return [
      applyParams(t("onl.sc.asayis"), [k.asayis]),
      l[0] ? applyParams(t("onl.sc.buAy"), [isaretli(toplam), t("onl.sc.neden." + l[0][0])]) : null,
      k.tetikte ? t("onl.sc.tetikte") : k.devriye ? t("onl.sc.devriye") : null,
    ].filter(Boolean).join(" · ");
  })();

  const geceIcerik = (v: YeraltiGorunumu) => {
    if (v.gece.engel) return <BosKart icon="hood" metin={t(ekHataAnahtari(v.gece.engel as EkHata))} rtl={rtl} />;
    const sira = geceSirasi(v.gece);
    const ana = secili && sira.includes(secili) ? secili : sira[0]!;
    const dosya = v.gece.dosyalar.find((x) => x.id === ana), ortaklik = v.gece.ortaklik.find((x) => x.id === ana);
    const takat = v.gece.isler.find((x) => x.id === "kervansaray")?.planlar[0]?.takat ?? 0;
    return <>
      {dosya ? <DosyaKarti key={dosya.id + dosya.durum} d={dosya} bekliyor={bekliyor} onYap={yap} />
        : ortaklik ? <OrtaklikKarti key={ortaklik.id} x={ortaklik} takat={takat} kalan={v.gece.kalan} bekliyor={bekliyor} onYap={yap} />
          : <YeniIsKarti g={v.gece} oyuncular={oyuncular} bekliyor={bekliyor} onYap={yap} />}
      <View>
        {sira.filter((id) => id !== ana).map((id) => {
          const d = v.gece.dosyalar.find((x) => x.id === id), or = v.gece.ortaklik.find((x) => x.id === id);
          const s = d ? { icon: "scroll", ...kendiSatirim(t, d) } : or ? { icon: "users", baslik: applyParams(t(or.durum === "kabul" ? "onl.sc.or.hazir" : or.benden ? "onl.sc.or.giden" : "onl.sc.or.gelen"), [or.kisi.ad]) } : { icon: "hood", baslik: t("onl.sc.yeniIs") };
          return <InceSatir key={id} {...s} rtl={rtl} onPress={() => setSecili(id)} />;
        })}
        <InceSatir icon="star" baslik={t("onl.sc.ag.baslik")} alt={v.gece.agac.puan || agac ? applyParams(t("onl.sc.ag.puan"), [v.gece.agac.puan]) : undefined} acik={agac} rtl={rtl} onPress={() => setAgac(!agac)} />
        {agac ? <HunerAgaci a={v.gece.agac} bekliyor={bekliyor} onYap={yap} /> : null}
      </View>
    </>;
  };
  const asayisIcerik = (v: YeraltiGorunumu) => {
    const a = v.asayis;
    const ana = a.dosyalar.find((d) => d.id === secili) ?? a.dosyalar.find((d) => d.durum === "acik") ?? a.dosyalar[0];
    return <>
      {a.engel ? <BosKart icon="eye" metin={t(ekHataAnahtari(a.engel as EkHata))} rtl={rtl} />
        : ana ? <IzKarti key={ana.id} d={ana} hamle={a.hamle} bekliyor={bekliyor} onYap={yap} /> : <BosKart icon="eye" metin={t("onl.sc.dosyaYok")} rtl={rtl} />}
      <View>
        {a.engel ? null : a.dosyalar.filter((d) => d.id !== ana?.id).map((d) => <InceSatir key={d.id} icon="scroll" {...dosyaSatiri(t, d)} rtl={rtl} onPress={() => setSecili(d.id)} />)}
        {a.kapanan.length ? <InceSatir icon="book" baslik={t("onl.sc.kapanan")} acik={kapanan} rtl={rtl} onPress={() => setKapanan(!kapanan)} /> : null}
        {kapanan ? a.kapanan.map((x) => <KapananSatiri key={x.id} x={x} t={t} rtl={rtl} />) : null}
      </View>
    </>;
  };

  return <OnlineSayfa gorsel={SAHNE_GORSEL.mahzen} oran={0.26} rtl={rtl} t={t} alt={<SonucSeridi hata={hata} bilgi={null} onBilgiSil={() => undefined} rtl={rtl} />}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/sokak")} />
      <View style={{ flex: 1 }} />
      <TakatHapi kalan={y.ben.takat.kalan} tavan={y.ben.takat.tavan} t={t} />
    </View>
    <SayfaBasi ust={y.yerlesim.ad} baslik={t("onl.sk.m.arka")} alt={durumSatiri} rtl={rtl} />
    <View style={{ gap: 14, marginTop: 16 }}>
      {!g ? (yukHata ? <Bant metin={t(ekHataAnahtari(yukHata))} rtl={rtl} eylem={t("onl.yenidenDene")} onEylem={() => void yukle()} /> : <Yukleniyor metin={t("onl.sc.yukleniyor")} />) : <>
        {yukHata ? <Bant metin={t(ekHataAnahtari(yukHata))} rtl={rtl} eylem={t("onl.yenidenDene")} onEylem={() => void yukle()} /> : null}
        {g.sicil ? <Yazi metin={applyParams(t("onl.sc.sicil"), [g.sicil.kalanAy])} rtl={rtl} renk={C.emberSoft} boy={13.5} /> : null}
        {sonuc ? <SonucKarti s={sonuc.s} puanVar={g.gece.agac.puan > sonuc.puan} onTamam={() => setSonuc(null)} /> : <>
          {ilk[rol] && !g[rol].engel ? <IlkKart rol={rol} onTamam={() => { setIlk({ ...ilk, [rol]: false }); void sucIlkIsaretle(rol); }} /> : null}
          {rol === "gece" ? geceIcerik(g) : asayisIcerik(g)}
          <InceSatir icon={rol === "gece" ? "eye" : "hood"} baslik={t(rol === "gece" ? "onl.sc.rol.asayis" : "onl.sc.rol.gece")} rtl={rtl} onPress={degistir}
            alt={rol === "gece" ? applyParams(t("onl.sc.rol.asayis.alt"), [g.asayis.dosyalar.length]) : t("onl.sc.rol.gece.alt")} />
        </>}
      </>}
    </View>
  </OnlineSayfa>;
}

export default function Yeralti() {
  return onlineEkranAcik() ? <OnlineKapisi><YeraltiEkran /></OnlineKapisi> : <OnlineYakinda />;
}
