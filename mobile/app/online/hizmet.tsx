// E4.3 hizmet pazarı: öğrenilmiş hizmeti hazırla, ilan et, satın al veya ilanı geri çek.
import { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, ScrollView } from "react-native";
import type { ReactNode } from "react";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n, applyParams } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { hap } from "../../lib/haptics";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, Cerceve, CizgiDugme, GeriDugme, Madalyon, Sahne, SonucSeridi, geriGit, hiza, yon } from "../../lib/online/ui";
import { Baslik2, Rozet, SayfaBasi, Yukleniyor } from "../../lib/online/yasam-ui";
import { SAYFA_GORSEL } from "../../lib/online/sayfa-gorsel";
import { ekHataAnahtari } from "../../lib/online/ek-istemci";
import { useHizmetIstemci, type HizmetDurumu, type HizmetIstemci, type HizmetIslemYaniti } from "../../lib/online/hizmet-veri";
import { HizmetKaliteSatiri, asinmaMetni, etkiMetni, gorevKatkiMetni } from "../../lib/online/k4-ui";
import { ayTarihi, meslekYaz } from "../../lib/online/metin";
import { KisiPayiNotu, malAdi } from "../../lib/online/ekonomi-ui";

type Ceviri = (k: string) => string;
const sayi = (v: string, varsayilan: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : varsayilan;
};

function HizmetKarti({ baslik, alt, icon, rtl, children }: { baslik: string; alt: string; icon: string; rtl: boolean; children: ReactNode }) {
  return <Cerceve ic={{ padding: 12, gap: 9 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
      <Madalyon icon={icon} size={42} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.display, fontSize: 15.5, color: C.parchment, textAlign: hiza(rtl) }}>{baslik}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{alt}</Text>
      </View>
    </View>
    {children}
  </Cerceve>;
}

function HizmetEkran() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { t, rtl, lang } = useI18n();
  const online = useOnline();
  const istemci = useHizmetIstemci();
  const [durum, setDurum] = useState<HizmetDurumu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [adetler, setAdetler] = useState<Record<string, string>>({});
  const [fiyatlar, setFiyatlar] = useState<Record<string, string>>({});
  const [sonuc, setSonuc] = useState<string | null>(null);

  const yukle = useCallback(async () => {
    if (!istemci || !online.profil) return;
    setYukleniyor(true);
    const r = await istemci.yukle();
    setYukleniyor(false);
    if (r.ok) { setDurum(r.deger); setHata(null); }
    else setHata(t(ekHataAnahtari(r.hata)));
  }, [istemci, t, online.profil?.hesapId]);

  useEffect(() => { void yukle(); }, [yukle]);

  /** Metni varsa anahtar, yoksa yedek anahtar. */
  const ya = (k: string, yedek: string) => { const v = t(k); return v !== k ? v : t(yedek); };
  const islem = async (yap: () => ReturnType<HizmetIstemci["hazirla"]>, mesaj: string | ((v: HizmetIslemYaniti) => string)) => {
    if (!istemci || !online.profil) return;
    setHata(null); setSonuc(null);
    const r = await yap();
    if (r.ok) { hap("success"); setSonuc(typeof mesaj === "string" ? mesaj : mesaj(r.deger)); await online.yerlesimYukle(true); await yukle(); }
    else { hap("error"); setHata(t(ekHataAnahtari(r.hata))); }
  };

  if (!online.profil) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 18, justifyContent: "center" }}>
    <Bant tur="bilgi" metin={t("onl.v.profilYok")} rtl={rtl} eylem={t("onl.p.giriseDon")} onEylem={() => router.replace("/online")} />
  </View>;

  return <Sahne gorsel={SAYFA_GORSEL.hizmet} oran={0.3} koyu={0.22}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 24, gap: 12 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center" }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/sokak")} />
    </View>
    <SayfaBasi ust={online.yerlesim?.yerlesim.ad ?? online.profil.yerlesim} baslik={t("onl.hizmet.baslik")} alt={t("onl.hizmet.alt")} rtl={rtl} />
    {!istemci ? <Bant tur="bilgi" metin={t("onl.hizmet.onizlemeYok")} rtl={rtl} /> : null}
    {yukleniyor && !durum ? <Yukleniyor metin={t("onl.hizmet.yukleniyor")} /> : null}

    <Baslik2 metin={t("onl.hizmet.katalog")} rtl={rtl} sag={durum ? <Text style={{ fontFamily: F.display, color: C.gold }}>{durum.katalog.length}</Text> : undefined} />
    {durum?.katalog.map((x) => {
      const girdiler = Object.entries(x.girdi).map(([mal, n]) => applyParams(t("onl.hizmet.girdi"), [n, t("onl.mal." + mal)])).join(" · ") || t("onl.hizmet.girdiYok");
      const alt = [meslekYaz(x.meslek, lang), ya("onl.hizmet.dugum." + x.id, "onl.k4.hz.dugumYok"), applyParams(t("onl.hizmet.takat"), [x.takat]), girdiler].join(" · ");
      return <HizmetKarti key={x.id} baslik={t("onl.hizmet.ad." + x.id)} alt={alt} icon="hands-helping" rtl={rtl}>
        <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
          <Rozet metin={x.acik ? t("onl.hizmet.acik") : t("onl.hizmet.kilitli")} renk={x.acik ? C.sage : C.parchmentMuted} dolu={x.acik} />
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.hizmet.kota"), [x.aylikTavan])}</Text>
        </View>
        {x.acik ? <CizgiDugme etiket={t("onl.hizmet.hazirla")} icon="hammer" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void islem(() => istemci!.hazirla(x.id, 1), (v) => [t("onl.hizmet.hazirlandi"),
          v.hazirlama?.kalite?.yuzde ? applyParams(t("onl.k4.hz.kaliteKisa"), [v.hazirlama.kalite.yuzde]) : "",
          v.hazirlama?.arac ? asinmaMetni(t, [v.hazirlama.arac]) : ""].filter(Boolean).join(" · "))} /> : null}
        <HizmetKaliteSatiri k={x.kalite} t={t} rtl={rtl} />
        {etkiMetni(t, x.etki) ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.sage, textAlign: hiza(rtl) }}>{etkiMetni(t, x.etki)}</Text> : null}
        {x.arac ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.hz.arac"), [t("onl.k4.hz.aracHedef." + x.arac.hedef), x.arac.birim])}</Text> : null}
      </HizmetKarti>;
    })}

    <Baslik2 metin={t("onl.hizmet.stok")} rtl={rtl} />
    {durum?.stok.length ? durum.stok.map((x) => <HizmetKarti key={x.id} baslik={t("onl.hizmet.ad." + x.hizmet)} alt={[applyParams(t("onl.hizmet.stokBilgi"), [x.adet, x.kalanAy]), x.kalite ? applyParams(t("onl.k4.hz.kaliteKisa"), [x.kalite]) : "", etkiMetni(t, x.etki)].filter(Boolean).join(" · ")} icon="package" rtl={rtl}>
      <View style={{ flexDirection: yon(rtl), gap: 8, alignItems: "center" }}>
        <TextInput accessibilityLabel={t("onl.hizmet.fiyat")} keyboardType="number-pad" value={fiyatlar[x.id] ?? String(x.fiyatTaban ?? 1)} onChangeText={(v) => setFiyatlar((p) => ({ ...p, [x.id]: v }))} style={{ flex: 1, minHeight: 44, borderWidth: 1, borderColor: C.goldDim, borderRadius: 8, color: C.parchment, paddingHorizontal: 10, textAlign: hiza(rtl), fontFamily: F.display }} />
        <CizgiDugme etiket={t("onl.hizmet.ilanVer")} icon="scroll" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void islem(() => istemci!.ilan(x.id, 1, sayi(fiyatlar[x.id] ?? "", x.fiyatTaban ?? 1)), t("onl.hizmet.ilanAcildi"))} />
      </View>
    </HizmetKarti>) : <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.hizmet.stokBos")}</Text>}

    <Baslik2 metin={t("onl.hizmet.pazar")} rtl={rtl} sag={durum ? <Text style={{ fontFamily: F.display, color: C.gold }}>{durum.ilanlar.length}</Text> : undefined} />
    {durum?.ilanlar.length ? durum.ilanlar.map((x) => <HizmetKarti key={x.id} baslik={t("onl.hizmet.ad." + x.hizmet)} alt={[applyParams(t("onl.hizmet.ilanBilgi"), [x.ad, x.adet, x.birimFiyat, x.kalanAy]), x.kalite ? applyParams(t("onl.k4.hz.kaliteKisa"), [x.kalite]) : "", etkiMetni(t, x.etki)].filter(Boolean).join(" · ")} icon="store" rtl={rtl}>
      {x.benim
        ? <CizgiDugme etiket={t("onl.hizmet.ilanGeri")} icon="undo" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void islem(() => istemci!.geri(x.id), t("onl.hizmet.ilanIade"))} />
        : <><KisiPayiNotu kisi={x.kisi} />
          {x.engel ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, lineHeight: 18, color: C.emberSoft, textAlign: hiza(rtl) }}>{t(ekHataAnahtari(x.engel as Parameters<typeof ekHataAnahtari>[0]))}</Text> : null}
          <CizgiDugme etiket={t("onl.hizmet.satinAl")} icon="coins" rtl={rtl} kucuk kapali={yukleniyor || !!x.engel} onPress={() => void islem(() => istemci!.satinAl(x.id, 1), (v) => [t("onl.hizmet.satinAlindi"),
          v.islem?.istenen ? applyParams(t("onl.t5.gerekenAdet"), [v.islem.adet, v.islem.istenen, v.islem.tutar]) : "",
          ...Object.entries(v.islem?.onarim ?? {}).map(([mal, n]) => applyParams(t("onl.k4.hz.onarildi"), [malAdi(t, mal), n])),
          ...Object.entries(v.islem?.isleme ?? {}).map(([mal, n]) => applyParams(t("onl.k4.hz.islendi"), [n, malAdi(t, mal)]))].filter(Boolean).join(" "))} /></>}
    </HizmetKarti>) : <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.hizmet.pazarBos")}</Text>}
    <Baslik2 metin={t("onl.hizmet.gorevler")} rtl={rtl} sag={durum ? <Text style={{ fontFamily: F.display, color: C.gold }}>{durum.gorevler.length}</Text> : undefined} />
    {durum?.gorevler.length ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.k4.gr.koltuk")}</Text> : null}
    {durum?.gorevler.length ? durum.gorevler.map((x) => <HizmetKarti key={x.id} baslik={t("onl.hizmet.gorev.ad." + x.tur)}
      alt={[applyParams(t("onl.hizmet.gorev.bilgi"), [x.odul, x.takat, ayTarihi(t, x.sonAy)]),
        x.meslek ? applyParams(t("onl.k4.gr.meslek"), [meslekYaz(x.meslek, lang)]) : "",
        x.gosterge ? applyParams(t("onl.k4.gr.gidiyor"), [t("onl.topluluk.gosterge." + x.gosterge)]) : "",
        x.arac ? applyParams(t("onl.k4.gr.aracGerek"), [malAdi(t, x.arac)]) : ""].filter(Boolean).join(" · ")} icon="shield" rtl={rtl}>
      <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{ya("onl.k4.gr.aciklama." + x.tur, "onl.k4.gr.aciklama.genel")}</Text>
      <CizgiDugme etiket={t("onl.hizmet.gorev.teslim")} icon="medal" rtl={rtl} kucuk kapali={yukleniyor}
        onPress={() => void islem(() => istemci!.gorevTeslim(x.id), (v) => [t("onl.hizmet.gorev.tamam"),
          v.katki ? gorevKatkiMetni(t, v.katki, x.gosterge) : "", asinmaMetni(t, [v.arac, v.ekArac])].filter(Boolean).join(" · "))} />
    </HizmetKarti>) : <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.hizmet.gorev.bos")}</Text>}

    <Baslik2 metin={t("onl.hizmet.npcTalepleri")} rtl={rtl} sag={durum ? <Text style={{ fontFamily: F.display, color: C.gold }}>{durum.npcTalepleri.length}</Text> : undefined} />
    {durum?.npcTalepleri.length ? durum.npcTalepleri.map((x) => {
      const stokVar = durum.stok.some((s) => s.hizmet === x.hizmet && s.adet > 0);
      return <HizmetKarti key={x.id} baslik={t("onl.hizmet.ad." + x.hizmet)}
        alt={[applyParams(t("onl.hizmet.npcTalepBilgi"), [t("onl.hizmet.npcTalepKisi"), x.odul, ayTarihi(t, x.sonAy)]), x.oncelik ? t("onl.k4.hz.oncelik") : ""].filter(Boolean).join(" · ")}
        icon="scroll-open" rtl={rtl}>
        {stokVar ? null : <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.hizmet.npcTalepStokYok")}</Text>}
        <CizgiDugme etiket={t("onl.hizmet.npcTalepTeslim")} icon="hands-helping" rtl={rtl} kucuk kapali={yukleniyor || !stokVar}
          onPress={() => void islem(() => istemci!.talepTeslim(x.id), t("onl.hizmet.npcTalepTamam"))} />
      </HizmetKarti>;
    }) : <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.hizmet.npcTalepBos")}</Text>}
        <CizgiDugme etiket={t("onl.hizmet.yenile")} icon="refresh-cw" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void yukle()} />
  </ScrollView>
    <SonucSeridi hata={hata} bilgi={sonuc} onBilgiSil={() => setSonuc(null)} rtl={rtl} />
  </Sahne>;
}

export default function OnlineHizmet() {
  return onlineEkranAcik() ? <OnlineKapisi><HizmetEkran /></OnlineKapisi> : <OnlineYakinda />;
}
