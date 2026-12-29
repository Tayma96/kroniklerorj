// Divan (siyaset) ekranı: bölge durumu, Sultanlık/Moğol nedenleri, makamlar (aday ol, oy, onay, gösterme, yetki
// paneli), azil-itiraz, darbe (hazırlık, destek, ilan, savunma, ateşkes), ittifak ve kayıtlar. Her eylemde şart,
// sonuç ve bedel yazılı; şans yalnız oy eşitliği kurasında (etiketli). Çift dokunuş kilidi + istekNo tekrar güvenliği.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { GameIcon } from "../../lib/icons";
import { applyParams, useI18n } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { hap } from "../../lib/haptics";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, Cerceve, CizgiDugme, GeriDugme, Madalyon, Sahne, SonucSeridi, belir, geriGit, hiza, yon } from "../../lib/online/ui";
import { Secenekler, ayFarki } from "../../lib/online/toplum-ui";
import { DevletPaneli } from "../../lib/online/devlet-ui";
import { Baslik2, Rozet, SayfaBasi, Yukleniyor } from "../../lib/online/yasam-ui";
import { SAYFA_GORSEL } from "../../lib/online/sayfa-gorsel";
import { ayTarihi } from "../../lib/online/metin";
import { ekHataMi, type EkHata } from "../../lib/online/ek-istemci";
import { istekNoUret } from "../../lib/online/depo";
import { useSiyasetIstemci, type SiyasetDurumu } from "../../lib/online/siyaset-veri";
import { AzilKarti, DarbeHazirlikKarti, IkiAdim, MakamKarti, Not, kayitMetni, siyasetHataAnahtari, type SiyasetBaglam } from "../../lib/online/siyaset-ui";

function SiyasetEkran() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { t, rtl, lang } = useI18n();
  const online = useOnline();
  const istemci = useSiyasetIstemci();
  const [durum, setDurum] = useState<SiyasetDurumu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  // Sunucunun istemcide henüz tanınmayan kodu `ham` ile gelir; ek tabloda metni varsa o gösterilir.
  const hataMetni = (r: { hata: EkHata; ham?: string }) => {
    const kod = r.ham && ekHataMi(r.ham) ? r.ham : r.hata;
    return t(siyasetHataAnahtari(kod));
  };
  const [sonuc, setSonuc] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [ittifakHedef, setIttifakHedef] = useState("");

  // Yarış güvenliği: her yükleme bir sürüm numarası alır; yalnız en son istek (ve ekran hâlâ açıkken) state yazar.
  // Bir yazma işlemi görünüm döndürünce sürüm artar, uçuştaki eski yükleme taze durumu ezemez.
  const surum = useRef(0);
  const canli = useRef(true);
  useEffect(() => { canli.current = true; return () => { canli.current = false; surum.current++; }; }, []);
  const yukle = useCallback(async () => {
    if (!istemci || !online.profil) return;
    const no = ++surum.current;
    setYukleniyor(true);
    try {
      const r = await istemci.yukle();
      if (!canli.current || no !== surum.current) return;
      if (r.ok) { setDurum(r.deger); setHata(null); }
      else setHata(hataMetni(r));
    } finally {
      if (canli.current && no === surum.current) setYukleniyor(false);
    }
  }, [istemci, online.profil?.hesapId, t]);

  useEffect(() => { void yukle(); }, [yukle]);
  // "Yenile" kilidi: üst üste dokunuş tek istek yollar.
  const yenileKilit = useRef(false);
  const yenile = async () => {
    if (yenileKilit.current) return;
    yenileKilit.current = true;
    try { await yukle(); } finally { yenileKilit.current = false; }
  };
  useEffect(() => { if (!online.dunya) void online.dunyaYukle(); }, [online.dunya, online.dunyaYukle]);

  // Çift dokunuş kilidi: durum güncellemesi bir çizim gecikir; kilit ref'le anında kapanır.
  const kilit = useRef(false);
  const islem = async (govde: Record<string, unknown>, mesaj: string) => {
    if (!istemci || !online.profil || kilit.current) return;
    kilit.current = true;
    setHata(null); setSonuc(null); setYukleniyor(true);
    try {
      const r = await istemci.yaz(govde);
      if (!canli.current) return;
      if (!r.ok) { hap("error"); setHata(hataMetni(r)); return; }
      hap("success");
      setSonuc(mesaj);
      if (r.deger.gorunum) { surum.current++; setDurum(r.deger.gorunum); }
      else await yukle();
    } finally {
      kilit.current = false;
      if (canli.current) setYukleniyor(false);
    }
  };
  const [acik, setAcik] = useState<Record<string, boolean>>({});
  const [talimatAcik, setTalimatAcik] = useState(false);
  const yerAdi = useCallback((id: string) => {
    for (const b of online.dunya?.beylikler ?? []) {
      const y = b.yerlesimler.find((x) => x.id === id);
      if (y) return y.ad;
      if (b.id === id) return b.ad;
    }
    return id;
  }, [online.dunya]);
  const baglam: SiyasetBaglam | null = durum ? { t, rtl, durum, kurallar: durum.kurallar, mesgul: yukleniyor, yerAdi, islem: (g, m) => void islem(g, m) } : null;
  // Benim makamlarım, sonra yerleşimimdeki açık seçimler, sonra bölgenin geri kalanı.
  const makamlar = useMemo(() => {
    if (!durum) return [];
    const ben = durum.benim;
    const puan = (m: SiyasetDurumu["makamlar"][number]) =>
      (ben?.makamlar.includes(m.id) || ben?.vekillikler.includes(m.id) ? 0 : ben?.adayliklar.includes(m.id) ? 1 : m.secim && (m.yer === ben?.yerlesim || m.yer === durum.bolge.id || m.tur === "sehirBeyi") ? 2 : m.yer === ben?.yerlesim ? 3 : 4);
    return [...durum.makamlar].sort((a, b) => puan(a) - puan(b));
  }, [durum]);

  if (!online.profil) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 18, justifyContent: "center" }}>
    <Bant tur="bilgi" metin={t("onl.v.profilYok")} rtl={rtl} eylem={t("onl.p.giriseDon")} onEylem={() => router.replace("/online")} />
  </View>;

  const bolge = durum?.bolge;
  const darbe = bolge?.darbe as Record<string, any> | null | undefined;
  const baris = darbe?.barisTeklifi as Record<string, any> | null | undefined;
  const taraf = darbe?.benimTaraf as "saldiran" | "savunan" | null | undefined;
  const pencereAcik = !!darbe && (darbe.durum === "ilan" || darbe.durum === "catışma")
    && typeof darbe.cozumAy === "number" && !!durum && durum.ay < darbe.cozumAy;
  const teklifVerebilir = pencereAcik && !!taraf && (!baris || baris.durum === "ret");
  const yanitlayabilir = pencereAcik && baris?.durum === "bekliyor" && !!taraf && taraf !== baris.taraf;
  const savunmaMakam = durum?.makamlar.find((m) => (m.tur === "sehirBeyi" || m.tur === "ahiBasi") && durum.benim?.makamlar.includes(m.id));
  const savunmaVerebilir = pencereAcik && !!savunmaMakam && !taraf && !darbe?.benimDestek;
  const talimat = (darbe?.benimTalimat ?? null) as "kabul" | "ret" | null;
  const talimatVerebilir = pencereAcik && !!taraf;
  const gosterge = bolge?.gostergeler ?? {};
  const devlet = bolge?.devlet;
  /** `divanAdaylari` yalnız devletin beyine döner; yönetim bölümünü sunucunun bu işareti açar. */
  const devletBeyi = !!devlet?.divanAdaylari;
  const beylikler = online.dunya?.beylikler ?? [];
  const ittifakSecenekleri = beylikler.filter((x) => x.id !== bolge?.id).map((x) => x.id);
  const beylikAdi = (id: string) => beylikler.find((x) => x.id === id)?.ad ?? id;

  return <Sahne gorsel={SAYFA_GORSEL.siyaset} oran={0.3} koyu={0.22}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 26, gap: 12 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center" }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/sokak")} />
    </View>
    <SayfaBasi ust={online.yerlesim?.yerlesim.ad ?? yerAdi(online.profil.yerlesim)} baslik={t("onl.siyaset.baslik")} alt={t("onl.siyaset.alt")} rtl={rtl} />
    {!istemci ? <Bant tur="bilgi" metin={t("onl.siyaset.onizlemeYok")} rtl={rtl} /> : null}
    {yukleniyor && !durum ? <Yukleniyor metin={t("onl.siyaset.yukleniyor")} /> : null}

    {bolge ? <>
      <Cerceve ic={{ padding: 13, gap: 10 }}>
        <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
          <Madalyon icon="castle" size={42} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.display, fontSize: 18, color: C.parchment, textAlign: hiza(rtl) }}>{bolge.ad}</Text>
            {durum ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{ayTarihi(t, durum.ay)}</Text> : null}
            <View style={{ flexDirection: yon(rtl) }}><Rozet metin={t("onl.siyaset.mesruiyet." + (bolge.mesruiyet?.kademe ?? "dengeli"))} renk={C.goldBright} /></View>
          </View>
        </View>
        <View style={{ flexDirection: yon(rtl), gap: 8 }}>
          {(["arz", "moral", "guvenlik"] as const).map((ad) => {
            const g = gosterge[ad];
            return <View key={ad} style={{ flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 2, gap: 3, justifyContent: "space-between" }}>
              <Text style={{ fontFamily: F.serif, fontSize: 12.5, lineHeight: 16, color: C.parchmentDim, textAlign: "center" }}>{t("onl.siyaset.gosterge." + ad)}</Text>
              <Text style={{ fontFamily: F.display, fontSize: 20, color: C.goldBright, textAlign: "center" }}>{g?.deger ?? "—"}</Text>
            </View>;
          })}
        </View>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between" }}>
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.kasa")}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment }}>{bolge.kasa} {t("onl.siyaset.akce")}</Text>
        </View>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between" }}>
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.vergi")}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment }}>{bolge.vergi?.oran ?? "—"}/4</Text>
        </View>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between" }}>
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.alarm")}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment }}>{t("onl.siyaset.alarm." + (bolge.alarm ?? "olagan"))}</Text>
        </View>
      </Cerceve>

      {durum?.sultanlik?.mogol ? <Cerceve ic={{ padding: 12, gap: 6 }}>
        <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
          <Text style={{ flex: 1, fontFamily: F.display, fontSize: 13.5, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.sultanlik"), [durum.sultanlik.sultan?.ad ?? "—", t("onl.siyaset.mesruiyet." + (durum.sultanlik.mesruiyet?.kademe ?? "dengeli"))])}</Text>
        </View>
        <Not rtl={rtl} metin={applyParams(t("onl.sy.mogolDurum"), [t("onl.sy.mogol." + durum.sultanlik.mogol.tutum), durum.sultanlik.mogol.gerilim, durum.sultanlik.mogol.sonrakiEsik ?? "—"])} />
        {(durum.sultanlik.mogol.nedenler ?? []).length ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={(durum.sultanlik.mogol.nedenler as { k: string; d: number }[]).map((n) => `${t("onl.sy.mogolNeden." + n.k.split(".").slice(-1)[0])} ${n.d > 0 ? "+" : ""}${n.d}`).join(" · ")} /> : null}
        {durum.sultanlik.mogol.kademe > 0 ? <Not rtl={rtl} kucuk renk={C.ember} metin={applyParams(t("onl.sy.mogolEtki"), [durum.sultanlik.mogol.etki?.arz ?? 0, durum.sultanlik.mogol.etki?.moral ?? 0, durum.sultanlik.mogol.etki?.guvenlik ?? 0])} /> : null}
      </Cerceve> : null}

      <Baslik2 metin={t("onl.siyaset.makamlar")} rtl={rtl} sag={<Text style={{ fontFamily: F.display, color: C.gold }}>{durum?.makamlar.length ?? 0}</Text>} />
      <Not rtl={rtl} kucuk metin={t("onl.sy.makamlarNot")} />
      {baglam ? makamlar.map((m) => {
        const varsayilan = !!durum?.benim && (durum.benim.makamlar.includes(m.id) || durum.benim.adayliklar.includes(m.id));
        const ac = acik[m.id] ?? varsayilan;
        return <MakamKarti key={m.id} m={m} b={baglam} acik={ac} onAc={() => setAcik((o) => ({ ...o, [m.id]: !(o[m.id] ?? varsayilan) }))} />;
      }) : null}

      {baglam && durum?.aziller.length ? <><Baslik2 metin={t("onl.sy.azilBaslik")} rtl={rtl} /><AzilKarti b={baglam} /></> : null}

      <Baslik2 metin={t("onl.siyaset.darbe")} rtl={rtl} />
      {baglam ? <DarbeHazirlikKarti b={baglam} /> : null}
      {/* Darbe kartı öncelik sırası: durum → sonuç/çözüm ayı → senden cevap bekleyen (ateşkes yanıtı) → savunma emri →
          ateşkes teklifi → ganimet bedeli → katlanır ön talimat. */}
      {darbe && darbe.durum !== "hazirlik" ? <Cerceve ic={{ padding: 12, gap: 9 }}>
        <View style={{ flexDirection: yon(rtl), justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Text style={{ flex: 1, fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{t("onl.siyaset.darbeDurum." + darbe.durum)}</Text>
          {taraf ? <Rozet metin={t("onl.siyaset.taraf." + taraf)} renk={C.goldBright} /> : null}
        </View>
        {darbe.sonuc ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>
          {applyParams(t("onl.sy.darbeSonuc"), [darbe.sonuc.saldiran, darbe.sonuc.savunan])}
        </Text> : null}
        {darbe.benimPay ? <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}><GameIcon name="coins" size={18} color={darbe.benimPay > 0 ? C.sage : C.ember} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: darbe.benimPay > 0 ? C.sage : C.ember, textAlign: hiza(rtl) }}>
          {applyParams(t(darbe.benimPay > 0 ? "onl.sy.darbePay" : "onl.sy.darbeKayip"), [Math.abs(darbe.benimPay)], lang)}
        </Text></View> : null}
        {pencereAcik ? <Text style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.cozumAyi"), [ayFarki(t, darbe.cozumAy, durum?.ay ?? darbe.cozumAy)])}</Text> : null}
        {baris ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>
          {applyParams(t("onl.siyaset.barisDurum"), [t("onl.siyaset.taraf." + baris.taraf), t("onl.siyaset.baris." + baris.durum)])}
        </Text> : null}
        {yanitlayabilir ? <View style={{ gap: 8 }}>
          <CizgiDugme etiket={t("onl.siyaset.barisKabul")} icon="star" rtl={rtl} kapali={yukleniyor}
            onPress={() => void islem({ islem: "darbeBarisYanit", istekId: baris.istekId, karar: "kabul" }, t("onl.siyaset.barisKabulEdildi"))} />
          <CizgiDugme etiket={t("onl.siyaset.barisRet")} rtl={rtl} kucuk kapali={yukleniyor}
            onPress={() => void islem({ islem: "darbeBarisYanit", istekId: baris.istekId, karar: "ret" }, t("onl.siyaset.barisReddedildi"))} />
        </View> : null}
        {savunmaVerebilir ? <>
          <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.siyaset.savunmaAlt"), [t("onl.siyaset.makam." + savunmaMakam.tur)])}</Text>
          <IkiAdim etiket={t("onl.siyaset.savunmaEmri")} icon="shield" yikici={false} rtl={rtl} kapali={yukleniyor} onayla={t("onl.siyaset.savunmaEmri")} vazgec={t("onl.sy.vazgec")}
            uyari={applyParams(t("onl.siyaset.savunmaUyari"), [String(darbe.ganimet?.akceYuzde ?? 25)], lang)}
            onPress={() => void islem({ islem: "darbeSavunma", makam: savunmaMakam.id }, t("onl.siyaset.savunmaVerildi"))} />
        </> : null}
        {darbe?.benimDestek ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.savunmaDestekCakisma")}</Text> : null}
        {taraf === "savunan" ? <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7 }}><GameIcon name="shield" size={14} color={C.sage} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.sage, textAlign: hiza(rtl) }}>{t("onl.siyaset.savunmaKayitli")}</Text></View> : null}
        {teklifVerebilir ? <CizgiDugme etiket={t("onl.siyaset.barisTeklif")} icon="scroll" rtl={rtl} kapali={yukleniyor}
          onPress={() => void islem({ islem: "darbeBarisTeklif", istekId: istekNoUret() }, t("onl.siyaset.barisTeklifEdildi"))} /> : null}
        {!teklifVerebilir && !yanitlayabilir && baris?.durum !== "bekliyor" ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.barisYok")}</Text> : null}
        {darbe.ganimet && pencereAcik ? <Text style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 18, color: C.goldDim, textAlign: hiza(rtl) }}>
          {applyParams(t("onl.siyaset.ganimetBedel"), [String(darbe.ganimet.akceYuzde), String(darbe.ganimet.pencereAy)], lang)}
        </Text> : null}
        {talimatVerebilir ? <View style={{ borderTopWidth: 1, borderColor: C.border }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: talimatAcik }} accessibilityLabel={`${t("onl.siyaset.talimatBaslik")}. ${t("onl.siyaset.talimat." + (talimat ?? "yok"))}`}
            onPress={() => { hap("selection"); setTalimatAcik((x) => !x); }}
            style={{ minHeight: 48, flexDirection: yon(rtl), alignItems: "center", gap: 8, paddingTop: 6 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.display, fontSize: 12.5, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.siyaset.talimatBaslik")}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 12.5, lineHeight: 17, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.talimat." + (talimat ?? "yok"))}</Text>
            </View>
            <GameIcon name="scroll-open" size={14} color={talimatAcik ? C.goldBright : C.parchmentMuted} />
          </Pressable>
          {talimatAcik ? <Animated.View entering={belir()} style={{ gap: 6, paddingTop: 4 }}>
            <Text style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.talimatAlt")}</Text>
            <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
              {(["kabul", "ret", "yok"] as const).filter((x) => x !== (talimat ?? "yok")).map((x) =>
                <CizgiDugme key={x} etiket={t("onl.siyaset.talimatSec." + x)} icon={x === "kabul" ? "ring" : x === "ret" ? "shield" : "scroll"} rtl={rtl} kucuk kapali={yukleniyor}
                  onPress={() => void islem({ islem: "darbeTalimat", tercih: x }, t("onl.siyaset.talimatKaydedildi"))} />)}
            </View>
          </Animated.View> : null}
        </View> : null}
      </Cerceve> : !darbe ? <Cerceve ic={{ padding: 12, gap: 4 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.darbeYok")}</Text>
      </Cerceve> : null}
    </> : null}

    {devlet && baglam ? <DevletPaneli s={devlet} b={baglam} beyMi={devletBeyi} haracPayi={Number(bolge?.harac?.pay ?? 0)} beylikler={ittifakSecenekleri} beylikAdi={beylikAdi} /> : null}
    {devlet ? <>
      <Baslik2 metin={t("onl.siyaset.ittifakBaslik")} rtl={rtl} />
      <Cerceve ic={{ padding: 12, gap: 9 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.ittifakNotu")}</Text>
        {devlet.ittifakTalep ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.goldBright, textAlign: hiza(rtl) }}>
          {applyParams(t("onl.siyaset.ittifakTalepBekliyor"), [beylikAdi(devlet.ittifakTalep.hedef)])}
        </Text> : null}
        {(devlet.ittifaklar ?? []).length ? (devlet.ittifaklar as Record<string, any>[]).map((x) => <View key={x.bolge} style={{ gap: 6, paddingVertical: 7, borderBottomWidth: 1, borderColor: C.border }}>
          <View style={{ flexDirection: yon(rtl), justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchment, textAlign: hiza(rtl) }}>{x.ad ?? beylikAdi(x.bolge)}</Text>
              {x.durum === "aktif" || x.durum === "kabulBekliyor" ? <Text style={{ fontFamily: F.serif, fontSize: 12, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.siyaset.ittifakSonAy"), [ayFarki(t, x.sonAy, durum?.ay ?? x.sonAy)])}</Text> : null}
            </View>
            <Rozet metin={t("onl.siyaset.ittifakDurum." + x.durum)} renk={x.durum === "aktif" ? C.sage : C.goldBright} />
          </View>
          {devletBeyi && x.durum === "aktif" ? <IkiAdim etiket={t("onl.siyaset.ittifakBoz")} rtl={rtl} kapali={yukleniyor} onayla={t("onl.siyaset.ittifakBoz")} vazgec={t("onl.sy.vazgec")}
            uyari={applyParams(t("onl.siyaset.ittifakBozUyari"), [x.ad ?? beylikAdi(x.bolge)])}
            onPress={() => void islem({ islem: "devletYonet", tur: "ittifakBoz", hedefBolge: x.bolge }, t("onl.siyaset.ittifakBozuldu"))} /> : null}
        </View>) : null}
        {(devlet.ittifaklar ?? []).length === 0 ? <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.siyaset.ittifakYok")}</Text> : null}
        {(devlet.ittifakGelen ?? []).filter((x: Record<string, any>) => !x.yanitlandi).map((x: Record<string, any>) => <View key={x.bolge + ":" + x.istekId} style={{ gap: 7, paddingVertical: 8, borderTopWidth: 1, borderColor: C.border }}>
          <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.siyaset.ittifakGelen"), [x.ad ?? beylikAdi(x.bolge)])}</Text>
          {devletBeyi ? <View style={{ gap: 7 }}>
            <IkiAdim etiket={t("onl.siyaset.ittifakKabul")} icon="star" yikici={false} rtl={rtl} kapali={yukleniyor} onayla={t("onl.siyaset.ittifakKabul")} vazgec={t("onl.sy.vazgec")}
              uyari={applyParams(t("onl.siyaset.ittifakKabulUyari"), [x.ad ?? beylikAdi(x.bolge)])}
              onPress={() => void islem({ islem: "devletYonet", tur: "ittifakYanit", kaynakBolge: x.bolge, istekId: x.istekId, karar: "kabul" }, t("onl.siyaset.ittifakKabulEdildi"))} />
            <CizgiDugme etiket={t("onl.siyaset.ittifakRet")} rtl={rtl} kucuk kapali={yukleniyor}
              onPress={() => void islem({ islem: "devletYonet", tur: "ittifakYanit", kaynakBolge: x.bolge, istekId: x.istekId, karar: "ret" }, t("onl.siyaset.ittifakReddedildi"))} />
          </View> : null}
        </View>)}
        {devletBeyi && !devlet.ittifakTalep ? <>
          <Text style={{ fontFamily: F.display, fontSize: 12, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.siyaset.ittifakHedef")}</Text>
          <Secenekler secenekler={ittifakSecenekleri} secili={ittifakHedef || null} onSec={setIttifakHedef} etiket={beylikAdi} />
          <CizgiDugme etiket={t("onl.siyaset.ittifakGonder")} icon="scroll" rtl={rtl} kapali={yukleniyor || !ittifakHedef}
            onPress={() => void islem({ islem: "devletYonet", tur: "ittifak", hedefBolge: ittifakHedef }, t("onl.siyaset.ittifakGonderildi"))} />
        </> : null}
      </Cerceve>
    </> : null}

    <Baslik2 metin={t("onl.siyaset.kayitlar")} rtl={rtl} />
    {durum?.kayit.slice(-12).reverse().map((x, i) => <View key={x.n ?? i} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderColor: C.border }}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{kayitMetni(x, t, yerAdi)}</Text>
        {durum ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{ayFarki(t, x.ay, durum.ay)}</Text> : null}
      </View>
    </View>)}
    <CizgiDugme etiket={t("onl.siyaset.yenile")} icon="hourglass" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => void yenile()} />
  </ScrollView>
    <SonucSeridi hata={hata} bilgi={sonuc} onBilgiSil={() => setSonuc(null)} rtl={rtl} />
  </Sahne>;
}

export default function OnlineSiyaset() {
  return onlineEkranAcik() ? <OnlineKapisi><SiyasetEkran /></OnlineKapisi> : <OnlineYakinda />;
}
