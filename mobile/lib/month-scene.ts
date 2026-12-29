import { GameState, advance, applyDilemma, resolveOpportunity, gameRandom, gunlukDuzen, notIzle, duzenYemek, kirilmaSec, mektepKartSec, ustaKapisiYenile, danisanSesleri, danisanEtkisi, husumetSec, kancaSec, kancaSecilebilir, GURES_KART, guresHamlesi, esirKarari, pencereAni, MEVSIM_AY } from "./game";
import { ayinSahnesi, guresKarti } from "./events";
import { pendingMonthScene, ayKilitli, repairMonthScene, MonthScene, mektepSahneGecerli } from "./month-scene-state";
import { tFor, applyParams } from "./i18n";
import type { Lang } from "./locale-data";
export { pendingMonthScene, ayKilitli } from "./month-scene-state";
export function prepareMonthScene(prev: GameState, since?: number, ilkAy = false): GameState {
  if (prev.mpRealm || prev.player.dead || prev.turn < 0 || prev.turn === 0 && !ilkAy || prev.monthScene?.turn === prev.turn && prev.monthScene.generation === (prev.player.generation || 1)) return prev;
  const work = { ...prev }, rolled = ayinSahnesi(work, since, () => gameRandom(work));
  const generation = prev.player.generation || 1;
  const s = { ...rolled.s, rng_state: work.rng_state };
  if (rolled.ata && rolled.dilemma) { // ata kartı: hangi atanın hangi günü olduğu kartın ilk cümlesidir (oyunun dilinde yazılır)
    const dil = (prev.dil || "tr") as Lang, id = rolled.dilemma.id;
    rolled.dilemma = { ...rolled.dilemma, text: applyParams(tFor(dil, "ata.x"), [rolled.ata.ad, tFor(dil, rolled.ata.kart)], dil) + " " + tFor(dil, `ata.${id.slice(4)}`) };
  }
  if (rolled.dilemma?.id === "esir") { const dil = (prev.dil || "tr") as Lang, k = prev.player.tutsak!, y = (a: string, q: (string | number)[] = []) => applyParams(tFor(dil, "sv.esir." + a), q, dil); rolled.dilemma = { ...rolled.dilemma, title: y("t"), text: y("x", [tFor(dil, "beylik." + k.bey)]), choices: rolled.dilemma.choices.map(c => ({ ...c, label: y("c." + c.label, c.label === "fidye" ? [k.fidye] : []) })) }; }
  const danis = rolled.dilemma && rolled.dilemma.id !== "esir" ? danisanSesleri(s, rolled.dilemma.choices) : []; // F6a: yakın çevrenin tavsiyesi (tohumlu, kart açılırken bir kez)
  const raw: MonthScene = { id: `month:${generation}:${prev.turn}`, generation, turn: prev.turn, kind: rolled.tur, done: !rolled.dilemma && !rolled.opp && !rolled.kir && !rolled.mek && !rolled.hus && !rolled.kan, ...(rolled.kir ? { kir: { ...rolled.kir } } : {}), ...(rolled.mek ? { mek: { ...rolled.mek } } : {}), ...(rolled.hus ? { hus: { ...rolled.hus } } : {}), ...(rolled.kan ? { kan: { ...rolled.kan } } : {}),
    ...(rolled.dilemma ? { dilemma: JSON.parse(JSON.stringify(rolled.dilemma)) } : {}), ...(danis.length ? { danis } : {}), ...(rolled.opp ? { opp: { ...rolled.opp }, stage: "intro" } : {}) };
  return { ...s, monthScene: repairMonthScene(raw, s) };
}
// Yeni hayatın ilk ayı (turn 0, çocuk): ana ekran boş açılmasın — ayın sahnesi hemen kurulur (çocukluk anı kesin gelir).
export function ilkAySahnesi(prev: GameState): GameState {
  return prev.turn === 0 && prev.player.age < 13 ? prepareMonthScene(prev, undefined, true) : prev;
}
function finish(s: GameState): GameState {
  const m = s.monthScene!;
  return { ...s, monthScene: { id: m.id, generation: m.generation, turn: m.turn, kind: m.kind, done: true } };
}
export function chooseMonthDilemma(prev: GameState, id: string, index: number): GameState {
  const m = pendingMonthScene(prev), d = m?.dilemma, choice = Number.isInteger(index) ? d?.choices[index] : undefined;
  if (!m || m.id !== id || !d || !choice) return prev;
  if (GURES_KART[d.id]) { // akran güreşi: hamle tutarsa rk yoktur; iki hamleyi alan kazanır, güreş sürüyorsa sıradaki kart aynı ayda gelir
    const r = guresHamlesi(prev, d.id, index, !choice.rk);
    if (r.sonraki) { const no = d.id === "gures_1" ? 2 : 3, w = r.s; return { ...w, monthScene: { ...m, id: `month:${m.generation}:${m.turn}:${no}`, dilemma: guresKarti(w, r.sonraki, () => gameRandom(w)) } }; }
    const s = finish(r.s); return { ...s, monthScene: { ...s.monthScene!, secim: { id: d.id, i: index, label: choice.label, etki: { fame: Math.round((s.player.fame || 0) - (prev.player.fame || 0)) } } } };
  }
  if (d.id === "esir") { // bozgun esareti: seçim motorda; dayanağı kalmayan kart kapanır, ay kilitli kalmaz
    const r = esirKarari(prev, index, !choice.rk); if (r === prev) return finish(prev);
    const s = finish(r), etki: Record<string, number> = {}; for (const k of ["money", "reputation", "fame", "health"] as const) { const v = Math.round(s.player[k] - prev.player[k]); if (v) etki[k] = v; }
    return { ...s, monthScene: { ...s.monthScene!, secim: { id: d.id, i: index, label: choice.label, etki } } };
  }
  const key = choice.rk || `dil.${d.id}.r${index}`, translated = tFor((prev.dil || "tr") as Lang, key);
  const s0 = applyDilemma(prev, choice.gercek || choice.delta, translated === key ? choice.result : translated, `${d.id}:${index}`, d.id.startsWith("fest_"), key);
  if (s0 !== prev) danisanEtkisi(s0, m.danis, index); // F6a: tavsiyeye uymak/uymamak (applyDilemma kopyası üstünde)
  const s = finish(s0);
  // Gerçekleşen etki (azalan getiri ve zar sonrası): kartın yazdığı değil, oyuncuya gerçekten olan.
  const etki: Record<string, number> = {};
  for (const k of ["money", "reputation", "honor", "fame", "fear", "health", "stat_points"] as const) { const v = Math.round((s.player[k] as number) - (prev.player[k] as number)); if (v) etki[k] = v; }
  const once = new Set((prev.seeds || []).map((x) => x.id)), iz = (s.seeds || []).some((x) => !once.has(x.id)); // seçim geri dönecek bir tohum/ip bıraktı mı
  return { ...s, monthScene: { ...s.monthScene!, secim: { id: d.id, i: index, label: choice.label, etki, ...(iz ? { iz: true } : {}) } } };
}
// Kader kırılması anında seçim: içerik kayıttan türetilir; geçersiz seçim ya da bayat sahne durumu değiştirmez.
export function chooseMonthKirilma(prev: GameState, id: string, index: number): GameState {
  const m = pendingMonthScene(prev), k = m?.kir;
  if (!m || m.id !== id || !k) return prev;
  const s0 = kirilmaSec(prev, k.tip, index, k.kisi);
  if (s0 === prev) return prev;
  const s = finish(s0), etki: Record<string, number> = {};
  for (const x of ["money", "reputation", "honor", "fame", "fear", "health", "stat_points"] as const) { const v = Math.round((s.player[x] as number) - (prev.player[x] as number)); if (v) etki[x] = v; }
  return { ...s, monthScene: { ...s.monthScene!, secim: { id: "kir." + k.tip, i: index, label: k.tip, etki } } };
}
// F3 mektep kartı: seçim motorda (mektepKartSec); bayat sahne ya da geçersiz seçim durumu değiştirmez.
export function chooseMonthMektep(prev: GameState, id: string, index: number): GameState {
  const m = pendingMonthScene(prev), k = m?.mek;
  if (!m || m.id !== id || !k) return prev;
  if (!mektepSahneGecerli(prev, k.id)) { // koşul ay içinde düştü (ör. usta adayı öldü): kart yenilenir ya da kapanır, ay kilitli kalmaz
    const r = k.id === "usta" ? ustaKapisiYenile(prev) : prev;
    return r !== prev && mektepSahneGecerli(r, k.id) ? r : finish(prev);
  }
  const s0 = mektepKartSec(prev, k.id, index);
  if (s0 === prev) return prev;
  const s = finish(s0), etki: Record<string, number> = {};
  for (const x of ["money", "reputation", "honor", "fame", "fear", "health", "stat_points"] as const) { const v = Math.round((s.player[x] as number) - (prev.player[x] as number)); if (v) etki[x] = v; }
  return { ...s, monthScene: { ...s.monthScene!, secim: { id: "mek." + k.id, i: index, label: k.id, etki } } };
}
// F6a husumet kartı: 0/1 taraf, 2 arabulucu; bayat sahne ya da geçersiz seçim durumu değiştirmez.
export function chooseMonthHusumet(prev: GameState, id: string, index: number): GameState {
  const m = pendingMonthScene(prev), h = m?.hus;
  if (!m || m.id !== id || !h) return prev;
  const s0 = husumetSec(prev, h.a, h.b, index);
  if (s0 === prev) return prev;
  const s = finish(s0), etki: Record<string, number> = {};
  for (const x of ["money", "reputation", "honor", "fame", "fear", "health", "stat_points"] as const) { const v = Math.round((s.player[x] as number) - (prev.player[x] as number)); if (v) etki[x] = v; }
  return { ...s, monthScene: { ...s.monthScene!, secim: { id: "hus", i: index, label: "hus", etki } } };
}
// F6b kanca kartı (telafi yayı / elçilik / muhbirlik): dayanağı kalmadıysa sahne kapanır (ay kilitli kalmaz); bayat sahne değişmez.
export function chooseMonthKanca(prev: GameState, id: string, index: number): GameState {
  const m = pendingMonthScene(prev), k = m?.kan;
  if (!m || m.id !== id || !k) return prev;
  if (!kancaSecilebilir(prev, k)) return finish(prev);
  const s0 = kancaSec(prev, k, index);
  if (s0 === prev) return prev;
  const s = finish(s0), etki: Record<string, number> = {};
  for (const x of ["money", "reputation", "honor", "fame", "fear", "health", "stat_points"] as const) { const v = Math.round((s.player[x] as number) - (prev.player[x] as number)); if (v) etki[x] = v; }
  return { ...s, monthScene: { ...s.monthScene!, secim: { id: "kan." + k.id, i: index, label: k.id, etki } } };
}
export function progressMonthOpportunity(prev: GameState, id: string, stage: "play" | "result", success?: boolean): GameState {
  const m = pendingMonthScene(prev);
  if (!m?.opp || m.id !== id || m.stage === "result" || stage === "result" && (m.stage !== "play" || typeof success !== "boolean") || stage === "play" && m.stage === "play") return prev;
  return { ...prev, monthScene: { ...m, stage, ...(stage === "result" ? { success } : {}) } };
}
export function resolveMonthOpportunity(prev: GameState, id: string, pass = false): GameState {
  const m = pendingMonthScene(prev);
  if (!m?.opp || m.id !== id) return prev;
  if (m.stage === "result") return finish(resolveOpportunity(prev, m.opp, m.success));
  return pass ? finish(prev) : prev;
}
// Ara aylardaki kararı atlama; her ay kapanışı ve kartı aynı kayıt nesnesinde hazırlanır.
export function advanceWithMonthScene(prev: GameState, months = 1, stopAtEvent = false): GameState {
  if (prev.mpRealm) return prev;
  let s = prev;
  // Çocukluk mevsim mevsim akar: tek dokunuş sıradaki sahneye götürür (en çok iki mevsim); dönüm anında ve 13. yaş gününde de durur.
  const mevsim = months === 1 && prev.player.age < 13, adim = mevsim ? 2 * MEVSIM_AY : Math.min(12, Math.max(0, Math.floor(months)));
  for (let i = 0; i < adim; i++) {
    if ((i ? pendingMonthScene(s) : ayKilitli(s)) || s.player.dead) break;
    s = gunlukDuzen(i ? s : notIzle(s)); // Hissiyat 4: ayın rutini (çalış, acıkınca ye) ay geçerken kendiliğinden
    const before = s, next = duzenYemek(advance(s, 1)); // yeni ayın sofrası da düzende
    if (next.turn === before.turn) break;
    s = prepareMonthScene(next, before.hseq ?? 0);
    if (pendingMonthScene(s) || s.pendingScene || s.micro || s.saga?.scene || s.player.crowned && s.divan || s.player.tezgah || s.hesap || s.npcTeklif?.turn === s.turn || s.player.rakip?.yaris === s.turn) break; // bekleyen karar varken çok aylık ilerleme durur (sahnede oynanır)
    if (mevsim && (s.player.age >= 13 || s.history.some((e) => (e.q ?? 0) > (before.hseq ?? 0) && pencereAni(e) && !/^(mek\.sinav|evj\.(cat|dog))/.test(e.k || "")))) break; // sınav ve sokak hayvanı durdurmaz: akışta satırdır
    if (stopAtEvent && (s.player.hunger <= 30 || s.player.health <= 40 || s.history.some(e => e.landmark && e.day >= s.turn))) break;
  }
  return s;
}
// "13 yaşından başla": çocukluğu motorun kendisi, sıradan (rastgele) seçimlerle yaşar — oynanmış çocukluktan kârlı değildir.
// Oyuncunun görmediği seçimler geri dönmez: izler, tohumlar ve kart belleği boş başlar; hayat usta kapısında açılır.
export function onUcundenBasla(prev: GameState): GameState {
  let s = prev;
  for (let i = 0; i < 90 && s.player.age < 13 && !s.player.dead; i++) {
    for (let k = 0, m; k < 5 && (m = pendingMonthScene(s)); k++) {
      const n = m.dilemma?.choices.length || 2, sec = Math.floor(gameRandom(s) * n), once = s;
      if (m.mek) s = chooseMonthMektep(s, m.id, m.mek.id === "yol" ? 0 : sec);
      else if (m.dilemma) s = chooseMonthDilemma(s, m.id, sec);
      else s = resolveMonthOpportunity(progressMonthOpportunity(progressMonthOpportunity(s, m.id, "play"), m.id, "result", gameRandom(s) < 0.5), m.id);
      if (s === once) s = finish(s);
    }
    s = advanceWithMonthScene(s, 1);
  }
  return s.player.dead ? prev : { ...s, hafiza: undefined, seeds: undefined, kart_gor: undefined, recent_dilemmas: undefined };
}
