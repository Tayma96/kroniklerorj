// Kanca partisi 2 ekran parçaları: dükkânda emanet (konsinye), komisyon, hileli tartı, ozan övgüsü ve gün sonu ekleri;
// kronik kalemi, koru, hazine defteri, husumet listesi, ortak dert eşik dökümü, kervan yük/aşınma ve görev katkısı.
// Bütün sayılar sunucudan gelir (gizli sayı yok); istemci yalnız gösterir ve niyeti istekNo ile yollar.
import { useEffect, useMemo, useState } from "react";
import { View, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useI18n, applyParams, yuzdeL } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { useOnline } from "./durum";
import { AltinDugme, Cerceve, CizgiDugme, Madalyon, belir, giris, hiza, yon, ONL } from "./ui";
import { BosKart, Rozet } from "./yasam-ui";
import { Sayac, Secenekler } from "./toplum-ui";
import { kaliteAdi, malAdi } from "./ekonomi-ui";
import { benKalite } from "./ekonomi-veri";
import { AdetSecici, FiyatAdimlayici, Not, Satir, Sonuc, useTekIstek } from "./tezgah-ui";
import { bantHesapla, bantIci, rafMali, tezgahHataMetni, type GunSonu, type Kademe, type RafKomutu, type TezgahGorunumu, type TezgahIstemci } from "./tezgah-veri";
import { kalemMetni } from "./kanca-ui";
import { ekHataAnahtari, type EkHata } from "./ek-istemci";
import { ayTarihi, isaretli, ozetYaz } from "./metin";
import { hakGorunur, useK4Istemci, KRONIK_KALEM_VARSAYILAN, KORU_VARSAYILAN } from "./k4-veri";
import type { HazineDefteri, HusumetSatiri, KoruGorunumu, ToplulukDert } from "./toplum-veri";
import type { KervanAsinma, KervanOnizleme } from "./kervan-veri";
import type { GorevKatkisi, HizmetKalitesi } from "./hizmet-veri";
import type { Olay } from "./protokol";

type Ceviri = (k: string) => string;
const ak = (t: Ceviri, n: number) => applyParams(t("onl.is.akce"), [n]);

/** Kalem (kanca) adı: beceri ağacındaki düğüm adı; sofra girdisi ve bilinmeyenler kendi metniyle. */
export function kancaAdi(t: Ceviri, kanca: string): string {
  if (kanca.startsWith("esya:tokluk:")) return applyParams(t("onl.k4.kalem.tokluk"), [malAdi(t, kanca.slice(12))]);
  const m = kalemMetni(t, kanca);
  return m.seviye ? `${m.ad} · ${m.seviye}` : m.ad;
}

function Baslikli({ icon, baslik, alt, rtl, children, aktif = false }: { icon: string; baslik: string; alt?: string; rtl: boolean; children?: React.ReactNode; aktif?: boolean }) {
  return <Animated.View entering={giris(20)}>
    <Cerceve aktif={aktif} ic={{ padding: 12, gap: 9 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <Madalyon icon={icon} size={38} aktif={aktif} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{baslik}</Text>
          {alt ? <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{alt}</Text> : null}
        </View>
      </View>
      {children}
    </Cerceve>
  </Animated.View>;
}

// ---------------------------------------------------------------- dükkân: emanet, komisyon, tartı, övgü

interface Secim { mal: string; kademe: Kademe; adet: number }
/** Heybedeki rafa konabilir mallar kademe kademe (adlı eşyalar emanete konmaz). */
function emanetSecenekleri(env: Record<string, number | undefined>, kalite: ReturnType<typeof benKalite>): Secim[] {
  const l: Secim[] = [];
  for (const [mal, n] of Object.entries(env)) {
    if (!n || n <= 0 || !rafMali(mal)) continue;
    const partiler = (kalite?.[mal] ?? []);
    const izli = partiler.reduce((a, p) => a + p.adet, 0);
    const kd = new Map<number, number>();
    for (const p of partiler) if (!p.esya) kd.set(p.kademe, (kd.get(p.kademe) ?? 0) + p.adet);
    const sade = Math.max(0, n - izli) + (kd.get(0) ?? 0);
    kd.delete(0);
    if (sade > 0) l.push({ mal, kademe: 0, adet: sade });
    for (const [q, a] of kd) if (a > 0) l.push({ mal, kademe: q as Kademe, adet: a });
  }
  return l.slice(0, 24);
}

/** Dükkân kanca partisi 2 paneli (raf ızgarasının altında). `yonetici`: sahip ya da vekil; `musteri`: dışarıdan bakan. */
export function DukkanKancaPaneli({ g, ist, musteri, yonetici, onYenile, rtl, t }: {
  g: TezgahGorunumu; ist: TezgahIstemci; musteri: boolean; yonetici: boolean; onYenile: () => Promise<void> | void; rtl: boolean; t: Ceviri;
}) {
  const o = useOnline();
  const { lang } = useI18n();
  const yaz = useTekIstek();
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [secim, setSecim] = useState<string | null>(null);
  const [adet, setAdet] = useState(1);
  const [fiyat, setFiyat] = useState(1);
  const [oran, setOran] = useState(g.komisyon?.oran ?? 10);
  const [tartiOnay, setTartiOnay] = useState(false);
  useEffect(() => { setOran(g.komisyon?.oran ?? 10); }, [g.komisyon?.oran]);
  const ben = o.yerlesim?.ben;
  const secenekler = useMemo(() => emanetSecenekleri(ben?.envanter ?? {}, benKalite(ben)), [ben]);
  const sec = secenekler.find((x) => `${x.mal}:${x.kademe}` === secim) ?? null;
  const bant = sec ? bantHesapla(sec.mal, sec.kademe) : null;
  useEffect(() => { if (bant) setFiyat(bantIci(bant.adil, bant.bant)); setAdet(1); }, [secim]); // eslint-disable-line react-hooks/exhaustive-deps

  if (g.tur !== "dukkan") return null;
  const k = g.komisyon;
  const benimSatir = k?.benimSatir ?? null;
  const emanetAcik = musteri && !!k?.acik;
  const ovgu = musteri ? g.namYayma : undefined;
  const tarti = yonetici ? g.tarti : undefined;
  const komYonet = yonetici && !!(k?.hak || k?.acik);
  const emanetKapali = musteri && !!k?.hak && !k.acik && benimSatir === null;
  const emanetSatirlari = g.raf.filter((x) => x.konsinye);
  const tavanAsar = !!bant && k?.fiyatTavani === "npcTavan" && fiyat > bant.npcTavan;
  if (!emanetAcik && !emanetKapali && !ovgu && !tarti && !komYonet && !(musteri && benimSatir !== null)) return null;

  const gonder = async (imza: string, govde: RafKomutu, basari: (v: Record<string, unknown>) => string) => {
    setHata(null); setBilgi(null);
    const r = await yaz.calistir(imza, (istekNo) => ist.raf(g.isletme, { ...govde, istekNo }));
    if (!r) return;
    if (r.ok) { hap("success"); setBilgi(basari(r.deger as Record<string, unknown>)); setTartiOnay(false); await onYenile(); }
    else { hap("error"); setHata(tezgahHataMetni(t, r)); }
  };

  return <View style={{ gap: 10 }}>
    {ovgu ? <Baslikli icon="lyre" baslik={t("onl.k4.ovgu.baslik")} alt={applyParams(t("onl.k4.ovgu.alt"), [ovgu.d, ovgu.takat])} rtl={rtl} aktif={!g.ovgu && ovgu.kalan > 0}>
      {ovgu.kalemler.map((x) => <Satir key={x.kanca} etiket={kancaAdi(t, x.kanca)} deger={isaretli(x.d)} renk={C.sage} rtl={rtl} />)}
      <Not metin={g.ovgu ? applyParams(t("onl.k4.ovgu.dolu"), [g.ovgu.ad]) : ovgu.kalan > 0 ? applyParams(t("onl.k4.ovgu.kalan"), [ovgu.kalan]) : t("onl.k4.ovgu.bitti")} rtl={rtl} icon="hourglass" />
      <AltinDugme etiket={t("onl.k4.ovgu.dugme")} icon="lyre" rtl={rtl} bekliyor={yaz.bekliyor} kapali={!!g.ovgu || ovgu.kalan <= 0}
        erisim={applyParams(t("onl.k4.ovgu.erisim"), [ovgu.takat])}
        onPress={() => { void gonder("namYay", { islem: "namYay" }, (v) => applyParams(t("onl.k4.ovgu.tamam"), [((v.ovgu as { deger?: number } | undefined)?.deger) ?? ovgu.d])); }} />
    </Baslikli> : null}

    {musteri && benimSatir !== null ? <Baslikli icon="scroll" baslik={t("onl.k4.ks.benimBaslik")} alt={t("onl.k4.ks.benimAlt")} rtl={rtl}>
      <CizgiDugme etiket={t("onl.k4.ks.geri")} icon="scroll-open" rtl={rtl} kucuk kapali={yaz.bekliyor}
        onPress={() => { void gonder("konsinyeGeri", { islem: "konsinyeGeri", satir: benimSatir }, (v) => { const x = v.geri as { mal?: string; adet?: number } | undefined; return x?.mal ? applyParams(t("onl.k4.ks.geriTamam"), [x.adet ?? 0, malAdi(t, x.mal)]) : t("onl.k4.ks.geriKisa"); }); }} />
    </Baslikli> : emanetAcik && k ? <Baslikli icon="scroll" baslik={t("onl.k4.ks.baslik")} alt={applyParams(t("onl.k4.ks.alt"), [k.oran])} rtl={rtl}>
      {secenekler.length ? <>
        <Secenekler secenekler={secenekler.map((x) => `${x.mal}:${x.kademe}`)} secili={secim} onSec={(s) => setSecim(s)}
          etiket={(s) => { const x = secenekler.find((y) => `${y.mal}:${y.kademe}` === s)!; return `${malAdi(t, x.mal)} · ${kaliteAdi(t, x.kademe)} (${x.adet})`; }} ikon={() => "scroll"} />
        {sec && bant ? <>
          <AdetSecici etiket={t("onl.k4.ks.adet")} deger={adet} cok={Math.max(1, Math.min(sec.adet, g.rafSiniri.adet))} onDegis={setAdet} rtl={rtl} t={t} />
          <FiyatAdimlayici deger={fiyat} bant={bant.bant} adil={bant.adil} npcTavan={bant.npcTavan} onDegis={setFiyat} rtl={rtl} t={t} />
          <Not metin={applyParams(t("onl.k4.ks.hesap"), [k.oran])} rtl={rtl} icon="coins" />
          {k.fiyatTavani === "npcTavan" ? <Not metin={applyParams(t("onl.k4.ks.tavan"), [bant.npcTavan])} rtl={rtl} renk={tavanAsar ? C.ember : C.parchmentMuted} icon="scales" /> : null}
        </> : null}
        <AltinDugme etiket={t("onl.k4.ks.koy")} icon="scroll" rtl={rtl} bekliyor={yaz.bekliyor} kapali={!sec || !bant || tavanAsar}
          onPress={() => { if (sec) void gonder(`konsinye:${secim}:${adet}:${fiyat}`, { islem: "konsinye", mal: sec.mal, kalite: sec.kademe, adet, fiyat }, () => applyParams(t("onl.k4.ks.koyTamam"), [adet, malAdi(t, sec.mal)])); }} />
      </> : <BosKart icon="backpack" metin={t("onl.k4.ks.heybeBos")} rtl={rtl} />}
      <Not metin={t("onl.k4.ks.kural")} rtl={rtl} />
      {k.satissizAy ? <Not metin={applyParams(t("onl.k4.ks.satissiz"), [k.satissizAy])} rtl={rtl} icon="hourglass" /> : null}
    </Baslikli> : emanetKapali ? <Baslikli icon="scroll" baslik={t("onl.k4.ks.baslik")} alt={t("onl.k4.ks.kapaliMusteri")} rtl={rtl} /> : null}

    {komYonet && k ? <Baslikli icon="coins" baslik={t("onl.k4.kom.baslik")} alt={applyParams(t(k.satirEnCok ? "onl.k4.kom.altSinir" : "onl.k4.kom.alt"), [k.satir, k.satirEnCok ?? 0])} rtl={rtl} aktif={k.acik}>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: k.acik, disabled: yaz.bekliyor }} accessibilityLabel={t("onl.k4.kom.anahtar")} disabled={yaz.bekliyor}
        onPress={() => { hap("selection"); void gonder(`komisyonAcik:${!k.acik}`, { islem: "komisyon", acik: !k.acik }, () => t(k.acik ? "onl.k4.kom.kapandi" : "onl.k4.kom.acildi")); }}
        style={({ pressed }) => ({ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 10, opacity: pressed ? 0.75 : 1 })}>
        <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{t(k.acik ? "onl.k4.kom.acikDurum" : "onl.k4.kom.kapaliDurum")}</Text>
        <View style={{ width: 46, height: 26, borderRadius: 13, padding: 3, borderWidth: 1, borderColor: k.acik ? C.sage : C.parchmentMuted, backgroundColor: k.acik ? "rgba(122,154,92,0.35)" : "rgba(0,0,0,0.3)", alignItems: k.acik === !rtl ? "flex-end" : "flex-start" }}>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: k.acik ? C.sage : C.parchmentMuted }} />
        </View>
      </Pressable>
      <Sayac etiket={t("onl.k4.kom.oran")} deger={oran} en={0} cok={k.enCok} onDegis={setOran} birim="%" />
      <CizgiDugme etiket={t("onl.k4.kom.kaydet")} icon="medal" rtl={rtl} kucuk kapali={yaz.bekliyor || oran === k.oran}
        onPress={() => { void gonder(`komisyon:${oran}`, { islem: "komisyon", oran }, () => applyParams(t("onl.k4.kom.tamam"), [oran])); }} />
      <Not metin={t("onl.k4.kom.not")} rtl={rtl} />
      {emanetSatirlari.map((x) => <View key={x.satir} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: "rgba(201,162,78,0.14)" }}>
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>
          {applyParams(t("onl.k4.kom.satir"), [x.konsinye!.ad, x.adet, malAdi(t, x.mal), kaliteAdi(t, x.kalite), x.fiyat])}
        </Text>
        <CizgiDugme etiket={t("onl.k4.kom.iade")} icon="scroll-open" rtl={rtl} kucuk kapali={yaz.bekliyor}
          onPress={() => { void gonder(`konsinyeIade:${x.satir}`, { islem: "konsinyeIade", satir: x.satir }, (v) => { const i = v.iade as { emanetci?: string; yer?: string } | undefined; return applyParams(t(i?.yer === "bekliyor" ? "onl.k4.kom.iadeBekliyor" : "onl.k4.kom.iadeTamam"), [i?.emanetci ?? x.konsinye!.ad]); }); }} />
      </View>)}
      {k.satissizAy ? <Not metin={applyParams(t("onl.k4.ks.satissiz"), [k.satissizAy])} rtl={rtl} icon="hourglass" /> : null}
    </Baslikli> : null}

    {tarti ? <Baslikli icon="scales" baslik={t("onl.k4.tarti.baslik")} alt={t(tarti.acik ? "onl.k4.tarti.acik" : "onl.k4.tarti.kapali")} rtl={rtl} aktif={tarti.acik}>
      <View accessible style={{ gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: "rgba(200,64,64,0.5)", backgroundColor: "rgba(60,16,12,0.45)" }}>
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.tarti.kazanc"), [tarti.yuzde, tarti.adetEnCok], lang)}</Text>
        {typeof tarti.yakalanma.uygulanan === "number" ? <Text style={{ fontFamily: F.display, fontSize: 14.5, lineHeight: 20, color: C.ember, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.tarti.uygulanan"), [tarti.yakalanma.uygulanan])}</Text> : null}
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.emberSoft, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.tarti.risk"), [tarti.yakalanma.taban, tarti.yakalanma.denetciyle])}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.emberSoft, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.tarti.bedel"), [tarti.leke.sure, tarti.leke.itibar, tarti.leke.nam])}</Text>
      </View>
      {g.leke ? <Not metin={applyParams(t("onl.k4.tarti.lekeli"), [ayTarihi(t, g.leke.bitis)])} rtl={rtl} renk={C.ember} icon="hourglass" /> : null}
      {tarti.acik
        ? <CizgiDugme etiket={t("onl.k4.tarti.kapat")} icon="shield" rtl={rtl} kucuk kapali={yaz.bekliyor}
          onPress={() => { void gonder("tarti:0", { islem: "tarti", hile: false }, () => t("onl.k4.tarti.kapatildi")); }} />
        : tartiOnay ? <Animated.View entering={belir()} style={{ gap: 8 }}>
          <Not metin={t("onl.k4.tarti.sor")} rtl={rtl} renk={C.emberSoft} />
          <View style={{ flexDirection: yon(rtl), gap: 8 }}>
            <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.k4.tarti.vazgec")} rtl={rtl} kucuk onPress={() => setTartiOnay(false)} /></View>
            <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.k4.tarti.kur")} icon="scales" rtl={rtl} kucuk kapali={yaz.bekliyor || !tarti.hak || !!g.leke}
              onPress={() => { void gonder("tarti:1", { islem: "tarti", hile: true }, () => t("onl.k4.tarti.kuruldu")); }} /></View>
          </View>
        </Animated.View>
        : <CizgiDugme etiket={t("onl.k4.tarti.ac")} icon="scales" rtl={rtl} kucuk kapali={yaz.bekliyor || !tarti.hak || !!g.leke} onPress={() => { hap("selection"); setTartiOnay(true); }} />}
    </Baslikli> : null}
    <Sonuc hata={hata} bilgi={bilgi} rtl={rtl} />
  </View>;
}

/** Gün sonu ekleri (yalnız yetkiliye): emanet satışları, hileli tartı sonucu ve bakım indirimi. */
export function GunSonuEkleri({ gs, t, rtl }: { gs: GunSonu | null | undefined; t: Ceviri; rtl: boolean }) {
  const { lang } = useI18n();
  if (!gs || (!gs.konsinye?.length && !gs.konsinyeIade?.length && !gs.hileliTarti && !gs.bakimIndirimi)) return null;
  const h = gs.hileliTarti;
  return <Cerceve ic={{ padding: 12, gap: 6 }}>
    {gs.konsinye?.map((x, i) => <Satir key={x.ad + i} etiket={applyParams(t("onl.k4.gs.emanet"), [x.ad, ak(t, x.pay)])} deger={applyParams(t("onl.k4.gs.komisyon"), [x.komisyon])} renk={C.sage} rtl={rtl} />)}
    {gs.konsinyeIade?.map((x, i) => <Not key={"i" + i} metin={applyParams(t("onl.k4.gs.iade"), [x.adet, malAdi(t, x.mal), x.ad])} rtl={rtl} icon="scroll-open" />)}
    {h ? <Not metin={h.yakalandi ? applyParams(t("onl.k4.gs.yakalandi"), [ayTarihi(t, h.lekeBitis ?? 0), h.nam ?? 0]) : applyParams(t("onl.k4.gs.tarti"), [h.kazanc, h.yakalanmaYuzde])}
      rtl={rtl} renk={h.yakalandi ? C.ember : C.parchmentDim} icon="scales" /> : null}
    {gs.bakimIndirimi ? <Satir etiket={t("onl.k4.gs.bakim")} deger={"−" + yuzdeL(gs.bakimIndirimi, lang)} renk={C.sage} rtl={rtl} /> : null}
  </Cerceve>;
}

/** Çarşı kartındaki leke ve övgü rozetleri. */
export function LekeOvguRozetleri({ leke, ovgu, t }: { leke?: { bitis: number } | null; ovgu?: { ad: string } | null; t: Ceviri }) {
  if (!leke && !ovgu) return null;
  return <>
    {leke ? <Rozet icon="scales" metin={applyParams(t("onl.k4.leke.rozet"), [ayTarihi(t, leke.bitis)])} renk={C.ember} dolu /> : null}
    {ovgu ? <Rozet icon="lyre" metin={applyParams(t("onl.k4.ovgu.rozet"), [ovgu.ad])} renk={C.sage} /> : null}
  </>;
}

// ---------------------------------------------------------------- kronik kalemi (ozan)

/** Ozanın kalemi: son 12 ayın herkese açık olaylarından en çok üçünü yılda kroniğe yazar (1 takat). Yalnız hakkı olana. */
export function KronikKalemPaneli({ onYazildi }: { onYazildi: () => void }) {
  const { t, rtl, lang } = useI18n();
  const o = useOnline();
  const ist = useK4Istemci();
  const [bekleyen, setBekleyen] = useState<number | null>(null);
  const [yazilan, setYazilan] = useState<Set<number>>(new Set());
  const [kalan, setKalan] = useState<number | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const y = o.yerlesim;
  const sahte = o.oturum?.tur === "gelistirici";
  const hak = !!y && (sahte || hakGorunur(y.ben, "hak:kasabaKronigi"));
  // Olay defteri bu ekranda yüklenmemiş olabilir: hakkı olana bir kez istenir.
  useEffect(() => { if (hak && !o.defter.length) void o.olaylarYukle(); }, [hak]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!y || !hak) return null;
  const kural = KRONIK_KALEM_VARSAYILAN;
  const ay = y.saat.oyunAyi;
  const adaylar = o.defter.filter((x: Olay) => x.gorunurluk === "herkes" && x.ay <= ay && ay - x.ay <= kural.geriAy).slice(0, 8);
  const yazAc = async (x: Olay) => {
    setBekleyen(x.sira); setHata(null); setBilgi(null);
    const r = await ist.kronikYaz(x.sira);
    setBekleyen(null);
    if (r.ok) {
      hap("success");
      setYazilan((s) => new Set(s).add(x.sira)); setKalan(r.deger.kalem.kalan);
      const n = r.deger.kalem.nam;
      setBilgi(n ? applyParams(t("onl.k4.kk.tamamNam"), [r.deger.kalem.kalan, n.kisi, t("onl.nam." + n.nam)]) : applyParams(t("onl.k4.kk.tamam"), [r.deger.kalem.kalan]));
      onYazildi();
      if (!sahte) void o.yerlesimYukle(true);
    } else {
      hap("error");
      if (r.hata === "istek_tekrar") setYazilan((s) => new Set(s).add(x.sira));
      setHata(r.hata === "istek_tekrar" ? t("onl.k4.kk.zatenYazili") : r.hata === "aralik_dolu" ? t("onl.k4.kk.yilDolu") : r.hata === "hedef_uygun_degil" ? t("onl.k4.kk.eski") : t(ekHataAnahtari(r.hata as EkHata)));
    }
  };
  return <Baslikli icon="scroll-open" baslik={t("onl.k4.kk.baslik")} alt={applyParams(t("onl.k4.kk.alt"), [kural.yillik, kural.geriAy, kural.takat])} rtl={rtl}>
    {kalan !== null ? <Not metin={applyParams(t("onl.k4.kk.kalan"), [kalan])} rtl={rtl} icon="hourglass" /> : null}
    {adaylar.length ? adaylar.map((x) => {
      const metin = ozetYaz(x.ozet, t, lang);
      const yazili = yazilan.has(x.sira);
      const kapali = yazili || bekleyen !== null || kalan === 0;
      return <View key={x.sira} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderColor: "rgba(201,162,78,0.14)" }}>
        <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: yazili ? C.parchmentMuted : C.parchmentDim, textAlign: hiza(rtl) }}>{metin}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t(yazili ? "onl.k4.kk.yazili" : "onl.k4.kk.yaz")}. ${metin}`} accessibilityState={{ disabled: kapali, busy: bekleyen === x.sira }} disabled={kapali}
          onPress={() => { hap("tap"); void yazAc(x); }}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: yazili ? C.sage : ONL.frameHi, backgroundColor: pressed ? "rgba(201,162,78,0.24)" : "rgba(201,162,78,0.12)", opacity: kapali && !yazili ? 0.5 : 1 })}>
          <GameIcon name={yazili ? "check" : "scroll"} size={18} color={yazili ? C.sage : C.goldBright} />
        </Pressable>
      </View>;
    }) : <Not metin={t("onl.k4.kk.bos")} rtl={rtl} />}
    <Sonuc hata={hata} bilgi={bilgi} rtl={rtl} />
  </Baslikli>;
}

// ---------------------------------------------------------------- topluluk: koru, hazine defteri, ortak dert ekleri

/** Koru (oduncu): dikim herkesin "odun kes" azalan getirisini sıfırlar; kasaba başına altı ayda bir. */
export function KoruKarti({ koru, onBitti }: { koru?: KoruGorunumu; onBitti: () => void }) {
  const { t, rtl } = useI18n();
  const o = useOnline();
  const ist = useK4Istemci();
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const y = o.yerlesim;
  const sahte = o.oturum?.tur === "gelistirici";
  const hak = !!y && (sahte || hakGorunur(y.ben, "hak:koruDikimi"));
  if (!y || (!hak && !koru)) return null;
  const kural = koru?.kurallar ?? { aralikAy: KORU_VARSAYILAN.aralikAy, takat: KORU_VARSAYILAN.takat, odun: KORU_VARSAYILAN.odun };
  const ay = y.saat.oyunAyi;
  const bekle = koru?.sonraki != null && koru.sonraki > ay;
  const odun = y.ben.envanter?.odun ?? 0;
  const dik = async () => {
    setBekliyor(true); setHata(null); setBilgi(null);
    const r = await ist.koruDik();
    setBekliyor(false);
    if (r.ok) {
      hap("success");
      const p = r.deger.koru.pay?.sertOdun;
      setBilgi(applyParams(t(p ? "onl.k4.koru.tamamPay" : "onl.k4.koru.tamam"), [r.deger.koru.yenilenen, p ?? 0]));
      onBitti();
      if (!sahte) void o.yerlesimYukle(true);
    } else { hap("error"); setHata(r.hata === "aralik_dolu" ? t("onl.k4.koru.erken") : r.hata === "mal_yok" ? applyParams(t("onl.k4.koru.odunYok"), [kural.odun]) : t(ekHataAnahtari(r.hata as EkHata))); }
  };
  return <Baslikli icon="leaf" baslik={t("onl.k4.koru.baslik")} alt={applyParams(t("onl.k4.koru.alt"), [kural.aralikAy])} rtl={rtl} aktif={hak && !bekle}>
    {koru?.sonDikim != null ? <Satir etiket={t("onl.k4.koru.son")} deger={ayTarihi(t, koru.sonDikim)} rtl={rtl} /> : null}
    {koru?.sonraki != null ? <Satir etiket={t("onl.k4.koru.sonraki")} deger={ayTarihi(t, koru.sonraki)} renk={bekle ? C.parchmentMuted : C.sage} rtl={rtl} /> : null}
    {hak ? <>
      <Not metin={applyParams(t("onl.k4.koru.bedel"), [kural.takat, kural.odun, odun])} rtl={rtl} icon="leaf" />
      <AltinDugme etiket={t("onl.k4.koru.dik")} icon="leaf" rtl={rtl} bekliyor={bekliyor} kapali={bekle || odun < kural.odun} onPress={() => { void dik(); }} />
    </> : <Not metin={t("onl.k4.koru.herkes")} rtl={rtl} />}
    <Sonuc hata={hata} bilgi={bilgi} rtl={rtl} />
  </Baslikli>;
}

/** Hazine defteri (kâtip/divan tutarken): son 12 ayın ay başı bakiyeleri ve farkı. */
export function HazineDefteriKarti({ d }: { d?: HazineDefteri }) {
  const { t, rtl } = useI18n();
  const [acik, setAcik] = useState(false);
  if (!d?.satirlar.length) return null;
  const satirlar = [...d.satirlar].sort((a, b) => b.ay - a.ay);
  const gorunen = acik ? satirlar : satirlar.slice(0, 4);
  return <Baslikli icon="book" baslik={t("onl.k4.hd.baslik")} alt={applyParams(t("onl.k4.hd.alt"), [satirlar[0]!.tutanAd])} rtl={rtl}>
    {gorunen.map((x) => <Satir key={x.ay} etiket={ayTarihi(t, x.ay)}
      deger={x.fark === null ? ak(t, x.bakiye) : `${ak(t, x.bakiye)} (${isaretli(x.fark)})`} renk={x.fark === null || x.fark === 0 ? C.parchment : x.fark > 0 ? C.sage : C.ember} rtl={rtl} />)}
    {satirlar.length > 4 ? <CizgiDugme etiket={t(acik ? "onl.k4.hd.az" : "onl.k4.hd.tum")} rtl={rtl} kucuk onPress={() => { hap("selection"); setAcik((v) => !v); }} /> : null}
    <Not metin={t("onl.k4.hd.not")} rtl={rtl} />
  </Baslikli>;
}

/** Ortak dert kartına ekler: hancı çağrısıyla gelen halk ve eşik dökümü (önderlik, buyruk, hazırlık penceresi). */
export function DertEkleri({ d, t, rtl }: { d: ToplulukDert; t: Ceviri; rtl: boolean }) {
  if (!d.halkCagri && !d.esikDokum?.kalemler.length) return null;
  return <View style={{ gap: 4 }}>
    {d.halkCagri ? <Not metin={applyParams(t("onl.k4.dert.halkCagri"), [d.halkCagri])} rtl={rtl} icon="family" /> : null}
    {d.esikDokum?.kalemler.length ? <>
      <Satir etiket={t("onl.k4.dert.esikHam")} deger={String(d.esikDokum.ham)} rtl={rtl} />
      {d.esikDokum.kalemler.map((x, i) => {
        const pencere = x.kanca.endsWith("hazirlikPenceresi");
        return <Satir key={x.kanca + i} etiket={`${t("onl.k4.esik." + x.kanca.replace(/^hak:/, ""))} · ${x.kisiAd}`}
          deger={pencere ? applyParams(t("onl.k4.dert.pencere"), [x.d]) : isaretli(x.d)} renk={C.sage} rtl={rtl} />;
      })}
      <Satir etiket={t("onl.k4.dert.esikSimdi")} deger={String(d.esik)} renk={C.goldBright} rtl={rtl} />
    </> : null}
  </View>;
}

/** POST /v1/ortak-dert yanıtından oyuncuya cümle: puan, hak eki, buyruk ve kıtlık bağışı. */
export function dertSonucMetni(t: Ceviri, v: Record<string, unknown>): string {
  const katki = v.katki as { puan?: number; dokum?: { kalemler?: { k: string; d: number; p?: Record<string, unknown> }[] } } | undefined;
  const parca: string[] = [applyParams(t("onl.k4.dert.puan"), [katki?.puan ?? 0])];
  for (const x of katki?.dokum?.kalemler ?? []) if (x.k === "ortakDert.puan.hak" && typeof x.p?.hak === "string") {
    const a = "onl.k4.hak." + x.p.hak; const s = t(a);
    parca.push(applyParams(t("onl.k4.dert.hakEk"), [s === a ? t("onl.k4.bilinmez") : s, x.d]));
  }
  const b = v.buyruk as { hak: string; esik: number } | undefined;
  if (b) parca.push(applyParams(t("onl.k4.dert.buyruk"), [t("onl.k4.esik." + b.hak), Math.abs(b.esik)]));
  const bg = v.bagis as { arz: number } | undefined;
  if (bg) parca.push(applyParams(t("onl.k4.dert.bagis"), [bg.arz]));
  if (v.basardi) parca.push(t("onl.k4.dert.basardi"));
  return parca.join(" ");
}

// ---------------------------------------------------------------- gelen: husumet listesi (ihtiyar heyeti)

export function HusumetListesiKarti({ l, onKisi }: { l?: HusumetSatiri[]; onKisi: (id: string) => void }) {
  const { t, rtl } = useI18n();
  if (!l) return null;
  return <Baslikli icon="crossed-swords" baslik={t("onl.k4.hl.baslik")} alt={t("onl.k4.hl.alt")} rtl={rtl}>
    {l.length ? l.map((x, i) => <Pressable key={x.ilanEden.id + x.hedef.id + i} accessibilityRole="button"
      accessibilityLabel={applyParams(t("onl.k4.hl.satir"), [x.ilanEden.ad, x.hedef.ad])} onPress={() => { hap("tap"); onKisi(x.ilanEden.id); }}
      style={({ pressed }) => ({ minHeight: 44, gap: 2, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderColor: "rgba(201,162,78,0.14)", opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.hl.satir"), [x.ilanEden.ad, x.hedef.ad])}</Text>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, color: C.parchmentMuted, textAlign: hiza(rtl) }}>
        {[ayTarihi(t, x.ay), x.arabulucu ? applyParams(t("onl.k4.hl.arabulucu"), [x.arabulucu.ad]) : t("onl.k4.hl.arabulucuYok")].join(" · ")}
      </Text>
    </Pressable>) : <Not metin={t("onl.k4.hl.bos")} rtl={rtl} />}
  </Baslikli>;
}

// ---------------------------------------------------------------- kervan: yük dökümü, uzak anlaşma, aşınma

export function KervanEkleri({ v, t, rtl }: { v: KervanOnizleme; t: Ceviri; rtl: boolean }) {
  const y = v.yuk;
  const satirlar: string[] = [];
  if (y && typeof y.taban === "number") {
    const p = [applyParams(t("onl.k4.kv.taban"), [y.taban])];
    if (y.tasit && y.tasitKalite) p.push(applyParams(t("onl.k4.kv.tasitKalite"), [t("onl.mal." + y.tasit), y.tasitKalite]));
    if (y.kalite) p.push(applyParams(t("onl.k4.kv.kalite"), [y.kalite]));
    if (y.uzakEk) p.push(applyParams(t("onl.k4.kv.uzakEk"), [y.uzakEk]));
    satirlar.push(applyParams(t("onl.k4.kv.yuk"), [p.join(" + "), y.tavan]));
  }
  if (y?.tasit) satirlar.push(applyParams(t("onl.k4.kv.tasit"), [t("onl.mal." + y.tasit)]));
  if (v.cizme) satirlar.push(applyParams(t("onl.k4.kv.cizme"), [kaliteAdi(t, v.cizme.kalite), v.cizme.takat]));
  if (v.uzak?.baskaBeylik) satirlar.push(v.uzak.kotaEk > 0 ? applyParams(t("onl.k4.kv.uzakKota"), [v.uzak.kotaEk]) : t("onl.k4.kv.uzak"));
  if (!satirlar.length) return null;
  return <View style={{ gap: 4 }}>
    {satirlar.map((s, i) => <Not key={i} metin={s} rtl={rtl} renk={C.parchmentDim} icon={i === 0 ? "camel" : "boot"} />)}
    {y?.tasit || v.cizme ? <Not metin={t("onl.k4.kv.asinmaNot")} rtl={rtl} /> : null}
  </View>;
}

/** Aşınan araçlar cümlesi: "Koşum 3/12 · Kağnı 1/20 (yıprandı, biri tükendi)". */
export function asinmaMetni(t: Ceviri, l: (KervanAsinma | { mal: string; kullanim: number; omur: number; asindi: boolean; yipranmaz?: true } | null | undefined)[]): string {
  return l.filter((x): x is NonNullable<typeof x> => !!x).map((x) => x.yipranmaz
    ? applyParams(t("onl.k4.as.yipranmaz"), [malAdi(t, x.mal)])
    : applyParams(t(x.asindi ? "onl.k4.as.tukendi" : "onl.k4.as.satir"), [malAdi(t, x.mal), x.kullanim, x.omur])).join(" · ");
}

// ---------------------------------------------------------------- hizmet: kalite, etki, görev katkısı

/** Görev tesliminde göstergeye katkı: "Asayiş +3 (mızrak +1, kılıç +1, kalite +1; tavan 3)". */
export function gorevKatkiMetni(t: Ceviri, k: GorevKatkisi, gosterge: string | undefined): string {
  const parca: string[] = [];
  if (k.aracEk) parca.push(applyParams(t("onl.k4.gr.arac"), [k.aracEk]));
  if (k.ekAracEk) parca.push(applyParams(t("onl.k4.gr.ekArac"), [k.ekAracEk]));
  if (k.kaliteEk) parca.push(applyParams(t("onl.k4.gr.kalite"), [k.kaliteEk]));
  const ad = gosterge ? t("onl.topluluk.gosterge." + gosterge) : t("onl.k4.gr.gosterge");
  let s = applyParams(t("onl.k4.gr.katki"), [ad, k.gosterge]);
  if (parca.length) s += ` (${parca.join(", ")})`;
  if (k.tavan) s += " · " + applyParams(t("onl.k4.gr.tavan"), [k.tavan]);
  if (k.gencTalimi) s += " · " + t("onl.k4.gr.gencTalimi");
  return s;
}

/** Hizmet kalitesi rozeti ve kalemleri (açılır). */
export function HizmetKaliteSatiri({ k, t, rtl }: { k?: HizmetKalitesi; t: Ceviri; rtl: boolean }) {
  const [acik, setAcik] = useState(false);
  if (!k || (!k.yuzde && !k.kalemler.length)) return null;
  return <View style={{ gap: 4 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={applyParams(t("onl.k4.hz.kalite"), [k.yuzde, k.tavan])}
      onPress={() => { hap("selection"); setAcik((v) => !v); }} style={{ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
      <GameIcon name="star" size={14} color={C.goldBright} />
      <Text style={{ flex: 1, fontFamily: F.display, fontSize: 13, color: C.goldBright, textAlign: hiza(rtl) }}>{applyParams(t("onl.k4.hz.kalite"), [k.yuzde, k.tavan])}</Text>
      <GameIcon name={acik ? "scroll-open" : "scroll"} size={14} color={C.gold} />
    </Pressable>
    {acik ? <Animated.View entering={belir()} style={{ gap: 2 }}>
      {k.kalemler.map((x) => <Satir key={x.kanca} etiket={kancaAdi(t, x.kanca)} deger={isaretli(x.d)} renk={x.d >= 0 ? C.sage : C.ember} rtl={rtl} />)}
    </Animated.View> : null}
  </View>;
}

/** Stok/ilan satırındaki gerçek etki: "can +18 (taban 10)", "alet onarımı 2", "post 2 → deri 2". */
export function etkiMetni(t: Ceviri, etki: { tur: string; alan: string; deger?: number; taban?: number; girdi?: string; girdiAdet?: number }[] | undefined): string {
  return (etki ?? []).map((e) => {
    if (e.tur === "hal") return e.taban !== undefined && e.taban !== e.deger
      ? applyParams(t("onl.k4.hz.halTaban"), [t("onl.k4.hz.alan." + e.alan), e.deger ?? 0, e.taban])
      : applyParams(t("onl.k4.hz.hal"), [t("onl.k4.hz.alan." + e.alan), e.deger ?? 0]);
    if (e.tur === "onarim") return applyParams(t("onl.k4.hz.onarim"), [t("onl.k4.hz.aile." + e.alan), e.deger ?? 0]);
    if (e.tur === "isleme" && e.girdi) return applyParams(t("onl.k4.hz.isleme"), [e.girdiAdet ?? 0, malAdi(t, e.girdi), e.deger ?? 0, malAdi(t, e.alan)]);
    return "";
  }).filter(Boolean).join(" · ");
}
