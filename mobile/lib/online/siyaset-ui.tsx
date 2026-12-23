// Siyaset ekranı parçaları: makam kartı (seçim aşamaları, aday/oy/onay/gösterme), yetki paneli, azil-itiraz,
// özerklik, darbe kartı ve kayıt metni. Bütün kural ve sayılar sunucudan gelir (görünüm + `kurallar`); istemci
// yalnız gösterir ve tekrar güvenli istek yollar. Hareket yalnız ui.tsx HAREKET/belir ile.
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { Bant, Cerceve, CizgiDugme, Madalyon, ONL, belir, hiza, yon } from "./ui";
import { Secenekler, ayFarki } from "./toplum-ui";
import { Rozet } from "./yasam-ui";
import { ekHataAnahtari, type EkHata } from "./ek-istemci";
import { useRouter } from "expo-router";
import { applyParams, useI18n, yuzdeL } from "../i18n";
import { useOnline } from "./durum";
import { ayTarihi } from "./metin";
import { bayindirlikEtkisi, koltukCoz, siyasetHaberleri, type AdayGorunumu, type DilekGorunumu, type KayitGorunumu, type MakamGorunumu, type SiyasetDurumu, type SiyasetKurallari, type Yetki } from "./siyaset-veri";

type T = (k: string) => string;
export interface SiyasetBaglam {
  t: T;
  rtl: boolean;
  durum: SiyasetDurumu;
  kurallar: SiyasetKurallari | undefined;
  /** Çift dokunuş kilidi açıkken (istek sürerken) düğmeler kapalı. */
  mesgul: boolean;
  yerAdi: (id: string) => string;
  islem: (govde: Record<string, unknown>, mesaj: string) => void;
}

/** Siyasete özgü hata metni (paylaşılan kodların siyaset bağlamındaki açıklaması önce aranır). */
export const SIYASET_HATA_METNI = new Set(["oy_hakki_yok", "aday_uygun_degil", "yerlesim_gecersiz", "yas_kapisi", "kume_cakisma", "ardisik_donem", "darbe_yasagi", "makam_kapali", "olu", "yetki_yok", "secim_kapali", "hedef_uygun_degil", "sinir_asildi", "kasa_yetersiz", "taraf_degil", "darbe_soguma", "darbe_esik_eksik", "soguma", "ozerklik_var", "oy_kidem_yok", "zaten_aday", "vekil_gecersiz", "itiraz_kapali"]);
export function siyasetHataAnahtari(kod: string): string {
  if (SIYASET_HATA_METNI.has(kod)) return "onl.sy.h." + kod;
  return ekHataAnahtari(kod as EkHata);
}

export const makamAdi = (t: T, id: string, yerAdi: (id: string) => string) => {
  const { tur, yer } = koltukCoz(id);
  const ad = t("onl.siyaset.makam." + tur);
  return yer && tur !== "vali" && tur !== "divanTemsilcisi" ? `${ad} · ${yerAdi(yer)}` : ad;
};

const isaretli = (n: number) => (n > 0 ? `+${n}` : String(n));

export function Satir({ rtl, sol, sag, vurgu = false }: { rtl: boolean; sol: string; sag: string; vurgu?: boolean }) {
  return <View style={{ flexDirection: yon(rtl), justifyContent: "space-between", gap: 10 }}>
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{sol}</Text>
    <Text style={{ fontFamily: F.display, fontSize: 13.5, color: vurgu ? C.goldBright : C.parchment }}>{sag}</Text>
  </View>;
}
export function Not({ rtl, metin, renk = C.parchmentDim, kucuk = false }: { rtl: boolean; metin: string; renk?: string; kucuk?: boolean }) {
  return <Text style={{ fontFamily: F.serif, fontSize: kucuk ? 12 : 13, lineHeight: kucuk ? 17 : 19, color: renk, textAlign: hiza(rtl) }}>{metin}</Text>;
}
export function AltBaslik({ rtl, metin }: { rtl: boolean; metin: string }) {
  return <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 0.8, color: C.goldBright, textAlign: hiza(rtl), marginTop: 4 }}>{metin}</Text>;
}
/** Şansın işe karıştığı yerde açık etiket (zar/kura). */
function SansEtiketi({ t, rtl, metin }: { t: T; rtl: boolean; metin: string }) {
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 6 }}>
    <Rozet metin={t("onl.sy.sans")} icon="star" renk={C.ember} />
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 12, lineHeight: 17, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{metin}</Text>
  </View>;
}

/**
 * İki adımlı işlem düğmesi: ilk dokunuş uyarıyı (sonuç + bedel) açar, ikinci dokunuş onaylar. Geri alınamaz ya da
 * bağlayıcı her karar bununla (çekilme, azil, darbe, özerklik, savunma, ittifak). `yikici` değilse altın tonlu.
 */
export function IkiAdim({ etiket, uyari, onayla, vazgec, rtl, kapali, icon, onPress, yikici = true }: { etiket: string; uyari: string; onayla: string; vazgec: string; rtl: boolean; kapali: boolean; icon?: string; onPress: () => void; yikici?: boolean }) {
  const [acik, setAcik] = useState(false);
  if (!acik) return <CizgiDugme etiket={etiket} icon={icon} rtl={rtl} kucuk yikici={yikici} kapali={kapali} onPress={() => { hap("warning"); setAcik(true); }} />;
  return <Animated.View entering={belir()} accessibilityLiveRegion="polite" style={{ gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: yikici ? C.blood : ONL.frameHi, backgroundColor: yikici ? ONL.kanZemin : ONL.basiliZemin }}>
    <Not rtl={rtl} metin={uyari} renk={C.parchment} />
    <View style={{ flexDirection: yon(rtl), gap: 8 }}>
      <View style={{ flex: 1 }}><CizgiDugme etiket={onayla} icon={icon} rtl={rtl} kucuk yikici={yikici} kapali={kapali} onPress={() => { setAcik(false); onPress(); }} /></View>
      <View style={{ flex: 1 }}><CizgiDugme etiket={vazgec} rtl={rtl} kucuk kapali={false} onPress={() => setAcik(false)} /></View>
    </View>
  </Animated.View>;
}

function AdaySatiri({ a, t, rtl, sag, oySayisi }: { a: AdayGorunumu; t: T; rtl: boolean; sag?: ReactNode; oySayisi?: number }) {
  const dokum = a.dokum.map((n) => `${t("onl.sy.liyakat." + n.k.split(".").slice(-1)[0])} ${isaretli(n.d)}`).join(" · ");
  return <View style={{ gap: 6, paddingVertical: 8, borderTopWidth: 1, borderColor: C.border }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 14.5, color: C.parchment, textAlign: hiza(rtl) }}>{a.ad}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 17, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.liyakatDeger"), [a.liyakat])}{dokum ? ` (${dokum})` : ""}</Text>
      </View>
      {oySayisi !== undefined ? <Rozet metin={applyParams(t("onl.sy.oySayisi"), [oySayisi])} renk={C.goldBright} /> : null}
    </View>
    {sag}
  </View>;
}

// ---------------------------------------------------------------- seçim

function SecimBolumu({ m, b }: { m: MakamGorunumu; b: SiyasetBaglam }) {
  const { t, rtl, durum, kurallar, mesgul, islem } = b;
  const s = m.secim;
  const benim = durum.benim;
  const uygun = m.uygunluk === "uygun";
  const adayim = !!benim && (benim.adayliklar ?? []).includes(m.id);
  const makam = makamAdi(t, m.id, b.yerAdi);
  const yolNotu = applyParams(t("onl.sy.yol." + m.yol), [m.gosteren ? t("onl.siyaset.makam." + m.gosteren) : "", (m.onaylayanlar ?? []).map((x) => t("onl.siyaset.makam." + x)).join(", ")]);
  const sartNotu = m.sart && m.sart !== "yok" ? t("onl.sy.sart." + m.sart) : "";
  const kural = <Not rtl={rtl} kucuk metin={[yolNotu, m.donemAy ? applyParams(t("onl.sy.donemKurali"), [m.donemAy, m.enAzYas ?? 16]) : "", sartNotu].filter(Boolean).join(" ")} />;
  const bekleme = m.bekleme ? <Not rtl={rtl} kucuk renk={m.bekleme.rakipVar ? C.ember : C.parchmentMuted} metin={applyParams(t(m.bekleme.rakipVar ? "onl.sy.beklemeRakip" : "onl.sy.beklemeSerbest"), [m.bekleme.sinir, ayFarki(t, m.bekleme.son, durum.ay)])} /> : null;
  const bosalacak = !adayim && uygun && m.bosalacak?.length ? <Not rtl={rtl} kucuk renk={C.ember} metin={applyParams(t("onl.sy.bosalacak"), [m.bosalacak.map((x) => makamAdi(t, x, b.yerAdi)).join(", ")])} /> : null;
  const adayDugme = uygun && !adayim
    ? <CizgiDugme etiket={t("onl.sy.adayOl")} icon="crown" rtl={rtl} kapali={mesgul} onPress={() => islem({ islem: "aday", makam: m.id }, applyParams(t("onl.sy.adayOldun"), [makam]))} />
    : !adayim && m.uygunluk ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.adayOlamazsin"), [t(siyasetHataAnahtari(m.uygunluk))])} /> : null;
  const adayOl = bekleme || bosalacak || adayDugme ? <>{bekleme}{bosalacak}{adayDugme}</> : null;
  const cekil = adayim ? <CizgiDugme etiket={t("onl.sy.adayCekil")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "adayCekil", makam: m.id }, t("onl.sy.adayCekildin"))} /> : null;

  if (m.yol === "npc") return <Not rtl={rtl} kucuk metin={t("onl.sy.yol.npc")} />;
  if (!s) {
    return <View style={{ gap: 7 }}>
      {kural}
      {m.sahip.npc
        ? <><Not rtl={rtl} metin={t("onl.sy.secimYokNpc")} />{adayOl}</>
        : <Not rtl={rtl} metin={applyParams(t("onl.sy.secimYokOyuncu"), [ayFarki(t, m.donem.son, durum.ay)])} />}
    </View>;
  }
  const asama = <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, flexWrap: "wrap" }}>
    <Rozet metin={t("onl.sy.asama." + s.asama)} icon="hourglass" renk={C.goldBright} />
    <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 12.5, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.asamaBitis"), [ayFarki(t, s.bitis, durum.ay)])}</Text>
    {s.deneme > 0 ? <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 12.5, color: C.ember, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.deneme"), [s.deneme, kurallar?.secim.denemeEnCok ?? 3])}</Text> : null}
  </View>;
  const adaylar = s.adaylar.length === 0 ? <Not rtl={rtl} kucuk metin={t("onl.sy.adayYok")} /> : null;

  if (s.asama === "adaylik") {
    return <View style={{ gap: 7 }}>{asama}{kural}{adaylar}{s.adaylar.map((a) => <AdaySatiri key={a.kisi ?? a.ad} a={a} t={t} rtl={rtl} />)}{adayOl}{cekil}
      <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t(m.yol === "secim" ? "onl.sy.sonrakiOy" : "onl.sy.sonrakiGosterme")} />
    </View>;
  }
  if (s.asama === "gosterme") {
    const gosterenKoltuk = durum.makamlar.find((x) => x.tur === m.gosteren && benim?.makamlar.includes(x.id));
    return <View style={{ gap: 7 }}>{asama}
      <Not rtl={rtl} metin={applyParams(t("onl.sy.gostermeNot"), [m.gosteren ? t("onl.siyaset.makam." + m.gosteren) : t("onl.siyaset.makam.sultan")])} />
      {s.adaylar.map((a) => <AdaySatiri key={a.kisi ?? a.ad} a={a} t={t} rtl={rtl} sag={s.gosterebilir && gosterenKoltuk && a.kisi
        ? <CizgiDugme etiket={t("onl.sy.goster")} icon="scroll" rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "yetki", makam: gosterenKoltuk.id, yetki: "goster", hedef: m.id, aday: a.kisi }, applyParams(t("onl.sy.gosterildi"), [a.ad]))} />
        : undefined} />)}
      {gosterenKoltuk && !s.gosterebilir ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.gosterKapali"), [makamAdi(t, gosterenKoltuk.id, b.yerAdi)])} /> : null}
      {cekil}
    </View>;
  }
  if (s.asama === "onay") {
    const o = s.onay;
    return <View style={{ gap: 7 }}>{asama}
      <Not rtl={rtl} metin={applyParams(t("onl.sy.onayNot"), [s.gosterilen?.ad ?? "—", (m.onaylayanlar ?? []).map((x) => t("onl.siyaset.makam." + x)).join(", ")])} />
      {o ? <Satir rtl={rtl} sol={t("onl.sy.onaySayim")} sag={applyParams(t("onl.sy.onaySayimDeger"), [o.evet, o.hayir, o.katilan, o.gereken])} vurgu /> : null}
      <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.onayKurali"), [kurallar?.secim.npcOnayEsik ?? 12])} />
      {s.onayHakki === "uygun" ? <>
        {s.benimOnayim ? <Not rtl={rtl} kucuk renk={C.goldBright} metin={t("onl.sy.benimOnayim." + s.benimOnayim)} /> : null}
        <View style={{ flexDirection: yon(rtl), gap: 8 }}>
          <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.onayEvet")} icon="star" rtl={rtl} kucuk kapali={mesgul || s.benimOnayim === "evet"} onPress={() => islem({ islem: "onay", makam: m.id, evet: true }, t("onl.sy.onayVerildi"))} /></View>
          <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.onayHayir")} rtl={rtl} kucuk kapali={mesgul || s.benimOnayim === "hayir"} onPress={() => islem({ islem: "onay", makam: m.id, evet: false }, t("onl.sy.onayVerildi"))} /></View>
        </View>
      </> : s.onayHakki ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.onayVeremezsin"), [t(siyasetHataAnahtari(s.onayHakki))])} /> : null}
      {cekil}
    </View>;
  }
  // oy
  const oy = s.oy;
  return <View style={{ gap: 7 }}>{asama}
    <Not rtl={rtl} kucuk metin={applyParams(t("onl.sy.oyKurali"), [Math.round((kurallar?.secim.npcOyPayi ?? 0.4) * 100), oy?.gereken ?? kurallar?.secim.yeterOy ?? 3, kurallar?.secim.oyKidemAy ?? 2])} />
    <SansEtiketi t={t} rtl={rtl} metin={t("onl.sy.oyKura")} />
    {oy?.npc ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.npcAgirlik"), [oy.npc.agirlik, s.adaylar.find((a) => a.kisi === oy.npc?.aday)?.ad ?? "—"])} /> : null}
    {adaylar}
    {s.adaylar.map((a) => {
      const secili = !!a.kisi && s.benimOyum === a.kisi;
      return <AdaySatiri key={a.kisi ?? a.ad} a={a} t={t} rtl={rtl} oySayisi={a.kisi ? oy?.oylar[a.kisi] ?? 0 : undefined} sag={s.oyHakki === "uygun" && a.kisi
        ? <CizgiDugme etiket={secili ? t("onl.sy.oyunBurada") : t("onl.sy.oyVer")} icon={secili ? "star" : "scroll"} rtl={rtl} kucuk kapali={mesgul || secili} onPress={() => islem({ islem: "oy", makam: m.id, aday: a.kisi }, applyParams(t("onl.sy.oyVerildi"), [a.ad]))} />
        : undefined} />;
    })}
    {s.oyHakki && s.oyHakki !== "uygun" ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.oyVeremezsin"), [t(siyasetHataAnahtari(s.oyHakki))])} /> : null}
    {cekil}
  </View>;
}

// ---------------------------------------------------------------- yetki paneli

function YetkiBlok({ baslik, alt, children, rtl }: { baslik: string; alt?: string; children: ReactNode; rtl: boolean }) {
  return <View style={{ gap: 7, paddingTop: 9, borderTopWidth: 1, borderColor: C.border }}>
    <AltBaslik rtl={rtl} metin={baslik} />
    {alt ? <Not rtl={rtl} kucuk metin={alt} /> : null}
    {children}
  </View>;
}

/** Divan temsilcisinin aylık işi: üç dilekten birini taşır; karar ve puan dökümü seçmeden önce yazılıdır. */
function DilekBlok({ m, d, b }: { m: MakamGorunumu; d: DilekGorunumu; b: SiyasetBaglam }) {
  const { t, rtl, durum, mesgul, islem } = b;
  const [sec, setSec] = useState<string | null>(null);
  const gosterge = (h: string) => t("onl.siyaset.gosterge." + h);
  const x = d.secenekler.find((s) => s.hedef === sec) ?? [...d.secenekler].sort((p, q) => q.puan - p.puan)[0];
  const kapali = !!d.bekleyen || d.buAyTasindi;
  return <YetkiBlok rtl={rtl} baslik={t("onl.sy.y.divanDilek")} alt={t("onl.sy.y.divanDilek.alt")}>
    {d.bekleyen ? <Not rtl={rtl} renk={C.goldBright} metin={applyParams(t("onl.sy.dilekBekler"), [gosterge(d.bekleyen.hedef)])} /> : d.buAyTasindi ? <Not rtl={rtl} renk={C.parchmentMuted} metin={t("onl.sy.buAyYapildi")} /> : null}
    {!kapali && x ? <>
      <Secenekler secenekler={d.secenekler.map((s) => s.hedef)} secili={x.hedef} onSec={setSec} etiket={gosterge} />
      <Not rtl={rtl} renk={x.sonuc === "ret" ? C.ember : C.sage} metin={applyParams(t("onl.sy.dilekTahmin"), [gosterge(x.hedef), t("onl.sy.dilekSonuc." + x.sonuc), x.puan, x.etki])} />
      <Not rtl={rtl} kucuk metin={x.dokum.map((n) => `${t("onl.sy.dilek." + n.k.replace("dilek.", ""))} ${isaretli(n.d)}`).join(" · ")} />
      <CizgiDugme etiket={t("onl.sy.dilekSec")} icon="scroll" rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "divanDilek", hedef: x.hedef }, t("onl.sy.dilekTasindi"))} />
    </> : null}
    {d.sonuclar.slice(-3).reverse().map((s) => <Not key={`${s.ay}:${s.hedef}`} rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.dilekGecmis"), [gosterge(s.hedef), t("onl.sy.dilekSonuc." + s.sonuc), s.etki, ayFarki(t, s.ay, durum.ay)])} />)}
  </YetkiBlok>;
}

const HEDEFLER = ["arz", "moral", "guvenlik"] as const;

function YetkiPaneli({ m, b, vekilMi }: { m: MakamGorunumu; b: SiyasetBaglam; vekilMi: boolean }) {
  const { lang } = useI18n();
  const { t, rtl, durum, kurallar: K, mesgul, islem } = b;
  const ay = durum.ay;
  const acik = m.yetkiler.filter((y) => !vekilMi || y.vekil).map((y) => y.y);
  const [vergi, setVergi] = useState<string | null>(null);
  const [alarm, setAlarm] = useState<string | null>(null);
  // Her yetkinin seçimi kendi state'inde: bayındırlık, ön talimat, ortak dert, pazar vergisi ve esnaf nizamı aynı
  // panelde ayrı kararlardır; birinde seçim yapmak öbürünü değiştirmez.
  const [hedef, setHedef] = useState<(typeof HEDEFLER)[number]>("moral");
  const [tutar, setTutar] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [hedefT, setHedefT] = useState<(typeof HEDEFLER)[number]>("arz");
  const [tutarT, setTutarT] = useState<string | null>(null);
  const [hedefD, setHedefD] = useState<(typeof HEDEFLER)[number] | null>(null);
  const [nizam, setNizam] = useState<Partial<Record<"pazarVergisi" | "esnafNizami", string>>>({});
  const [azilHedef, setAzilHedef] = useState<string | null>(null);
  const [gerekce, setGerekce] = useState<string | null>(null);
  const [vekil, setVekil] = useState<string | null>(null);
  const [oz, setOz] = useState({ indirim: "0.2", sure: "12", asker: "0" });
  if (!K) return <Not rtl={rtl} metin={t("onl.sy.kuralYok")} />;
  const has = (y: Yetki) => acik.includes(y);
  const kapaliMi = (y: Yetki) => m.yetkiler.find((x) => x.y === y)?.kapali;
  const kasa = durum.bolge.kasa;
  const ozerk = durum.bolge.ozerklik?.durum === "etkin";
  const bloklar: ReactNode[] = [];
  const ayAnahtar = (a: string) => m.ayar[a] === ay;

  if (has("vergiOrani") && kapaliMi("vergiOrani")) {
    // Bağımsız devlette vergiyi beyi koyar (sunucu `kapali`); yetki gizlenmez, nedeni yazılır.
    bloklar.push(<YetkiBlok key="vergi" rtl={rtl} baslik={t("onl.sy.y.vergiOrani")}>
      <Not rtl={rtl} renk={C.parchmentMuted} metin={t(kapaliMi("vergiOrani") === "devlet_vergisi" ? "onl.dv.valiKapali" : "onl.dv.kapaliYetki")} />
    </YetkiBlok>);
  } else if (has("vergiOrani")) {
    const simdi = m.ayar.vergiOrani ?? 2;
    const adim = ozerk ? K.vergi.ozerklikAdim : K.vergi.adim;
    const secenek = K.vergi.carpan.map((_, i) => String(i));
    const sec = vergi ?? String(simdi);
    const i = Number(sec);
    bloklar.push(<YetkiBlok key="vergi" rtl={rtl} baslik={t("onl.sy.y.vergiOrani")} alt={applyParams(t("onl.sy.y.vergiOrani.alt"), [adim])}>
      <Secenekler secenekler={secenek} secili={sec} onSec={setVergi} etiket={(x) => t("onl.sy.vergi." + x)}
        kilit={(x) => (Math.abs(Number(x) - simdi) > adim ? t("onl.sy.adimFazla") : null)} />
      <Not rtl={rtl} kucuk renk={C.goldDim} metin={applyParams(t("onl.sy.vergiEtki"), [K.vergi.carpan[i] ?? 1, isaretli(K.vergi.moral[i] ?? 0), isaretli(K.vergi.mesruiyet[i] ?? 0)])} />
      <CizgiDugme etiket={ayAnahtar("vergiAy") ? t("onl.sy.buAyYapildi") : t("onl.sy.uygula")} rtl={rtl} kucuk kapali={mesgul || i === simdi || ayAnahtar("vergiAy")}
        onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "vergiOrani", deger: i }, t("onl.sy.yetkiTamam"))} />
    </YetkiBlok>);
  }
  if (has("alarm")) {
    const simdi = m.ayar.alarm ?? 0;
    const sec = alarm ?? String(simdi);
    const i = Number(sec);
    bloklar.push(<YetkiBlok key="alarm" rtl={rtl} baslik={t("onl.sy.y.alarm")} alt={t("onl.sy.y.alarm.alt")}>
      <Secenekler secenekler={K.alarm.seviyeler.map((_, j) => String(j))} secili={sec} onSec={setAlarm} etiket={(x) => t("onl.siyaset.alarm." + K.alarm.seviyeler[Number(x)])}
        kilit={(x) => (Math.abs(Number(x) - simdi) > 1 ? t("onl.sy.adimFazla") : null)} />
      <Not rtl={rtl} kucuk renk={C.goldDim} metin={applyParams(t("onl.sy.alarmEtki"), [isaretli(K.alarm.guvenlik[i] ?? 0), isaretli(K.alarm.arz[i] ?? 0), K.alarm.gider[i] ?? 0])} />
      <CizgiDugme etiket={ayAnahtar("alarmAy") ? t("onl.sy.buAyYapildi") : t("onl.sy.uygula")} rtl={rtl} kucuk kapali={mesgul || i === simdi || ayAnahtar("alarmAy")}
        onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "alarm", deger: i }, t("onl.sy.yetkiTamam"))} />
    </YetkiBlok>);
  }
  if (has("divanDilek") && m.dilek) bloklar.push(<DilekBlok key="dilek" m={m} d={m.dilek} b={b} />);
  if (has("bayindirlik") && m.butce) {
    const kalan = Math.max(0, m.butce.aylik - m.butce.harcanan);
    const secenek = [5, 10, 20, 40, 60, 120, 240].filter((x) => x <= kalan && x <= kasa).map(String);
    const sec = tutar && secenek.includes(tutar) ? tutar : secenek[0] ?? null;
    const etki = sec ? bayindirlikEtkisi(m.butce.hedef ? m.butce.hedef[hedef] ?? 0 : m.butce.harcanan, Number(sec), K.bayindirlik.etkiTavan) : 0;
    bloklar.push(<YetkiBlok key="bay" rtl={rtl} baslik={t("onl.sy.y.bayindirlik")} alt={applyParams(t("onl.sy.y.bayindirlik.alt"), [m.butce.aylik, m.butce.harcanan, kasa])}>
      <Secenekler secenekler={HEDEFLER} secili={hedef} onSec={setHedef} etiket={(x) => t("onl.siyaset.gosterge." + x)} />
      {secenek.length ? <Secenekler secenekler={secenek} secili={sec} onSec={setTutar} etiket={(x) => applyParams(t("onl.sy.akceSayi"), [x])} /> : <Not rtl={rtl} kucuk renk={C.ember} metin={t("onl.sy.butceBitti")} />}
      {sec ? <Not rtl={rtl} kucuk renk={C.goldDim} metin={applyParams(t("onl.sy.bayEtki"), [isaretli(etki), t("onl.siyaset.gosterge." + hedef)])} /> : null}
      <CizgiDugme etiket={t("onl.sy.harca")} icon="coins" rtl={rtl} kucuk kapali={mesgul || !sec}
        onPress={() => sec && islem({ islem: "yetki", makam: m.id, yetki: "bayindirlik", hedef, tutar: Number(sec) }, t("onl.sy.yetkiTamam"))} />
    </YetkiBlok>);
  }
  if (has("talimat") && m.butce) {
    const secenek = [5, 10, 20, 40].filter((x) => x <= m.butce!.aylik).map(String);
    const sec = tutarT && secenek.includes(tutarT) ? tutarT : secenek[0] ?? "5";
    // Süre seçenekleri sunucu tavanıyla süzülür; varsayılan süzülmüş listeden gelir (tavan 6'dan kısaysa "6" geçersiz kalmasın).
    const sureler = ["3", "6", "12"].filter((x) => Number(x) <= K.bayindirlik.talimatEnUzun);
    const sureSec = sure && sureler.includes(sure) ? sure : sureler.includes("6") ? "6" : sureler[sureler.length - 1] ?? null;
    bloklar.push(<YetkiBlok key="tal" rtl={rtl} baslik={t("onl.sy.y.talimat")} alt={t("onl.sy.y.talimat.alt")}>
      {m.talimat ? <Not rtl={rtl} renk={C.goldBright} metin={applyParams(t("onl.sy.talimatVar"), [t("onl.siyaset.gosterge." + m.talimat.hedef), m.talimat.tutar, ayFarki(t, m.talimat.bitis, ay)])} /> : null}
      <Secenekler secenekler={HEDEFLER} secili={hedefT} onSec={setHedefT} etiket={(x) => t("onl.siyaset.gosterge." + x)} />
      <Secenekler secenekler={secenek} secili={sec} onSec={setTutarT} etiket={(x) => applyParams(t("onl.sy.akceAylik"), [x])} />
      <Secenekler secenekler={sureler} secili={sureSec} onSec={setSure} etiket={(x) => applyParams(t("onl.sy.aySayi"), [x])} />
      <View style={{ flexDirection: yon(rtl), gap: 8 }}>
        <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.talimatVer")} rtl={rtl} kucuk kapali={mesgul || !sureSec || secenek.length === 0} onPress={() => sureSec && islem({ islem: "yetki", makam: m.id, yetki: "talimat", hedef: hedefT, tutar: Number(sec), sure: Number(sureSec) }, t("onl.sy.yetkiTamam"))} /></View>
        {m.talimat ? <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.talimatKaldir")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "talimat", talimat: null }, t("onl.sy.yetkiTamam"))} /></View> : null}
      </View>
    </YetkiBlok>);
  }
  for (const y of ["pazarVergisi", "esnafNizami"] as const) {
    if (!has(y)) continue;
    const simdi = m.ayar[y] ?? (y === "esnafNizami" ? 1 : 0);
    const sec = nizam[y] ?? String(simdi);
    const i = Number(sec);
    const etki = y === "pazarVergisi"
      ? applyParams(t("onl.sy.pazarEtki"), [Math.round((K.pazar.ek[i] ?? 0) * 100), isaretli(K.pazar.arz[i] ?? 0)])
      : applyParams(t("onl.sy.esnafEtki"), [isaretli(K.esnaf.arz[i] ?? 0), isaretli(K.esnaf.moral[i] ?? 0)]);
    bloklar.push(<YetkiBlok key={y} rtl={rtl} baslik={t("onl.sy.y." + y)} alt={t("onl.sy.ayBirKez")}>
      <Secenekler secenekler={["0", "1", "2"]} secili={sec} onSec={(x) => setNizam((o) => ({ ...o, [y]: x }))} etiket={(x) => t(`onl.sy.${y}.${x}`)} />
      <Not rtl={rtl} kucuk renk={C.goldDim} metin={etki} />
      <CizgiDugme etiket={ayAnahtar(y + "Ay") ? t("onl.sy.buAyYapildi") : t("onl.sy.uygula")} rtl={rtl} kucuk kapali={mesgul || i === simdi || ayAnahtar(y + "Ay")}
        onPress={() => islem({ islem: "yetki", makam: m.id, yetki: y, deger: i }, t("onl.sy.yetkiTamam"))} />
    </YetkiBlok>);
  }
  if (has("ortakDert")) {
    const simdi = m.ayar.ortakDert !== undefined ? K.ortakDert.hedefler[m.ayar.ortakDert] : null;
    const dertSec = hedefD ?? (simdi && (HEDEFLER as readonly string[]).includes(simdi) ? simdi as (typeof HEDEFLER)[number] : "moral");
    bloklar.push(<YetkiBlok key="dert" rtl={rtl} baslik={t("onl.sy.y.ortakDert")} alt={applyParams(t("onl.sy.y.ortakDert.alt"), [K.ortakDert.artis])}>
      {simdi ? <Not rtl={rtl} kucuk renk={C.goldBright} metin={applyParams(t("onl.sy.dertSimdi"), [t("onl.siyaset.gosterge." + simdi)])} /> : null}
      <Secenekler secenekler={HEDEFLER} secili={dertSec} onSec={setHedefD} etiket={(x) => t("onl.siyaset.gosterge." + x)} />
      <CizgiDugme etiket={t("onl.sy.uygula")} rtl={rtl} kucuk kapali={mesgul || simdi === dertSec} onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "ortakDert", hedef: dertSec }, t("onl.sy.yetkiTamam"))} />
    </YetkiBlok>);
  }
  if (has("azil")) {
    const hedefler = durum.makamlar.filter((x) => x.gosteren === m.tur && !x.sahip.npc).map((x) => x.id);
    const kalan = m.azil?.kalan ?? K.azil.donemEnCok;
    bloklar.push(<YetkiBlok key="azil" rtl={rtl} baslik={t("onl.sy.y.azil")} alt={applyParams(t("onl.sy.y.azil.alt"), [kalan, K.azil.donemEnCok, K.azil.haksizMesruiyet, K.azil.itirazAy])}>
      {hedefler.length === 0 ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.azilHedefYok")} /> : <>
        <Secenekler secenekler={hedefler} secili={azilHedef} onSec={setAzilHedef} etiket={(x) => `${makamAdi(t, x, b.yerAdi)} · ${durum.makamlar.find((k) => k.id === x)?.sahip.ad ?? ""}`} />
        <Secenekler secenekler={K.azil.gerekceler} secili={gerekce} onSec={setGerekce} etiket={(x) => t("onl.sy.gerekce." + x)} />
        {gerekce ? <Not rtl={rtl} kucuk renk={K.azil.dogrulanabilir.includes(gerekce) ? C.sage : C.ember} metin={t(K.azil.dogrulanabilir.includes(gerekce) ? "onl.sy.gerekceDogrulanir" : "onl.sy.gerekceDivan")} /> : null}
        {azilHedef && gerekce ? <IkiAdim etiket={t("onl.sy.azlet")} uyari={applyParams(t("onl.sy.azilUyari"), [makamAdi(t, azilHedef, b.yerAdi)])} onayla={t("onl.sy.azlet")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul || kalan <= 0}
          onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "azil", hedef: azilHedef, gerekce }, t("onl.sy.azledildi"))} /> : null}
      </>}
    </YetkiBlok>);
  }
  if (has("ozerklik")) {
    const o = durum.bolge.ozerklik as Record<string, any> | null | undefined;
    const surec = o && (o.durum === "basvuru" || o.durum === "sartli" || o.durum === "etkin");
    const ind = (min: number, max: number) => { const r: string[] = []; for (let x = min; x <= max + 1e-9; x += 0.1) r.push(x.toFixed(1)); return r; };
    const sureler = [6, 12, 18, 24].filter((x) => x >= K.ozerklik.sureEnAz && x <= K.ozerklik.sureEnCok).map(String);
    bloklar.push(<YetkiBlok key="oz" rtl={rtl} baslik={t("onl.sy.y.ozerklik")} alt={applyParams(t("onl.sy.y.ozerklik.alt"), [K.ozerklik.sogumaAy])}>
      {surec ? <>
        <Not rtl={rtl} renk={C.goldBright} metin={applyParams(t("onl.sy.ozDurum." + o.durum), [Math.round((o.indirim ?? 0) * 100), o.sure ?? 0, typeof (o.cevapSon ?? o.bitis) === "number" ? ayFarki(t, o.cevapSon ?? o.bitis, ay) : "—"])} />
        {o.durum === "sartli" ? <View style={{ gap: 8 }}>
          <IkiAdim etiket={t("onl.sy.ozKabul")} icon="star" yikici={false} rtl={rtl} kapali={mesgul} onayla={t("onl.sy.ozKabul")} vazgec={t("onl.sy.vazgec")}
            uyari={applyParams(t("onl.sy.ozKabulUyari"), [Math.round((o.indirim ?? 0) * 100), o.sure ?? 0, o.asker ?? 0])}
            onPress={() => islem({ islem: "ozerklikCevap", kabul: true }, t("onl.sy.yetkiTamam"))} />
          <IkiAdim etiket={t("onl.sy.ozRet")} rtl={rtl} kapali={mesgul} onayla={t("onl.sy.ozRet")} vazgec={t("onl.sy.vazgec")}
            uyari={applyParams(t("onl.sy.ozRetUyari"), [K.ozerklik.sogumaAy])}
            onPress={() => islem({ islem: "ozerklikCevap", kabul: false }, t("onl.sy.yetkiTamam"))} />
        </View> : null}
        {o.durum === "etkin" ? <IkiAdim etiket={t("onl.sy.ozBirak")} uyari={t("onl.sy.ozBirakUyari")} onayla={t("onl.sy.ozBirak")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul}
          onPress={() => islem({ islem: "ozerklikBirak" }, t("onl.sy.yetkiTamam"))} /> : null}
      </> : <>
        {o?.karar ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.ozSonKarar"), [t("onl.sy.ozKarar." + o.karar.tur), o.karar.skor])} /> : null}
        <Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.sy.ozIndirim")}</Text>
        <Secenekler secenekler={ind(K.ozerklik.indirimEnAz, K.ozerklik.indirimEnCok)} secili={oz.indirim} onSec={(x) => setOz((v) => ({ ...v, indirim: x }))} etiket={(x) => yuzdeL(Math.round(Number(x) * 100), lang)} />
        <Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.sy.ozSure")}</Text>
        <Secenekler secenekler={sureler} secili={oz.sure} onSec={(x) => setOz((v) => ({ ...v, sure: x }))} etiket={(x) => applyParams(t("onl.sy.aySayi"), [x])} />
        <Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.sy.ozAsker")}</Text>
        <Secenekler secenekler={Array.from({ length: K.ozerklik.askerEnCok + 1 }, (_, i) => String(i))} secili={oz.asker} onSec={(x) => setOz((v) => ({ ...v, asker: x }))} etiket={(x) => x} />
        <IkiAdim etiket={t("onl.sy.ozBasvur")} icon="scroll" yikici={false} rtl={rtl} kapali={mesgul} onayla={t("onl.sy.ozBasvur")} vazgec={t("onl.sy.vazgec")}
          uyari={applyParams(t("onl.sy.ozBasvurUyari"), [Math.round(Number(oz.indirim) * 100), oz.sure, oz.asker, K.ozerklik.sogumaAy])}
          onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "ozerklik", indirim: Number(oz.indirim), sure: Number(oz.sure), asker: Number(oz.asker) }, t("onl.sy.ozBasvuruldu"))} />
      </>}
    </YetkiBlok>);
  }
  if (has("vekil")) {
    const adaylar = durum.makamlar.filter((x) => x.id !== m.id && !x.sahip.npc && x.sahip.kisi && x.sahip.kisi !== durum.benim?.kisi).map((x) => x.sahip.kisi!);
    const tekil = [...new Set(adaylar)];
    const adi = (kisi: string) => durum.makamlar.find((x) => x.sahip.kisi === kisi)?.sahip.ad ?? "—";
    bloklar.push(<YetkiBlok key="vekil" rtl={rtl} baslik={t("onl.sy.y.vekil")} alt={applyParams(t("onl.sy.y.vekil.alt"), [m.yetkiler.filter((y) => y.vekil).map((y) => t("onl.sy.y." + y.y)).join(", ") || t("onl.sy.yok")])}>
      {m.vekil ? <Not rtl={rtl} renk={C.goldBright} metin={applyParams(t("onl.sy.vekilVar"), [m.vekil.ad])} /> : null}
      {tekil.length ? <Secenekler secenekler={tekil} secili={vekil} onSec={setVekil} etiket={adi} /> : <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.vekilAdayYok")} />}
      <View style={{ flexDirection: yon(rtl), gap: 8 }}>
        {vekil ? <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.vekilAta")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "vekil", vekil }, t("onl.sy.yetkiTamam"))} /></View> : null}
        {m.vekil ? <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.sy.vekilKaldir")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "vekil", vekil: null }, t("onl.sy.yetkiTamam"))} /></View> : null}
      </View>
    </YetkiBlok>);
  }
  if (has("cekil")) {
    bloklar.push(<YetkiBlok key="cekil" rtl={rtl} baslik={t("onl.sy.y.cekil")} alt={t("onl.sy.y.cekil.alt")}>
      <IkiAdim etiket={t("onl.sy.cekil")} uyari={t("onl.sy.cekilUyari")} onayla={t("onl.sy.cekil")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul}
        onPress={() => islem({ islem: "yetki", makam: m.id, yetki: "cekil" }, t("onl.sy.cekildin"))} />
    </YetkiBlok>);
  }
  return <View style={{ gap: 4 }}>
    {vekilMi ? <Not rtl={rtl} renk={C.ember} metin={t("onl.sy.vekilOlarak")} /> : null}
    {bloklar.length ? bloklar : <Not rtl={rtl} kucuk metin={t("onl.sy.yetkiYok")} />}
  </View>;
}

// ---------------------------------------------------------------- makam kartı

export function MakamKarti({ m, b, acik, onAc }: { m: MakamGorunumu; b: SiyasetBaglam; acik: boolean; onAc: () => void }) {
  const { t, rtl, durum } = b;
  const benim = durum.benim;
  const sahibim = !!benim && benim.makamlar.includes(m.id) && m.etkin.kisi === benim.kisi && m.etkin.neden === "sahip";
  const vekilim = !!benim && benim.vekillikler.includes(m.id) && m.etkin.kisi === benim.kisi && m.etkin.neden === "vekil";
  const ad = makamAdi(t, m.id, b.yerAdi);
  const durumMetni = m.etkin.neden === "naib" ? t("onl.sy.naib") : m.etkin.neden === "vekil" ? applyParams(t("onl.sy.vekilYurutuyor"), [m.etkin.ad]) : m.etkin.ad;
  return <Cerceve aktif={sahibim || vekilim} ic={{ padding: 0 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={`${ad}. ${durumMetni}`} onPress={() => { hap("selection"); onAc(); }}
      style={{ minHeight: 56, flexDirection: yon(rtl), alignItems: "center", gap: 9, padding: 11 }}>
      <Madalyon icon={m.tur === "vali" ? "castle" : m.tur === "ahiBasi" ? "anvil" : m.tur === "kasabaAgasi" ? "house" : m.tur === "divanTemsilcisi" ? "scroll" : "crown"} size={34} aktif={sahibim} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment, textAlign: hiza(rtl) }}>{ad}</Text>
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentDim, textAlign: hiza(rtl) }}>{durumMetni}</Text>
        {/* rozetler adın altında: yan sütunda dar ekranda makam adıyla üst üste biniyordu */}
        <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 5, marginTop: 2 }}>
        {sahibim ? <Rozet metin={t("onl.sy.senin")} renk={C.goldBright} dolu /> : vekilim ? <Rozet metin={t("onl.sy.vekilsin")} renk={C.goldBright} /> : m.sahip.npc ? <Rozet metin={t("onl.siyaset.npc")} /> : null}
        {m.secim ? <Rozet metin={t("onl.sy.asama." + m.secim.asama)} renk={C.ember} /> : m.donem.gecici ? <Rozet metin={t("onl.sy.gecici")} renk={C.ember} /> : null}
        </View>
      </View>
      <GameIcon name="scroll-open" size={14} color={acik ? C.goldBright : C.parchmentMuted} />
    </Pressable>
    {acik ? <Animated.View entering={belir()} style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
      <Satir rtl={rtl} sol={t("onl.sy.donem")} sag={applyParams(t(m.donem.gecici ? "onl.sy.donemDegerGecici" : "onl.sy.donemDeger"), [ayFarki(t, m.donem.bas, durum.ay), ayFarki(t, m.donem.son, durum.ay)])} />
      {m.donem.gecici ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.geciciNeden")} /> : null}
      {m.vekil ? <Satir rtl={rtl} sol={t("onl.sy.vekil")} sag={m.vekil.ad} /> : null}
      {!m.sahip.npc && m.yokluk !== "etkin" ? <Not rtl={rtl} kucuk renk={C.ember} metin={t("onl.sy.yokluk." + m.yokluk)} /> : null}
      <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={applyParams(t("onl.sy.itirazYolu"), [t("onl.sy.hakem." + m.itiraz)])} />
      <SecimBolumu m={m} b={b} />
      {sahibim || vekilim ? <YetkiPaneli m={m} b={b} vekilMi={vekilim} /> : null}
    </Animated.View> : null}
  </Cerceve>;
}

// ---------------------------------------------------------------- azil ve itiraz

export function AzilKarti({ b }: { b: SiyasetBaglam }) {
  const { t, rtl, durum, kurallar, mesgul, islem } = b;
  if (durum.aziller.length === 0) return null;
  return <Cerceve ic={{ padding: 12, gap: 8 }}>
    <Not rtl={rtl} kucuk metin={t("onl.sy.azilNotu")} />
    {[...durum.aziller].reverse().map((a) => {
      const benim = durum.benim?.azillerim.includes(a.n);
      return <View key={a.n} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: C.border }}>
        <Text style={{ fontFamily: F.serif, fontSize: 13.5, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.sy.azilSatir"), [makamAdi(t, a.makam, b.yerAdi), a.ad, t("onl.sy.gerekce." + a.gerekce), ayFarki(t, a.ay, durum.ay)])}</Text>
        <Not rtl={rtl} kucuk renk={a.dogrulandi ? C.sage : C.ember} metin={t(a.dogrulandi ? "onl.sy.azilDogrulandi" : "onl.sy.azilDogrulanmadi")} />
        <Not rtl={rtl} kucuk renk={C.goldDim} metin={a.itiraz === "yok" ? applyParams(t("onl.sy.itirazSon"), [ayFarki(t, a.itirazSon, durum.ay)]) : t("onl.sy.itirazDurum." + a.itiraz)} />
        {benim ? <>
          <CizgiDugme etiket={t("onl.sy.divanItiraz")} icon="scales" rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "itiraz", azil: a.n, hakem: "divan" }, t("onl.sy.itirazEdildi"))} />
          {a.gerekce === "harac" ? <>
            <Not rtl={rtl} kucuk metin={applyParams(t("onl.sy.mogolItirazNot"), [kurallar?.mogolHakemBedel ?? 30])} />
            <CizgiDugme etiket={t("onl.sy.mogolItiraz")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "itiraz", azil: a.n, hakem: "mogol" }, t("onl.sy.itirazEdildi"))} />
          </> : null}
        </> : null}
      </View>;
    })}
  </Cerceve>;
}

// ---------------------------------------------------------------- darbe

export function DarbeHazirlikKarti({ b }: { b: SiyasetBaglam }) {
  const { t, rtl, durum, kurallar: K, mesgul, islem } = b;
  const { lang } = useI18n();
  const [tutar, setTutar] = useState<string | null>(null);
  const darbe = durum.bolge.darbe as Record<string, any> | null | undefined;
  const benim = durum.benim;
  const vali = durum.makamlar.find((m) => m.tur === "vali");
  const valiyim = !!benim && !!vali && benim.makamlar.includes(vali.id) && vali.etkin.kisi === benim.kisi && vali.etkin.neden === "sahip";
  const ileriGelenKoltuk = durum.makamlar.find((m) => (m.tur === "sehirBeyi" || m.tur === "ahiBasi") && benim?.makamlar.includes(m.id) && m.etkin.kisi === benim?.kisi);
  if (!K) return null;
  const bedel = applyParams(t("onl.sy.darbeBedel"), [darbe?.ganimet?.akceYuzde ?? 25, darbe?.ganimet?.pencereAy ?? 6, K.darbe.sogumaAy], lang);
  const sart = applyParams(t("onl.sy.darbeSart"), [K.darbe.ahiDestekMin, K.darbe.garnizonEsik, K.darbe.hazineRezerv, K.darbe.dusukMesruiyet, K.darbe.valiDestekAhiEsik]);
  const bitti = !darbe || ["ateskes", "bastirildi", "pat", "basarili", "mogol", "iptal"].includes(darbe.durum);
  if (bitti) {
    if (!valiyim || durum.bolge.devlet) return null;
    return <Cerceve ic={{ padding: 12, gap: 8 }}>
      <AltBaslik rtl={rtl} metin={t("onl.sy.darbeBaslat")} />
      <Not rtl={rtl} metin={sart} />
      <Not rtl={rtl} kucuk renk={C.ember} metin={bedel} />
      <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.darbeHesap")} />
      <IkiAdim etiket={t("onl.sy.darbeHazirla")} icon="crossed-swords" uyari={t("onl.sy.darbeHazirlaUyari")} onayla={t("onl.sy.darbeHazirla")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul}
        onPress={() => islem({ islem: "darbeHazirla" }, t("onl.sy.darbeHazirlandi"))} />
    </Cerceve>;
  }
  if (darbe.durum !== "hazirlik") return null;
  const e = darbe.esik as Record<string, any> | undefined;
  const madde = (ok: boolean, metin: string) => <View key={metin} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7 }}>
    <GameIcon name={ok ? "star" : "hourglass"} size={13} color={ok ? C.sage : C.parchmentMuted} />
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 13, color: ok ? C.parchment : C.parchmentDim, textAlign: hiza(rtl) }}>{metin}</Text>
  </View>;
  const liste = e ? <View style={{ gap: 5 }}>
    {madde(e.sehirDestegi >= e.sehirGerekli, applyParams(t("onl.sy.esik.sehir"), [e.sehirDestegi, e.sehirGerekli]))}
    {madde(e.ahiDestegi >= K.darbe.ahiDestekMin, applyParams(t("onl.sy.esik.ahi"), [e.ahiDestegi, K.darbe.ahiDestekMin]))}
    {madde(e.garnizonSadakati >= K.darbe.garnizonEsik, applyParams(t("onl.sy.esik.garnizon"), [e.garnizonSadakati, K.darbe.garnizonEsik]))}
    {madde(e.hazine >= K.darbe.hazineRezerv, applyParams(t("onl.sy.esik.kasa"), [e.hazine, K.darbe.hazineRezerv]))}
    {madde(!!e.gerekce, applyParams(t("onl.sy.esik.gerekce"), [e.mesruiyet, K.darbe.dusukMesruiyet, K.darbe.valiDestekAhiEsik]))}
  </View> : null;
  if (darbe.benimTaraf === "saldiran") {
    const secenek: string[] = [];
    for (let x = K.darbe.yatirimEnAz; x <= K.darbe.yatirimEnCok; x += K.darbe.yatirimBirim * 2) secenek.push(String(x));
    const uygun = secenek.filter((x) => durum.bolge.kasa - Number(x) >= K.darbe.hazineRezerv);
    const sec = tutar && uygun.includes(tutar) ? tutar : uygun[0] ?? null;
    const hazir = !!e && e.sehirDestegi >= e.sehirGerekli && e.ahiDestegi >= K.darbe.ahiDestekMin && e.garnizonSadakati >= K.darbe.garnizonEsik && e.hazine >= K.darbe.hazineRezerv && !!e.gerekce;
    return <Cerceve ic={{ padding: 12, gap: 8 }}>
      <AltBaslik rtl={rtl} metin={t("onl.siyaset.darbeDurum.hazirlik")} />
      <Not rtl={rtl} kucuk metin={t("onl.sy.hazirlikNot")} />
      {liste}
      <AltBaslik rtl={rtl} metin={t("onl.sy.garnizon")} />
      <Not rtl={rtl} kucuk metin={applyParams(t("onl.sy.garnizonNot"), [K.darbe.yatirimBirim, K.darbe.sadakatBirim, K.darbe.hazineRezerv])} />
      {uygun.length ? <Secenekler secenekler={uygun} secili={sec} onSec={setTutar} etiket={(x) => applyParams(t("onl.sy.akceSayi"), [x])} /> : <Not rtl={rtl} kucuk renk={C.ember} metin={t("onl.sy.kasaYetmez")} />}
      <CizgiDugme etiket={t("onl.sy.garnizonYatir")} icon="coins" rtl={rtl} kucuk kapali={mesgul || !sec || (e?.garnizonSadakati ?? 0) >= 100}
        onPress={() => sec && islem({ islem: "darbeSadakat", tutar: Number(sec) }, t("onl.sy.yetkiTamam"))} />
      {(e?.garnizonSadakati ?? 0) >= 100 ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.garnizonTam")} /> : null}
      <AltBaslik rtl={rtl} metin={t("onl.sy.ilan")} />
      <Not rtl={rtl} kucuk metin={applyParams(t("onl.sy.ilanNot"), [K.darbe.tebligAy])} />
      <Not rtl={rtl} kucuk renk={C.ember} metin={bedel} />
      <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.sy.darbeHesap")} />
      {!hazir ? <Not rtl={rtl} kucuk renk={C.ember} metin={t("onl.sy.ilanHazirDegil")} /> : null}
      <IkiAdim etiket={t("onl.sy.ilanAcik")} icon="banner" uyari={applyParams(t("onl.sy.ilanAcikUyari"), [K.darbe.tebligAy])} onayla={t("onl.sy.ilanAcik")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul || !hazir}
        onPress={() => islem({ islem: "darbeIlan", mod: "acik" }, t("onl.sy.ilanEdildi"))} />
      <IkiAdim etiket={t("onl.sy.ilanBaskin")} icon="crossed-swords" uyari={t("onl.sy.ilanBaskinUyari")} onayla={t("onl.sy.ilanBaskin")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul || !hazir}
        onPress={() => islem({ islem: "darbeIlan", mod: "baskin" }, t("onl.sy.ilanEdildi"))} />
      <CizgiDugme etiket={t("onl.sy.darbeVazgec")} rtl={rtl} kucuk kapali={mesgul} onPress={() => islem({ islem: "darbeVazgec" }, applyParams(t("onl.sy.darbeVazgecildi"), [K.darbe.sogumaAy]))} />
    </Cerceve>;
  }
  if (darbe.benimDestek) return <Cerceve ic={{ padding: 12, gap: 6 }}><Not rtl={rtl} renk={C.goldBright} metin={t("onl.sy.destekKayitli")} />{liste}</Cerceve>;
  if (darbe.davet && ileriGelenKoltuk) {
    return <Cerceve ic={{ padding: 12, gap: 8 }}>
      <AltBaslik rtl={rtl} metin={t("onl.sy.davetBaslik")} />
      <Not rtl={rtl} metin={applyParams(t("onl.sy.davetNot"), [makamAdi(t, ileriGelenKoltuk.id, b.yerAdi)])} />
      {liste}
      <Not rtl={rtl} kucuk renk={C.ember} metin={bedel} />
      <IkiAdim etiket={t("onl.sy.destekVer")} icon="banner" uyari={t("onl.sy.destekUyari")} onayla={t("onl.sy.destekVer")} vazgec={t("onl.sy.vazgec")} rtl={rtl} kapali={mesgul}
        onPress={() => islem({ islem: "darbeDestek", makam: ileriGelenKoltuk.id }, t("onl.sy.destekVerildi"))} />
    </Cerceve>;
  }
  return null;
}

// ---------------------------------------------------------------- kayıt metni

const PARAMLAR: Record<string, string[]> = {
  atama: ["makam", "ad"], bosalma: ["makam", "ad", "neden"], secimAcildi: ["makam", "bitis"], aday: ["ad", "makam"], adayCekil: ["makam"],
  goster: ["aday", "makam"], onaySayim: ["makam", "aday", "evet", "hayir", "katilan", "gereken"], oySayim: ["makam", "kazanan", "oyuncu", "gereken"],
  adaySiz: ["makam"], harac: ["tutar", "beklenen"], haracGecikme: ["kademe", "ay"], azil: ["makam", "ad", "gerekce"], itiraz: ["makam", "hakem"],
  itirazKarari: ["makam", "hakem"], ozerklikKarari: ["karar", "skor"], ozerklikBitti: ["neden"],
  donemBekleme: ["makam", "ad"], divanDilek: ["hedef", "etki"], darbeSonuc: ["ad", "saldiran", "savunan"],
};
const CEVIRILEN: Record<string, string> = { neden: "onl.sy.neden.", kademe: "onl.sy.harac.", gerekce: "onl.sy.gerekce.", hakem: "onl.sy.hakem.", karar: "onl.sy.ozKarar.", hedef: "onl.siyaset.gosterge." };

export function kayitMetni(x: KayitGorunumu, t: T, yerAdi: (id: string) => string): string {
  const k = typeof x.m?.k === "string" ? x.m.k : "";
  const p = x.m?.p ?? {};
  const tur = k.replace(/^kayit\./, "");
  let anahtar = "onl." + k;
  let degerler: (string | number)[];
  if (tur.startsWith("yetki.")) {
    anahtar = "onl.sy.kayitYetki";
    degerler = [typeof p.makam === "string" ? makamAdi(t, p.makam, yerAdi) : "", t("onl.sy.y." + tur.slice(6))];
  } else if (tur === "itirazKarari") {
    anahtar = p.kabul ? "onl.kayit.itirazKarari.kabul" : "onl.kayit.itirazKarari.ret";
    degerler = [typeof p.makam === "string" ? makamAdi(t, p.makam, yerAdi) : ""];
  } else if (tur === "ozerklikCevap") {
    anahtar = p.kabul ? "onl.kayit.ozerklikCevap.kabul" : "onl.kayit.ozerklikCevap.ret";
    degerler = [];
  } else {
    degerler = (PARAMLAR[tur] ?? ["tutar"]).map((ad) => {
      const v = p[ad];
      if (ad === "makam" && typeof v === "string") return makamAdi(t, v, yerAdi);
      if (ad === "bitis" && typeof v === "number") return ayTarihi(t, v);
      if (CEVIRILEN[ad] && typeof v === "string") return t(CEVIRILEN[ad] + v);
      return typeof v === "number" || typeof v === "string" ? v : "";
    });
    if (tur === "atama" && p.gecici) anahtar = "onl.kayit.atama.gecici";
    if (tur === "divanDilek") anahtar += "." + String(p.sonuc);
    // Kimin kazandığını yazan ayrıntılı satır; eski kayıtta ad yoktur, genel cümle kalır.
    if (tur === "darbeSonuc" && typeof p.ad === "string") anahtar += "." + String(p.sonuc);
  }
  const metin = t(anahtar);
  return metin === anahtar ? t("onl.sy.kayitGenel") : applyParams(metin, degerler);
}

// ---------------------------------------------------------------- ana ekran haberi

/** Bu oturumda "Kapat"la gizlenen haberler (sunucu haberleri Divan açılınca siler; o zamana dek yeniden çıkmasın). */
const KAPATILAN_HABER = new Set<string>();
const haberAnahtari = (h: { bolge: string; koltuk: string; ay: number; tur: string }) => `${h.bolge}:${h.koltuk}:${h.ay}:${h.tur}`;

/**
 * Ana ekranda okunmamış makam haberleri: seçildin, makamın düştü (neden), iade. Her haberin kendi "Divan'a git" ve
 * "Kapat" eylemi var; Divan açılınca sunucu hepsini okunmuş sayar.
 */
export function SiyasetHaberBandi({ ham }: { ham: unknown }) {
  const { t, rtl } = useI18n();
  const router = useRouter();
  const online = useOnline();
  const [, setSurum] = useState(0);
  const haberler = siyasetHaberleri(ham).filter((h) => !KAPATILAN_HABER.has(haberAnahtari(h))).slice(-2);
  if (haberler.length === 0) return null;
  const yerAdi = (id: string) => {
    for (const b of online.dunya?.beylikler ?? []) { const y = b.yerlesimler.find((x) => x.id === id); if (y) return y.ad; }
    return id;
  };
  return <View style={{ gap: 8, marginTop: 12 }}>
    {haberler.map((h, i) => {
      const makam = makamAdi(t, h.koltuk, yerAdi);
      const metin = h.tur === "atandi" ? applyParams(t(h.gecici ? "onl.sy.haber.atandiGecici" : "onl.sy.haber.atandi"), [makam])
        : h.tur === "iade" ? applyParams(t("onl.sy.haber.iade"), [makam])
        : applyParams(t("onl.sy.haber.dustu"), [makam, t("onl.sy.neden." + (h.neden ?? "olum"))]);
      return <Bant key={haberAnahtari(h) + ":" + i} tur="bilgi" rtl={rtl} metin={metin}
        eylem={t("onl.sy.haber.git")} onEylem={() => router.push("/online/siyaset")}
        eylem2={t("onl.kapat")} onEylem2={() => { KAPATILAN_HABER.add(haberAnahtari(h)); setSurum((n) => n + 1); }} />;
    })}
  </View>;
}
