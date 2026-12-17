// Play uyumu arayüzü (docs/yayin/denetim-online.md ENGEL 1, 3, 4):
//   - OnayKutusu: profil kurulurken Kullanım Koşulları + Gizlilik bağlantıları, kabul kutusu, doğum yılı (13 altı geçemez).
//   - OnayYenile: koşul sürümü değişince (profil.onay.gecerli === false) tam ekran yeniden onay → POST /v1/onay.
//   - GuncellemeKapisi: sunucu 426 guncelleme_gerekli dönünce tam ekran "Güncelleme gerekli" (Play bağlantısı).
//   - DuyuruBandi: GET /v1/duyurular son duyuru (kapatılabilir).
//   - HesapBolumu: "Verimi indir" (GET /v1/hesap/veri) ve iki adımlı "Hesabı sil" (POST /v1/hesap/sil).
// Hareket yalnız ui.tsx belir/HAREKET; renk/yazı lib/theme.ts; dokunma alanı ≥ 44 px.
import { useEffect, useState } from "react";
import { Linking, Modal, Platform, ScrollView, Share, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { DesignPressable as Pressable } from "../design-pressable";
import { applyParams, useI18n } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { EN_AZ_YAS, GIZLILIK_URL, KOSULLAR_SURUMU, KOSULLAR_URL, PLAY_MARKET_URL, PLAY_WEB_URL, sesYasOku } from "./ayar";
import { ekCagir } from "./ek-istemci";
import { guncellemeDinle, guncellemeGerekliMi } from "./oturum-olay";
import { istekNoUret } from "./depo";
import { hataAnahtari } from "./hata";
import { hataKoduMu, type OnayDurumu } from "./protokol";
import { useOnline } from "./durum";
import { AltinDugme, Bant, Carpi, Cerceve, Check, CizgiDugme, belir, hiza, yon } from "./ui";

const BU_YIL = new Date().getFullYear();

/** En küçük olası yaş (doğum günü bilinmez; sunucu ile aynı temkinli hesap). */
export function enKucukYas(dogumYili: number): number {
  return BU_YIL - dogumYili - 1;
}
/** Dört haneli, makul doğum yılı. */
export function yilGecerli(y: number | undefined): y is number {
  return typeof y === "number" && Number.isInteger(y) && y >= 1900 && y <= BU_YIL;
}

function baglantiAc(url: string) {
  if (url) void Linking.openURL(url).catch(() => undefined);
}

function KutuSatiri({ secili, metin, rtl, onPress }: { secili: boolean; metin: string; rtl: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: secili }} accessibilityLabel={metin}
    style={{ minHeight: 48, flexDirection: yon(rtl), alignItems: "center", gap: 12, paddingVertical: 6 }}>
    <View style={{ width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, borderColor: secili ? C.goldBright : "rgba(201,162,78,0.6)", backgroundColor: secili ? C.gold : "transparent", alignItems: "center", justifyContent: "center" }}>
      {secili ? <Check size={15} /> : null}
    </View>
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment, textAlign: hiza(rtl) }}>{metin}</Text>
  </Pressable>;
}

function Baglantilar({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const dugme = (etiket: string, url: string) => (
    <Pressable key={etiket} disabled={!url} onPress={() => baglantiAc(url)} accessibilityRole="link" accessibilityLabel={etiket} accessibilityState={{ disabled: !url }}
      style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", opacity: url ? 1 : 0.5 }}>
      <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: rtl ? 0 : 0.5, color: C.goldBright }}>{etiket}</Text>
    </Pressable>
  );
  return <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
    {dugme(t("onl.play.kosullar"), KOSULLAR_URL)}
    {dugme(t("onl.play.gizlilik"), GIZLILIK_URL)}
  </View>;
}

function YilAlani({ deger, onDegis, rtl }: { deger: number | undefined; onDegis: (y: number | undefined) => void; rtl: boolean }) {
  const { t } = useI18n();
  const [metin, setMetin] = useState(deger ? String(deger) : "");
  return <View style={{ gap: 6 }}>
    <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: rtl ? 0 : 1, color: C.gold, textAlign: hiza(rtl) }}>{t("onl.play.dogumYili")}</Text>
    <TextInput value={metin} onChangeText={(v) => { const temiz = v.replace(/[^0-9]/g, "").slice(0, 4); setMetin(temiz); onDegis(temiz.length === 4 ? Number(temiz) : undefined); }}
      keyboardType="number-pad" maxLength={4} placeholder={t("onl.play.dogumYer")} placeholderTextColor={C.parchmentMuted} accessibilityLabel={t("onl.play.dogumYili")}
      style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", fontFamily: F.serif, fontSize: 18, color: C.parchment, textAlign: hiza(rtl), writingDirection: "ltr" }} />
  </View>;
}

/** Profil ekranındaki onay bloğu. Geçerliyse `onayHazir` true olur; değerler taslağa yazılır. */
export function OnayKutusu({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
  const o = useOnline();
  const kabul = o.taslak.onay === KOSULLAR_SURUMU;
  const yil = o.taslak.dogumYili;
  const kucuk = yilGecerli(yil) && enKucukYas(yil) < EN_AZ_YAS;
  // Ses eşiği sunucudan (SES_ASGARI_YAS): profil yanıtı, yoksa giriş yanıtı.
  const sesYas = o.profil?.onay?.sesYas ?? sesYasOku();
  const sesKapali = yilGecerli(yil) && !kucuk && enKucukYas(yil) < sesYas;
  return <Cerceve ic={{ padding: 14, gap: 12 }}>
    <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.onayAciklama")}</Text>
    <Baglantilar rtl={rtl} />
    <YilAlani deger={yil} rtl={rtl} onDegis={(y) => o.taslakGuncelle({ dogumYili: y })} />
    {kucuk ? <Bant metin={t("onl.play.yasKucuk")} rtl={rtl} /> : sesKapali ? <Bant tur="bilgi" metin={applyParams(t("onl.play.sesKapali"), [sesYas])} rtl={rtl} /> : null}
    <KutuSatiri secili={kabul} metin={t("onl.play.kabul")} rtl={rtl} onPress={() => o.taslakGuncelle({ onay: kabul ? undefined : KOSULLAR_SURUMU })} />
  </Cerceve>;
}

/** Taslaktaki onay profil kurulumuna yeter mi (koşul kabulü + 13 yaş). */
export function onayHazirMi(taslak: { onay?: number; dogumYili?: number }): boolean {
  return taslak.onay === KOSULLAR_SURUMU && yilGecerli(taslak.dogumYili) && enKucukYas(taslak.dogumYili) >= EN_AZ_YAS;
}

function onayYanitiMi(v: unknown): v is { onay: OnayDurumu } {
  return typeof v === "object" && v !== null && typeof (v as { onay?: { gecerli?: unknown } }).onay?.gecerli === "boolean";
}

function TamEkran({ children }: { children: React.ReactNode }) {
  return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => undefined}>
    <Animated.View entering={belir()} style={{ flex: 1, backgroundColor: "rgba(10,7,4,0.96)", justifyContent: "center", padding: 18 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </Animated.View>
  </Modal>;
}

/** Koşullar değişti ya da eski hesapta onay yok: oyun sürmeden önce yeniden onay (zorunlu kılan sunucudur). */
export function OnayYenile() {
  const { t, rtl } = useI18n();
  const o = useOnline();
  const [kabul, setKabul] = useState(false);
  const [yil, setYil] = useState<number | undefined>(undefined);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [istekNo] = useState(istekNoUret);
  const onay = o.profil?.onay;
  if (o.oturum?.tur !== "sunucu" || !onay || onay.gecerli) return null;
  const yilGerek = !onay.yasBeyani;
  const kucuk = yilGerek && yilGecerli(yil) && enKucukYas(yil) < EN_AZ_YAS;
  const hazir = kabul && (!yilGerek || (yilGecerli(yil) && !kucuk));
  const gonder = async () => {
    setBekliyor(true);
    setHata(null);
    const r = await ekCagir({ yontem: "POST", yol: "/v1/onay", govde: { onay: KOSULLAR_SURUMU, ...(yilGerek ? { dogumYili: yil } : {}), istekNo }, tekrar: true }, onayYanitiMi);
    setBekliyor(false);
    if (r.ok) await o.profilYenile();
    else setHata(t(hataKoduMu(r.hata) ? hataAnahtari(r.hata) : "onl.h.genel"));
  };
  return <TamEkran>
    <Cerceve ic={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <GameIcon name="scroll" size={22} color={C.goldBright} />
        <Text style={{ flex: 1, fontFamily: F.display, fontSize: 17, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.play.yenileBaslik")}</Text>
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.yenileMetin")}</Text>
      <Baglantilar rtl={rtl} />
      {yilGerek ? <YilAlani deger={yil} onDegis={setYil} rtl={rtl} /> : null}
      {kucuk ? <Bant metin={t("onl.play.yasKucuk")} rtl={rtl} /> : null}
      <KutuSatiri secili={kabul} metin={t("onl.play.kabul")} rtl={rtl} onPress={() => setKabul((k) => !k)} />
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
  useEffect(() => guncellemeDinle(() => setGerekli(true)), []);
  if (!gerekli) return null;
  const ac = () => {
    if (Platform.OS === "android") void Linking.openURL(PLAY_MARKET_URL).catch(() => Linking.openURL(PLAY_WEB_URL).catch(() => undefined));
    else void Linking.openURL(PLAY_WEB_URL).catch(() => undefined);
  };
  return <TamEkran>
    <Cerceve ic={{ padding: 18, gap: 14, alignItems: "center" }}>
      <GameIcon name="hourglass" size={34} color={C.goldBright} />
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 19, color: C.goldBright, textAlign: "center" }}>{t("onl.play.guncelBaslik")}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 15.5, lineHeight: 22, color: C.parchmentDim, textAlign: "center" }}>{t("onl.play.guncelMetin")}</Text>
      <View style={{ alignSelf: "stretch" }}><AltinDugme etiket={t("onl.play.guncelle")} icon="compass" rtl={rtl} onPress={ac} /></View>
    </Cerceve>
  </TamEkran>;
}

interface Duyuru { id: number; metin: string; zaman: number }
function duyurularMi(v: unknown): v is { duyurular: Duyuru[] } {
  const d = typeof v === "object" && v !== null ? (v as { duyurular?: unknown }).duyurular : undefined;
  return Array.isArray(d) && d.every((x) => typeof x === "object" && x !== null && typeof (x as Duyuru).id === "number" && typeof (x as Duyuru).metin === "string");
}
/** Bu açılışta kapatılan duyurular (bellekte). */
const kapatilan = new Set<number>();

/** Yönetimin son duyurusu (varsa) kapatılabilir bant olarak. */
export function DuyuruBandi({ rtl }: { rtl: boolean }) {
  const { t } = useI18n();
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
  if (!duyuru) return null;
  return <Animated.View entering={belir()} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,162,78,0.5)", backgroundColor: "rgba(201,162,78,0.12)" }}>
    <GameIcon name="scroll" size={18} color={C.goldBright} />
    <Text accessibilityRole="text" accessibilityLabel={`${t("onl.play.duyuru")}: ${duyuru.metin}`} style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{duyuru.metin}</Text>
    <Pressable onPress={() => { kapatilan.add(duyuru.id); setDuyuru(null); }} accessibilityRole="button" accessibilityLabel={t("onl.play.duyuruKapat")}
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
  const [bekliyor, setBekliyor] = useState<"veri" | "sil" | null>(null);
  const [not, setNot] = useState<{ tur: "hata" | "bilgi"; metin: string } | null>(null);
  const [istekNo] = useState(istekNoUret);
  if (o.oturum?.tur !== "sunucu") return null;
  const hataMetni = (kod: string) => t(hataKoduMu(kod) ? hataAnahtari(kod) : "onl.h.genel");
  const veriIndir = async () => {
    setBekliyor("veri");
    setNot(null);
    const r = await ekCagir({ yontem: "GET", yol: "/v1/hesap/veri", tekrar: true }, nesneMi);
    setBekliyor(null);
    if (!r.ok) { setNot({ tur: "hata", metin: hataMetni(r.hata) }); return; }
    try {
      await Share.share({ title: t("onl.play.veriBaslik"), message: JSON.stringify(r.deger, null, 2) });
    } catch {
      setNot({ tur: "hata", metin: t("onl.h.genel") });
    }
  };
  const sil = async () => {
    setBekliyor("sil");
    setNot(null);
    const r = await ekCagir({ yontem: "POST", yol: "/v1/hesap/sil", govde: { onay: SILME_ONAY_METNI, istekNo }, tekrar: true }, silmeYanitiMi);
    setBekliyor(null);
    if (r.ok) { await o.hesapSilindi(); return; }
    setNot({ tur: "hata", metin: hataMetni(r.hata) });
  };
  return <View style={{ gap: 10 }}>
    <CizgiDugme etiket={t("onl.play.veriIndir")} icon="scroll" rtl={rtl} kapali={bekliyor !== null} onPress={() => { void veriIndir(); }} />
    {adim === 0 ? <CizgiDugme etiket={t("onl.play.hesapSil")} icon="tombstone" rtl={rtl} onPress={() => { setAdim(1); setOnayli(false); }} /> : null}
    {adim > 0 ? <Cerceve ic={{ padding: 14, gap: 10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 15, color: C.blood, textAlign: hiza(rtl) }}>{t("onl.play.silBaslik")}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.play.silUyari")}</Text>
      {adim === 1 ? <>
        <KutuSatiri secili={onayli} metin={t("onl.play.silAnladim")} rtl={rtl} onPress={() => setOnayli((x) => !x)} />
        <AltinDugme etiket={t("onl.play.silDevam")} rtl={rtl} kapali={!onayli} onPress={() => setAdim(2)} />
      </> : <>
        <Bant metin={t("onl.play.silSon")} rtl={rtl} />
        <AltinDugme etiket={t("onl.play.silKesin")} icon="tombstone" rtl={rtl} bekliyor={bekliyor === "sil"} onPress={() => { void sil(); }} />
      </>}
      <CizgiDugme etiket={t("onl.play.vazgec")} rtl={rtl} kucuk kapali={bekliyor === "sil"} onPress={() => { setAdim(0); setOnayli(false); }} />
    </Cerceve> : null}
    {not ? <Bant tur={not.tur} metin={not.metin} rtl={rtl} /> : null}
  </View>;
}
