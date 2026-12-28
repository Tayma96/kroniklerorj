// Yerel oynatıcı yaşam döngüsü. Oyun durumunu okumaz veya değiştirmez.
export interface SesOynatici {
  volume: number; loop: boolean;
  play(): void; pause(): void; remove(): void;
  seekTo(seconds: number): Promise<void>;
  onEnd?(fn: () => void): () => void;
  setRate?(rate: number): void; // perde hızla birlikte kayar (kişiye özgü ses kalınlığı)
}
export interface SesSaat {
  now(): number;
  later(fn: () => void, ms: number): unknown;
  cancel(id: unknown): void;
  repeat(fn: () => void, ms: number): unknown;
  stopRepeat(id: unknown): void;
}
export type SesPlan = { music: string | null; ambiance: string | null };
export type SesTercih = { music: boolean; ambiance: boolean; effects: boolean };
type Loop = { id: string; player: SesOynatici };
type Channel = { current?: Loop; retiring?: Loop; fade?: unknown };
/** Efektin kendi düzeyi ve hızı; verilmezse eski ölçü (kısan 0,56, kısmayan 0,34). */
export type SesAyar = { ses?: number; hiz?: number };
const SONME = 800, AGIR_SONME = 2600, SUS_PAYI = 0.12;
// Anlatım (sinematik anlatıcısı) efekt tercihine bağlı değildir: müzik ya da efekt açıksa çalar.
type Voice = { player: SesOynatici; timer?: unknown; off?: () => void; duck: boolean; kind: 'effect' | 'narration' };
const SAAT: SesSaat = {
  now: () => Date.now(), later: (fn, ms) => setTimeout(fn, ms), cancel: id => clearTimeout(id as ReturnType<typeof setTimeout>),
  repeat: (fn, ms) => setInterval(fn, ms), stopRepeat: id => clearInterval(id as ReturnType<typeof setInterval>),
};
export class SesMikser {
  private channels: Record<'music' | 'ambiance', Channel> = { music: {}, ambiance: {} };
  private voices = new Map<string, Voice>();
  private last = new Map<string, number>();
  private plan: SesPlan = { music: null, ambiance: null };
  private prefs: SesTercih = { music: false, ambiance: false, effects: false };
  private active = false;
  // Müziğin nefesi: bir süre çalar, sonra çekilir, yalnız ortam kalır, yumuşakça döner. Kapalıysa döngü hiç susmaz.
  private nefes: { cal: number; dinlen: number } | null = null;
  private dinleniyor = false; private nefesSaat?: unknown;
  private susSaat?: unknown; // büyük andan önceki sessizlik
  constructor(private create: (id: string) => SesOynatici, private clock: SesSaat = SAAT) {}
  setPlan(plan: SesPlan) { if (this.plan.music === plan.music && this.plan.ambiance === plan.ambiance) return; this.plan = plan; this.sync(); }
  setPreferences(prefs: SesTercih) {
    this.prefs = prefs;
    for (const [id, v] of [...this.voices]) if (!this.allows(v.kind)) this.end(id);
    this.sync();
  }
  setActive(active: boolean) {
    this.active = active;
    if (!active) {
      for (const id of [...this.voices.keys()]) this.end(id);
      this.susBirak(); this.clearChannel('music'); this.clearChannel('ambiance');
    } else this.sync();
  }
  /** Müzik `cal` ms çalınca `dinlen` ms çekilir. Ortam kapalıysa dinlenmez: tam sessizlik bozukluk sanılır. */
  nefesAl(cal: number, dinlen: number) { this.nefes = { cal, dinlen }; }
  private nefesKur() {
    if (this.nefesSaat != null) this.clock.cancel(this.nefesSaat);
    this.nefesSaat = undefined; this.dinleniyor = false; if (!this.nefes) return;
    const { cal, dinlen } = this.nefes;
    const cek = () => { if (!this.channels.ambiance.current) { this.nefesSaat = this.clock.later(cek, cal); return; } this.dinleniyor = true; this.fade('music', AGIR_SONME); this.nefesSaat = this.clock.later(don, dinlen); };
    const don = () => { this.dinleniyor = false; this.fade('music', AGIR_SONME); this.nefesSaat = this.clock.later(cek, cal); };
    this.nefesSaat = this.clock.later(cek, cal);
  }
  /** Müzik ve ortam `ms` boyunca neredeyse susar, sonra yavaşça döner (ölüm, taç, mühür öncesi). */
  sus(ms: number, inis = 260) {
    if (!this.active) return;
    if (this.susSaat != null) this.clock.cancel(this.susSaat);
    this.susSaat = this.clock.later(() => { this.susSaat = undefined; this.fade('music', AGIR_SONME); this.fade('ambiance', AGIR_SONME); }, ms);
    this.fade('music', inis); this.fade('ambiance', inis);
  }
  private susBirak() { if (this.susSaat != null) this.clock.cancel(this.susSaat); this.susSaat = undefined; }
  /** Anlatıcı ya da kişi sözü sürüyor mu (söz varken nida susar). */
  konusuyor() { return [...this.voices.values()].some(v => v.kind === 'narration'); }
  private allows(kind: Voice['kind']) { return kind === 'narration' ? this.prefs.music || this.prefs.effects : this.prefs.effects; }
  private safe(fn: () => void) { try { fn(); } catch {} }
  private remove(player?: SesOynatici) { if (player) { this.safe(() => player.pause()); this.safe(() => player.remove()); } }
  private clearChannel(name: 'music' | 'ambiance') {
    const c = this.channels[name];
    if (c.fade != null) this.clock.stopRepeat(c.fade);
    this.remove(c.current?.player); this.remove(c.retiring?.player); this.channels[name] = {};
    if (name === 'music') { if (this.nefesSaat != null) this.clock.cancel(this.nefesSaat); this.nefesSaat = undefined; this.dinleniyor = false; }
  }
  private target(name: 'music' | 'ambiance') {
    const duck = [...this.voices.values()].some(v => v.duck);
    const pay = (this.susSaat != null ? SUS_PAYI : 1) * (name === 'music' && this.dinleniyor ? 0 : 1);
    return pay * (name === 'music' ? (duck ? 0.085 : 0.23) : (duck ? 0.055 : 0.12));
  }
  private sync() {
    for (const name of ['music', 'ambiance'] as const) {
      const wanted = this.active && this.prefs[name] ? this.plan[name] : null;
      const c = this.channels[name];
      // Sahne bilerek sessizse (plan boş) ses kesilmez, çekilir; ayar kapandıysa ya da uygulama arkadaysa hemen susar.
      if (!wanted) { if (this.active && this.prefs[name] && (c.current || c.retiring)) this.cek(name); else this.clearChannel(name); continue; }
      if (c.current?.id !== wanted) {
        let player: SesOynatici | undefined;
        try { player = this.create(wanted); player.loop = true; player.volume = 0; player.play(); }
        catch { this.remove(player); continue; }
        if (c.fade != null) this.clock.stopRepeat(c.fade);
        this.remove(c.retiring?.player);
        c.retiring = c.current; c.current = { id: wanted, player };
        if (name === 'music') this.nefesKur(); // yeni parça baştan soluk alır
      }
      this.fade(name);
    }
  }
  private cek(name: 'music' | 'ambiance') {
    const p = this.channels[name].current; if (!p) return; // zaten çekiliyor
    this.remove(this.channels[name].retiring?.player); this.channels[name].retiring = undefined;
    const ilk = p.player.volume, bas = this.clock.now(); this.channels[name].current = undefined;
    if (this.channels[name].fade != null) this.clock.stopRepeat(this.channels[name].fade);
    if (name === 'music') { if (this.nefesSaat != null) this.clock.cancel(this.nefesSaat); this.nefesSaat = undefined; this.dinleniyor = false; }
    const c = this.channels[name]; c.retiring = p;
    c.fade = this.clock.repeat(() => { const k = Math.min(1, (this.clock.now() - bas) / SONME); this.safe(() => { p.player.volume = ilk * (1 - k); }); if (k >= 1) this.clearChannel(name); }, 50);
  }
  private fade(name: 'music' | 'ambiance', sure = SONME) {
    const c = this.channels[name]; if (!c.current) return;
    if (c.fade != null) this.clock.stopRepeat(c.fade);
    const current = c.current.player, old = c.retiring?.player;
    const start = current.volume, oldStart = old?.volume ?? 0, target = this.target(name);
    const begin = this.clock.now();
    c.fade = this.clock.repeat(() => {
      const progress = Math.min(1, (this.clock.now() - begin) / sure);
      this.safe(() => { current.volume = start + (target - start) * progress; });
      if (old) this.safe(() => { old.volume = oldStart * (1 - progress); });
      if (progress >= 1) {
        this.clock.stopRepeat(c.fade); c.fade = undefined;
        this.remove(old); c.retiring = undefined;
      }
    }, 50);
  }
  // startMs: sesin kaçıncı milisaniyesinden başlanacağı (arka plandan dönen sinematik anlatımı kaldığı yerden sürer).
  effect(id: string, durationMs: number, duck = true, kind: Voice['kind'] = 'effect', startMs = 0, ayar: SesAyar = {}): boolean {
    if (!this.active || !this.allows(kind)) return false;
    const now = this.clock.now();
    if (now - (this.last.get(id) ?? -Infinity) < 100) return false;
    this.last.set(id, now);
    this.end(id);
    // Yer açılırken en eski efekt gider; anlatıcının ve kişinin sözü yarıda kesilmez.
    while (this.voices.size >= 4) this.end([...this.voices].find(([, v]) => v.kind !== 'narration')?.[0] ?? this.voices.keys().next().value!);
    let player: SesOynatici | undefined;
    try { player = this.create(id); player.loop = false; player.volume = ayar.ses ?? (kind === 'narration' ? 1 : duck ? 0.56 : 0.34); }
    catch { this.remove(player); return false; }
    const effectPlayer = player;
    const voice: Voice = { player: effectPlayer, duck, kind }; this.voices.set(id, voice);
    try { voice.off = player.onEnd?.(() => { if (this.voices.get(id) === voice) this.end(id); }); } catch {}
    voice.timer = this.clock.later(() => { if (this.voices.get(id) === voice) this.end(id); }, Math.max(400, (durationMs - startMs) / Math.min(1, ayar.hiz ?? 1) + 700));
    // seekTo asenkrondur: susturma veya arka plana geçme sırasında geç dönen sonuç sesi yeniden başlatamaz.
    try { void effectPlayer.seekTo(startMs / 1000).then(() => {
      if (this.active && this.allows(kind) && this.voices.get(id) === voice) { try { if (ayar.hiz != null && ayar.hiz !== 1) this.safe(() => effectPlayer.setRate?.(ayar.hiz!)); effectPlayer.play(); } catch { this.end(id); } }
    }).catch(() => { if (this.voices.get(id) === voice) this.end(id); }); }
    catch { this.end(id); }
    if (duck) { this.fade('music'); this.fade('ambiance'); }
    return true;
  }
  stop(id: string) { this.end(id); }
  private end(id: string) {
    const v = this.voices.get(id); if (!v) return;
    this.voices.delete(id);
    if (v.timer != null) this.clock.cancel(v.timer);
    this.safe(() => v.off?.()); this.remove(v.player);
    if (this.active && v.duck) { this.fade('music'); this.fade('ambiance'); }
  }
  dispose() { this.setActive(false); this.last.clear(); }
  snapshot() {
    return { voices: this.voices.size, loops: Object.values(this.channels).reduce((n, c) => n + Number(!!c.current) + Number(!!c.retiring), 0), active: this.active };
  }
}
