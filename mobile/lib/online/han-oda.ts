// Hanın bir odası (salon ya da özel masa): bağlantı, ses, kişi, armağan, ikram, butonlu eylem, şikâyet ve hancı işleri.
// İki ekran (app/online/han.tsx, app/online/han/[masa].tsx) aynı kancayı kullanır; görünen parçalar han-panel.tsx ve
// han-sohbet.tsx'tedir. Yetki, sıra ve sonuç sunucudadır; burada yalnız niyet gönderilir.
import { useEffect, useMemo, useRef, useState } from "react";
import { applyParams, useI18n } from "../i18n";
import { hap } from "../haptics";
import { playCoin, playSneak } from "../sound";
import { useOnline } from "./durum";
import { istekNoUret } from "./depo";
import { hataAnahtari, istekTekrarMi } from "./hata";
import { hanMenusu, harfSayisi, tekSatir, useHanIstemci, ILETI_EN_UZUN, type HanEylemi, type HanOzeti, type MasaOlayi, type MenuSatiri, type Plaka, type SikayetNedeni } from "./han-veri";
import { useMasa } from "./han-soket";
import { hanHataAnahtari, type PlakaSesi } from "./han-ui";
import { isaretler } from "./han-yer-ui";
import type { ArmaganSekmesi, ArmaganSonucu } from "./han-armagan";
import { anonsToreni, useToren } from "./armagan-toreni";
import { susEkle } from "./sus-defteri";
import { oyuncuKimligiMi } from "./toplum-veri";
import { useToplum } from "./toplum-durum";
import { useSes } from "./ses";

export type SecimEylemi = Exclude<HanEylemi, "kabul">;
export type Panel = null | "eylem" | "armagan" | "rapor" | "kime" | "kisiler" | "daha" | "masa" | "cagir" | "pano" | "hanlar" | "oyunlar" | "sofra" | "otur" | "oyunSec";
/** Sunucu kurallarının görünür kopyası (yalnız formu kurmak için; doğrulama sunucuda). */
export const EYLEM_FORM: Record<SecimEylemi, { hedef: "zorunlu" | "secimli"; sart: boolean }> = {
  yemin: { hedef: "secimli", sart: true }, sozlesme: { hedef: "zorunlu", sart: true }, ittifak: { hedef: "zorunlu", sart: false },
  ihbar: { hedef: "zorunlu", sart: false }, meydanOku: { hedef: "zorunlu", sart: false },
};
/** Salonda son görülenler: özel masadan "salondan çağır" listesi buradan dolar (yalnız bellekte). */
let salondakiler: { han: number; kisiler: Plaka[] } = { han: 0, kisiler: [] };
export const salondaGorulenler = (han: number): Plaka[] => (salondakiler.han === han ? salondakiler.kisiler : []);

/** [PARAMETRE] Boşalan özel masa kuranını bu kadar bekler (sunucu KUR_SURE_MS). Kuran salona dönünce "Masan duruyor" görür. */
const MASAM_MS = 3 * 60_000;
let masam: { han: number; no: number; an: number } | null = null;
export const masamBekliyor = (han: number): number | null => (masam && masam.han === han && Date.now() - masam.an < MASAM_MS ? masam.no : null);
export const masamiBirak = () => { masam = null; };

export function useHanOda({ no, hanNo, salon, etkin = true, ozet }: { no: number; hanNo: number; salon: boolean; etkin?: boolean; ozet: HanOzeti | null }) {
  const { t, rtl, lang } = useI18n();
  const o = useOnline();
  const toplum = useToplum();
  const istemci = useHanIstemci(hanNo);
  const m = useMasa(o.profil && etkin ? no : undefined, hanNo);
  const d = m.durum;
  const [kisiHesap, setKisiHesap] = useState<string | null>(null);
  const [panel, setPanelD] = useState<Panel>(null);
  const [sekme, setSekme] = useState<ArmaganSekmesi>("ikram");
  const [hedef, setHedef] = useState<{ hesap: string; ad: string } | null>(null);
  const [eylemTur, setEylemTur] = useState<SecimEylemi>("yemin");
  const [bekliyor, setBekliyor] = useState(false);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [panelHata, setPanelHata] = useState<string | null>(null);
  const [raporBekliyor, setRaporBekliyor] = useState(false);
  const [ekMenu, setEkMenu] = useState<MenuSatiri[]>([]);
  const [kilitBekle, setKilitBekle] = useState(false);
  const [, setSaat] = useState(0);
  /** Salonda bakılan açık özel masa ve bu oturumda yer istediklerim. */
  const [sofraNo, setSofraNo] = useState(0);
  const [istenen, setIstenen] = useState<ReadonlySet<number>>(new Set());
  const oturKoltuk = useRef<number | undefined>(undefined);
  const istekNo = useRef(istekNoUret()), ziyafetNo = useRef(istekNoUret()), masaNo = useRef(istekNoUret());
  const panelRef = useRef<Panel>(null), panelNo = useRef(0), kilit = useRef(false);
  const kabulNo = useRef(new Map<number, string>()), kabulKilit = useRef(new Set<number>());

  const setPanel = (p: Panel) => { panelRef.current = p; setPanelD(p); };
  // Bilgi satırı kendiliğinden çekilir.
  useEffect(() => { if (!bilgi) return; const z = setTimeout(() => setBilgi(null), 5000); return () => clearTimeout(z); }, [bilgi]);
  // Hata şeridi de okununca çekilir (panel açıkken durur).
  const hataVar = !!d.hata && d.bag === "acik" && !panel;
  useEffect(() => { if (!hataVar) return; const z = setTimeout(m.hataTemizle, 7000); return () => clearTimeout(z); }, [hataVar, d.hata]); // eslint-disable-line react-hooks/exhaustive-deps
  // Hancı kilidi: ayar değişince, hata ya da kopmada, en geç 5 sn sonra düğme yeniden açılır.
  const kilitDurumu = `${d.masa?.ayar.kilitli ? 1 : 0}${d.masa?.ayar.hk ? 1 : 0}`;
  useEffect(() => { setKilitBekle(false); }, [kilitDurumu, d.hata, d.bag]);
  useEffect(() => { if (!kilitBekle) return; const z = setTimeout(() => setKilitBekle(false), 5000); return () => clearTimeout(z); }, [kilitBekle]);
  // Şikâyet: panel, sunucunun "rapor" yanıtı ya da hatası gelene dek açık kalır.
  const ilkRapor = useRef(d.raporlandi);
  useEffect(() => {
    if (d.raporlandi <= ilkRapor.current) { ilkRapor.current = d.raporlandi; return; }
    ilkRapor.current = d.raporlandi;
    setRaporBekliyor(false);
    if (panelRef.current === "rapor") setPanel(null);
    setBilgi(t("onl.han.raporAlindi"));
  }, [d.raporlandi, t]);
  useEffect(() => { if (raporBekliyor && (d.hata || d.bag !== "acik")) setRaporBekliyor(false); }, [raporBekliyor, d.hata, d.bag]);
  // Susturma bitince ekran kendiliğinden açılır.
  const susturmaBitis = d.susturma?.bitis ?? null;
  useEffect(() => {
    const ms = susturmaBitis ? susturmaBitis - Date.now() : 0;
    if (ms <= 0) return;
    const z = setTimeout(() => setSaat((x) => x + 1), Math.min(ms + 50, 2_000_000_000));
    return () => clearTimeout(z);
  }, [susturmaBitis]);

  const masa = d.masa, ben = d.ben?.hesap ?? null;
  const oturanlar = useMemo(() => masa?.koltuklar.filter((p): p is Plaka => !!p) ?? [], [masa]);
  const dinleyenler = useMemo(() => {
    const otur = new Set(oturanlar.map((p) => p.hesap)), l = [...(masa?.sira ?? []), ...d.kisiler];
    return l.filter((p, i) => !otur.has(p.hesap) && l.findIndex((q) => q.hesap === p.hesap) === i);
  }, [masa, oturanlar, d.kisiler]);
  const kisiler = useMemo(() => [...oturanlar, ...dinleyenler], [oturanlar, dinleyenler]);
  // Salon: herkes adıyla bilinir. Masada ayaktakiler yalnız sayıdır.
  const toplam = salon ? kisiler.length : oturanlar.length + (masa?.ayakta ?? 0);
  useEffect(() => { if (salon && kisiler.length) salondakiler = { han: hanNo, kisiler: kisiler.filter((p) => p.hesap !== ben) }; }, [salon, hanNo, kisiler, ben]);
  const plakaBul = (h: string) => kisiler.find((p) => p.hesap === h);
  const adlar = useRef(new Map<string, string>());
  for (const p of kisiler) adlar.current.set(p.hesap, p.ad);
  const adBul = (h: string) => (h === ben ? d.ben?.ad ?? t("onl.han.sen") : adlar.current.get(h) ?? t("onl.han.birMisafir"));
  const oturuyor = !!ben && oturanlar.some((p) => p.hesap === ben);
  const siradaYer = masa && ben ? masa.sira.findIndex((p) => p.hesap === ben) : -1;
  const hanciBen = !!d.ben?.hanci, basBen = !!ben && masa?.masaBasi === ben;
  /** Çıkarma ve ses kesme: masada masa başı ya da hancı; salonda yalnız hancı. */
  const yonetir = hanciBen || (!salon && basBen);
  const bosVar = !!masa?.koltuklar.some((p) => p === null);
  const susturuldu = !!d.susturma && (d.susturma.bitis === null || d.susturma.bitis > Date.now());
  const acik = d.bag === "acik" && !!masa;
  const ses = useSes({ no, istemci, ses: d.ses, ben, oturuyor, bagli: acik, sessiz: d.sessiz, gonder: m.gonderHam });
  const sesi = (h: string): PlakaSesi | undefined => (ses.kesik(h) ? "kesik" : ses.konusuyor(h) ? "konusuyor" : ses.mikAcik(h) ? "acik" : undefined);
  const isaretBul = (p: Plaka) => isaretler(p, { bas: masa?.masaBasi ?? null, sessiz: d.sessiz, sesi, soz: ses.sozIstedi });
  const benKesik = !!ben && ses.kesik(ben), sozIstedim = !!ben && ses.sozIstedi(ben);
  const hata = (kod: Parameters<typeof hanHataAnahtari>[0]) => t(hanHataAnahtari(kod));

  // Bölüşülen özel masada ilk oturuşta pay ödenir: tutarı düğmede görüp onaylamadan ne oturulur ne akçe çıkar.
  const ozel = masa?.ozel, sahibim = !!ozel && ozel.sahip === ben;
  const borc = ozel && ben && !sahibim && !oturuyor && !ozel.odeyen.includes(ben) ? ozel.pay : 0;
  const otur = (koltuk?: number, onay?: number): boolean => {
    if (borc > 0 && (onay ?? 0) < borc) { oturKoltuk.current = koltuk; panelAc("otur"); return false; }
    return m.otur(koltuk, borc > 0 ? borc : undefined);
  };
  /** "Otur · payın N akçe" düğmesi. */
  const payOtur = () => { if (m.otur(oturKoltuk.current, borc || undefined)) { oturKoltuk.current = undefined; setPanel(null); } };
  const odedim = !!ben && !!ozel?.odeyen.includes(ben), odemeBekler = useRef(false);
  useEffect(() => {
    if (borc > 0) odemeBekler.current = true;
    else if (odedim && odemeBekler.current) { odemeBekler.current = false; playCoin(); void o.yerlesimYukle(true); }
  }, [borc, odedim]); // eslint-disable-line react-hooks/exhaustive-deps
  // Kuranın masası: salona dönerse kısa süre yerinde bulur.
  useEffect(() => { if (!salon && sahibim) masam = { han: hanNo, no, an: Date.now() }; }, [salon, sahibim, masa, hanNo, no]);
  const masamRef = useRef(false); masamRef.current = !salon && sahibim;
  useEffect(() => () => { if (masamRef.current && masam) masam.an = Date.now(); }, []);
  // Perde çekilip açılınca kumaş hışırtısı ve masadakilere kısa bilgi.
  const gizli = !!ozel?.gizli, gizliEski = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ozel) { gizliEski.current = null; return; }
    if (gizliEski.current !== null && gizliEski.current !== gizli) { playSneak(); setBilgi(t(gizli ? "onl.sl.perdeCekildi" : "onl.sl.perdeAcildi")); }
    gizliEski.current = gizli;
  }, [!!ozel, gizli]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mikrofon düğmesi oturmayanı önce oturtur, sonra mikrofonunu açar.
  const mikIstegi = useRef(false);
  const mikDegistir = ses.mikDegistir;
  useEffect(() => { if (oturuyor && mikIstegi.current && ses.gorunur) { mikIstegi.current = false; mikDegistir(); } }, [oturuyor, ses.gorunur]); // eslint-disable-line react-hooks/exhaustive-deps
  const mikrofon = () => {
    if (oturuyor) { mikIstegi.current = false; if (ses.gorunur) ses.mikDegistir(); else if (ses.neden) setBilgi(t(ses.neden)); return; }
    if (siradaYer >= 0) { mikIstegi.current = false; m.kalk(); return; }
    mikIstegi.current = true;
    if (otur() && !bosVar) setBilgi(t("onl.sl.yerDolu"));
  };
  useEffect(() => { if (ses.mik) setBilgi(t("onl.sl.mikOldu")); }, [ses.mik]); // eslint-disable-line react-hooks/exhaustive-deps

  const kisi = kisiHesap ? plakaBul(kisiHesap) ?? null : null;
  useEffect(() => { if (kisiHesap && masa && !kisi) { setKisiHesap(null); setBilgi(t("onl.han.kisiAyrildi")); } }, [kisiHesap, kisi, masa, t]);
  const kartAc = (h: string) => {
    setPanel(null); setKisiHesap(h);
    const id = plakaBul(h)?.kisi;
    if (h !== ben && id && oyuncuKimligiMi(id)) void toplum.oyuncuYukle(id);
  };
  const kartKapat = () => setKisiHesap(null);

  // Debdebe armağanı bütün odada oynar; açık panel varsa kapanınca sırası gelir.
  const toren = useToren(!!panel || !!kisi);
  const denendi = useRef(false);
  useEffect(() => {
    const a = d.sonAnons, x = a ? anonsToreni(a, adBul, ben) : null;
    if (x) toren.oynat(x);
    if (a?.alan && a.sus) susEkle(a.alan.id, a.sus);
  }, [d.sonAnons?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!toren.dolu && denendi.current) { denendi.current = false; setPanel("armagan"); } }, [toren.dolu]);

  const panelAc = (p: Exclude<Panel, null>, h?: string) => {
    panelNo.current += 1;
    istekNo.current = istekNoUret();
    setHedef(h ? { hesap: h, ad: adBul(h) } : null);
    kartKapat(); setPanelHata(null); m.hataTemizle(); setPanel(p); setBilgi(null);
  };
  /** Alt düğmeden armağan/ikram: tek kişi varsa doğrudan ona, yoksa "kime?" */
  const armaganAc = (s: ArmaganSekmesi, h?: string) => {
    setSekme(s);
    const digerleri = kisiler.filter((p) => p.hesap !== ben);
    if (h) panelAc("armagan", h); else if (digerleri.length === 1 && s === "debdebe") panelAc("armagan", digerleri[0]!.hesap); else panelAc("kime");
  };
  const eylemAc = (tur: SecimEylemi, h?: string) => { setEylemTur(tur); panelAc("eylem", h); };
  const yaz = (metin: string): boolean => {
    const x = tekSatir(metin);
    return !!x && harfSayisi(x) <= ILETI_EN_UZUN && m.yaz(x);
  };

  /** Butonlu eylem. Sonuç geldiğinde panel yalnız hâlâ aynı açılıştaysa kapanır. */
  const eylemGonder = async (sart: string) => {
    if (kilit.current) return;
    kilit.current = true;
    const acilis = panelNo.current, ayni = () => panelNo.current === acilis && panelRef.current === "eylem";
    setBekliyor(true); setPanelHata(null);
    const s = await istemci.eylem({ masa: no, tur: eylemTur, istekNo: istekNo.current, ...(hedef ? { hedef: hedef.hesap } : {}), ...(EYLEM_FORM[eylemTur].sart && tekSatir(sart) ? { sart: tekSatir(sart) } : {}) });
    kilit.current = false; setBekliyor(false);
    if (s.ok || istekTekrarMi(s.hata)) {
      istekNo.current = istekNoUret();
      if (ayni()) setPanel(null);
      setBilgi(t(s.ok ? "onl.han.eylemYazildi" : "onl.h.istekTekrar"));
    } else if (ayni()) { hap("error"); setPanelHata(hata(s.hata)); }
    else m.hataGoster(s.hata, s.bitis);
  };
  /** Teklif kabulü: istek kimliği olay numarasına bağlı, çift dokunuş tek istek. */
  const kabulEt = async (x: MasaOlayi) => {
    if (kabulKilit.current.has(x.no)) return;
    kabulKilit.current.add(x.no);
    const n = kabulNo.current.get(x.no) ?? istekNoUret();
    kabulNo.current.set(x.no, n);
    const s = await istemci.eylem({ masa: no, tur: "kabul", olay: x.no, istekNo: n });
    kabulKilit.current.delete(x.no);
    if (s.ok || istekTekrarMi(s.hata)) setBilgi(t(s.ok ? "onl.han.eylemYazildi" : "onl.h.istekTekrar"));
    else m.hataGoster(s.hata, s.bitis);
  };
  const armaganSonucu = (s: ArmaganSonucu) => {
    if (panelNo.current === s.oturum && panelRef.current === "armagan") setPanel(null);
    if (s.kutlama) hap("success");
    const sahne = s.anons ? anonsToreni(s.anons, adBul, ben) : null;
    if (sahne) { toren.oynat(sahne); if (s.anons?.alan && s.anons.sus) susEkle(s.anons.alan.id, s.anons.sus); }
    else setBilgi(s.bilgi); // ikramın uçuşu sunucunun anonsuyla herkeste aynı anda oynar
    void o.yerlesimYukle(true);
  };
  const armaganDene = (urun: string, not: string) => {
    const p = hedef ? plakaBul(hedef.hesap) : undefined;
    if (!hedef) return;
    denendi.current = true; setPanel(null);
const y = o.yerlesim?.ben;
    toren.oynat({ anahtar: istekNoUret(), urun, alan: { ad: hedef.ad, ...(p?.kisi ? { id: p.kisi } : {}) }, veren: { ad: d.ben?.ad ?? t("onl.han.sen"), ben: true, ...(y ? { id: y.id, yas: y.yas, cinsiyet: y.cinsiyet } : {}) }, ...(not ? { not } : {}), dene: true });
  };
  const ziyafetVer = async () => {
    if (kilit.current) return;
    kilit.current = true; setBekliyor(true);
    const s = await istemci.ziyafet({ masa: no, istekNo: ziyafetNo.current });
    kilit.current = false; setBekliyor(false);
    if (s.ok) {
      hap("success"); setPanel(null);
      setBilgi(applyParams(t(s.deger.nam > 0 ? "onl.han.ziyafetVerildiNam" : "onl.han.ziyafetVerildi"), [s.deger.bedel, s.deger.para, s.deger.nam]));
      ziyafetNo.current = istekNoUret();
      void o.yerlesimYukle(true);
    } else if (istekTekrarMi(s.hata)) { setPanel(null); setBilgi(t("onl.h.istekTekrar")); ziyafetNo.current = istekNoUret(); }
    else { hap("error"); setPanelHata(hata(s.hata)); }
  };
  /** Boş bir masayı özel açar; masanın numarasını döner. `ucret` düğmede yazan tutardır, sunucu farklıysa çekmez. */
  const masaKur = async (g: { davet: string[]; ucret: number; bolus: boolean; gizli: boolean }): Promise<number | null> => {
    if (kilit.current) return null;
    kilit.current = true; setBekliyor(true); setPanelHata(null);
    const s = await istemci.masaKur({ davet: g.davet, ucret: g.ucret, ...(g.bolus ? { bolus: true } : {}), ...(g.gizli ? { gizli: true } : {}), istekNo: masaNo.current });
    kilit.current = false; setBekliyor(false);
    if (s.ok) {
      masaNo.current = istekNoUret(); hap("success"); setPanel(null); masam = { han: hanNo, no: s.deger.masa, an: Date.now() };
      if (s.deger.ucret) { playCoin(); void o.yerlesimYukle(true); }
      return s.deger.masa;
    }
    // Sonucu belli olmayan istek aynı numarayla yinelenir (ikinci kez ödenmez); reddedilen istek yeni numara alır.
    if (s.hata !== "ag_yok" && s.hata !== "zaman_asimi" && s.hata !== "sunucu_hatasi") masaNo.current = istekNoUret();
    hap("error"); setPanelHata(hata(s.hata));
    return null;
  };
  /** Salondan açık bir özel masaya bakar; yer ister. */
  const sofraAc = (n: number) => { setSofraNo(n); panelAc("sofra"); };
  const yerIste = async (n: number) => {
    if (kilit.current) return;
    kilit.current = true; setBekliyor(true); setPanelHata(null);
    const s = await istemci.yerIste({ masa: n, istekNo: istekNo.current });
    kilit.current = false; setBekliyor(false);
    if (s.ok || istekTekrarMi(s.hata)) { istekNo.current = istekNoUret(); hap("success"); setIstenen((x) => new Set(x).add(n)); }
    else { hap("error"); setPanelHata(hata(s.hata)); }
  };
  const masayaCagir = async (davet: string[]) => {
    if (kilit.current) return;
    kilit.current = true; setBekliyor(true); setPanelHata(null);
    const s = await istemci.masayaCagir({ masa: no, davet, istekNo: masaNo.current });
    kilit.current = false; setBekliyor(false);
    if (s.ok || istekTekrarMi(s.hata)) { masaNo.current = istekNoUret(); hap("success"); setPanel(null); setBilgi(applyParams(t("onl.sl.cagrildi"), [s.ok ? s.deger.davetli : davet.length])); }
    else { hap("error"); setPanelHata(hata(s.hata)); }
  };
  const raporGonder = (neden: SikayetNedeni, aciklama: string) => {
    if (!hedef) return;
    setPanelHata(null);
    if (m.rapor(hedef.hesap, neden, aciklama)) setRaporBekliyor(true); else setPanelHata(hata("ag_yok"));
  };
  const engelle = async (k: string) => {
    const s = await toplum.engelle(k, "engelle");
    if (s.ok || istekTekrarMi(s.hata)) { kartKapat(); setBilgi(t("onl.han.engellendi")); } else setBilgi(t(hataAnahtari(s.hata)));
  };
  const dostlukIste = async (k: string) => {
    const bag = toplum.profil(k)?.bag, s = await toplum.dostluk(k, bag === "istekGeldi" ? "kabul" : "iste");
    if (s.ok) { hap("success"); if (bag !== "istekGeldi") setBilgi(t("onl.sl.dostIstendi")); } else { hap("error"); kartKapat(); setBilgi(t(hataAnahtari(s.hata))); }
  };
  const sazAni = useRef(0);
  const sazCal = () => { sazAni.current = Date.now(); m.saz(); };
  /** Az önce saz istedim mi (hız sınırı hatasının metni için). */
  const sazIstendi = () => Date.now() - sazAni.current < 8000;
  const kilitle = () => {
    if (kilitBekle) return;
    setKilitBekle(true);
    if (!m.ayar({ kilitli: !masa?.ayar.kilitli })) setKilitBekle(false);
  };

  const taban = hanMenusu(ozet), menu: MenuSatiri[] | null = taban ?? (ekMenu.length ? ekMenu : null);
  return {
    t, rtl, lang, o, toplum, istemci, m, d, no, hanNo, salon, masa, ben, oturanlar, dinleyenler, kisiler, toplam, plakaBul, adBul, oturuyor, siradaYer, hanciBen, basBen, yonetir, bosVar,
    susturuldu, acik, ses, isaretBul, benKesik, sozIstedim, hata, mikrofon, kisi, kartAc, kartKapat, toren, panel, setPanel, panelAc, panelNo: panelNo.current, hedef, sekme, armaganAc, eylemAc, eylemTur,
    eylemGonder, kabulEt, armaganSonucu, armaganDene, ziyafetVer, masaKur, masayaCagir, ozel, sahibim, borc, otur, payOtur, gizli, sofraNo, sofraAc, yerIste, istenen, raporGonder, raporBekliyor, setRaporBekliyor, engelle, dostlukIste, sazCal, sazIstendi, kilitle, kilitBekle, bekliyor, bilgi, setBilgi, panelHata,
    yaz, menu, onMenu: (s: MenuSatiri) => setEkMenu((x) => (x.some((y) => y.id === s.id) ? x : [...x, s])),
  };
}
export type HanOda = ReturnType<typeof useHanOda>;
