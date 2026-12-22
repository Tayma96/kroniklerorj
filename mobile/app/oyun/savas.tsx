import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { SansDokumu } from "../../lib/sans-etiketi";
import { useState, useRef, useEffect } from "react";
import { View, Text, ScrollView, useWindowDimensions, BackHandler, AppState, InteractionManager } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useGame } from "../../lib/store";
import { ArmyFront } from "../../lib/army-ui";
import { buyItem, buyPrice, ENCOUNTERS, efsaneAcik, efsaneSohretSarti, combatPower, armorDefense, weaponClass, hasShield, shieldBlockChance, applyBattleOutcome, guncelRakip, rakipTanima, TANI_PAY, efsaneSilsile, SIRADAN_SOHRET_TAVAN, YARA_ESIK, yaraKorumasizGirer, nemesisEncounter, applyNemesisOutcome, reconcileNemesis, reconcileCost, diyetBedeli, diyetSansi, diyetOde, kisiProfil, trainCombat, trainCost, startBattleAttempt, inflationFactor, hireGuard, dismissGuards, retinueHireCost, retinueWage, RETINUE_MAX, inJail, Encounter, applyYuzlesme, yuzlesmeHarac, yuzlesmeKese, YUZLESME_YARA, settleBattlePending, noteBattleHp, encounterMinAge, tekeTek, duelPower, sporKarsilasma, dovusOdulu } from "../../lib/game";
import { YZ_SECIMLER, YzCozum, YzSecim, yzTuru, yzSans, yzOran, yzCoz, yzUygula, yzDurKey, yzHaracRed } from "../../lib/yuzlesme";
import { startBattle, stepBattle, battleMoveCost, recoverAmount, battleWins, oddsYeter, ODDS_ORNEK, enemyMaxHp, encounterWeapon, foeHabit, eliBos, MOVES, STANCES, BattleState, Move, Stance, CbLogEntry } from "../../lib/combat";
import { YaraYolu, YaraKarti } from "../../lib/yara-ui";
import { DuelArena } from "../../lib/duel-arena";
import { playCoin, playVictory, playWarDrum, playClash, playDefeat, playBeast, playThud } from "../../lib/sound";
import { anlat, AnlatimYuvasi } from "../../lib/anlar";
import { useTamEkran } from "../../lib/tam-ekran";
import { GameIcon } from "../../lib/icons";
import { C, F } from "../../lib/theme";
import { useI18n, yuzdeL, applyParams, kucukHarf } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { FloatingNumber, Slash } from "../../lib/fx";
import { BackLabel, PageHeader, ProgressBar, ScreenFresk } from "../../lib/ui";


const ODDS_KARE = 4; // bir karede en çok kaç deneme dövüşü oynanır (düşük telefonda ~20 ms; dokunuş araya girer)
const ODDS_CACHE = new Map<string, Record<string, number>>(); // oyuncu-dövüş anahtarı → kart tahminleri (en çok 8 kayıt)

/** Dar sütundaki hamle/duruş adı: satırda uzun bir ad varsa hepsi iki satırlık yer tutar, böylece alttaki sayılar hizada kalır. */
function DarEtiket({ metin, renk, uzun, tek = false }: { metin: string; renk: string; uzun: boolean; tek?: boolean }) {
  return <View style={{ minHeight: uzun && !tek ? 34 : 18, justifyContent: "center" }}>
    <Text numberOfLines={2} style={{ fontFamily: uzun ? F.serif : F.display, fontSize: 13, lineHeight: 17, color: renk, textAlign: "center" }}>{metin}</Text>
  </View>;
}

export default function Savas() {
  const insets = useSafeAreaInsets(); const router = useRouter();
  const { width: winW, height: winH } = useWindowDimensions();
  const kisa = winH < 760; // kısa ekran: dövüşte arena alçalır, kimlik ve kuşam satırı arenanın altına iner
  const { state, apply } = useGame();
  const { t, tg, lang, rtl } = useI18n();
  const yon = rtl ? "row-reverse" as const : "row" as const;
  const [diyetAcik, setDiyetAcik] = useState(false);
  // i18n anahtarı yoksa encounter'ın kendi (TR) verisini kullan.
  const gt = (key: string, fb: string) => { const v = t(key); return v === key ? fb : v; };
  // Savaş log'u (combat.ts'ten dile bağımsız {k,p}) render anında çevrilir: { mv } → hamle adı, { lk } → alt-anahtar.
  // Hayvan karşılaşmasında hamle adları hayvana göre: oyuncu "Vur / Yana sıçra / Üstüne yürü", hayvan "Atılma / Dolanma / Çöküş".
  const mvAd = (m: Move, kim: "sen" | "o"): string => yzTuru(encId) === "hayvan" && m !== "toparlan" ? t(`cb.${kim === "sen" ? "hv" : "hve"}.${m}`) : t("cb." + m);
  const renderCb = (e: CbLogEntry): string =>
    applyParams(t(e.k), (e.p || []).map((x, i): string | number => {
      if (x && typeof x === "object") return "mv" in x ? mvAd(x.mv, i === 2 ? "o" : "sen") : t(x.lk);
      return x;
    }));
  const [bs, setBs] = useState<BattleState | null>(null);
  useTamEkran(!!bs);
  const [stance, setStance] = useState<Stance>("dengeli");
  const [encId, setEncId] = useState<string>("");
  const [applied, setApplied] = useState(false);
  const [floats, setFloats] = useState<{ id: number; value: string; color: string; left: number; top: number }[]>([]);
  const [slashKey, setSlashKey] = useState(0);
  // Yüzleşme: dövüşten önce 4 seçenek (ay hakkı girişte yandı; sonuç kavga ya da kavgasız kapanış)
  const [yz, setYz] = useState<{ e: Encounter; rng: number } | null>(null);
  const [yzC, setYzC] = useState<YzCozum | null>(null);
  const [fleeAsk, setFleeAsk] = useState(false); // dövüş ortasında "meydandan çekil" onayı (geri tuşu da buraya düşer)
  const [fledNotice, setFledNotice] = useState(false); // yarım kalmış dövüş çekilme sayıldı
  const fid = useRef(0);
  // Geri tuşu / ekrandan çıkış / arka plan dinleyicileri en güncel dövüşü okusun diye.
  const live = useRef<{ bs: BattleState | null; applied: boolean; yz: boolean; yzC: YzCozum | null; encId: string }>({ bs: null, applied: false, yz: false, yzC: null, encId: "" });
  live.current = { bs, applied, yz: !!yz, yzC, encId };
  // Yüzleşmeden çıkış: çözülmüş kavgasız sonuç (söz, haraç, kaçış) olduğu gibi yazılır; karar verilmemişse ya da kavga
  // çıkmışsa meydandan çekilme bedeli uygulanır.
  const yzCikis = (L: typeof live.current) => {
    const k = L.yzC && !L.yzC.kavga ? L.yzC.kapanis : undefined; const id = L.encId;
    if (k) apply((s) => applyYuzlesme(s, id, k)); else apply((s) => settleBattlePending(s));
  };
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  // Sonucu kayda yazan tek yol: zafer/yenilgi (dövüş bittiyse) ya da çekilme (yarıdaysa). Ses ve titreşim yalnız ekranda.
  const commitOutcome = (b: BattleState, id: string, sesli: boolean) => {
    if (sesli) { if (b.won) playVictory(); else playDefeat(); }
    if (id === "nemesis") apply((s) => applyNemesisOutcome(s, b.won, b.playerHp));
    else apply((s) => applyBattleOutcome(s, id, b.won, b.playerHp));
  };
  // Açılışta yarım kalmış (uygulama kapanmış) dövüş varsa çekilme olarak kapanır ve oyuncuya söylenir.
  useEffect(() => {
    if (state?.player.battle_pending && !live.current.bs && !live.current.yz) { apply((s) => settleBattlePending(s)); setFledNotice(true); }
    // Ekrandan herhangi bir yolla çıkılırsa sonuç silinmez: biten dövüş yazılır, yarım dövüş çekilme sayılır.
    return () => {
      const L = live.current;
      if (L.applied) return;
      if (L.bs?.over) commitOutcome(L.bs, L.encId, false);
      else if (L.bs) apply((s) => settleBattlePending(s, L.bs!.playerHp));
      else if (L.yz) yzCikis(L);
    };
  }, []);
  // Android geri tuşu: biten dövüşte sonucu yazar; süren dövüşte çekilme onayını açar; yüzleşmede çekilme sayılır.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const L = live.current;
      if (L.bs && !L.applied) {
        if (L.bs.over) { commitOutcome(L.bs, L.encId, true); setApplied(true); setBs(null); }
        else setFleeAsk((x) => !x);
        return true;
      }
      if (L.yz) { yzCikis(L); setApplied(true); setYz(null); setYzC(null); return true; }
      return false;
    });
    return () => sub.remove();
  }, []);
  // Uygulama arka plana düşerse: biten dövüş yazılır, süren dövüşün kalan canı kayda not edilir (kapanırsa bu canla çekilme).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st !== "background" && st !== "inactive") return;
      const L = live.current;
      if (!L.bs || L.applied) return;
      if (L.bs.over) { commitOutcome(L.bs, L.encId, false); setApplied(true); setBs(null); }
      else { const hp = L.bs.playerHp; apply((s) => noteBattleHp(s, hp)); }
    });
    return () => sub.remove();
  }, []);
  // Kart tahmini: aynı motorla, kayda dokunmadan kısa simülasyon (oyuncu değişmedikçe yeniden hesaplanmaz).
  const oddsPlayer = state?.player;
  // Yalnız dövüşü etkileyen alanlar değişince yeniden hesaplanır (talim/maiyet/kuşam/can); düşük cihazda her apply'da değil.
  const oddsKey = oddsPlayer ? JSON.stringify([Math.round(oddsPlayer.health), oddsPlayer.stats, oddsPlayer.skills?.combat, oddsPlayer.equipped, oddsPlayer.equipped_q, oddsPlayer.retinue, oddsPlayer.perks, oddsPlayer.fame, oddsPlayer.inventory?.bicak, oddsPlayer.injuries?.length, oddsPlayer.faction, oddsPlayer.dead, oddsPlayer.childhood, oddsPlayer.temperament, state?.story?.nemesis?.power, state ? ENCOUNTERS.map((e) => rakipTanima(state, e.id)).join("") : ""]) : "";
  // Ekranı bloklamasın: geçiş animasyonu bittikten sonra, karşılaşma başına bir kare ayrılarak hesaplanır; aynı oyuncu
  // durumu için modül önbelleğinden döner (ekrana yeniden girişte tekrar hesap yok). Etiket hazır olunca görünür.
  const [odds, setOdds] = useState<Record<string, number>>(() => ODDS_CACHE.get(oddsKey) || {});
  useEffect(() => {
    // Biten kartlar önbelleğe tek tek yazılır: ekrandan yarıda çıkılırsa kaldığı karttan sürer.
    const m: Record<string, number> = ODDS_CACHE.get(oddsKey) || {};
    setOdds({ ...m });
    if (!oddsPlayer || oddsPlayer.dead || !state) return;
    const pl = oddsPlayer;
    const list: Encounter[] = ENCOUNTERS.filter((e) => efsaneAcik(pl, e)).map((e) => guncelRakip(state, e)); // seni tanıyan rakip güçlüdür: şans buna göre
    const ne = nemesisEncounter(state); if (ne) list.push(ne);
    const eksik = list.filter((e) => m[e.id] === undefined);
    if (!eksik.length) return;
    if (!ODDS_CACHE.has(oddsKey)) { ODDS_CACHE.set(oddsKey, m); if (ODDS_CACHE.size > 8) ODDS_CACHE.delete(ODDS_CACHE.keys().next().value!); }
    let iptal = false; let zaman: ReturnType<typeof setTimeout> | undefined;
    // Örnek uyarlanır (oddsYeter): sonuç açıksa kısa, oran bir etiket sınırına yakınsa uzun. Etiket ancak örnek bitince görünür: ekranda zıplamaz.
    const adim = (i: number, n: number, kazanan: number) => {
      if (iptal || i >= eksik.length) return;
      const toplam = kazanan + battleWins(pl, eksik[i], n, n + ODDS_KARE), son = n + ODDS_KARE;
      if (son % ODDS_ORNEK || !oddsYeter(toplam, son)) { zaman = setTimeout(() => adim(i, son, toplam), 0); return; }
      m[eksik[i].id] = toplam / son;
      setOdds({ ...m });
      zaman = setTimeout(() => adim(i + 1, 0, 0), 0);
    };
    const is = InteractionManager.runAfterInteractions(() => adim(0, 0, 0));
    return () => { iptal = true; is.cancel(); if (zaman) clearTimeout(zaman); };
  }, [oddsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!state) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const p = state.player;
  const pw = combatPower(p);
  const tooWeak = p.health < 15; // ağır yaralıyken dövüşe girilemez (1 canla 20 canlıymış gibi savaşma tutarsızlığı)
  const foughtThisMonth = p.battle_turn === state.turn; // bu ay bir kez dövüşüldü — para/beceri/itibar farmı önlenir (work/war ile aynı kapı)
  const canFight = p.age >= 13 && !p.dead && !tooWeak && !foughtThisMonth && !inJail(p);
  const ORAN_RENK = { iyi: C.sage, orta: C.gold, zor: C.ember, cokzor: C.blood } as const;

  const nemEnc = nemesisEncounter(state);
  // Hasım gerçek bir kişiyse adı her dilde kendi adıyla; kanlı hasımsa kimin kanı için geldiği
  const nem = state.story?.nemesis;
  const nemAdi = nem ? (nem.id ? kisiProfil(state, nem.id, lang)?.npc.name : undefined) || nem.name : "";
  const nemTitle = applyParams(t("cb.nemTitle"), [nemAdi]);
  const yakAdi = (yak: string | undefined, olenG?: string) => kucukHarf(t("kan.yak." + (yak || "kardes") + (yak === "baba" || yak === "anne" ? "" : olenG === "kadın" ? ".k" : ".e")), lang);
  const nemOlen = nem?.olen ? kisiProfil(state, nem.olen, lang) : null;
  // Ay hakkı girişte yanar (çekirdek kilidi): kaybederken ekrandan kaçıp bedelsiz tekrar denenemez.
  const begin = (id: string) => {
    const ham = id === "nemesis" ? nemEnc : ENCOUNTERS.find((x) => x.id === id);
    const e = ham && guncelRakip(state, ham);
    if (!e) return;
    apply((s) => {
      const next = startBattleAttempt(s, id);
      if (next.player.battle_turn !== s.turn || next.player.battle_pending?.id !== id) return s; // kapı motorda: yaş, can, zindan, efsane, ay hakkı
      const enc = { ...e, title: id === "nemesis" ? nemTitle : gt("enc." + e.id + ".t", e.title) };
      const rng = s.rng_state ?? s.seed;
      setEncId(id); playWarDrum(); anlat("savas"); // hayat başına bir kez anlatıcı
      if (id !== "nemesis" && yzTuru(id)) { setYz({ e: enc, rng }); setYzC(null); } // önce yüzleşme
      else setBs(startBattle(s.player, enc, rng));
      setApplied(false); setFloats([]); setFleeAsk(false); setFledNotice(false);
      return next;
    });
  };
  const beginNemesis = () => begin("nemesis");
  // Seçim bir kez çözülür (zar yüzleşmenin kendi dalından); sonuç ekranda okunur, sonra kavgaya ya da yola.
  const yzSec = (secim: YzSecim) => {
    if (!yz || yzC) return;
    const c = yzCoz(state, yz.e, secim, yz.rng);
    hap(c.sonuc === "basarisiz" ? "advance" : "tap");
    if (secim === "saldir" || secim === "gard" || (c.kavga && c.sonuc === "basarisiz")) playClash();
    setYzC(c);
  };
  const yzBitir = () => {
    if (!yz || !yzC) return;
    if (yzC.kavga) setBs(yzUygula(startBattle(p, yz.e, yz.rng), yzC));
    else if (yzC.kapanis) { const k = yzC.kapanis; const id = encId; apply((s) => applyYuzlesme(s, id, k)); setApplied(true); }
    setYz(null); setYzC(null);
  };
  // Haracı geri çevir: konuşma kavgaya döner, dövüş düz başlar.
  const yzRed = () => { if (!yz || !yzC) return; hap("advance"); playClash(); setBs(yzUygula(startBattle(p, yz.e, yz.rng), yzHaracRed(yzC))); setYz(null); setYzC(null); };
  const play = (mv: Move) => {
    if (!bs || bs.over) return;
    const next = stepBattle(bs, p, mv, stance);
    const dE = Math.round(bs.enemyHp - next.enemyHp);
    const dY = Math.round(bs.playerHp - next.playerHp);
    const adds: { id: number; value: string; color: string; left: number; top: number }[] = [];
    if (dE > 0) adds.push({ id: fid.current++, value: `-${dE}`, color: C.ember, left: Math.min(winW - 24, 460) * 0.72, top: 112 });
    if (dY > 0) adds.push({ id: fid.current++, value: `-${dY}`, color: C.blood, left: Math.min(winW - 24, 460) * 0.18, top: 112 });
    if (dE > 0) setSlashKey((k) => k + 1);
    // Ses kim vurduğuna göre: hayvan pençesi tehlike vurgusu, silahsız darbe tok, çelik çeliğe kılıç.
    const hayvan = yzTuru(encId) === "hayvan";
    const silahli = !!p.equipped?.silah || (p.inventory["bicak"] || 0) > 0;
    if (dY > 0 && hayvan) playBeast();
    else if (dY > 0 && !hayvan) playClash();
    else if (dE > 0) { if (silahli) playClash(); else playThud(); }
    if (adds.length) {
      setFloats((f) => [...f.slice(-3), ...adds]);
      hap(dY > 0 ? "advance" : "tap");
      shake.value = withSequence(withTiming(-7, { duration: 45 }), withTiming(7, { duration: 45 }), withTiming(-4, { duration: 40 }), withTiming(0, { duration: 40 }));
    }
    setBs(next);
  };
  const finish = () => {
    if (bs && !applied) { commitOutcome(bs, encId, true); setApplied(true); }
    setBs(null); setFleeAsk(false);
  };
  // Meydandan çekil: aldığın yaralar kalır, bedel (kese/sıyrık/şeref) yazılır, ölüm yok.
  const flee = () => {
    if (!bs || bs.over || applied) return;
    const hp = bs.playerHp;
    hap("advance"); playDefeat();
    apply((s) => settleBattlePending(s, hp));
    setApplied(true); setBs(null); setFleeAsk(false);
  };
  const keseMetni = (id: string): string => { const kese = yuzlesmeKese(state, id); return kese > 0 ? applyParams(t("yz.etki.kese"), [kese]) : t("yz.etki.keseBos"); };
  const fleeCost = (): string => {
    const tur = yzTuru(encId);
    if (tur === "eskiya") return keseMetni(encId);
    if (tur === "hayvan") return applyParams(t("yz.etki.yara"), [YUZLESME_YARA]);
    if (tur === "duello") return t("yz.etki.seref");
    return t(encId === "nemesis" ? "cb.fleeCost.nemesis" : sporKarsilasma(encId) ? "cb.fleeCost.spor" : "cb.fleeCost.meydan");
  };

  // Yüzleşme ekranı: durum + 4 seçenek → sonuç anlatısı ve etkisi
  if (yz && !bs) {
    const tur = yzTuru(yz.e.id) || "eskiya";
    const etkiler: { icon: string; metin: string; renk: string }[] = [];
    if (yzC) {
      const k = yzC.etki || {};
      if (k.dusmanPay) etkiler.push({ icon: "skull", metin: `${t("yz.rakip")} −${Math.round(enemyMaxHp(yz.e) * -k.dusmanPay)}`, renk: C.ember });
      if (k.can) etkiler.push({ icon: "healing", metin: `${t("cb.you")} −${Math.abs(k.can)}`, renk: C.blood });
      if (k.nefes) etkiler.push({ icon: "hourglass", metin: `${t("war.breath")} ${k.nefes > 0 ? "+" : "−"}${Math.abs(k.nefes)}`, renk: k.nefes > 0 ? C.sage : C.ember });
      if (k.ustunluk) etkiler.push({ icon: "star", metin: t("yz.ustunluk"), renk: C.gold });
      if (yzC.kapanis === "kac_bedel" && tur === "eskiya") etkiler.push({ icon: "coins", metin: keseMetni(yz.e.id), renk: C.ember });
      if (yzC.kapanis === "kac_bedel" && tur === "hayvan") etkiler.push({ icon: "healing", metin: applyParams(t("yz.etki.yara"), [YUZLESME_YARA]), renk: C.blood });
      if ((yzC.kapanis === "kac" || yzC.kapanis === "kac_bedel") && tur === "duello") etkiler.push({ icon: "banner", metin: t("yz.etki.seref"), renk: C.blood });
    }
    return (
      <ScreenFresk style={{ paddingTop: insets.top }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: insets.bottom + 100 }}>
          <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 2, color: C.ember, textAlign: "center", textTransform: "uppercase", textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 6 }}>{t("yz.baslik")}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 22, color: C.parchment, textAlign: "center", marginTop: 6 }}>{yz.e.title}</Text>
          <AnlatimYuvasi />
          <Text style={{ fontFamily: F.serifItalic, fontSize: 17, color: C.parchment, lineHeight: 26, marginTop: 14, marginBottom: 18, textAlign: "center" }}>{t(yzDurKey(yz.e.id, yz.rng))}</Text>
          {!yzC ? (
            <>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.parchmentMuted, marginBottom: 8, textTransform: "uppercase" }}>{t("yz.soru")}</Text>
              {YZ_SECIMLER.map((o) => {
                const oran = yzOran(yzSans(state, yz.e, o.id));
                return (
                  <Pressable key={o.id} onPress={() => yzSec(o.id)} accessibilityRole="button" accessibilityLabel={`${o.harf}. ${t(`yz.${tur}.${o.id}`)}. ${t("yz.oran." + oran)}`} style={{ flexDirection: yon, alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 8, borderRadius: 6, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.card }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: "rgba(201,168,76,0.6)", alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ fontFamily: F.display, fontSize: 15, color: C.gold }}>{o.harf}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: yon, alignItems: "center", gap: 6 }}>
                        <GameIcon name={o.icon} size={13} color={C.gold} />
                        <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, flex: 1 }}>{t(`yz.${tur}.${o.id}`)}</Text>
                        <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 0.5, color: ORAN_RENK[oran] }}>{t("yz.oran." + oran)}</Text>
                      </View>
                      <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted, lineHeight: 21, marginTop: 3 }}>{t(`yz.${tur}.${o.id}.d`)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </>
          ) : (
            <View style={{ borderRadius: 6, borderWidth: 1, borderColor: yzC.sonuc === "basarisiz" ? "rgba(168,52,52,0.6)" : yzC.sonuc === "basari" ? "rgba(201,168,76,0.6)" : C.borderHi, backgroundColor: C.card, padding: 16 }}>
              <View style={{ flexDirection: yon, alignItems: "center", gap: 6, marginBottom: 8 }}>
                <GameIcon name={YZ_SECIMLER.find((o) => o.id === yzC.secim)?.icon || "crossed-swords"} size={13} color={C.gold} />
                <Text style={{ fontFamily: F.display, fontSize: 14, color: C.gold }}>{t(`yz.${tur}.${yzC.secim}`)}</Text>
              </View>
              <Text style={{ fontFamily: F.serif, fontSize: 17, color: C.parchment, lineHeight: 26 }}>{t(yzC.metin)}</Text>
              {etkiler.length > 0 && (
                <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                  {etkiler.map((x, i) => (
                    <View key={i} style={{ flexDirection: yon, alignItems: "center", gap: 5, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 4, borderWidth: 1, borderColor: C.border }}>
                      <GameIcon name={x.icon} size={11} color={x.renk} />
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: x.renk }}>{x.metin}</Text>
                    </View>
                  ))}
                </View>
              )}
              {yzC.kapanis === "harac" ? (
                <View style={{ gap: 8, marginTop: 16 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("yz.harac.ode"), [yuzlesmeHarac(state, yz.e.id)])} onPress={yzBitir} style={{ minHeight: 48, justifyContent: "center", alignItems: "center", paddingHorizontal: 10, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(201,168,76,0.55)", backgroundColor: C.gold }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.inkOnGold, textAlign: "center" }}>{applyParams(t("yz.harac.ode"), [yuzlesmeHarac(state, yz.e.id)])}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={t("yz.harac.red")} onPress={yzRed} style={{ minHeight: 48, justifyContent: "center", alignItems: "center", paddingHorizontal: 10, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(168,52,52,0.7)", backgroundColor: "rgba(168,52,52,0.2)" }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.blood, textAlign: "center" }}>{t("yz.harac.red")}</Text>
                  </Pressable>
                </View>
              ) : (
              <Pressable accessibilityRole="button" accessibilityLabel={yzC.kavga ? t("yz.kavgaya") : t("yz.devam")} onPress={yzBitir} style={{ marginTop: 16, minHeight: 48, justifyContent: "center", borderRadius: 5, borderWidth: 1.5, borderColor: yzC.kavga ? "rgba(168,52,52,0.7)" : "rgba(201,168,76,0.55)", backgroundColor: yzC.kavga ? "rgba(168,52,52,0.2)" : C.gold, alignItems: "center" }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: yzC.kavga ? C.blood : C.inkOnGold }}>{yzC.kavga ? t("yz.kavgaya") : t("yz.devam")}</Text>
              </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      </ScreenFresk>
    );
  }

  // Savaş ekranı
  if (bs) {
    // Kimlik (huy adı ve sözü) ve kuşam şeridi (silah arketipi · güç · zırh · kalkan bloğu): uzun ekranda başlıkta, kısa ekranda arenanın altında.
    const kimlik = (
          <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.blood, textAlign: "center", marginTop: 3 }}>
            <Text style={{ fontFamily: F.display, letterSpacing: 0.5, textTransform: "uppercase" }}>{gt("cb.kim." + encId, t("cb.arch." + bs.arch))}</Text> · {gt("cb.kimd." + encId, t("cb.archd." + bs.arch))}
          </Text>
    );
    const kusam = (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingBottom: 8 }}>
          {weaponClass(p) ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <GameIcon name="silah" size={11} color={C.ember} />
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.ember, textTransform: "uppercase" }}>{t("wc." + weaponClass(p))}</Text>
            </View>
          ) : null}
          <View accessible accessibilityLabel={`${t("cb.yourPower")} ${bs.pp ?? pw}${tekeTek(encId) && (p.retinue || 0) > 0 ? ". " + t("cb.teke") : ""}`} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><GameIcon name="crossed-swords" size={11} color={C.parchmentDim} /><Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentDim }}>{bs.pp ?? pw}</Text></View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><GameIcon name="shield" size={11} color={C.azure} /><Text style={{ fontFamily: F.display, fontSize: 13, color: C.azure }}>{armorDefense(p)}</Text></View>
          {hasShield(p) ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><GameIcon name="kite" size={11} color={C.sage} /><Text style={{ fontFamily: F.display, fontSize: 13, color: C.sage }}>{t("cb.block")} {yuzdeL(Math.round(shieldBlockChance(p, stance === "savunmaci") * 100), lang)}</Text></View>
          ) : null}
        </View>
    );
    // Niyet kararın dayanağıdır: cümlesi, okuma ihtimali ve rakibin huyu kaydırılan alanda değil, duruş düğmelerinin hemen üstünde ve her zaman tam görünür.
    const niyet = (() => {
      const shown = bs.intentShown ?? bs.enemyIntent;
      const caresiz = bs.enemyHp <= bs.enemyMax * 0.3;
      const okuma = yzOran(bs.readP ?? 0.5);
      const h = foeHabit(bs); const huyAdi = t("cb.huy.ad." + (caresiz ? "caresiz" : bs.arch));
      const huy = `${applyParams(t("cb.huy"), [huyAdi])} ${h ? applyParams(t("cb.huyPay"), [mvAd(h.cok, "o"), mvAd(h.az, "o")]) : t("cb.huyDenk")}`;
      const cumle = bs.intentAlt ? applyParams(t("cb.tel.belirsiz"), [mvAd(shown, "o"), mvAd(bs.intentAlt, "o")]) : yzTuru(encId) === "hayvan" ? t(`cb.tel.hayvan.${shown}`) : bs.desperate ? t(`cb.tel.caresiz.${shown}`) : gt(`cb.tel.${encId}.${shown}`, t(`cb.tel.${bs.arch}.${shown}`));
      const ad = bs.intentAlt ? applyParams(t("cb.intentOr"), [mvAd(shown, "o"), mvAd(bs.intentAlt, "o")]) : mvAd(shown, "o");
      return (
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${t("cb.intent")} ${ad}. ${cumle} ${applyParams(t("cb.read"), [t("yz.oran." + okuma)])}. ${huy}`} style={{ marginBottom: 8, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", backgroundColor: "rgba(201,168,76,0.08)" }}>
          <View style={{ flexDirection: yon, alignItems: "flex-start", gap: 7 }}>
            <View style={{ marginTop: 3 }}><GameIcon name={bs.desperate ? "flame" : bs.intentAlt ? "hourglass" : MOVES.find((m) => m.id === shown)?.icon || "eye"} size={14} color={C.gold} /></View>
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: rtl ? "right" : "left" }}>{!bs.intentAlt && <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{ad} · </Text>}{cumle}</Text>
          </View>
          <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, marginTop: 3, textAlign: rtl ? "right" : "left" }}><Text style={{ fontFamily: F.display, fontSize: 12, color: ORAN_RENK[okuma] }}>{applyParams(t("cb.read"), [t("yz.oran." + okuma)])}</Text> · {huy}</Text>
        </View>
      );
    })();
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        {slashKey > 0 && <Slash key={slashKey} />}
        {/* Kısa ekranda sahne ve günlük kayar; duruş ve hamle düğmeleri her zaman altta ve görünür kalır. */}
        <View style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 6 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: kisa ? 8 : 12, paddingBottom: 4, minHeight: 48, justifyContent: "center" }}>
          {!bs.over && (
            <Pressable accessibilityRole="button" accessibilityLabel={t("cb.fleeTitle")} onPress={() => { hap("tap"); setFleeAsk((x) => !x); }} hitSlop={6} style={{ position: "absolute", left: 8, top: 4, minHeight: 44, minWidth: 64, justifyContent: "center", paddingHorizontal: 8, zIndex: 2 }}>
              <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.parchmentMuted }}>{t("cb.flee")}</Text>
            </Pressable>
          )}
          {bs.lethal ? <View style={{ position: "absolute", right: 12, top: 14, flexDirection: "row", alignItems: "center", gap: 4 }}><GameIcon name="skull" size={12} color={C.blood} /><Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.blood }}>{t("cb.lethal")}</Text></View> : null}
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.parchment, letterSpacing: 1, textAlign: "center", paddingHorizontal: 64 }}>{bs.enemyName}</Text>
          {!kisa && kimlik}
        </View>
        {!kisa && kusam}
        {/* Arena: Karagöz perdesi — iki tasvir, rakibin niyeti, can/nefes/üstünlük; tur sonucu canlanır */}
        <Animated.View style={[{ paddingHorizontal: 12, position: "relative" }, shakeStyle]}>
          <DuelArena bs={bs} youLabel={t("cb.you")} intentLabel={t("cb.intent")} breathLabel={`${t("war.breath")} · ${applyParams(t("war.momentum"), [bs.momentum || 0])}`} moveLabel={(m) => mvAd(m, "o")} orLabel={(a, b) => applyParams(t("cb.intentOr"), [mvAd(a, "o"), mvAd(b, "o")])} desperateLabel={t("cb.desperate")} pWeapon={weaponClass(p) ?? ((p.inventory["bicak"] || 0) > 0 ? "hizli" : "yumruk")} eWeapon={encounterWeapon(encId)} kisa={kisa} />
          {(bs.repetition || 0) >= 2 && <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.ember, textAlign: "center", marginTop: 4 }}>{t("war.predictable")}</Text>}
          {floats.map((f) => <FloatingNumber key={f.id} value={f.value} color={f.color} left={f.left} top={f.top} />)}
        </Animated.View>
        {kisa && <View style={{ marginTop: 8, gap: 6 }}>{kimlik}{kusam}</View>}
        <View style={{ marginTop: 8, paddingHorizontal: 16 }}>
          {[...bs.log].reverse().map((l, i) => (
            <Text key={i} style={{ fontFamily: F.serif, fontSize: 15, color: i === 0 ? C.parchment : C.parchmentMuted, lineHeight: 22, marginBottom: 5 }}>{renderCb(l)}</Text>
          ))}
        </View>
        </ScrollView>
        {/* Anlatı şeridi arenayı aşağı itmez: sahnenin alt kenarında, düğmelerin hemen üstünde kısa süre durur. */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}><AnlatimYuvasi dar /></View>
        </View>
        <View style={{ paddingHorizontal: 12, paddingTop: kisa ? 6 : 10, borderTopWidth: 1, borderTopColor: C.border, paddingBottom: insets.bottom + 10 }}>
          {bs.over ? (() => {
            const son = !bs.won && !bs.lethal && !applied ? applyBattleOutcome(state, encId, false, bs.playerHp) : null; // kayda yazılacak sonucun aynısı: oyuncu canını ve yolunu düğmeye basmadan görür
            const etiket = bs.won ? t("cb.claim") : bs.lethal ? t("cb.fate") : t("cb.bindWounds");
            return <>
              {son && <View style={{ marginBottom: 10, gap: 8 }}>
                <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 21, textAlign: "center" }}>{applyParams(t(sporKarsilasma(encId) ? "cb.sportHint" : "cb.downHint"), [Math.round(p.health), Math.round(son.player.health)])}{p.money > son.player.money ? " " + applyParams(t("cb.downKese"), [Math.round(p.money - son.player.money)]) : ""}</Text>
                <YaraYolu durum={son} once={finish} />
              </View>}
              <Pressable accessibilityRole="button" accessibilityLabel={etiket} onPress={finish} style={{ minHeight: 48, justifyContent: "center", paddingVertical: 15, borderRadius: 5, borderWidth: 1.5, borderColor: bs.won || !bs.lethal ? "rgba(201,168,76,0.55)" : "rgba(168,52,52,0.7)", backgroundColor: bs.won || !bs.lethal ? C.gold : "rgba(168,52,52,0.25)", alignItems: "center" }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: bs.won || !bs.lethal ? C.inkOnGold : C.blood, letterSpacing: 1.5 }}>{etiket}</Text>
              </Pressable>
            </>;
          })() : fleeAsk ? (
            <View accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: "center" }}>{t("cb.fleeTitle")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 8 }}>
                <GameIcon name="walk" size={13} color={C.ember} />
                <Text style={{ fontFamily: F.display, fontSize: 13, color: C.ember, flexShrink: 1 }}>{fleeCost()}</Text>
              </View>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, textAlign: "center", marginTop: 4, lineHeight: 21 }}>{t("cb.fleeWounds")}</Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${t("cb.fleeYes")}. ${fleeCost()}`} onPress={flee} style={{ flex: 1, minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.6)", backgroundColor: "rgba(168,52,52,0.14)" }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.blood }}>{t("cb.fleeYes")}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={t("cb.fleeNo")} onPress={() => { hap("tap"); setFleeAsk(false); }} style={{ flex: 1, minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(201,168,76,0.55)", backgroundColor: C.gold }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.inkOnGold }}>{t("cb.fleeNo")}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              {niyet}
              {/* Duruş seçimi: vuruş ve savunma çarpanı sabit; bedeli her hamlenin nefesinde (altta hamle düğmeleri de günceller) */}
              <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.serif, fontSize: kisa ? 13 : 14, lineHeight: kisa ? 17 : 19, color: C.parchmentMuted, marginBottom: 5, textAlign: rtl ? "right" : "left" }}><Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5 }}>{t("cb.stanceLabel")}</Text> · {t("cb.stanceHint." + stance)}</Text>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 6, marginBottom: kisa ? 6 : 10 }}>
                {STANCES.map((s) => {
                  const on = stance === s.id; const nefes = s.nefes > 0 ? `−${s.nefes}` : s.nefes < 0 ? `+${-s.nefes}` : "0";
                  return (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${t("cb.stance." + s.id)}: ${yuzdeL(Math.round(s.atk * 100), lang)} / ${yuzdeL(Math.round(s.def * 100), lang)} · ${t("war.breath")} ${nefes}`} accessibilityState={{ selected: on }} key={s.id} onPress={() => { hap("tap"); setStance(s.id); }} style={{ flex: 1, minHeight: 44, justifyContent: "center", alignItems: "center", paddingVertical: 7, borderRadius: 5, borderWidth: 1, borderColor: on ? "rgba(201,168,76,0.7)" : C.border, backgroundColor: on ? "#2E2413" : C.bg }}>
                      <DarEtiket metin={t("cb.stance." + s.id)} renk={on ? C.gold : C.parchmentMuted} uzun={STANCES.some((x) => t("cb.stance." + x.id).length > 7)} tek />
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 2, marginTop: 2 }}>
                        <GameIcon name="crossed-swords" size={8} color={C.parchmentDim} />
                        <Text style={{ fontFamily: F.serif, fontSize: winW < 350 ? 12.5 : 14, color: C.parchmentDim }}>{yuzdeL(Math.round(s.atk * 100), lang)}</Text>
                        <GameIcon name="shield" size={8} color={C.parchmentDim} />
                        <Text style={{ fontFamily: F.serif, fontSize: winW < 350 ? 12.5 : 14, color: C.parchmentDim }}>{yuzdeL(Math.round(s.def * 100), lang)}</Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 2, marginTop: 1 }}>
                        <GameIcon name="hourglass" size={9} color={s.nefes > 0 ? C.ember : s.nefes < 0 ? C.sage : C.parchmentDim} />
                        <Text style={{ fontFamily: F.serif, fontSize: winW < 350 ? 12.5 : 14, color: s.nefes > 0 ? C.ember : s.nefes < 0 ? C.sage : C.parchmentDim }}>{nefes}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 5 }}>
                {MOVES.map((m) => (
                  <Pressable accessibilityRole="button" accessibilityLabel={mvAd(m.id, "sen")} accessibilityState={{ disabled: !!(m.id === "toparlan" && (bs.breath ?? 100) >= (bs.breathMax ?? 100)) }} key={m.id} disabled={m.id === "toparlan" && (bs.breath ?? 100) >= (bs.breathMax ?? 100)} onPress={() => play(m.id)} style={{ minHeight: 44, opacity: m.id === "toparlan" && (bs.breath ?? 100) >= (bs.breathMax ?? 100) ? 0.45 : 1, flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 5, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.card }}>
                    <GameIcon name={m.icon} size={20} color={C.gold} />
                    <View style={{ marginTop: 5 }}><DarEtiket metin={mvAd(m.id, "sen")} renk={C.parchment} uzun={MOVES.some((x) => mvAd(x.id, "sen").length > 7)} /></View>
                    {/* Nefes bedeli: ikon + sayı (her dilde dar ekrana sığar); tam metin erişilebilirlik etiketinde */}
                    <View accessible accessibilityLabel={m.id === "toparlan" ? t("war.breath") : applyParams(t("war.cost"), [battleMoveCost(m.id, stance)])} style={{ flexDirection: "row", alignItems: "center", gap: 3, marginTop: 4 }}>
                      <GameIcon name="hourglass" size={10} color={(bs.breath ?? 100) < battleMoveCost(m.id, stance) ? C.ember : C.parchmentMuted} />
                      <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 15, color: (bs.breath ?? 100) < battleMoveCost(m.id, stance) ? C.ember : C.parchmentMuted }}>{m.id === "toparlan" ? `+${recoverAmount(bs, p)}` : `−${battleMoveCost(m.id, stance)}`}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      </View>
    );
  }

  // Seçim ekranı
  return (
    <ScreenFresk style={{ paddingTop: insets.top }}>

      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={() => router.back()}><BackLabel /></Pressable>
        <View style={{ width: 40 }} />
        <View style={{ flexDirection: yon, alignItems: "center", gap: 5 }}>
          {weaponClass(p) ? <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.ember, textTransform: "uppercase" }}>{t("wc." + weaponClass(p))}</Text> : null}
          <GameIcon name="crossed-swords" size={12} color={C.blood} />
          <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood }}>{pw}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}>
        <PageHeader kicker={t("scr.savas")} title={t("scr.savas")} />
        <YaraKarti />
        <ArmyFront />
      <Pressable accessibilityRole="button" accessibilityLabel={t("war.soldier")} onPress={() => router.push("/oyun/meslek")} style={{ paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, borderRadius: 5, backgroundColor: "rgba(16,11,6,0.8)", marginTop: 8 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentDim, lineHeight: 22 }}>{t("war.soldier")}</Text>
      </Pressable>
      <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 5, backgroundColor: "rgba(16,11,6,0.8)", marginTop: 8, marginBottom: 12, gap: 4 }}>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentDim }}>
        {t("cb.subtitle")}{!weaponClass(p) && !eliBos(p) ? " " + t("cb.knifeYes") : ""}
      </Text>
      <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentDim, lineHeight: 21 }}>{t("cb.lossRule")}</Text>
      </View>
        {eliBos(p) && p.age >= 13 && !p.dead && (() => {
          const fiyat = buyPrice(state, "bicak"); const alir = p.money >= fiyat && !inJail(p);
          return <View style={{ backgroundColor: "rgba(26,19,10,0.92)", borderWidth: 1.5, borderColor: "rgba(201,168,76,0.6)", borderRadius: 5, padding: 12, marginBottom: 12, gap: 10 }}>
            <View style={{ flexDirection: yon, alignItems: "center", gap: 10 }}>
              <GameIcon name="crossed-swords" size={20} color={C.gold} />
              <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: C.parchment, lineHeight: 21, textAlign: rtl ? "right" : "left" }}>{t("cb.elBos")}</Text>
            </View>
            <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("cb.bicakAl"), [fiyat])} accessibilityState={{ disabled: !alir }} disabled={!alir} onPress={() => { hap("tap"); playCoin(); apply((x) => buyItem(x, "bicak")); }} style={{ flexGrow: 1, flexBasis: 130, minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 10, borderRadius: 5, borderWidth: 1.5, borderColor: alir ? "rgba(201,168,76,0.55)" : C.border, backgroundColor: alir ? C.gold : C.card }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: alir ? C.inkOnGold : C.parchmentMuted, textAlign: "center" }}>{applyParams(t("cb.bicakAl"), [fiyat])}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={t("cb.pazaraGit")} onPress={() => { hap("tap"); router.push("/oyun/pazar"); }} style={{ flexGrow: 1, flexBasis: 100, minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 10, borderRadius: 5, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.card }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.parchment, textAlign: "center" }}>{t("cb.pazaraGit")}</Text>
              </Pressable>
            </View>
          </View>;
        })()}
        {fledNotice && (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: yon, alignItems: "center", gap: 8, backgroundColor: "rgba(26,19,10,0.9)", borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", borderRadius: 5, padding: 12, marginBottom: 12 }}>
            <GameIcon name="walk" size={15} color={C.gold} />
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("cb.fledNotice")}</Text>
          </View>
        )}
        {tooWeak && !p.dead && (
          <View style={{ flexDirection: yon, alignItems: "center", gap: 8, backgroundColor: "rgba(38,14,11,0.9)", borderWidth: 1, borderColor: "rgba(168,52,52,0.45)", borderRadius: 5, padding: 12, marginBottom: 12 }}>
            <GameIcon name="saglik" size={15} color={C.blood} />
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{tg("cb.tooWeak", state.player.gender === "kadın")}</Text>
          </View>
        )}
        {p.age < 13 && !p.dead && (
          <View style={{ flexDirection: yon, alignItems: "center", gap: 8, backgroundColor: "rgba(38,14,11,0.9)", borderWidth: 1, borderColor: "rgba(168,52,52,0.45)", borderRadius: 5, padding: 12, marginBottom: 12 }}>
            <GameIcon name="savas" size={15} color={C.blood} />
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("cb.tooYoung")}</Text>
          </View>
        )}
        {inJail(p) && !p.dead && (
          <View style={{ flexDirection: yon, alignItems: "center", gap: 8, backgroundColor: "rgba(38,14,11,0.9)", borderWidth: 1, borderColor: "rgba(168,52,52,0.45)", borderRadius: 5, padding: 12, marginBottom: 12 }}>
            <GameIcon name="suc" size={15} color={C.blood} />
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("cb.inJail")}</Text>
          </View>
        )}
        {foughtThisMonth && !tooWeak && !p.dead && !inJail(p) && (
          <View style={{ flexDirection: yon, alignItems: "center", gap: 8, backgroundColor: "rgba(38,14,11,0.9)", borderWidth: 1, borderColor: "rgba(168,52,52,0.45)", borderRadius: 5, padding: 12, marginBottom: 12 }}>
            <GameIcon name="savas" size={15} color={C.blood} />
            <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{t("cb.foughtMonth")}</Text>
          </View>
        )}
        {nemEnc && (
          <View style={{ backgroundColor: "rgba(40,12,10,0.92)", borderWidth: 1, borderColor: "rgba(200,60,60,0.6)", borderRadius: 5, padding: 14, marginBottom: 12 }}>
            <View style={{ flexDirection: yon, justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1, flexDirection: yon, alignItems: "center", gap: 6, marginRight: 10 }}><GameIcon name="suc" size={13} color={C.blood} /><Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 14, color: C.blood }}>{nemTitle}</Text></View>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood }}>{t("cb.enemyPower")} {nemEnc.power}</Text>
            </View>
            <View style={{ flexDirection: yon, alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              <View style={{ flexDirection: yon, alignItems: "center", gap: 4 }}><GameIcon name="skull" size={12} color={C.blood} /><Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.blood }}>{t("cb.lethal")}</Text></View>
              {odds.nemesis !== undefined && <Text style={{ fontFamily: F.display, fontSize: 12, color: ORAN_RENK[yzOran(odds.nemesis)] }}>{applyParams(t("cb.odds"), [t("yz.oran." + yzOran(odds.nemesis))])}</Text>}
            </View>
            <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, marginTop: 4, lineHeight: 21 }}>{t("cb.lethalDesc")}</Text>
            {nemOlen ? <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, marginTop: 5 }}>{applyParams(t("cb.kanFor"), [yakAdi(nem?.yak, nemOlen.npc.gender), nemOlen.npc.name])}</Text> : null}
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 5 }}>{applyParams(t("cb.nemDesc"), [nemAdi])} {t("cb.settleTime")}</Text>
            {(() => {
              const kanli = !!nem?.olen; // kanlı hasım hediyeyle değil diyetle konuşur
              const pcost = kanli ? diyetBedeli(state) : reconcileCost(state);
              const canPeace = p.money >= pcost && p.reconcile_turn !== state.turn && !p.dead;
              const ds = kanli ? diyetSansi(state) : null;
              if (kanli) return (
                <View style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: yon, gap: 8, flexWrap: "wrap" }}>
                    <Pressable accessibilityRole="button" accessibilityLabel={t("cb.settle")} accessibilityState={{ disabled: !!(!canFight) }} disabled={!canFight} onPress={beginNemesis} style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 5, borderWidth: 1, borderColor: "rgba(200,60,60,0.7)", backgroundColor: "rgba(200,60,60,0.2)", opacity: canFight ? 1 : 0.4 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 1 }}>{t("cb.settle")}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("cb.diyet"), [pcost])} accessibilityState={{ disabled: !!(!canPeace) }} disabled={!canPeace} onPress={() => { hap("tap"); apply((s) => diyetOde(s)); }} style={{ flexDirection: yon, alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 5, borderWidth: 1, borderColor: canPeace ? "rgba(127,166,106,0.6)" : C.border, backgroundColor: canPeace ? "rgba(127,166,106,0.12)" : "transparent", opacity: canPeace ? 1 : 0.4 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: canPeace ? C.sage : C.parchmentMuted, letterSpacing: 1 }}>{applyParams(t("cb.diyet"), [pcost])}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`${t("sans.title")}: ${yuzdeL(ds!.yuzde, lang)}`} accessibilityState={{ expanded: diyetAcik }} onPress={() => setDiyetAcik(!diyetAcik)} hitSlop={8} style={{ alignSelf: "center", paddingVertical: 3, paddingHorizontal: 8, borderRadius: 5, borderWidth: 1, borderColor: (diyetAcik ? C.gold : C.goldDim) + "88", backgroundColor: diyetAcik ? "rgba(201,168,76,0.14)" : "transparent" }}>
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: ds!.yuzde >= 60 ? C.sage : ds!.yuzde <= 25 ? C.blood : C.gold }}>{yuzdeL(ds!.yuzde, lang)}</Text>
                    </Pressable>
                  </View>
                  {diyetAcik ? (
                    <View style={{ paddingTop: 8 }}><SansDokumu kalemler={ds!.kalemler} yuzde={ds!.yuzde} /></View>
                  ) : null}
                </View>
              );
              return (
                <View style={{ flexDirection: yon, gap: 8, marginTop: 10 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={t("cb.settle")} accessibilityState={{ disabled: !!(!canFight) }} disabled={!canFight} onPress={beginNemesis} style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 5, borderWidth: 1, borderColor: "rgba(200,60,60,0.7)", backgroundColor: "rgba(200,60,60,0.2)", opacity: canFight ? 1 : 0.4 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 1 }}>{t("cb.settle")}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("cb.peaceOffer"), [pcost])} accessibilityState={{ disabled: !!(!canPeace) }} disabled={!canPeace} onPress={() => { hap("tap"); apply((s) => reconcileNemesis(s)); }} style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 5, borderWidth: 1, borderColor: canPeace ? "rgba(127,166,106,0.6)" : C.border, backgroundColor: canPeace ? "rgba(127,166,106,0.12)" : "transparent", opacity: canPeace ? 1 : 0.4 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: canPeace ? C.sage : C.parchmentMuted, letterSpacing: 1 }}>{applyParams(t("cb.peaceOffer"), [pcost])}</Text>
                  </Pressable>
                </View>
              );
            })()}
          </View>
        )}
        {(() => {
          const kd = (state.kanDefteri || []).filter((x) => x.tur !== "canborcu");
          if (!kd.length || p.dead) return null;
          return (
            <View style={{ backgroundColor: "rgba(34,12,10,0.9)", borderWidth: 1, borderColor: "rgba(200,60,60,0.35)", borderRadius: 5, padding: 13, marginBottom: 12 }}>
              <View style={{ flexDirection: yon, alignItems: "center", gap: 6, marginBottom: 6 }}><GameIcon name="tombstone" size={13} color={C.blood} /><Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.blood }}>{t("kd.baslik").toUpperCase()}</Text></View>
              {kd.map((x) => {
                const k = kisiProfil(state, x.id, lang); if (!k) return null;
                const o = x.olen ? kisiProfil(state, x.olen, lang) : null;
                const neden = x.tur === "yuzkarasi" ? t("kd.donus") : o ? applyParams(t("kd.satir"), ["", yakAdi(x.yak, o.npc.gender), o.npc.name]).trim() : "";
                const durum = k.npc.age < 16 ? t("kd.cocuk") : state.turn >= x.vade ? t("kd.yakin") : t("kd.bekliyor");
                return (
                  <View key={x.id} style={{ paddingVertical: 4 }}>
                    <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment }}>{k.npc.name}<Text style={{ color: C.parchmentDim }}>{neden ? " · " + neden : ""}</Text></Text>
                    <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted }}>{durum}</Text>
                  </View>
                );
              })}
            </View>
          );
        })()}
        {p.age >= 14 && (() => {
          const tcost = trainCost(state);
          const canTrain = p.money >= tcost && p.train_turn !== state.turn && !p.dead;
          return (
            <View style={{ backgroundColor: "rgba(22,16,9,0.9)", borderWidth: 1, borderColor: "rgba(224,188,90,0.3)", borderRadius: 5, padding: 13, marginBottom: 12 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim }}>{t("cb.trainTitle").toUpperCase()}</Text>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("cb.trainDesc")}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("cb.train"), [tcost])} accessibilityState={{ disabled: !!(!canTrain) }} disabled={!canTrain} onPress={() => { hap("tap"); apply((s) => trainCombat(s)); }} style={{ alignSelf: "flex-start", marginTop: 9, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 5, borderWidth: 1, borderColor: canTrain ? "rgba(224,188,90,0.5)" : C.border, backgroundColor: canTrain ? "rgba(224,188,90,0.12)" : "transparent", opacity: canTrain ? 1 : 0.4 }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: canTrain ? C.gold : C.parchmentMuted }}>{applyParams(t("cb.train"), [tcost])}</Text>
              </Pressable>
            </View>
          );
        })()}
        {p.age >= 16 && (() => {
          const n = p.retinue || 0;
          const hcost = retinueHireCost(state);
          const wage = retinueWage(state);
          const canHire = n < RETINUE_MAX && p.money >= hcost && !inJail(p);
          return (
            <View style={{ backgroundColor: "rgba(18,20,12,0.9)", borderWidth: 1, borderColor: "rgba(127,166,106,0.35)", borderRadius: 5, padding: 13, marginBottom: 12 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim }}>{t("ret.title").toUpperCase()}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, marginTop: 4 }}>{applyParams(t("ret.status"), [n, RETINUE_MAX])}{n > 0 ? " · " + applyParams(t("ret.wage"), [wage]) : ""}</Text>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 2 }}>{t("ret.desc")}</Text>
              <View style={{ flexDirection: yon, gap: 8, marginTop: 9 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("ret.hire"), [hcost])} accessibilityState={{ disabled: !!(!canHire) }} disabled={!canHire} onPress={() => { hap("tap"); apply((s) => hireGuard(s)); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: canHire ? "rgba(127,166,106,0.5)" : C.border, alignItems: "center", opacity: canHire ? 1 : 0.4 }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: canHire ? C.sage : C.parchmentMuted }}>{applyParams(t("ret.hire"), [hcost])}</Text>
                </Pressable>
                {n > 0 && (
                  <Pressable accessibilityRole="button" accessibilityLabel={t("ret.dismiss")} onPress={() => { hap("tap"); apply((s) => dismissGuards(s)); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: C.border, alignItems: "center" }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentMuted }}>{t("ret.dismiss")}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })()}
        {(() => {
          const { idler: won, n, toplam } = efsaneSilsile(p);
          if (!n && !ENCOUNTERS.some((e) => e.minFame && efsaneAcik(p, e))) return null;
          return (
            <View style={{ flexDirection: yon, flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim }}>{applyParams(t("cb.silsile"), [n, toplam])}</Text>
              {won.map((id) => (
                <View key={id} style={{ flexDirection: yon, alignItems: "center", gap: 4 }}><GameIcon name="star" size={11} color={C.goldBright} /><Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.goldBright }}>{gt("enc." + id + ".t", id)}</Text></View>
              ))}
            </View>
          );
        })()}
        {ENCOUNTERS.filter((e) => efsaneAcik(p, e)).map((e) => {
          const oran = odds[e.id] !== undefined ? yzOran(odds[e.id]) : null;
          const genc = p.age < encounterMinAge(e.id);
          const can = canFight && !genc;
          const kazanildi = !!(p.enc_won && p.enc_won[e.id]);
          const od = dovusOdulu(state, e); // sonuçla aynı işlev: efsane tekrarı ve art arda zafer kartta görünür
          const seriAzaldi = od.oran < 1, tani = rakipTanima(state, e.id);
          const gucu = duelPower(p, e.id);
          return (
            <View key={e.id} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 10 }}>
              <View style={{ flexDirection: yon, justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <View style={{ flex: 1, flexDirection: yon, alignItems: "center", gap: 5 }}>
                  <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 14, color: C.parchment }}>{gt("enc." + e.id + ".t", e.title)}</Text>
                  {kazanildi ? <GameIcon name="star" size={11} color={C.goldBright} /> : null}
                </View>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldDim }}>{t("cb.enemyPower")} {Math.round(guncelRakip(state, e).power)}</Text>
              </View>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 5, lineHeight: 22 }}>{gt("enc." + e.id + ".d", e.desc)}</Text>
              <View style={{ flexDirection: yon, flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 6 }}>
                {oran && <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 0.5, color: ORAN_RENK[oran] }}>{applyParams(t("cb.odds"), [t("yz.oran." + oran)])}</Text>}
                {tekeTek(e.id) && (p.retinue || 0) > 0 && <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentDim }}>{t("cb.teke")} · {gucu}</Text>}
              </View>
              {genc && <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.ember, marginTop: 4 }}>{t(encounterMinAge(e.id) < 16 ? "cb.tooYoungReis" : "cb.tooYoungWar")}</Text>}
              {seriAzaldi && <Text style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.ember, marginTop: 4, lineHeight: 20 }}>{applyParams(t("cb.seri"), [yuzdeL(Math.round(od.oran * 100), lang)])}</Text>}
              {tani > 0 && <Text style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.parchmentMuted, marginTop: 4, lineHeight: 20, textAlign: rtl ? "right" : "left" }}>{applyParams(t("cb.tani"), [yuzdeL(Math.round(tani * TANI_PAY * 100), lang)])}</Text>}
              {od.tavan && <Text style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.parchmentMuted, marginTop: 4, lineHeight: 20, textAlign: rtl ? "right" : "left" }}>{applyParams(t("cb.sohretTavan"), [SIRADAN_SOHRET_TAVAN])}</Text>}
              {can && yaraKorumasizGirer(p) && <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.ember, marginTop: 4, lineHeight: 20, textAlign: rtl ? "right" : "left" }}>{applyParams(t("cb.korumasiz"), [YARA_ESIK])}</Text>}
              {od.bitti && <Text style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.parchmentMuted, marginTop: 4, lineHeight: 20 }}>{t("cb.efsaneBitti")}</Text>}
              <View style={{ flexDirection: yon, justifyContent: "space-between", alignItems: "center", marginTop: 10, gap: 8 }}>
                <View style={{ flex: 1, flexDirection: yon, flexWrap: "wrap", alignItems: "center", gap: 4 }}>
                  {!od.bitti && <><Text style={{ fontFamily: F.serif, fontSize: 15, color: C.goldDim }}>{t("cb.reward")} +{od.akce}</Text>
                  <GameIcon name="coins" size={12} color={C.goldDim} /></>}
                  {!od.tekrar && !od.tavan && <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.goldDim }}>· {t("cb.fame")} +{od.fame}</Text>}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`${t("cb.fight")}: ${gt("enc." + e.id + ".t", e.title)}${oran ? ". " + applyParams(t("cb.odds"), [t("yz.oran." + oran)]) : ""}`} accessibilityState={{ disabled: !can }} disabled={!can} onPress={() => begin(e.id)} style={{ minHeight: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 16, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.55)", backgroundColor: can ? "rgba(168,52,52,0.14)" : C.card }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: can ? C.blood : C.parchmentMuted, letterSpacing: 1 }}>{t("cb.fight")}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        {(() => {
          const locked = ENCOUNTERS.filter((e) => !efsaneAcik(p, e)).sort((x, y) => efsaneSohretSarti(p, x) - efsaneSohretSarti(p, y))[0];
          if (!locked) return null;
          return (
            <View style={{ borderWidth: 1, borderColor: C.border, borderStyle: "dashed" as const, borderRadius: 5, padding: 12, marginBottom: 10, opacity: 0.85 }}>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, lineHeight: 22 }}>
                {applyParams(t("cb.legendTeaser"), [efsaneSohretSarti(p, locked)])}
              </Text>
            </View>
          );
        })()}
      </ScrollView>
    </ScreenFresk>
  );
}
