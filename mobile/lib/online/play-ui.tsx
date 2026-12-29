// Play uyumu arayüzü (docs/yayin/denetim-online.md ENGEL 1, 3, 4):
//   - OnayKutusu: profil kurulurken Kullanım Koşulları + Gizlilik bağlantıları ve kabul kutusu. Yaş sorulmaz (Berkay,
//     17 Aralık); koşullar "13 yaş ve üstü kullanım içindir" der. Belge adresi yoksa kabul kutusu kilitlidir.
//   - OnayYenile: koşul sürümü değişince (profil.onay.gecerli === false) tam ekran yeniden onay → POST /v1/onay.
//   - GuncellemeKapisi: sunucu 426 guncelleme_gerekli dönünce tam ekran "Güncelleme gerekli" (Play bağlantısı).
//   - DuyuruBandi: GET /v1/duyurular son duyuru (kapatılabilir; kapatılanlar çıkış/silmede sıfırlanır).
//   - HesapBolumu: "Verimi indir" (GET /v1/hesap/veri, paylaşım öncesi uyarı) ve ayrı başlıklı, iki adımlı
//     "Hesabı sil" (POST /v1/hesap/sil). Ağ düğmeleri ref kilidiyle çift dokunuşa kapalıdır.
// Hareket yalnız ui.tsx belir/HAREKET; renk/yazı lib/theme.ts; dokunma alanı ≥ 44 px.
import { useEffect, useRef, useState } from "react";
import { Linking, Modal, Platform, ScrollView, Share, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Animated from "react-native-reanimated";
import { DesignPressable as Pressable } from "../design-pressable";
import { useI18n } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { BELGE_URL_EKSIK, GIZLILIK_URL, KOSULLAR_SURUMU, KOSULLAR_URL, PLAY_MARKET_URL, PLAY_WEB_URL } from "./ayar";
import { ekCagir } from "./ek-istemci";
import { kapatilanDuyurular } from "./duyuru-kume";
import { guncellemeDinle, guncellemeGerekliMi } from "./oturum-olay";
import { istekNoUret } from "./depo";
import { hataAnahtari, oturumHatasiMi } from "./hata";
import { hataKoduMu, type OnayDurumu, type OnlineHata } from "./protokol";
import { useOnline } from "./durum";
import { AltinDugme, Bant, Carpi, Cerceve, Check, CizgiDugme, belir, hiza, yon } from "./ui";

/** Dış bağlantıyı açar; açılamazsa false (çağıran oyuncuya not gösterir). */
async function baglantiAc(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

function KutuSatiri({ secili, metin, rtl, onPress, kapali = false }: { secili: boolean; metin: string; rtl: boolean; onPress: () => void; kapali?: boolean }) {
  return <Pressable onPress={onPress} disabled={kapali} accessibilityRole="checkbox" accessibilityState={{ checked: secili, disabled: kapali }} accessibilityLabel={metin}
    style={{ minHeight: 48, flexDirection: yon(rtl), alignItems: "center", gap: 12, paddingVertical: 6, opacity: kapali ? 0.5 : 1 }}>
    <View style={{ width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, borderColor: secili ? C.goldBright : "rgba(201,162,78,0.6)", backgroundColor: secili ? C.gold : "transparent", alignItems: "center", justifyContent: "center" }}>
      {secili ? <Check size={15} /> : null}
    </View>
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment, textAlign: hiza(rtl) }}>{metin}</Text>
  </Pressable>;
}

function Baglantilar({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const [acilmadi, setAcilmadi] = useState(false);
  const dugme = (etiket: string, url: string) => (
    <Pressable key={etiket} disabled={!url} onPress={() => { setAcilmadi(false); void baglantiAc(url).then((ok) => { if (!ok) setAcilmadi(true); }); }}
      accessibilityRole="link" accessibilityLabel={etiket} accessibilityState={{ disabled: !url }}
      style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", opacity: url ? 1 : 0.5 }}>
      <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: rtl ? 0 : 0.5, color: C.goldBright }}>{etiket}</Text>
    </Pressable>
  );
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
      {dugme(t("onl.play.kosullar"), KOSULLAR_URL)}
      {dugme(t("onl.play.gizlilik"), GIZLILIK_URL)}
    </View>
    {BELGE_URL_EKSIK ? <Bant metin={t("onl.play.belgeYok")} rtl={rtl} /> : acilmadi ? <Bant metin={t("onl.play.baglantiAcilmadi")} rtl={rtl} /> : null}
  </View>;
}

/** Profil ekranındaki onay bloğu: belgeler + kabul kutusu (adres yoksa kilitli). */
export function OnayKutusu({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const o = useOnline();
  const kabul = o.taslak.onay === KOSULLAR_SURUMU;
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.onayAciklama")}</Text>
    <Baglantilar rtl={rtl} />
    <KutuSatiri secili={kabul} metin={t("onl.play.kabul")} rtl={rtl} kapali={BELGE_URL_EKSIK} onPress={() => o.taslakGuncelle({ onay: kabul ? undefined : KOSULLAR_SURUMU })} />
  </Cerceve>;
}

/** Taslaktaki onay profil kurulumuna yeter mi (koşul kabulü; belge adresi tanımlı). */
export function onayHazirMi(taslak: { onay?: number }): boolean {
  return !BELGE_URL_EKSIK && taslak.onay === KOSULLAR_SURUMU;
}

function onayYanitiMi(v: unknown): v is { onay: OnayDurumu } {
  return typeof v === "object" && v !== null && typeof (v as { onay?: { gecerli?: unknown } }).onay?.gecerli === "boolean";
}

// Geri tuşu oyuncuyu kapıda kilitli bırakmaz: ana menüye döner, çevrimdışı oyun açık kalır.
function TamEkran({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => router.dismissTo("/")}>
    <Animated.View entering={belir()} accessibilityViewIsModal style={{ flex: 1, backgroundColor: "rgba(10,7,4,0.96)", justifyContent: "center", padding: 18 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </Animated.View>
  </Modal>;
}

/** Koşullar değişti ya da eski hesapta onay yok: oyun sürmeden önce yeniden onay (zorunlu kılan sunucudur). */
export function OnayYenile() {
  const { t, rtl } = useI18n();
  const o = useOnline();
  const [kabul, setKabul] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [istekNo] = useState(istekNoUret);
  const kilit = useRef(false);
  const onay = o.profil?.onay;
  if (o.oturum?.tur !== "sunucu" || !onay || onay.gecerli) return null;
  const hazir = kabul && !BELGE_URL_EKSIK;
  const gonder = async () => {
    if (kilit.current) return;
    kilit.current = true;
    setBekliyor(true);
    setHata(null);
    try {
      const r = await ekCagir({ yontem: "POST", yol: "/v1/onay", govde: { onay: KOSULLAR_SURUMU, istekNo }, tekrar: true }, onayYanitiMi);
      if (r.ok) await o.profilYenile();
      else setHata(t(hataKoduMu(r.hata) ? hataAnahtari(r.hata) : "onl.h.genel"));
    } finally {
      kilit.current = false;
      setBekliyor(false);
    }
  };
  return <TamEkran>
    <Cerceve ic={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <GameIcon name="scroll" size={22} color={C.goldBright} />
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 17, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.play.yenileBaslik")}</Text>
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.yenileMetin")}</Text>
      <Baglantilar rtl={rtl} />
      <KutuSatiri secili={kabul} metin={t("onl.play.kabul")} rtl={rtl} kapali={BELGE_URL_EKSIK} onPress={() => setKabul((k) => !k)} />
      {hata ? <Bant metin={hata} rtl={rtl} /> : null}
      <AltinDugme etiket={t("onl.play.kabulEt")} icon="star" rtl={rtl} kapali={!hazir} bekliyor={bekliyor} onPress={() => { void gonder(); }} />
      <CizgiDugme etiket={t("onl.g.cikis")} rtl={rtl} kucuk onPress={() => { void o.cikis(); }} />
    </Cerceve>
  </TamEkran>;
}

/** Sunucu bu sürümü kabul etmiyor: oyun kilitlenir, Play'e yönlendirilir. */
export function GuncellemeKapisi() {
  const { t, rtl } = useI18n();
  const [gerekli, setGerekli] = useState(guncellemeGerekliMi());
  const [acilmadi, setAcilmadi] = useState(false);
  useEffect(() => guncellemeDinle(() => setGerekli(true)), []);
  if (!gerekli) return null;
  const ac = async () => {
    setAcilmadi(false);
    // Android'de önce Play uygulaması, açılmazsa web sayfası; ikisi de açılmazsa oyuncuya not.
    const ok = (Platform.OS === "android" && (await baglantiAc(PLAY_MARKET_URL))) || (await baglantiAc(PLAY_WEB_URL));
    if (!ok) setAcilmadi(true);
  };
  return <TamEkran>
    <Cerceve ic={{ padding: 18, gap: 14, alignItems: "center" }}>
      <GameIcon name="hourglass" size={34} color={C.goldBright} />
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 19, color: C.goldBright, textAlign: "center" }}>{t("onl.play.guncelBaslik")}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 22, color: C.parchmentDim, textAlign: "center" }}>{t("onl.play.guncelMetin")}</Text>
      {acilmadi ? <View style={{ alignSelf: "stretch" }}><Bant metin={t("onl.play.baglantiAcilmadi")} rtl={rtl} /></View> : null}
      <View style={{ alignSelf: "stretch" }}><AltinDugme etiket={t("onl.play.guncelle")} icon="compass" rtl={rtl} onPress={() => { void ac(); }} /></View>
    </Cerceve>
  </TamEkran>;
}

interface Duyuru { id: number; metin: string; zaman: number }
function duyurularMi(v: unknown): v is { duyurular: Duyuru[] } {
  const d = typeof v === "object" && v !== null ? (v as { duyurular?: unknown }).duyurular : undefined;
  return Array.isArray(d) && d.every((x) => typeof x === "object" && x !== null && typeof (x as Duyuru).id === "number" && typeof (x as Duyuru).metin === "string");
}
const kapatilan = kapatilanDuyurular;

/** Yönetimin son duyurusu (varsa) kapatılabilir bant olarak. */
export function useDuyuru(): { duyuru: Duyuru | null; kapat: () => void } {
  const o = useOnline();
  const [duyuru, setDuyuru] = useState<Duyuru | null>(null);
  useEffect(() => {
    if (o.oturum?.tur !== "sunucu") return;
    let canli = true;
    void ekCagir({ yontem: "GET", yol: "/v1/duyurular", tekrar: true }, duyurularMi).then((r) => {
      if (canli && r.ok) setDuyuru(r.deger.duyurular.find((d) => !kapatilan.has(d.id)) ?? null);
    });
    return () => { canli = false; };
  }, [o.oturum?.tur]);
  return { duyuru, kapat: () => { if (duyuru) kapatilan.add(duyuru.id); setDuyuru(null); } };
}

export function DuyuruBandi({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const { duyuru, kapat } = useDuyuru();
  if (!duyuru) return null;
  return <Animated.View entering={belir()} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,162,78,0.5)", backgroundColor: "rgba(201,162,78,0.12)" }}>
    <GameIcon name="scroll" size={18} color={C.goldBright} />
    <Text accessibilityRole="text" accessibilityLabel={`${t("onl.play.duyuru")}: ${duyuru.metin}`} style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{duyuru.metin}</Text>
    <Pressable onPress={kapat} accessibilityRole="button" accessibilityLabel={t("onl.play.duyuruKapat")}
      style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
      <Carpi size={14} color={C.parchmentDim} />
    </Pressable>
  </Animated.View>;
}

const SILME_ONAY_METNI = "HESABIMI_SIL";
function silmeYanitiMi(v: unknown): v is { silindi: true } {
  return typeof v === "object" && v !== null && (v as { silindi?: unknown }).silindi === true;
}
const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Karakter ekranında: veri dökümü ve iki adımlı hesap silme. Geliştirici (sahte) oturumda görünmez. */
export function HesapBolumu({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const o = useOnline();
  const [adim, setAdim] = useState<0 | 1 | 2>(0);
  const [onayli, setOnayli] = useState(false);
  const [veriUyari, setVeriUyari] = useState(false);
  const [bekliyor, setBekliyor] = useState<"veri" | "sil" | null>(null);
  const [not, setNot] = useState<{ tur: "hata" | "bilgi"; metin: string } | null>(null);
  const [istekNo] = useState(istekNoUret);
  // Çift dokunuş kilidi (state güncellemesi gelmeden ikinci basış istek göndermesin) ve gönderilmiş silme denemesi.
  const kilit = useRef(false);
  const silmeGitti = useRef(false);
  if (o.oturum?.tur !== "sunucu") return null;
  const hataMetni = (kod: string) => t(hataKoduMu(kod) ? hataAnahtari(kod) : "onl.h.genel");
  const veriIndir = async () => {
    if (kilit.current) return;
    kilit.current = true;
    setBekliyor("veri");
    setNot(null);
    try {
      const r = await ekCagir({ yontem: "GET", yol: "/v1/hesap/veri", tekrar: true }, nesneMi);
      if (!r.ok) { setNot({ tur: "hata", metin: hataMetni(r.hata) }); return; }
      setVeriUyari(false);
      try {
        await Share.share({ title: t("onl.play.veriBaslik"), message: JSON.stringify(r.deger, null, 2) });
      } catch {
        setNot({ tur: "hata", metin: t("onl.h.genel") });
      }
    } finally {
      kilit.current = false;
      setBekliyor(null);
    }
  };
  const sil = async () => {
    if (kilit.current) return;
    kilit.current = true;
    setBekliyor("sil");
    setNot(null);
    const yeniden = silmeGitti.current;
    silmeGitti.current = true;
    try {
      const r = await ekCagir({ yontem: "POST", yol: "/v1/hesap/sil", govde: { onay: SILME_ONAY_METNI, istekNo }, tekrar: true }, silmeYanitiMi);
      // Yeniden denemede oturum düşmüşse önceki deneme sunucuda tamamlanmıştır (silme bütün belirteçleri düşürür).
      if (r.ok || (yeniden && oturumHatasiMi(r.hata as OnlineHata))) { await o.hesapSilindi(); return; }
      setNot({ tur: "hata", metin: hataMetni(r.hata) });
    } finally {
      kilit.current = false;
      setBekliyor(null);
    }
  };
  return <View style={{ gap: 10 }}>
    {veriUyari ? <Cerceve ic={{ padding: 14, gap: 10 }}>
      <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.veriUyari")}</Text>
      <AltinDugme etiket={t("onl.play.veriPaylas")} icon="scroll" rtl={rtl} bekliyor={bekliyor === "veri"} kapali={bekliyor === "sil"} onPress={() => { void veriIndir(); }} />
      <CizgiDugme etiket={t("onl.play.vazgec")} rtl={rtl} kucuk kapali={bekliyor === "veri"} onPress={() => setVeriUyari(false)} />
    </Cerceve> : <CizgiDugme etiket={t("onl.play.veriIndir")} icon="scroll" rtl={rtl} kapali={bekliyor !== null} onPress={() => { setNot(null); setVeriUyari(true); }} />}

    <View style={{ marginTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: "rgba(200,64,64,0.35)", paddingTop: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 13, letterSpacing: rtl ? 0 : 1.5, color: C.blood, textAlign: hiza(rtl) }}>{t("onl.play.silBolum")}</Text>
      {adim === 0 ? <CizgiDugme etiket={t("onl.play.hesapSil")} icon="tombstone" rtl={rtl} yikici kapali={bekliyor !== null} onPress={() => { setAdim(1); setOnayli(false); }} /> : null}
      {adim > 0 ? <Cerceve ic={{ padding: 14, gap: 10 }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 15, color: C.blood, textAlign: hiza(rtl) }}>{t("onl.play.silBaslik")}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.silUyari")}</Text>
        {adim === 1 ? <>
          <KutuSatiri secili={onayli} metin={t("onl.play.silAnladim")} rtl={rtl} onPress={() => setOnayli((x) => !x)} />
          <AltinDugme etiket={t("onl.play.silDevam")} rtl={rtl} kapali={!onayli} onPress={() => setAdim(2)} />
        </> : <>
          <Bant metin={t("onl.play.silSon")} rtl={rtl} />
          <CizgiDugme etiket={t("onl.play.silKesin")} icon="tombstone" rtl={rtl} yikici kapali={bekliyor !== null} onPress={() => { void sil(); }} />
        </>}
        <CizgiDugme etiket={t("onl.play.vazgec")} rtl={rtl} kucuk kapali={bekliyor === "sil"} onPress={() => { setAdim(0); setOnayli(false); }} />
      </Cerceve> : null}
    </View>
    {not ? <Bant tur={not.tur} metin={not.metin} rtl={rtl} /> : null}
  </View>;
}
