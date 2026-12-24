// E5–E7 topluluk yüzeyi: meşrep seçimi, ortak dert katkısı, şenlik, hami/müdavim ve zaviye özeti.
import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n, applyParams } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { hap } from "../../lib/haptics";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, Cerceve, CizgiDugme, GeriDugme, Madalyon, Sahne, SonucSeridi, geriGit, hiza, yon } from "../../lib/online/ui";
import { Baslik2, SayfaBasi, Yukleniyor } from "../../lib/online/yasam-ui";
import { SAYFA_GORSEL } from "../../lib/online/sayfa-gorsel";
import { HayratKarti } from "../../lib/online/hayrat-ui";
import { DertEkleri, HazineDefteriKarti, KoruKarti, dertSonucMetni } from "../../lib/online/k4-ui";
import { hataAnahtari } from "../../lib/online/hata";
import { istekNoUret } from "../../lib/online/depo";
import type { ToplulukDurumu, ZaviyeIstegi } from "../../lib/online/toplum-veri";
import { ayFarki } from "../../lib/online/toplum-ui";
import { ZaviyeBolumu } from "../../lib/online/zaviye-ui";
import { KisiSecici, useKasabaKisileri } from "../../lib/online/kisi-secici";
import { DertKatkisi, SenlikKatkisi } from "../../lib/online/katki-ui";
import { adBicim } from "../../lib/ad-bicim";

type Mesrep = { el: "comert" | "hesapli" | "orta"; cesaret: "temkinli" | "gozupek" | "orta"; gurur: "mutevazi" | "gururlu" | "orta" };
const EKSENLER: { id: keyof Mesrep; secenekler: readonly string[] }[] = [
  { id: "el", secenekler: ["comert", "hesapli", "orta"] },
  { id: "cesaret", secenekler: ["temkinli", "gozupek", "orta"] },
  { id: "gurur", secenekler: ["mutevazi", "gururlu", "orta"] },
];

/** Bu ekranda yetki, zaviye yöneticiliğidir. */
const toplulukHatasi = (h: Parameters<typeof hataAnahtari>[0]) => ((h as string) === "yetki_yok" ? "onl.hata.yetki_yok" : hataAnahtari(h));

function ToplulukEkran() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { t, rtl, lang } = useI18n();
  const online = useOnline();
  const istemci = online.toplumIstemci();
  const [durum, setDurum] = useState<ToplulukDurumu | null>(null);
  const [secim, setSecim] = useState<Mesrep>({ el: "orta", cesaret: "orta", gurur: "orta" });
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [hedefId, setHedefId] = useState("");
  const { kisiler, daha } = useKasabaKisileri(online.yerlesim);

  const yukle = useCallback(async () => {
    if (!online.profil) return;
    setYukleniyor(true);
    const r = await istemci.toplulukOku();
    setYukleniyor(false);
    if (!r.ok) { setHata(t(toplulukHatasi(r.hata))); return; }
    setDurum(r.deger);
    setSecim({
      el: (r.deger.mesrep.eksenler.find((x) => x.eksen === "el")?.secili ?? "orta") as Mesrep["el"],
      cesaret: (r.deger.mesrep.eksenler.find((x) => x.eksen === "cesaret")?.secili ?? "orta") as Mesrep["cesaret"],
      gurur: (r.deger.mesrep.eksenler.find((x) => x.eksen === "gurur")?.secili ?? "orta") as Mesrep["gurur"],
    });
    setHata(null);
  }, [istemci, online.profil?.hesapId, t]);

  useEffect(() => { void yukle(); }, [yukle]);

  const gonder = async (yap: () => Promise<{ ok: boolean; hata?: string; deger?: unknown }>, mesaj: string | ((v: Record<string, unknown>) => string)) => {
    setHata(null); setBilgi(null); setYukleniyor(true);
    const r = await yap();
    setYukleniyor(false);
    if (!r.ok) { hap("error"); setHata(t(toplulukHatasi(r.hata as never))); return; }
    hap("success"); setBilgi(typeof mesaj === "string" ? mesaj : `${t("onl.topluluk.katkiYapildi")} ${mesaj((r.deger ?? {}) as Record<string, unknown>)}`);
    await online.yerlesimYukle(true);
    await yukle();
  };
  const zaviyeEylem = (islem: ZaviyeIstegi["islem"], ek: Partial<ZaviyeIstegi> = {}, mesaj = "onl.topluluk.zaviye.islemTamam") => {
    const istekNo = istekNoUret();
    void gonder(() => istemci.zaviye({ islem, ...ek, istekNo }), t(mesaj));
  };

  if (!online.profil) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 18, justifyContent: "center" }}>
    <Bant tur="bilgi" metin={t("onl.v.profilYok")} rtl={rtl} eylem={t("onl.p.giriseDon")} onEylem={() => router.replace("/online")} />
  </View>;

  // Zaten bağı ya da bekleyen teklifi olan kişi yeniden seçilemez.
  const hamiBagli = new Set((durum ? [...durum.hami.suren, ...durum.hami.giden, ...durum.hami.gelen] : []).flatMap((b) => [b.hami.id, b.cirak.id]));
  const hamiAdaylari = kisiler.filter((x) => !hamiBagli.has(x.id));
  const ay = online.yerlesim?.saat.oyunAyi ?? null;
  return <Sahne gorsel={SAYFA_GORSEL.topluluk} oran={0.3} koyu={0.22}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 28, gap: 12 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center" }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/sokak")} />
    </View>
    <SayfaBasi ust={online.yerlesim?.yerlesim.ad ?? adBicim(online.profil.yerlesim, lang)} baslik={t("onl.topluluk.baslik")} alt={t("onl.topluluk.alt")} rtl={rtl} />
    {yukleniyor && !durum ? <Yukleniyor metin={t("onl.topluluk.yukleniyor")} /> : null}

    <Baslik2 metin={t("onl.topluluk.gostergeler")} rtl={rtl} />
    {durum ? <Cerceve ic={{ padding: 12, gap: 12 }}>
      {(["arz", "moral", "asayis"] as const).map((alan) => {
        const deger = durum.gostergeler[alan];
        const oran = Math.max(0, Math.min(100, deger));
        return <View key={alan} style={{ gap: 5 }}>
          <View style={{ flexDirection: yon(rtl), justifyContent: "space-between" }}>
            <Text style={{ fontFamily: F.display, color: C.parchment, fontSize: 13 }}>{t("onl.topluluk.gosterge." + alan)}</Text>
            <Text style={{ fontFamily: F.display, color: C.goldBright, fontSize: 13 }}>{deger}/100</Text>
          </View>
          <View style={{ height: 7, borderRadius: 5, overflow: "hidden", backgroundColor: "rgba(201,162,78,0.16)" }}>
            <View style={{ width: `${oran}%` as `${number}%`, height: 7, backgroundColor: alan === "asayis" ? C.sage : C.gold, borderRadius: 5 }} />
          </View>
          {(durum.gostergeler.dengeler?.[alan] ?? durum.gostergeler.denge) > durum.gostergeler.denge ? <Text style={{ fontFamily: F.serif, fontSize: 12.5, color: C.sage, textAlign: hiza(rtl) }}>{applyParams(t("onl.hayrat.denge"), [durum.gostergeler.dengeler?.[alan] ?? 0])}</Text> : null}
        </View>;
      })}
    </Cerceve> : null}

    {durum?.hayrat ? <HayratKarti h={durum.hayrat} ay={online.yerlesim?.saat.oyunAyi ?? null} para={online.yerlesim?.ben.para ?? null} mesgul={yukleniyor}
      onYaptir={(tur) => void gonder(() => istemci.hayrat({ islem: "yaptir", tur, istekNo: istekNoUret() }), t("onl.hayrat.tamam"))}
      onSofra={() => void gonder(() => istemci.hayrat({ islem: "sofra", istekNo: istekNoUret() }), t("onl.hayrat.sofra.tamam"))} /> : null}

    <Baslik2 metin={t("onl.topluluk.mesrep")} rtl={rtl} />
    {durum ? <Cerceve ic={{ padding: 12, gap: 10 }}>
      <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t(durum.mesrep.secildi ? "onl.topluluk.mesrep.secildi" : "onl.topluluk.mesrep.aciklama")}</Text>
      {EKSENLER.map((e) => <View key={e.id} style={{ gap: 6 }}>
        <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.topluluk.mesrep.eksen." + e.id)}</Text>
        <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 6 }}>
          {e.secenekler.map((v) => {
            const aktif = secim[e.id] === v;
            return <CizgiDugme key={v} etiket={t("onl.topluluk.mesrep.uc." + v)} icon={aktif ? "check-circle" : "circle"} rtl={rtl} kucuk kapali={!durum.mesrep.secimAcik || yukleniyor}
              onPress={() => setSecim((p) => ({ ...p, [e.id]: v }))} />;
          })}
        </View>
      </View>)}
      {durum.mesrep.secimAcik ? <CizgiDugme etiket={t("onl.topluluk.mesrep.kaydet")} icon="check" rtl={rtl} kapali={yukleniyor}
        onPress={() => void gonder(() => istemci.mesrep({ ...secim, istekNo: istekNoUret() }), t("onl.topluluk.mesrep.kaydedildi"))} /> : null}
    </Cerceve> : null}

    <Baslik2 metin={t("onl.topluluk.ortakDert")} rtl={rtl} sag={durum ? <Text style={{ fontFamily: F.display, color: C.gold }}>{durum.ortakDert.acik.length}</Text> : undefined} />
    {durum?.ortakDert.acik.length ? durum.ortakDert.acik.map((d) => <Cerceve key={d.id} ic={{ padding: 12, gap: 9 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 9 }}>
        <Madalyon icon="shield-alert" size={38} aktif />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{t("onl.topluluk.dert." + d.tur)}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.dert.ilerleme"), [d.puan, d.esik, ay === null ? "—" : ayFarki(t, d.bitis, ay)])}</Text>
        </View>
      </View>
      <View style={{ height: 6, borderRadius: 4, backgroundColor: "rgba(201,162,78,0.16)", overflow: "hidden" }}>
        <View style={{ width: `${Math.min(100, Math.round(d.puan / Math.max(1, d.esik) * 100))}%` as `${number}%`, height: 6, backgroundColor: C.sage }} />
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 12.5, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.dert.katilim"), [d.benim?.kalan ?? 0])}</Text>
      {d.defter.length ? <Text style={{ fontFamily: F.serif, fontSize: 12.5, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.dert.katilanlar"), [d.defter.slice(0, 5).map((x) => x.ad).join(" · ")])}</Text> : null}
      <DertKatkisi d={d} o={durum.ortakDert} y={online.yerlesim} envanter={online.envanter} mesgul={yukleniyor}
        onKatki={(g) => void gonder(() => istemci.ortakDert({ dert: d.id, ...g, istekNo: istekNoUret() }), (v) => dertSonucMetni(t, v))} />
      <DertEkleri d={d} t={t} rtl={rtl} />
    </Cerceve>) : <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.topluluk.dert.bos")}</Text>}
    {durum?.ortakDert.acik.length && typeof durum.ortakDert.kurallar.kamuYuzde === "number" ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.dert.kamu"), [durum.ortakDert.kurallar.kamuYuzde], lang)}</Text> : null}

    <Baslik2 metin={t("onl.topluluk.senlik")} rtl={rtl} />
    {durum?.senlik.simdiki ? <Cerceve ic={{ padding: 12, gap: 8 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <Madalyon icon="calendar-heart" size={40} aktif />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{t("onl.topluluk.senlik." + durum.senlik.simdiki.tur)}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.senlik.bilgi"), [ay === null ? "—" : ayFarki(t, durum.senlik.simdiki.bitis, ay)])}</Text>
        </View>
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.senlik.katilim"), [durum.senlik.simdiki.benim.sayi, durum.senlik.simdiki.benim.kalan])}</Text>
      <View style={{ gap: 3 }}>
        <Text style={{ fontFamily: F.display, fontSize: 12.5, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.topluluk.senlik.levha")}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>
          {durum.senlik.simdiki.levha.length ? durum.senlik.simdiki.levha.slice(0, 8).map((x) => x.ad).join(" · ") : t("onl.topluluk.senlik.levhaBos")}
        </Text>
      </View>
      {durum.senlik.simdiki.susleme ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.sage, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.senlik.susleme"), [typeof durum.senlik.kurallar.suslemeMoral === "number" ? durum.senlik.kurallar.suslemeMoral : 2])}</Text> : null}
      <SenlikKatkisi s={durum.senlik.simdiki} d={durum} y={online.yerlesim} envanter={online.envanter} mesgul={yukleniyor}
        onKatki={(g) => void gonder(() => istemci.senlik({ ...g, istekNo: istekNoUret() }), t("onl.topluluk.senlik.katildi"))} />
    </Cerceve> : <Text style={{ fontFamily: F.serif, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.topluluk.senlik.yok")}</Text>}

    {durum && (durum.hazineDefteri || durum.koru || online.yerlesim) ? <>
      <HazineDefteriKarti d={durum.hazineDefteri} />
      <KoruKarti koru={durum.koru} onBitti={() => { void yukle(); }} />
    </> : null}

    <Baslik2 metin={t("onl.topluluk.hami.baslik")} rtl={rtl} />
    {durum?.hami.gelen.map((b) => <Cerceve key={b.gonderen + b.acilis} ic={{ padding: 11, gap: 8 }}>
      <Text style={{ fontFamily: F.serif, color: C.parchment, fontSize: 14, textAlign: hiza(rtl) }}>{b.rolum === "hami" ? applyParams(t("onl.topluluk.hami.istekGeldi"), [b.cirak.ad]) : applyParams(t("onl.topluluk.hami.teklif"), [b.hami.ad, b.cirak.ad])}</Text>
      <View style={{ flexDirection: yon(rtl), gap: 8 }}>
        <CizgiDugme etiket={t("onl.topluluk.hami.kabul")} icon="check" rtl={rtl} kucuk kapali={yukleniyor}
          onPress={() => void gonder(() => istemci.hami({ islem: "kabul", hedef: b.gonderen, istekNo: istekNoUret() }), t("onl.topluluk.hami.kabulEdildi"))} />
        <CizgiDugme etiket={t("onl.topluluk.hami.ret")} icon="x" rtl={rtl} kucuk kapali={yukleniyor}
          onPress={() => void gonder(() => istemci.hami({ islem: "ret", hedef: b.gonderen, istekNo: istekNoUret() }), t("onl.topluluk.hami.reddedildi"))} />
      </View>
    </Cerceve>)}
    {durum?.hami.suren.map((b) => {
      const diger = b.rolum === "hami" ? b.cirak.ad : b.hami.ad;
      const hedef = b.rolum === "hami" ? b.cirak.id : b.hami.id;
      return <Cerceve key={b.hami.id + b.cirak.id} ic={{ padding: 11, gap: 8 }}>
        <Text style={{ fontFamily: F.serif, color: C.parchment, fontSize: 14, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.hami.aktif"), [diger])}</Text>
        <CizgiDugme etiket={t("onl.topluluk.hami.birak")} icon="unlink" rtl={rtl} kucuk kapali={yukleniyor}
          onPress={() => void gonder(() => istemci.hami({ islem: "birak", hedef, istekNo: istekNoUret() }), t("onl.topluluk.hami.birakildi"))} />
      </Cerceve>;
    })}
    {durum?.hami.giden.map((b) => <Text key={b.gonderen + b.acilis} style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.hami.bekliyor"), [b.hami.ad, b.cirak.ad])}</Text>)}
    {durum && (durum.hami.hamiOlabilir || durum.hami.yeniGelen) ? <Cerceve ic={{ padding: 12, gap: 8 }}>
      <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 13, textAlign: hiza(rtl) }}>{t(durum.hami.hamiOlabilir ? "onl.topluluk.hami.uygun" : "onl.topluluk.hami.yeniGelen")}</Text>
      <Text style={{ fontFamily: F.display, fontSize: 13.5, color: C.goldBright, textAlign: hiza(rtl) }}>{t(durum.hami.hamiOlabilir ? "onl.hm.secTeklif" : "onl.hm.secIste")}</Text>
      <KisiSecici kisiler={hamiAdaylari} secili={hedefId} onSec={setHedefId} ipucu={false} daha={daha} />
      {hamiAdaylari.length ? <CizgiDugme etiket={t(durum.hami.hamiOlabilir ? "onl.topluluk.hami.teklifVer" : "onl.topluluk.hami.iste")} icon="handshake" rtl={rtl} kapali={yukleniyor || !hamiAdaylari.some((x) => x.id === hedefId)}
        onPress={() => void gonder(() => istemci.hami({ islem: durum.hami.hamiOlabilir ? "teklif" : "iste", hedef: hedefId, istekNo: istekNoUret() }), t("onl.topluluk.hami.gonderildi"))} /> : null}
    </Cerceve> : null}
    <Baslik2 metin={t("onl.topluluk.toplumsal")} rtl={rtl} />
    {durum ? <Cerceve ic={{ padding: 12, gap: 8 }}>
      <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.mudavim"), [durum.mudavim.rozet ? t("onl.topluluk.rozet." + durum.mudavim.rozet) : t("onl.topluluk.rozet.yok"), durum.mudavim.ziyaret])}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.zaviye"), [durum.zaviye.kasabada.length, durum.zaviye.benim ? 1 : 0])}</Text>
    </Cerceve> : null}
    {durum ? <ZaviyeBolumu kisiler={kisiler} daha={daha} z={durum.zaviye} y={online.yerlesim} mesgul={yukleniyor} eylem={zaviyeEylem} /> : null}
    <CizgiDugme etiket={t("onl.topluluk.yenile")} icon="refresh-cw" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void yukle()} />
  </ScrollView>
    <SonucSeridi hata={hata} bilgi={bilgi} onBilgiSil={() => setBilgi(null)} rtl={rtl} />
  </Sahne>;
}

export default function OnlineTopluluk() {
  return onlineEkranAcik() ? <OnlineKapisi><ToplulukEkran /></OnlineKapisi> : <OnlineYakinda />;
}
