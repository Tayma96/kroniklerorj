import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { RealmNotices, realmNoticeCount, noticeRows } from "../../lib/realm-notices-ui";
import { GameSheet, useHomeSheet, type HomeSheetId } from "../../lib/home-hud";
import { SAHNE_GORSEL } from "../../lib/sahne-tema";
import { View, Text, ScrollView, Alert, useWindowDimensions } from "react-native";
import { LoadingScreen } from "../../lib/fx";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useGame } from "../../lib/store";
import { achievementsOf, resolveMicro, resolveSaga, resolveBloodline, BL_CHOICES, BL_COST, SAGA_CHOICES, SAHNE_CAN, SAGA_COST, resolveDivan, inJail, jailBribeCost, bribeJailer, eulogy, playerWar, kariyerXp, kisiProfil, pencereAni, acikHesaplar, ayNotu, onemliMi, hayatOzeti, kisiOf, knParam } from "../../lib/game";
import { pendingMonthScene } from "../../lib/month-scene";
import { careerTitleL, placeName } from "../../lib/locale-data";
import { currentCalendar } from "../../lib/calendar";
import { MK, MkHero, MkIdentity, MkAlert, MkAlertChips, MkRecent, MkBookRow } from "../../lib/home-mockup-ui";
import { MkHal } from "../../lib/kirilma-ui";
import { TekSahne, type Tutulan } from "../../lib/sayfa/ana/tek-sahne";
import { sahneModeli } from "../../lib/sayfa/ana/sahne-model";
import { ertelendiMi, geriAl, sahneBildir, siradakiKarar, useKararSurumu } from "../../lib/sayfa/ana/karar-sirasi";
import { ayDuyurulari, useDuyuruSurumu, yeniBasarimlar } from "../../lib/sayfa/ana/duyuru";
import { AnaZemin } from "../../lib/sayfa/ana/zemin";
import { AyIzle, HeroGok, useAyGecisi, ZeminGecisi } from "../../lib/sayfa/ana/gok";
import { HeroTarih } from "../../lib/sayfa/ana/paneller";
import { AyOzeti, useAyFarki, sayi } from "../../lib/sayfa/ana/ay-ozeti";
import { useSadeMod } from "../../lib/use-sade-mod";
import { heroImage } from "../../lib/assets";
import { EulogyModal, GameButton } from "../../lib/ui";
import { loadOgreticiSetting, isOgreticiEnabled, subscribeOgretici } from "../../lib/ogretici";
import { GameIcon } from "../../lib/icons";
import { useI18n, applyParams, renderEvt, lakapliAd } from "../../lib/i18n";
import { playTap, playChime, playSaz } from "../../lib/sound";
import { hap } from "../../lib/haptics";
import { C, F, T } from "../../lib/theme";
import { SoylentiIzi, soylentiLead } from "../../lib/rumor-ui";
import { AileHaberi } from "../../lib/evlat-ui";
import { aileHaberiniOku, varisAdaylari, aileHaberi, effStat } from "../../lib/game";
import { ITEMS } from "../../lib/world";
import { ilkIpucunuKapat, ipucuSec, IpucuSerit, siradakiAdimlar, SiradakiAdim } from "../../lib/sayfa/ana/rehber";
import { panelSecimEfekti } from "../../lib/ses-plan";
import { playEffect } from "../../lib/sound";
import { MENU_DESTS } from "../../lib/sayfa/menu/menu-data";
import { IPUCU_BIT } from "../../lib/game";
import { buyuk } from "../../lib/ad-bicim";

const SEASON_KEY: Record<string, string> = { "Kış": "kis", "İlkbahar": "ilkbahar", "Yaz": "yaz", "Sonbahar": "sonbahar" };
const SEASON_ICON: Record<string, string> = { "Kış": "flame", "İlkbahar": "leaf", "Yaz": "sun", "Sonbahar": "wheat" };

// Olay tipi → { kategori anahtarı (evc.*), renk, ikon }. Bulunmazsa DEFAULT.
const EVT: Record<string, { c: string; col: string; gi: string }> = {
  çalışma: { c: "ticaret", col: C.sage, gi: "coins" }, ticaret: { c: "ticaret", col: C.sage, gi: "coins" },
  pazar: { c: "ticaret", col: C.sage, gi: "scales" }, kariyer: { c: "kariyer", col: C.gold, gi: "crown" },
  kariyer_terfi: { c: "kariyer", col: C.gold, gi: "crown" }, meslek: { c: "egitim", col: C.azure, gi: "book" },
  meslek_değişimi: { c: "egitim", col: C.azure, gi: "book" }, mektep: { c: "egitim", col: C.azure, gi: "graduate-cap" },
  cocukluk: { c: "egitim", col: C.azure, gi: "kite" }, yolculuk: { c: "seyahat", col: C.azure, gi: "walk" },
  savaş: { c: "savas", col: C.ember, gi: "crossed-swords" }, savas: { c: "savas", col: C.ember, gi: "crossed-swords" },
  savaş_zaferi: { c: "savas", col: C.ember, gi: "crossed-swords" }, savaş_kaybı: { c: "savas", col: C.blood, gi: "shield" },
  evlilik: { c: "aile", col: C.rose, gi: "ring" }, doğum: { c: "aile", col: C.ink, gi: "baby" }, dogum: { c: "aile", col: C.ink, gi: "baby" },
  aile_krizi: { c: "aile", col: C.rose, gi: "family" }, suç: { c: "golge", col: C.ink, gi: "hood" }, suc: { c: "golge", col: C.ink, gi: "hood" },
  ceza: { c: "ceza", col: C.blood, gi: "prisoner" }, hapis: { c: "ceza", col: C.blood, gi: "prisoner" },
  görev: { c: "gorev", col: C.sage, gi: "scroll-open" }, gorev: { c: "gorev", col: C.sage, gi: "scroll-open" },
  beceri: { c: "beceri", col: C.gold, gi: "medal" }, başarım: { c: "basarim", col: C.gold, gi: "trophy" }, basarim: { c: "basarim", col: C.gold, gi: "trophy" },
  mülk: { c: "mulk", col: C.gold, gi: "house" }, mulkler: { c: "mulk", col: C.gold, gi: "house" },
  hikâye: { c: "hikaye", col: C.ink, gi: "book" }, hikaye: { c: "hikaye", col: C.ink, gi: "book" },
  yanki: { c: "olay", col: C.gold, gi: "scroll" }, kan_hafiza: { c: "olay", col: C.rose, gi: "family" },
  iyileşme: { c: "saglik", col: C.sage, gi: "healing" }, sağlık: { c: "saglik", col: C.sage, gi: "healing" },
  nesil_devri: { c: "nesil", col: C.ink, gi: "hourglass" }, sohbet: { c: "sohbet", col: C.parchmentMuted, gi: "family" },
  hediye: { c: "sohbet", col: C.rose, gi: "ring" }, ölüm: { c: "dunya", col: C.parchmentMuted, gi: "tombstone" }, olum: { c: "dunya", col: C.parchmentMuted, gi: "tombstone" },
  kıtlık: { c: "dunya", col: "#D4820A", gi: "bucket" }, festival: { c: "dunya", col: C.gold, gi: "party" }, şenlik: { c: "dunya", col: C.gold, gi: "party" },
  isyan: { c: "dunya", col: "#D4820A", gi: "fist" }, gunluk: { c: "olay", col: C.gold, gi: "star" },
  // Sonradan eklenen sistemlerin olay türleri (önceden varsayılan yıldıza düşüyordu)
  aile_gorevi: { c: "aile", col: C.rose, gi: "family" }, hanedan_haber: { c: "dunya", col: C.gold, gi: "banner" },
  ocak_savasi: { c: "savas", col: C.ember, gi: "crossed-swords" }, kervan: { c: "ticaret", col: C.sage, gi: "scales" },
  görev_tamamlandı: { c: "gorev", col: C.sage, gi: "scroll-open" }, görev_başarısız: { c: "gorev", col: C.blood, gi: "scroll-open" },
  hikaye_basladi: { c: "hikaye", col: C.ink, gi: "book" }, hikaye_bitti: { c: "hikaye", col: C.gold, gi: "book" },
  kusanma: { c: "beceri", col: C.gold, gi: "shield" }, meslek_edinme: { c: "kariyer", col: C.gold, gi: "crown" },
  mülk_alım: { c: "mulk", col: C.gold, gi: "house" }, mülk_hasat: { c: "mulk", col: C.sage, gi: "coins" }, mülk_yagma: { c: "mulk", col: C.blood, gi: "house" },
  nesil_yatirim: { c: "nesil", col: C.rose, gi: "family" }, piyasa: { c: "ticaret", col: C.gold, gi: "scales" },
  savaş_zafer: { c: "savas", col: C.ember, gi: "crossed-swords" }, savaş_yenilgi: { c: "savas", col: C.blood, gi: "shield" },
  suç_yakalandı: { c: "ceza", col: C.blood, gi: "prisoner" }, taht: { c: "kariyer", col: C.gold, gi: "crown" }, taht_basarisiz: { c: "kariyer", col: C.blood, gi: "crown" },
  terfi: { c: "kariyer", col: C.gold, gi: "crown" }, yerlesim: { c: "mulk", col: C.gold, gi: "castle" }, yonetim: { c: "kariyer", col: C.gold, gi: "crown" },
  fisilti: { c: "sohbet", col: C.parchmentMuted, gi: "family" }, hastalik: { c: "saglik", col: C.blood, gi: "healing" }, yaralanma: { c: "saglik", col: C.blood, gi: "healing" },
  kader: { c: "dunya", col: C.gold, gi: "star" }, ortaklik: { c: "ticaret", col: C.gold, gi: "scales" }, iflas: { c: "ticaret", col: C.blood, gi: "coins" }, alacakli: { c: "ticaret", col: C.ember, gi: "scroll" }, katip_bitti: { c: "ticaret", col: C.sage, gi: "scroll-open" }, nemesis: { c: "savas", col: C.ink, gi: "skull" }, hüner: { c: "beceri", col: C.gold, gi: "medal" },
  örgüt_katılım: { c: "kariyer", col: C.gold, gi: "crown" }, örgüt_ayrılma: { c: "kariyer", col: C.parchmentMuted, gi: "crown" }, örgüt_görev: { c: "gorev", col: C.sage, gi: "scroll-open" },
  söylenti: { c: "dunya", col: C.rose, gi: "speaker" }, tohum: { c: "olay", col: C.gold, gi: "star" },
  doruk: { c: "olay", col: C.goldBright, gi: "crossed-swords" }, huzur: { c: "dunya", col: C.sage, gi: "prayer-beads" },
  cag: { c: "dunya", col: C.goldBright, gi: "crown" },
};
const DEFAULT_EVT = { c: "olay", col: C.gold, gi: "star" };
// Panoda gösterilecek en yeni olay sayısı (tam geçmiş Tarih ekranında). Geç-oyun render kasması önlenir.
const DASH_EVENTS = 3;

export default function Dashboard() {
  const insets = useSafeAreaInsets(), { width: ekranW } = useWindowDimensions();
  const router = useRouter();
  const { state, doEat, resetGame, apply } = useGame();
  const { t, tg, lang } = useI18n();
  const sade = useSadeMod();
  const [sheet, setSheet] = useHomeSheet();
  const [viewH, setViewH] = useState(0); // kaydırma alanı yüksekliği: madalyonlar ekranın altına otursun
  const [ilkKapandi, setIlkKapandi] = useState(false);
  const [freshMark, setFreshMark] = useState<null | { from: number; n: number }>(null); // "bu ay" özeti: son ilerlemede düşen olay sayısı + olay sırası eşiği (q > from)
  // Ana ekran türevleri: her çizimde değil, yalnız kayıt/dil/öğretici ayarı değişince hesaplanır.
  const ogreticiAcik = useSyncExternalStore(subscribeOgretici, isOgreticiEnabled);
  const ana = useMemo(() => {
    if (!state) return null;
    const not = state.player.dead ? null : ayNotu(state);
    return { savedMonth: pendingMonthScene(state), not, ipucu: ipucuSec(state), adimlar: siradakiAdimlar(state, t, not?.k) };
  }, [state, lang, ogreticiAcik, ilkKapandi]); // t dile bağlı
  const savedMonth = ana?.savedMonth;
  const scrollRef = useRef<ScrollView>(null);
  const seenSeq = useRef<number | null>(state ? state.hseq ?? 0 : null); // görülen son olay sırası (null: kayıt henüz yüklenmedi)
  const [showEulogy, setShowEulogy] = useState(false);
  // Şahit işi "sonra" denince kararı gündemde bekler (karar-sirasi).
  const kararSurumu = useKararSurumu();
  const echoKey = state?.npcTeklif?.sebep === "sahit_sadaka" ? `teklif:${state.player.generation || 1}:${state.npcTeklif.id}:${state.npcTeklif.turn}` : null;
  const echoDeferred = !!echoKey && ertelendiMi(echoKey);
  const wasDead = useRef<boolean>(state?.player.dead ?? false);

  // Ölüm anı → sinematik mersiye (yalnızca yeni ölümde).
  useEffect(() => {
    if (!state) return;
    const d = state.player.dead;
    if (d && !wasDead.current) setShowEulogy(true);
    if (!d) setShowEulogy(false);
    wasDead.current = d;
  }, [state?.player.dead]);

  // Ayın hesabı: ayın başındaki değerlerle karşılaştırıp biten ayın farkını (akçe, sağlık, şöhret, itibar, nitelik) verir.
  // Değişim; o ay yapılan işleri (çalışma, alışveriş) ve ay geçişini birlikte kapsar. Nedenler Son Gelişmeler'de işaretli.
  const fark = useAyFarki(state);

  // Sofra paneli: yemekten sonra açlık geçtiyse içi boş kalmasın, kendiliğinden kapansın.
  const sofraGerek = !!state && !state.player.dead && state.player.age >= 13 && state.player.hunger < 40;
  useEffect(() => { if (sheet === "sofra" && !sofraGerek) setSheet(null); }, [sheet, sofraGerek]);

  // Son gelişmeler: yalnız önemli olaylar, en yeniden; her çizimde bütün geçmiş yeniden süzülmesin diye ezberlenir.
  // Pano bir "bakış" görünümüdür: en çok DASH_EVENTS × 3 satır (tam geçmiş "Tümünü gör" → Tarih ekranında).
  const recentRows = useMemo(() => {
    if (!state) return [];
    const turn = state.turn, kad = state.player.gender === "kadın";
    const ago = (day: number) => {
      const diff = turn - (day || 0);
      if (diff <= 0) return t("ago.this");
      if (diff === 1) return t("ago.last");
      if (diff < 12) return applyParams(t("ago.months"), [diff]);
      return applyParams(t("ago.years"), [Math.floor(diff / 12)]);
    };
    const out: { key: string; icon: string; text: string; when: string; fresh: boolean; landmark: boolean }[] = [];
    for (let i = state.history.length - 1; i >= 0 && out.length < DASH_EVENTS * 3; i--) {
      const e = state.history[i];
      if (!onemliMi(e) || e.day === turn && pencereAni(e)) continue; // bu ayın büyük anı Ayın Hesabı'nda durur, iki kez yazılmaz
      const cfg = EVT[e.type] || DEFAULT_EVT;
      out.push({ key: String(e.q ?? e.day + e.text), icon: cfg.gi, when: ago(e.day), text: renderEvt(e.k, e.text, e.p, lang, t, kad), fresh: !!freshMark && (e.q ?? 0) > freshMark.from, landmark: !!e.landmark });
    }
    return out;
  }, [state?.history, state?.turn, state?.player.gender, freshMark, lang, t]);

  // Başarım: görülenler kayıtta (ach_gor) kalıcı; aynı başarım bir daha duyurulmaz. Eski kayıtta ilk açılışta sessizce işaretlenir.
  useEffect(() => {
    if (!state) return;
    if (!state.ach_gor) { const ids = achievementsOf(state).filter((x) => x.done).map((x) => x.a.id); apply((s) => s.ach_gor ? s : { ...s, ach_gor: ids }); return; }
    const yeni = yeniBasarimlar(state);
    if (yeni.length) apply((s) => ({ ...s, ach_gor: [...new Set([...(s.ach_gor || []), ...yeni])] }));
  }, [state]);

  // On üç yaş: açılan menü kartları bir kez "yeni" diye işaretlenir; yol önerisi ipucu şeridindedir (rehber.tsx).
  const resitBekliyor = !!state && !state.player.dead && state.player.age === 13 && !((state.ipucu || 0) & IPUCU_BIT.resit);
  const resitNesil = useRef(0);
  useEffect(() => {
    if (!resitBekliyor || !state || resitNesil.current === state.player.generation) return;
    resitNesil.current = state.player.generation;
    const keys = MENU_DESTS.filter((d) => d.acik && d.acik(state) && !d.acik({ ...state, player: { ...state.player, age: 12 } })).map((d) => d.key);
    if (keys.length && !state.yeni_kart) apply((s) => ({ ...s, yeni_kart: keys }));
  }, [resitBekliyor]);
  useEffect(() => { loadOgreticiSetting().catch(() => {}); }, []);
  const playedMonth = useRef(savedMonth?.id);
  useEffect(() => {
    if (savedMonth && playedMonth.current !== savedMonth.id) {
      playedMonth.current = savedMonth.id;
      if (savedMonth.dilemma) { if (savedMonth.kind === "senlik") playChime(); else playSaz(); }
    }
  }, [savedMonth?.id]);

  useEffect(() => {
    if (!state) return;
    const h = state.history; const q = state.hseq ?? 0; const seen = seenSeq.current;
    if (seen === null || q < seen) { seenSeq.current = q; return; } // kayıt yeni yüklendi ya da yeni oyun: eski olaylar yeniden açılmaz
    if (q > seen) {
      const fresh = h.filter((e) => (e.q ?? 0) > seen);
      // 2+ gelişme varsa "bu ay" şeridi: çok olaylı aylarda hiçbir şey sessizce kaybolmasın.
      setFreshMark(fresh.length >= 2 ? { from: seen, n: fresh.length } : null);
    }
    seenSeq.current = q;
  }, [state?.hseq]);

  const duyuruSurumu = useDuyuruSurumu();
  const duyurular = useMemo(() => (state ? ayDuyurulari(state, lang, t) : []), [state, lang, duyuruSurumu]);
  // Tek Sahne: bekleyen karar üst görselin yerinde oynanır (lib/sayfa/ana/tek-sahne.tsx); sıra ve aylık sınır karar-sirasi'nda.
  const karar = useMemo(() => siradakiKarar(state), [state, kararSurumu]);
  const model = useMemo(() => (state && karar ? sahneModeli(state, karar, apply, { t, tg, lang }) : null), [state, karar?.key, lang]);
  const sahneP = useSharedValue(0), [sahneAcik, setSahneAcik] = useState(false), [tutulan, setTutulan] = useState<Tutulan>(null);
  const portreYer = useRef<View>(null), canYer = useRef<View>(null), akceYer = useRef<View>(null);
  const hedefler = { portre: portreYer, health: canYer, money: akceYer };
  const sayfaSt = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - sahneP.value * 1.9) }));
  const sahneAc = (acik: boolean) => { setSahneAcik(acik); sahneBildir(acik); if (acik) scrollRef.current?.scrollTo({ y: 0, animated: false }); };

  useEffect(() => () => sahneBildir(false), []);
  const gecis = useAyGecisi(state?.turn ?? 0, state?.player.age ?? 0, state ? `${state.seed}:${state.player.generation || 1}` : "");

  if (!state) return <LoadingScreen />;
  const p = state.player;
  const cal = currentCalendar(state.turn);
  const turn = state.turn;
  const kad = p.gender === "kadın";
  const rtl = lang === "ar";
  const heroSrc = heroImage(p.age, cal.season);
  const tarihL = (n: number) => { const c = currentCalendar(n); return `${t("cal.month." + c.month_no)} ${c.year}  •  ${t("cal.season." + SEASON_KEY[c.season])}`; }, tarih = tarihL(turn);
  // Hafif giriş: bölümler sırayla süzülür; sade modda hareket yok.
  const gir = (i: number) => (sade ? undefined : FadeInDown.delay(60 + i * 70).duration(420));

  // Ana ekran gündemi: her düğme yalnız gerçekten bekleyen bir şey varsa görünür.
  const uyariN = p.dead ? 0 : realmNoticeCount(state) + (inJail(p) ? 1 : 0) + (state.crownCampaign ? 1 : 0) + (playerWar(state) || (state.wars || []).some((w) => w.prize) ? 1 : 0);
  const hungry = p.age >= 13 && p.hunger < 40;
  const starving = hungry && p.hunger < 20;
  const canEmek = p.age >= 13 && p.profession !== "işsiz";
  const gundemN = p.dead ? 0 : [echoDeferred && state.npcTeklif, aileHaberi(state), soylentiLead(state), acikHesaplar(state).length, state.micro, state.bloodline?.scene && !state.saga?.scene, state.saga?.scene, p.crowned && state.divan, state.caravan?.route, state.story?.active].filter(Boolean).length;
  // Uyarılar önceliğe göre: açlıktan ölmek üzereyken Sofra her şeyin önündedir; sonra diyar uyarısı, açlık, gündem.
  // En acil olan büyük afiş olur; diğerleri altında küçük düğmeler olarak kalır — savaş haberi açlığı gizleyemez.
  type Uyari = { id: HomeSheetId; icon: string; title: string; sub: string; tone: string };
  const uyari: Uyari | null = uyariN ? (() => { const r = noticeRows(state, t)[0]; return r ? { id: "uyari" as const, icon: r.icon, title: r.title, sub: r.sub, tone: r.color } : inJail(p) ? { id: "uyari" as const, icon: "prisoner", title: t("jail.title"), sub: applyParams(t("home.alertsSub"), [uyariN]), tone: C.blood } : { id: "uyari" as const, icon: "crossed-swords", title: t("home.uyari"), sub: applyParams(t("home.alertsSub"), [uyariN]), tone: C.blood }; })() : null;
  const sofra: Uyari | null = hungry ? { id: "sofra", icon: "ye", title: t(starving ? "dash.starving" : "dash.eatTitle"), sub: applyParams(t("home.hungerSub"), [Math.round(p.hunger)]), tone: starving ? C.blood : C.ember } : null;
  const gundem: Uyari | null = gundemN ? { id: "gundem", icon: "scroll", title: t("home.gundem"), sub: `${applyParams(t("home.alertsSub"), [gundemN])} · ${t("home.istegeBagli")}`, tone: C.gold } : null; // gündem isteğe bağlı: boş geçmek bedelsiz (aşama 2)
  const alerts = [starving ? sofra : null, uyari, starving ? null : sofra, gundem].filter((a): a is Uyari => !!a);
  const alert = alerts[0] || null;
  // Sıradaki ayın notu (yaklaşan gerçek bir şey): Ayın Hesabı'nda görünür; gündem panelinde de durur.
  const not = ana?.not ?? null;
  const notMetni = not ? renderEvt(not.k, "", not.p, lang, t, kad) : undefined;
  const ipucu = ana?.ipucu ?? null;
  const ipucuKapat = () => {
    if (!ipucu) return; hap("tap"); const { bit, git } = ipucu;
    if (bit) apply((s) => ({ ...s, ipucu: (s.ipucu || 0) | bit })); else { ilkIpucunuKapat(); setIlkKapandi(true); }
    if (git) { playEffect("bolum_davul"); router.push(git.to as never); }
  };
  const adimlar = ipucu ? [] : ana?.adimlar ?? []; // ipucu şeridi açıkken "Sıradaki adım" beklesin (ana ekranda tek rehber bloğu)
  return (
    <View style={{ flex: 1, backgroundColor: "#15100A", paddingBottom: 20 }}>
      <ZeminGecisi g={gecis}>{(k) => <AnaZemin source={k} />}</ZeminGecisi>
      {/* Mersiye — hayatın duygusal kapanışı */}
      {p.dead && (() => {
        const eul = eulogy(state);
        const diedYear = cal.year;
        const profLine = p.profession !== "işsiz" ? applyParams(t("eul.lived"), [careerTitleL(p.profession, kariyerXp(p), lang, p.gender === "kadın")]) : "";
        // Lakap: ep.<id>, kadınsa dişil varyant (ep.<id>.f) varsa onu kullan.
        const epLabel = eul.epithet ? (() => { const fk = "ep." + eul.epithet + ".f"; const fv = t(fk); return p.gender === "kadın" && fv !== fk ? fv : t("ep." + eul.epithet); })() : "";
        // Hayatın özeti: en büyük üç an (kendi cümleleriyle) ve ardında kalan insanlar (ilke 9: doruk ve son)
        const oz = hayatOzeti(state); const kad = p.gender === "kadın";
        const kp = (id: string) => { const k = kisiOf(state, id); return k ? knParam(k) : ""; };
        const hayatAnlari = oz.anlar.map((e) => renderEvt(e.k, e.text, e.p, lang, t, kad));
        const hayatInsanlari = [
          ...(oz.ananlar.length === 2 ? [renderEvt("eul.ananlar", "", [kp(oz.ananlar[0]), kp(oz.ananlar[1])], lang, t, kad)] : oz.ananlar.length === 1 ? [renderEvt("eul.anan", "", [kp(oz.ananlar[0])], lang, t, kad)] : []),
          ...(oz.hasim ? [renderEvt("eul.unutmayan", "", [kp(oz.hasim)], lang, t, kad)] : []),
        ];
        return (
          <EulogyModal visible={showEulogy} name={p.name} epithet={epLabel} bornYear={diedYear - p.age} diedYear={diedYear} age={p.age}
            professionLine={profLine} lines={eul.lines.map((l) => renderEvt(l.k, "", l.p, lang, t, p.gender === "kadın"))} ozet={{ baslik: t("eul.anlar").replace(/:\s*$/, ""), anlar: hayatAnlari, insanlar: hayatInsanlari }} close={t("dynnote." + eul.close)} hasHeir={varisAdaylari(state).length > 0}
            onReel={() => { setShowEulogy(false); router.push("/oyun/tarih?cine=1"); }}
            onChronicle={() => { setShowEulogy(false); router.push("/oyun/roman"); }}
            onContinue={() => { setShowEulogy(false); if (varisAdaylari(state).length > 0) router.push("/oyun/nesil"); else router.push("/oyun/ocak"); }} />
        );
      })()}

      <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: "transparent" }} onLayout={(e) => setViewH(e.nativeEvent.layout.height)} contentContainerStyle={{ flexGrow: 1, minHeight: viewH || undefined, paddingBottom: 8 }}>
        <MkHero source={heroSrc} topInset={insets.top} title={t("flow.anotherMonth")} rtl={rtl} resim={<HeroGok g={gecis} w={ekranW} h={MK.heroH + insets.top} />}
          seasonIcon={<AyIzle g={gecis}>{(n) => <GameIcon name={SEASON_ICON[currentCalendar(n).season] || "sun"} size={22} color="#FBF1DC" />}</AyIzle>} sub={<AyIzle g={gecis} tikla>{(n) => <HeroTarih>{tarihL(n)}</HeroTarih>}</AyIzle>}
          onBook={() => router.push("/oyun/tarih")} onSettings={() => router.push("/oyun/ayarlar")} bookLabel={t("flow.lifeBook")} settingsLabel={t("scr.ayarlar")} />
        {/* Sahne açılınca sayfanın geri kalanı yerini ona bırakır; hero kalır, çünkü sahne ondan büyür. */}
        <Animated.View style={[{ flexGrow: 1, marginTop: -40, paddingTop: 40 }, sayfaSt]} accessibilityElementsHidden={sahneAcik} importantForAccessibility={sahneAcik ? "no-hide-descendants" : "auto"}>
        <Animated.View entering={gir(0)}>
          <MkIdentity yer={hedefler.portre} age={p.age} gender={p.gender} rtl={rtl} portraitLabel={t("tab.character")} onPortrait={() => router.push("/oyun/karakter")}
            name={lakapliAd(p.name, p.lakap, kad, t)}
            role={p.profession === "işsiz" ? t("misc.jobless") : careerTitleL(p.profession, kariyerXp(p), lang, kad)}
            stats={[
              { icon: "saglik", label: t("char.health"), value: String(tutulan?.health ?? Math.round(p.health)), tone: p.health < 30 ? C.blood : undefined, yer: hedefler.health },
              { icon: "fist", label: t("st.strength"), value: String(Math.round(effStat(p, "strength"))) },
              { icon: "graduate-cap", label: t("st.intelligence"), value: String(Math.round(effStat(p, "intelligence"))) },
              { icon: "akce", label: t("char.money"), value: sayi(tutulan?.money ?? Math.round(p.money), lang), yer: hedefler.money },
            ]} />
        </Animated.View>
        {!p.dead && <Animated.View entering={gir(1)}><AyOzeti fark={fark} not={notMetni} yeni={freshMark?.n ?? 0} duyurular={duyurular} parlasin={!sahneAcik} rtl={rtl} lang={lang} t={t} /></Animated.View>}
        {ipucu && <IpucuSerit ipucu={ipucu} rtl={rtl} t={t} onClose={ipucuKapat} />}
        {!p.dead && <SiradakiAdim items={adimlar} rtl={rtl} t={t} onGo={(to) => { hap("tap"); playTap(); router.push(to as never); }} />}
        <View style={{ paddingHorizontal: MK.side }}>
      {p.dead && (() => {
        const heirs = varisAdaylari(state).length;
        return (
        <View style={{ paddingBottom: 8, gap: 10 }}>
          {heirs > 0 && (
            <GameButton accessibilityLabel={t("dash.continueHeir")} icon="hanedan" rtl={rtl} onPress={() => router.push("/oyun/nesil")}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.inkOnGold, letterSpacing: 1, textAlign: "center" }}>{t("dash.continueHeir")} ({heirs} {t("dash.heirs")})</Text>
            </GameButton>
          )}
          {heirs === 0 && (
            <GameButton accessibilityLabel={t("dash.kulOcak")} icon="hanedan" rtl={rtl} onPress={() => router.push("/oyun/ocak")}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.inkOnGold, letterSpacing: 1, textAlign: "center" }}>{t("dash.kulOcak")}</Text>
            </GameButton>
          )}
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 10 }}>
            <GameButton variant="secondary" accessibilityLabel={t("dash.readLife")} icon="roman" rtl={rtl} onPress={() => router.push("/oyun/roman")} style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldBright, letterSpacing: 1, textAlign: "center" }}>{t("dash.readLife")}</Text>
            </GameButton>
            <GameButton variant="secondary" accessibilityLabel={t("dash.newLife")} icon="leaf" rtl={rtl} onPress={() => Alert.alert(t("settings.newLife"), t("settings.reset"), [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("menu.sifirla"), style: "destructive", onPress: async () => { try { await resetGame(); router.replace("/yeni-oyun"); } catch {} } },
            ])} style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentDim, letterSpacing: 1, textAlign: "center" }}>{t("dash.newLife")}</Text>
            </GameButton>
          </View>
        </View>
        );
      })()}
        </View>
        <Animated.View entering={gir(2)}><MkHal /></Animated.View>
        {!p.dead && alert && <Animated.View entering={gir(3)}>
          <MkAlert icon={alert.icon} title={alert.title} sub={alert.sub} red={alert.tone !== C.gold} rtl={rtl} onPress={() => setSheet(alert.id)} />
          <MkAlertChips rtl={rtl} items={alerts.slice(1).map((a) => ({ key: a.id, icon: a.icon, title: a.title, red: a.tone !== C.gold, onPress: () => setSheet(a.id) }))} />
        </Animated.View>}
        <Animated.View entering={gir(4)} style={{ flex: 1 }}>
          <MkRecent fill title={t("flow.recent")} seeAll={t("dash.seeAllShort")} empty={t("dash.empty")} more={t("home.recentMore")} rtl={rtl} onSeeAll={() => router.push("/oyun/tarih")} rows={recentRows} />
        </Animated.View>
        <Animated.View entering={gir(5)}>
          <MkBookRow title={t("flow.lifeBook")} sub={t("flow.lifeBookSub")} rtl={rtl} onPress={() => router.push("/oyun/tarih")} />
        </Animated.View>
        </Animated.View>
      </ScrollView>
      <TekSahne gece={gecis.safak} model={model} ay={turn} p={sahneP} yukseklik={viewH + 20} heroH={MK.heroH + insets.top} ust={insets.top} tarih={tarih} rtl={rtl} lang={lang} t={t}
        hedefler={hedefler} degerler={{ health: Math.round(p.health), money: Math.round(p.money) }} setTutulan={setTutulan} onAcik={sahneAc} />

      <GameSheet visible={sheet === "uyari"} onClose={() => setSheet(null)} title={t("home.uyari")} icon="crossed-swords" scene={SAHNE_GORSEL.mogol_baskin}>
      <RealmNotices />
      {/* Zindan: ağır suçun bedeli — süre dolana ya da gardiyan sussuzlanana dek çoğu kapı kilitli */}
      {!p.dead && inJail(p) && (() => {
        const cost = jailBribeCost(state);
        const able = p.money >= cost;
        return (
          <View style={{ marginBottom: 10, padding: 12, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.5)", backgroundColor: "rgba(168,52,52,0.10)" }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 7 }}>
              <GameIcon name="hood" size={15} color={C.blood} />
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.blood }}>{buyuk(t("jail.title"), lang)}</Text>
              <Text style={{ marginLeft: "auto", fontFamily: F.serif, fontSize: 15, color: C.parchmentDim }}>{applyParams(t("jail.left"), [p.jail!.left])}</Text>
            </View>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 6, lineHeight: 22 }}>{t("jail.hint")}</Text>
            <Pressable disabled={!able} onPress={() => { hap("heavy"); apply((s) => bribeJailer(s)); }} style={{ alignSelf: "flex-start", marginTop: 8, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 5, borderWidth: 1, borderColor: able ? "rgba(201,168,76,0.5)" : C.border, opacity: able ? 1 : 0.45 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: able ? C.gold : C.parchmentMuted }}>{applyParams(t("jail.bribeBtn"), [cost])}</Text>
            </Pressable>
          </View>
        );
      })()}

      {/* Sefer şeridi — ordu yoldayken her ay göz önünde (hanedan ekranına köprü) */}
      {!p.dead && state.crownCampaign && (() => {
        const cc = state.crownCampaign!;
        return (
          <Pressable onPress={() => { hap("tap"); router.push("/oyun/hanedan"); }} style={{ marginBottom: 10, padding: 11, borderRadius: 5, borderWidth: 1, borderColor: "rgba(200,64,64,0.55)", borderLeftWidth: 3, borderLeftColor: C.ember, backgroundColor: "rgba(200,64,64,0.08)" }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
              <GameIcon name="crossed-swords" size={13} color={C.ember} />
              <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>
                {applyParams(t("crown.cmp.band"), [t("beylik." + cc.beylikId), t(cc.month < 2 ? "crown.cmp.stage1" : "crown.cmp.stage2"), cc.edge])}
              </Text>
            </View>
          </Pressable>
        );
      })()}

      {/* Diyar durumu (bağlam) — loncan savaşı / sancak için savaş */}
      {!p.dead && (() => {
        const war = playerWar(state);
        const prizeWar = (state.wars || []).find((w) => w.prize);
        if (!war && !prizeWar) return null;
        const text = war ? t("dash.warMine") : `${t("beylik." + prizeWar!.prize!)} ${t("dash.warFor")}`;
        return (
          <Pressable onPress={() => { hap("tap"); router.push("/oyun/orgutler"); }} style={{ marginBottom: 10, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.4)", backgroundColor: "rgba(168,52,52,0.08)", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 9 }}>
            <GameIcon name="crossed-swords" size={15} color={C.blood} />
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment }}>{text}</Text>
            <Text style={{ color: C.blood, fontFamily: F.display, fontSize: 13 }}>{rtl ? "‹" : "›"}</Text>
          </Pressable>
        );
      })()}

      </GameSheet>
      <GameSheet visible={sheet === "sofra"} onClose={() => setSheet(null)} title={t("dash.eatTitle")} icon="ye" scene={SAHNE_GORSEL.ev_yoksul}>
      {/* Sofra: 13 yaşından sonra açlık her ay düşer; yemeğin bedeli ve sonucu ana akışta görünür (eskiden yalnız pazar+envanterden yenebiliyordu) */}
      {!p.dead && p.age >= 13 && p.hunger < 40 && (() => {
        const foodId = Object.keys(p.inventory).find((id) => p.inventory[id] > 0 && ITEMS[id]?.feed);
        const can = !!foodId || p.money >= 2;
        const starving = p.hunger < 20;
        return (
          <View style={{ marginBottom: 12, padding: 12, borderRadius: 6, borderWidth: 1, borderColor: starving ? "#B4483A" : C.borderHi, backgroundColor: starving ? "rgba(126,34,25,0.35)" : C.card }}>
            <View style={{ flexDirection: lang === "ar" ? "row-reverse" : "row", alignItems: "center", gap: 10 }}>
              <GameIcon name="tokluk" size={26} color={starving ? "#F2D3B8" : C.ember} />
              <Text style={{ flex: 1, fontFamily: starving ? F.display : F.serif, fontSize: starving ? 15 : T.body, lineHeight: T.line, color: starving ? "#FBE9D2" : C.parchment }}>{starving ? t("dash.starving") : applyParams(t("dash.hungry"), [Math.round(p.hunger)])}</Text>
            </View>
            {can ? (
              <GameButton icon="ye" rtl={lang === "ar"} accessibilityLabel={t("act.eat")} haptic="tap" onPress={() => { playTap(); doEat(); }} style={{ marginTop: 10 }}>
                <Text style={{ fontFamily: F.display, fontSize: 14, color: C.inkOnGold, textAlign: "center" }}>{foodId ? applyParams(t("dash.eatFood"), [t("it." + foodId)]) : t("dash.eatStreet")}</Text>
              </GameButton>
            ) : <>
              <Text style={{ fontFamily: F.serifItalic, fontSize: T.body, lineHeight: T.line, color: C.parchmentDim, marginTop: 8 }}>{t("dash.noCoin")}</Text>
              {canEmek && <GameButton variant="secondary" icon="calis" rtl={lang === "ar"} accessibilityLabel={t("flow.workTitle")} onPress={() => { setSheet(null); router.push("/oyun/karakter?ac=emek" as any); }} style={{ marginTop: 10 }}>
                <Text style={{ fontFamily: F.display, fontSize: 14, color: C.goldBright, textAlign: "center" }}>{t("flow.workTitle")}</Text>
              </GameButton>}
            </>}
          </View>
        );
      })()}
      </GameSheet>
      <GameSheet visible={sheet === "gundem"} onClose={() => setSheet(null)} title={t("home.gundem")} icon="scroll" scene={SAHNE_GORSEL.cami_avlu}>
        {gundemN === 0 && <Text style={{ fontFamily: F.serifItalic, fontSize: T.body, lineHeight: T.line, color: C.parchmentDim, marginBottom: 10 }}>{t("home.calm")}</Text>}
      {echoDeferred && !p.dead && state.npcTeklif && (() => {
        const name = kisiProfil(state, state.npcTeklif.id, lang)?.npc.name;
        if (!name) return null;
        const label = applyParams(t("echo.pending"), [name]);
        return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { setSheet(null); if (echoKey) geriAl(echoKey); }} style={{ marginBottom: 10, minHeight: 44, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: C.border, flexDirection: lang === "ar" ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
          <GameIcon name="meslek" size={16} color={C.gold} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: C.parchment }}>{label}</Text>
        </Pressable>;
      })()}

      <AileHaberi state={state} onOpen={(id, q) => { apply(s => aileHaberiniOku(s, q)); router.push(`/oyun/npc/${id}`); }} />

      <SoylentiIzi state={state} onOpen={(id) => router.push(("/oyun/sosyal?soz=" + encodeURIComponent(id)) as any)} />

      {/* Açık hesaplar: aklında tutman gereken süren hesaplar (en çok 5; kim, ne istiyor, ne zaman) — TASARIM_PUSULASI ilke 4 */}
      {!p.dead && (() => {
        const ah = acikHesaplar(state); if (!ah.length) return null;
        return (
          <View style={{ marginBottom: 10, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 5, borderWidth: 1, borderColor: C.border, backgroundColor: "rgba(255,255,255,0.02)" }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim, marginBottom: 4 }}>{buyuk(t("ah.baslik"), lang)}</Text>
            {ah.map((x, i) => (
              <Pressable key={i} disabled={!x.git} onPress={() => { if (x.git) { hap("tap"); router.push(x.git as never); } }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
                <GameIcon name={x.ikon} size={13} color={x.agirlik >= 70 ? C.blood : C.parchmentDim} />
                <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{renderEvt(x.k, "", x.p, lang, t, p.gender === "kadın")}</Text>
                {x.git ? <Text style={{ color: C.goldDim, fontSize: 12 }}>{rtl ? "‹" : "›"}</Text> : null}
              </Pressable>
            ))}
          </View>
        );
      })()}

      {/* Ay sonu notu (pusula 2.4, çığır Sütun 1): oturumu kapatan tek satır — yaklaşan gerçek bir şey; kaçırılan bir şey yok */}
      {!p.dead && (() => {
        if (!not) return null;
        return (
          <View style={{ marginHorizontal: 14, marginTop: 6, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 7 }}>
            <GameIcon name="hourglass" size={11} color={C.goldDim} />
            <Text numberOfLines={2} style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentDim, lineHeight: 22 }}>{renderEvt(not.k, "", not.p, lang, t, p.gender === "kadın")}</Text>
          </View>
        );
      })()}

      {/* Ay-içi mikro an — atlanabilir küçük seçim (yok sayılırsa ertesi ay kaybolur) */}
      {!p.dead && state.micro && (() => {
        const m = state.micro!;
        return (
          <View style={{ marginBottom: 10, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(126,138,106,0.45)", backgroundColor: "rgba(126,138,106,0.08)" }}>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment }}>{t("micro." + m.id + ".x")}</Text>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 8 }}>
              {([0, 1] as const).map((c) => {
                const dis = m.id === "cirak_tabla" && c === 1 && p.money < 2;
                return (
                <Pressable key={c} disabled={dis} accessibilityRole="button" accessibilityLabel={t("micro." + m.id + ".c" + c)} accessibilityState={{ disabled: dis }} onPress={() => { hap("selection"); playEffect(panelSecimEfekti("micro")); apply((s) => resolveMicro(s, c)); }} style={{ minHeight: 44, justifyContent: "center", flex: 1, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", backgroundColor: "rgba(201,168,76,0.08)", opacity: dis ? 0.4 : 1 }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 0.5, textAlign: "center" }}>{t("micro." + m.id + ".c" + c)}</Text>
                </Pressable>
                );
              })}
            </View>
          </View>
        );
      })()}

      {/* Kan Defteri — nesiller aşan dava destanı sahnesi (panoda bekler) */}
      {!p.dead && state.bloodline?.scene && !state.saga?.scene && (() => { // iki destan paneli aynı anda değil: kan defteri sahnesi Kül Yemini'nin ardından gelir (sahne bekler)
        const sc = state.bloodline!.scene!;
        const n = BL_CHOICES[sc] || 2;
        return (
          <View style={{ marginBottom: 10, padding: 12, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(168,52,52,0.6)", backgroundColor: "rgba(168,52,52,0.08)" }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <GameIcon name="skull" size={13} color={C.blood} />
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.blood }}>{buyuk(t("bl.title"), lang)}</Text>
            </View>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("bl." + sc + ".x")}</Text>
            <View style={{ gap: 7, marginTop: 10 }}>
              {Array.from({ length: n }, (_, c) => {
                const need = BL_COST[sc]?.[c] || 0;
                const dis = need > 0 && p.money < need;
                return (
                  <Pressable key={c} disabled={dis} accessibilityRole="button" accessibilityLabel={t("bl." + sc + ".c" + c) + (SAHNE_CAN[sc + ":" + c] ? `. ${t("char.health")} −${Math.min(SAHNE_CAN[sc + ":" + c], Math.max(0, Math.round(p.health) - 1))}` : "")} accessibilityState={{ disabled: dis }} onPress={() => { hap("heavy"); playEffect(panelSecimEfekti("kan")); apply((s) => resolveBloodline(s, c as 0 | 1 | 2)); }} style={{ minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.4)", backgroundColor: "rgba(168,52,52,0.06)", opacity: dis ? 0.4 : 1 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 0.5 }}>{t("bl." + sc + ".c" + c)}</Text>
                    {SAHNE_CAN[sc + ":" + c] ? <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.ember, marginTop: 3 }}>{t("char.health")} −{Math.min(SAHNE_CAN[sc + ":" + c], Math.max(0, Math.round(p.health) - 1))}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })()}

      {/* Kül Yemini — nesiller aşan destan sahnesi (panoda bekler; acele ettirmez) */}
      {!p.dead && state.saga?.scene && (() => {
        const sc = state.saga!.scene!;
        const n = SAGA_CHOICES[sc] || 3;
        return (
          <View style={{ marginBottom: 10, padding: 12, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(201,168,76,0.65)", backgroundColor: "rgba(201,168,76,0.10)" }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <GameIcon name="scroll" size={13} color={C.gold} />
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.gold }}>{buyuk(t("saga.title"), lang)}</Text>
            </View>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("saga." + sc + ".x")}</Text>
            <View style={{ gap: 7, marginTop: 10 }}>
              {Array.from({ length: n }, (_, c) => {
                const need = SAGA_COST[sc]?.[c] || 0;
                const dis = need > 0 && p.money < need;
                return (
                  <Pressable key={c} disabled={dis} accessibilityRole="button" accessibilityLabel={t("saga." + sc + ".c" + c) + (SAHNE_CAN[sc + ":" + c] ? `. ${t("char.health")} −${Math.min(SAHNE_CAN[sc + ":" + c], Math.max(0, Math.round(p.health) - 1))}` : "")} accessibilityState={{ disabled: dis }} onPress={() => { hap("selection"); playEffect(panelSecimEfekti("destan")); apply((s) => resolveSaga(s, c as 0 | 1 | 2)); }} style={{ minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", backgroundColor: "rgba(201,168,76,0.07)", opacity: dis ? 0.4 : 1 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 0.5 }}>{t("saga." + sc + ".c" + c)}</Text>
                    {SAHNE_CAN[sc + ":" + c] ? <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.ember, marginTop: 3 }}>{t("char.health")} −{Math.min(SAHNE_CAN[sc + ":" + c], Math.max(0, Math.round(p.health) - 1))}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })()}

      {/* Divan arzuhali — taç sahibine huzura çıkan dilekçeci (yok sayılırsa ertesi ay düşer) */}
      {!p.dead && p.crowned && state.divan && (() => {
        const d = state.divan!;
        const NEED: Record<string, number> = { su_kavgasi: 100, sinir_haraci: 120, genc_mucit: 150, iki_imam: 200, kayip_kervan: 130, sel_bendi: 140, sahte_tanik: 110, kuru_kuyu: 120, mukerrer_bac: 100, yanik_koy: 160, hekim_ucreti: 120, degirmen_kavgasi: 90, veba_soylenti: 130, koprucu_borcu: 110, gece_bekcisi: 100 };
        return (
          <View style={{ marginBottom: 10, padding: 11, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.55)", backgroundColor: "rgba(201,168,76,0.10)" }}>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, marginBottom: 5 }}>
              <GameIcon name="crown" size={13} color={C.gold} />
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.gold }}>{buyuk(t("divan.title"), lang)}</Text>
            </View>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment }}>{t("divan." + d.id + ".x")}</Text>
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 8 }}>
              {([0, 1] as const).map((c) => {
                const dis = c === 0 && NEED[d.id] != null && p.money < NEED[d.id];
                return (
                <Pressable key={c} disabled={dis} accessibilityRole="button" accessibilityLabel={t("divan." + d.id + ".c" + c)} accessibilityState={{ disabled: dis }} onPress={() => { hap("selection"); playEffect(panelSecimEfekti("divan")); apply((s) => resolveDivan(s, c)); }} style={{ minHeight: 44, justifyContent: "center", flex: 1, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", backgroundColor: "rgba(201,168,76,0.12)", opacity: dis ? 0.4 : 1 }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 0.5, textAlign: "center" }}>{t("divan." + d.id + ".c" + c)}</Text>
                </Pressable>
                );
              })}
            </View>
          </View>
        );
      })()}

      {/* Aktif işler şeridi — süreli sistemlerin kalan ayları (tezgâh, iltizam, kiler, rehin, nadas) */}
      {!p.dead && (() => {
        const chips: { icon: string; label: string }[] = [];
        if ((p.stall_until ?? 0) > state.turn) chips.push({ icon: "banner", label: applyParams(t("dash.fx.stall"), [(p.stall_until ?? 0) - state.turn]) });
        if ((p.iltizam_until ?? 0) > state.turn) chips.push({ icon: "scales", label: applyParams(t("dash.fx.iltizam"), [(p.iltizam_until ?? 0) - state.turn]) });
        if ((p.winter_stock_until ?? 0) > state.turn) chips.push({ icon: "wheat", label: applyParams(t("dash.fx.kiler"), [(p.winter_stock_until ?? 0) - state.turn]) }); // "0 ay" kalan kiler gösterilmez
        if (p.horse_pawn) chips.push({ icon: "hourglass", label: applyParams(t("dash.fx.rehin"), [Math.max(0, p.horse_pawn.until - state.turn)]) });
        const fal = (p.properties || []).find((pr) => pr.fallow_until !== undefined);
        if (fal) chips.push({ icon: "leaf", label: applyParams(t("dash.fx.nadas"), [Math.max(0, (fal.fallow_until ?? 0) - state.turn)]) });
        // Yoldaşların akşamı: yaşlanan kedi/köpek sessizce hatırlatılır — veda sürpriz olmasın
        if (p.pet?.old) chips.push({ icon: "wool", label: applyParams(t("dash.fx.petOld"), [p.pet.n]) });
        if (p.dog?.old) chips.push({ icon: "sheep", label: applyParams(t("dash.fx.dogOld"), [p.dog.n]) });
        // Ufukta: yaklaşan güzel şeyler — beklenti oyuncuyu yarınki aya çağırır
        if ((p.dowry_chest || 0) > 0 && p.child_meta?.length) {
          const yakin = p.child_meta.map((cm) => 216 - (state.turn - cm.born)).filter((k) => k > 0).sort((a, b) => a - b)[0];
          if (yakin !== undefined) chips.push({ icon: "gems", label: yakin >= 12 ? applyParams(t("dash.fx.ceyizYil"), [Math.ceil(yakin / 12)]) : applyParams(t("dash.fx.ceyizAy"), [yakin]) });
        }
        if ((p.properties || []).some((pr) => pr.type === "bag") && (p.sira_gunu_year ?? -1) !== Math.floor(state.turn / 12)) {
          const kalanBag = cal.month_no <= 8 ? 9 - cal.month_no : cal.month_no === 12 ? 9 : 0;
          if (kalanBag > 0) chips.push({ icon: "amphora", label: applyParams(t("dash.fx.bagbozumu"), [kalanBag]) });
        }
        if (cal.season === "Sonbahar" && (p.winter_stock_until ?? 0) < state.turn) chips.push({ icon: "wheat", label: t("dash.fx.kisBos") });
        if (!chips.length) return null;
        return (
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {chips.map((c, i) => (
              <View key={i} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, paddingVertical: 4, paddingHorizontal: 9, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.3)", backgroundColor: "rgba(201,168,76,0.06)" }}>
                <GameIcon name={c.icon} size={11} color={C.goldDim} />
                <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentMuted }}>{c.label}</Text>
              </View>
            ))}
          </View>
        );
      })()}

      {/* Kervan yolculuğu (bağlam) — çok-adımlı rota ilerlemesi */}
      {!p.dead && state.caravan?.route && (
        <Pressable onPress={() => { hap("tap"); router.push("/oyun/pazar"); }} style={{ marginBottom: 10, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(224,90,48,0.4)", backgroundColor: "rgba(224,90,48,0.08)" }}>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
            <GameIcon name="camel" size={14} color={C.ember} />
            <Text style={{ flex: 1, fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.ember }}>{buyuk(t("dash.caravan"), lang)}</Text>
            <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>{(state.caravan.step ?? 0)}/{state.caravan.route.length - 1}</Text>
          </View>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", alignItems: "center", gap: 2, marginTop: 5 }}>
            {state.caravan.route.map((stop, i) => {
              const cur = i === (state.caravan!.step ?? 0); const done = i < (state.caravan!.step ?? 0);
              return (
                <View key={i} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 2 }}>
                  {i > 0 && <Text style={{ color: done ? C.ember : C.border, fontSize: 12, marginHorizontal: 1 }}>→</Text>}
                  {cur && <GameIcon name="camel" size={10} color={C.ember} />}
                  <Text style={{ fontFamily: cur ? F.display : F.serif, fontSize: cur ? 12 : 12, color: cur ? C.ember : done ? C.parchmentMuted : C.parchmentDim }}>{placeName(stop, lang)}</Text>
                </View>
              );
            })}
          </View>
        </Pressable>
      )}

      {/* Aktif hikâye çağrısı */}
      {!p.dead && state.story?.active && (
        <Pressable onPress={() => router.push("/oyun/hikayeler")} style={{ marginBottom: 10, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", backgroundColor: "rgba(201,168,76,0.08)", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
          <GameIcon name="roman" size={16} color={C.gold} />
          <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment }}>{t("dash.storyCta")}</Text>
          <Text style={{ color: C.gold, fontFamily: F.display, fontSize: 13 }}>{rtl ? "‹" : "›"}</Text>
        </Pressable>
      )}

      </GameSheet>
    </View>
  );
}
