// Çatışma ekranı: dövüşün durum makinesi (giriş kilidi, yüzleşme, tur, sonuç, çekilme). Görüntüler lib/sayfa/savas/ altında.
import { useState, useRef, useEffect } from "react";
import { View, StyleSheet, BackHandler, AppState, InteractionManager } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { useGame } from "../../lib/store";
import { ENCOUNTERS, efsaneAcik, applyBattleOutcome, guncelRakip, rakipTanima, nemesisEncounter, applyNemesisOutcome, kisiProfil, startBattleAttempt, Encounter, applyYuzlesme, yuzlesmeKese, YUZLESME_YARA, settleBattlePending, noteBattleHp, sporKarsilasma } from "../../lib/game";
import { YzCozum, YzSecim, yzTuru, yzCoz, yzUygula, yzHaracRed } from "../../lib/yuzlesme";
import { startBattle, stepBattle, battleWins, oddsYeter, ODDS_ORNEK, BattleState, Move, Stance, CbLogEntry } from "../../lib/combat";
import { playWarDrum, playClash, playDefeat } from "../../lib/sound";
import { anlat } from "../../lib/anlar";
import { useTamEkran } from "../../lib/tam-ekran";
import { C } from "../../lib/theme";
import { useI18n, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { useSadeMod } from "../../lib/use-sade-mod";
import { DovusEkrani } from "../../lib/sayfa/savas/dovus";
import { YuzlesmeEkrani } from "../../lib/sayfa/savas/yuzlesme";
import { CatismaListesi } from "../../lib/sayfa/savas/liste";

const ODDS_KARE = 4; // bir karede en çok kaç deneme dövüşü oynanır (düşük telefonda ~20 ms; dokunuş araya girer)
const ODDS_CACHE = new Map<string, Record<string, number>>(); // oyuncu-dövüş anahtarı → kart tahminleri (en çok 8 kayıt)

export default function Savas() {
  const { state, apply } = useGame();
  const { t, lang } = useI18n(); const sade = useSadeMod();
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
  const [stance, setStance] = useState<Stance>("dengeli");
  const [encId, setEncId] = useState<string>("");
  const [applied, setApplied] = useState(false);
  // Yüzleşme: dövüşten önce 4 seçenek (ay hakkı girişte yandı; sonuç kavga ya da kavgasız kapanış)
  const [yz, setYz] = useState<{ e: Encounter; rng: number } | null>(null);
  const [yzC, setYzC] = useState<YzCozum | null>(null);
  const [perde, setPerde] = useState<{ yz: { e: Encounter; rng: number } | null; c: YzCozum | null } | null>(null); // arena yüklenene dek önceki kare ekranda kalır
  useTamEkran(!!bs || !!yz);
  const [fleeAsk, setFleeAsk] = useState(false); // dövüş ortasında "meydandan çekil" onayı (geri tuşu da buraya düşer)
  const [fledNotice, setFledNotice] = useState(false); // yarım kalmış dövüş çekilme sayıldı
  // Geri tuşu / ekrandan çıkış / arka plan dinleyicileri en güncel dövüşü okusun diye.
  const live = useRef<{ bs: BattleState | null; applied: boolean; yz: boolean; yzC: YzCozum | null; encId: string }>({ bs: null, applied: false, yz: false, yzC: null, encId: "" });
  live.current = { bs, applied, yz: !!yz, yzC, encId };
  // Yüzleşmeden çıkış: çözülmüş kavgasız sonuç (söz, haraç, kaçış) olduğu gibi yazılır; karar verilmemişse ya da kavga
  // çıkmışsa meydandan çekilme bedeli uygulanır.
  const yzCikis = (L: typeof live.current) => {
    const k = L.yzC && !L.yzC.kavga ? L.yzC.kapanis : undefined; const id = L.encId;
    if (k) apply((s) => applyYuzlesme(s, id, k)); else apply((s) => settleBattlePending(s));
  };
  // Sonucu kayda yazan tek yol: zafer/yenilgi (dövüş bittiyse) ya da çekilme (yarıdaysa). Zafer/yenilgi sesi dövüş ekranında, son hareket bitince çalar.
  const commitOutcome = (b: BattleState, id: string) => {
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
      if (L.bs?.over) commitOutcome(L.bs, L.encId);
      else if (L.bs) apply((s) => settleBattlePending(s, L.bs!.playerHp));
      else if (L.yz) yzCikis(L);
    };
  }, []);
  // Android geri tuşu: biten dövüşte sonucu yazar; süren dövüşte çekilme onayını açar; yüzleşmede çekilme sayılır.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const L = live.current;
      if (L.bs && !L.applied) {
        if (L.bs.over) { commitOutcome(L.bs, L.encId); setApplied(true); setBs(null); }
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
      if (L.bs.over) { commitOutcome(L.bs, L.encId); setApplied(true); setBs(null); }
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

  const nemEnc = nemesisEncounter(state);
  // Hasım gerçek bir kişiyse adı her dilde kendi adıyla
  const nem = state.story?.nemesis;
  const nemAdi = nem ? (nem.id ? kisiProfil(state, nem.id, lang)?.npc.name : undefined) || nem.name : "";
  const nemTitle = applyParams(t("cb.nemTitle"), [nemAdi]);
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
      else { setPerde({ yz: null, c: null }); setBs(startBattle(s.player, enc, rng)); }
      setApplied(false); setFleeAsk(false); setFledNotice(false);
      return next;
    });
  };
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
    if (yzC.kavga) { setPerde({ yz, c: yzC }); setBs(yzUygula(startBattle(p, yz.e, yz.rng), yzC)); }
    else if (yzC.kapanis) { const k = yzC.kapanis; const id = encId; apply((s) => applyYuzlesme(s, id, k)); setApplied(true); }
    setYz(null); setYzC(null);
  };
  // Haracı geri çevir: konuşma kavgaya döner, dövüş düz başlar.
  const yzRed = () => { if (!yz || !yzC) return; hap("advance"); playClash(); setPerde({ yz, c: yzC }); setBs(yzUygula(startBattle(p, yz.e, yz.rng), yzHaracRed(yzC))); setYz(null); setYzC(null); };
  // Ses, titreşim ve sarsıntı temas anında arenadan gelir (lib/duel-arena.tsx); burada yalnız sonuç hesaplanır.
  const play = (mv: Move) => { if (bs && !bs.over) setBs(stepBattle(bs, p, mv, stance)); };
  const finish = () => {
    if (bs && !applied) { commitOutcome(bs, encId); setApplied(true); }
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

  // Tek ağaç: liste ya da yüzleşme, arena yüklenene dek yerinde kalır (kaydırması ve canlandırması bozulmaz), sonra söner.
  const kare = bs ? perde : { yz, c: yzC };
  return <View style={{ flex: 1 }}>
    {bs && <DovusEkrani key={`${encId}-${state.turn}`} bs={bs} encId={encId} state={state} stance={stance} setStance={setStance} ad={mvAd} satir={renderCb} kim={gt("cb.kim." + encId, t("cb.arch." + bs.arch))}
      oyna={play} bitir={finish} uygulandi={applied} cekilSor={fleeAsk} setCekilSor={setFleeAsk} cekil={flee} cekilBedeli={fleeCost()} onHazir={() => setPerde(null)} />}
    {kare && <Animated.View key={kare.yz ? "yuzlesme" : "liste"} exiting={bs && !sade ? FadeOut.duration(200) : undefined} pointerEvents={bs ? "none" : "auto"} accessibilityElementsHidden={!!bs} importantForAccessibility={bs ? "no-hide-descendants" : "auto"} style={StyleSheet.absoluteFill}>
      {kare.yz ? <YuzlesmeEkrani state={state} e={kare.yz.e} rng={kare.yz.rng} cozum={kare.c} sec={yzSec} bitir={yzBitir} red={yzRed} keseMetni={keseMetni(kare.yz.e.id)} />
        : <CatismaListesi state={state} apply={apply} odds={odds} basla={begin} hasimAdi={nemAdi} hasimBaslik={nemTitle} yarimKaldi={fledNotice} />}
    </Animated.View>}
  </View>;
}
