// Çevrimdışı ses: müzik, ortam ve efektler ayrı; kaynaklar ihtiyaç bitince bırakılır.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sesKapaliBaslar } from './perf';
import { MUZIK, ORTAM, SAHNE_ORTAM, EFEKT, EFEKT_SURE, type EfektId } from './ses-katalog';
import { INSAN, INSAN_HAVUZ } from './ses-insan-katalog';
import { SesMikser, type SesAyar, type SesOynatici, type SesPlan, type SesTercih } from './ses-mikser';
import type { OrtamPlan } from './ses-plan';
import { ANLATIM } from './sinematik/anlatim';

const KEYS = { effects: 'kronikler_sound_v1', music: 'kronikler_music_v1', ambiance: 'kronikler_ambiance_v1' };
let prefs: SesTercih = { music: true, ambiance: false, effects: true };
const revisions = { music: 0, ambiance: 0, effects: 0 };
const writes: Partial<Record<keyof SesTercih, Promise<void>>> = {};
const listeners = new Set<() => void>();
const sources: Record<string, number> = Object.fromEntries([
  ...Object.entries(MUZIK).map(([id, source]) => ['music:' + id, source]),
  ...Object.entries({ ...ORTAM, ...SAHNE_ORTAM }).map(([id, source]) => ['ambiance:' + id, source]),
  ...Object.entries(EFEKT).map(([id, source]) => ['effect:' + id, source]),
  ...Object.entries(INSAN).map(([id, a]) => ['insan:' + id, a.kaynak]),
  ...Object.entries(ANLATIM).map(([id, a]) => ['narration:' + id, a.kaynak]),
]);
function nativePlayer(id: string): SesOynatici {
  const source = sources[id]; if (source == null) throw new Error('Ses kaynağı yok');
  const p = createAudioPlayer(source, { updateInterval: id.startsWith('effect:') || id.startsWith('insan:') ? 100 : 500 });
  return {
    get volume() { return p.volume; }, set volume(v) { p.volume = v; },
    get loop() { return p.loop; }, set loop(v) { p.loop = v; },
    play: () => p.play(), pause: () => p.pause(), remove: () => p.remove(), seekTo: sec => p.seekTo(sec),
    setRate: hiz => { p.shouldCorrectPitch = false; p.setPlaybackRate(hiz); },
    onEnd: fn => { const sub = p.addListener('playbackStatusUpdate', status => { if (status.didJustFinish) fn(); }); return () => sub.remove(); },
  };
}
const mixer = new SesMikser(nativePlayer);
mixer.nefesAl(150_000, 50_000); // müzik üç dört tekrardan sonra çekilir, yalnız ortam kalır, yumuşakça döner
let base: OrtamPlan = { music: 'ana_tema', ambiance: 'ocak' };
const scenes = new Map<symbol, OrtamPlan>();
let eventPlan: OrtamPlan | null = null, eventTimer: ReturnType<typeof setTimeout> | undefined;
let epoch = 0, cleanup: (() => void) | null = null;
function applyPlan() {
  const plan = [...scenes.values()].at(-1) || eventPlan || base;
  const mapped: SesPlan = { music: plan.music ? 'music:' + plan.music : null, ambiance: plan.ambiance ? 'ambiance:' + plan.ambiance : null };
  mixer.setPlan(mapped);
}
function notify() { mixer.setPreferences(prefs); listeners.forEach(fn => { try { fn(); } catch {} }); }
export function subscribeAudioPreferences(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function isSoundEnabled() { return prefs.effects; }
export function isMusicEnabled() { return prefs.music; }
export function isAmbianceEnabled() { return prefs.ambiance; }
// Müzik açıkken öbür uygulamaların sesi kısılır (duckOthers); yalnız efekt/ortam varken eskisi gibi karışır.
let modeMusic: boolean | null = null;
function syncAudioMode(force = false): Promise<void> {
  if (!force && (modeMusic === null || modeMusic === prefs.music)) return Promise.resolve();
  modeMusic = prefs.music;
  return setAudioModeAsync({ playsInSilentMode: false, allowsRecording: false, shouldPlayInBackground: false, interruptionMode: prefs.music ? 'duckOthers' : 'mixWithOthers' });
}
async function setPreference(name: keyof SesTercih, on: boolean) {
  revisions[name]++; prefs = { ...prefs, [name]: on }; notify();
  if (name === 'music') void syncAudioMode().catch(() => {});
  const write = (writes[name] || Promise.resolve()).then(() => AsyncStorage.setItem(KEYS[name], on ? '1' : '0')).catch(() => {});
  writes[name] = write; await write;
}
export function setSoundEnabled(on: boolean) { return setPreference('effects', on); }
export function setMusicEnabled(on: boolean) { return setPreference('music', on); }
export function setAmbianceEnabled(on: boolean) { return setPreference('ambiance', on); }
async function loadPreferences(run: number) {
  const version = { ...revisions };
  let rows: readonly (readonly [string, string | null])[] = [];
  try { rows = await AsyncStorage.multiGet(Object.values(KEYS)); } catch {}
  if (run !== epoch) return;
  const stored = new Map(rows), acikBaslar = !sesKapaliBaslar(); // müzik ve efekt yeni oyuncuda açık başlar

  for (const name of ['music', 'ambiance', 'effects'] as const) {
    if (version[name] !== revisions[name]) continue; // Geç dönen yükleme yeni kullanıcı tercihini ezemez.
    const value = stored.get(KEYS[name]);
    prefs = { ...prefs, [name]: value == null ? (name === 'ambiance' ? prefs.music && acikBaslar : acikBaslar) : value === '1' };
    if (value == null && name !== 'effects') {
      const selected = prefs[name], rev = revisions[name];
      writes[name] = (writes[name] || Promise.resolve()).then(async () => {
        if (run !== epoch || rev !== revisions[name]) return;
        try { await AsyncStorage.setItem(KEYS[name], selected ? '1' : '0'); } catch {}
      });
    }
  }
  notify();
}
// Eski çağrı yüzeyi korunur; uygulama yaşam döngüsünü initializeAudio sahiplenir.
export async function loadSoundSetting() { await loadPreferences(epoch); return prefs.effects; }
export async function loadMusicSetting() { await loadPreferences(epoch); return prefs.music; }
export function initializeAudio(): () => void {
  cleanup?.(); const run = ++epoch; let ready = false, stopped = false;
  const stateChanged = () => { mixer.setActive(ready && AppState.currentState === 'active'); if (AppState.currentState !== 'active') clearEvent(); };
  const sub = AppState.addEventListener('change', stateChanged);
  applyPlan();
  const loaded = loadPreferences(run);
  void Promise.allSettled([loaded, loaded.catch(() => {}).then(() => syncAudioMode(true))]).then(results => {
    if (stopped || epoch !== run) return; ready = results[1].status === 'fulfilled'; stateChanged();
  });
  const stop = () => { if (stopped) return; stopped = true; sub.remove(); if (epoch !== run) return; ++epoch; clearEvent(); mixer.dispose(); cleanup = null; };
  cleanup = stop; return stop;
}
export function setSoundscape(plan: OrtamPlan) { base = plan; applyPlan(); }
export function pushSoundscape(plan: OrtamPlan): () => void {
  const key = Symbol(); scenes.set(key, plan); applyPlan();
  return () => { scenes.delete(key); applyPlan(); };
}
function clearEvent() { if (eventTimer) clearTimeout(eventTimer); eventTimer = undefined; eventPlan = null; applyPlan(); }
function cue(plan: OrtamPlan, ms = 6500) { if (!mixer.snapshot().active) return; clearEvent(); eventPlan = plan; applyPlan(); eventTimer = setTimeout(clearEvent, ms); }
export function startMusic() { mixer.setPreferences(prefs); applyPlan(); }
export function stopMusic() { mixer.setPreferences({ ...prefs, music: false }); }
// Sık çalan seslerin varyantları: aynı ses makineli tüfek gibi tekrarlanmasın; bir öncekini tekrar etmeyen rastgele seçim.
const VARYANT: Partial<Record<EfektId, EfektId[]>> = {
  ui_dokun: ['ui_dokun', 'ui_dokun_2'], ui_ilerle: ['ui_ilerle', 'ui_ilerle_2', 'ui_ilerle_3'],
  basari: ['basari', 'basari_2'], basarisiz: ['basarisiz', 'basarisiz_2'], zar_canak: ['zar_canak', 'zar_canak_2'], tas_koy: ['tas_koy', 'tas_koy_2'],
  gizli_adim: ['gizli_adim', 'gizli_adim_2'], muhur: ['muhur', 'muhur_2', 'muhur_3'],
};
const sonVaryant: Partial<Record<EfektId, EfektId>> = {};
function varyant(id: EfektId): EfektId {
  const v = VARYANT[id]; if (!v) return id;
  const aday = v.filter((x) => x !== sonVaryant[id]); const sec = aday[Math.floor(Math.random() * aday.length)] ?? id;
  sonVaryant[id] = sec; return sec;
}
// Sık tetiklenen masa sesleri (zar, taş) arayüz sesleri gibi müziği kısmaz.
const KISIK = new Set<string>(['zar_canak', 'zar_canak_2', 'tas_koy', 'tas_koy_2', 'tas_al']);
export function playEffect(id: EfektId) { const v = varyant(id); mixer.effect('effect:' + v, EFEKT_SURE[v], !v.startsWith('ui_') && !KISIK.has(v)); }
// Sinematik anlatıcısı: müzik ya da efekt açıksa çalar, konuşurken müziği kısar.
export function playNarration(id: string, baslaMs = 0) { const a = ANLATIM[id]; if (a) mixer.effect('narration:' + id, a.ms, true, 'narration', baslaMs); }
export function stopNarration(id: string) { mixer.stop('narration:' + id); }
// Sözsüz insan sesi ve temas efektinin çalgıcısı; kimin ne zaman ses çıkaracağına lib/ses-insan.ts karar verir.
export function insanVarMi(havuz: string) { return !!INSAN_HAVUZ[havuz]?.length; }
export function insanCal(havuz: string, ayar: SesAyar & { kis?: boolean } = {}): boolean {
  const v = INSAN_HAVUZ[havuz]; if (!v?.length) return false;
  const aday = v.length > 1 ? v.filter((x) => x !== sonInsan[havuz]) : v, id = aday[Math.floor(Math.random() * aday.length)]!;
  if (!mixer.effect('insan:' + id, INSAN[id]!.ms, ayar.kis ?? true, 'effect', 0, ayar)) return false;
  sonInsan[havuz] = id; return true;
}
/** Hanenin ezgisi: her soyun (tohumun) kendi ezgisi vardır; kuşak ilerledikçe biraz kalınlaşır ve ağırlaşır. */
export function haneEzgisi(tohum: number | string, nesil = 1, ses = 0.5): boolean {
  let h = 0; for (const c of String(tohum)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const id = 'hane_ezgisi_' + (h % 3 + 1); if (!INSAN[id]) return false;
  return mixer.effect('insan:' + id, INSAN[id]!.ms, true, 'effect', 0, { ses, hiz: 1 - 0.015 * Math.min(6, Math.max(0, nesil - 1)) });
}
const sonInsan: Record<string, string> = {};
export function sozVarMi() { return mixer.konusuyor(); }
/** Dünya susar: müzik ve ortam `ms` boyunca neredeyse duyulmaz, sonra yavaşça döner. `inis`: susma süresi (ocak yavaş söner). */
export function ortamiSus(ms: number, inis?: number) { mixer.sus(ms, inis); }
// Temas efekti: yeni kayıtlar varsa çeşitlerinden biri hafif perde farkıyla çalar, müziği kısmaz; yoksa eski tek kayıt.
function temas(havuz: string, eski: () => void, ses = 0.56) { if (insanVarMi(havuz)) insanCal(havuz, { ses, kis: false, hiz: 0.95 + Math.random() * 0.1 }); else eski(); }
export function playTap() { playEffect('ui_dokun'); }
export function playAdvance() { playEffect('ui_ilerle'); }
export function playFanfare() { playEffect('zafer'); cue({ music: 'zafer', ambiance: 'avlu' }); }
export function playVictory() { playFanfare(); }
export function playToll() { playEffect('matem'); cue({ music: 'cenaze', ambiance: 'ocak' }); }
export function playChime() { playEffect('zil'); }
export function playWarDrum() { playEffect('davul_cenk'); cue({ music: 'akin', ambiance: 'bozkir' }, 12000); }
export function playClash() { temas('kilic_vur', () => playEffect('kilic')); }
export function playBeast() { playEffect('tehlike'); } // hayvan pençesi/dişi: çelik sesi değil tehlike vurgusu
export function playThud() { temas('et_darbe', () => playEffect('tas_koy')); } // silahsız darbe: tok vuruş
export function playShield() { temas('kalkan_vur', playThud); } // kalkan: tok tahta
export function playWhoosh() { temas('savur', () => playEffect('gizli_adim'), 0.4); } // ıska: boş havayı kesen kılıç
export function playDefeat() { playEffect('yenilgi'); }
export function playCoin() { playEffect('akce_kese'); }
export function playLullaby() { playEffect('dogum'); cue({ music: 'dogum', ambiance: 'ocak' }, 8000); }
export function playSaz() { playEffect('saz_vurgu'); }
export function playHooves() { playEffect('nal'); }
export function playWedding() { playEffect('dugun'); cue({ music: 'dugun', ambiance: 'carsi' }); }
export function playNey() { playEffect('ney_nefes'); cue({ music: 'tekke', ambiance: 'avlu' }); }
export function playWater() { playEffect('su'); }
export function playPurr() { playEffect('mirilti'); }
export function playBark() { playEffect('hav'); }
// Suç bölümü: tek durum değişiminde tek ses; işin müziği ve ortamı ekran planından gelir.
export function playSneak() { playEffect('gizli_adim'); } // işe başlama: kumaş hışırtısı
export function playLock() { playEffect('kilit'); } // iş başarıldı: ahşap sürgü tıkırtısı
export function playStaff() { playEffect('asa'); } // fark edildin: uzakta iki asa vuruşu
export function playDungeon() { playEffect('zindan_kapi'); } // zindana giriş: tok, yumuşak kapanış
export function playSkill() { playEffect('zil'); } // yetenek açıldı: tek alçak, sıcak ut tınısı
