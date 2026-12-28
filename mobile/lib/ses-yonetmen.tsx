// Ses bağlamı oyun durumunu okur; motora, kayda ve zar akışına dokunmaz.
import { useEffect, useRef } from 'react';
import { usePathname } from 'expo-router';
import { useGame } from './store';
import { currentCalendar } from './calendar';
import { dertSesi, ekranSes, hayatEvre, olayEfekti, sahneAcilisEfekti, sahneSecimEfekti, type SahneOzet } from './ses-plan';
import { setSoundscape, playEffect, haneEzgisi } from './sound';
import { ataYankisi, insanSesi, insanSesiAyi } from './ses-insan';
import { hanGelisi } from './ses-insan-han';
export function SesYonetmen() {
  const path = usePathname(), { state } = useGame();
  const age = state?.player.age ?? 7, dead = state?.player.dead ?? false;
  const season = currentCalendar(state?.turn ?? 0).season, profession = state?.player.profession;
  const propertyTypes = state?.player.properties.map(p => p.type) ?? [], propertyKey = propertyTypes.join('|');
  const history = useRef<{ q: number; identity: string; offer?: string; sahne?: string; secim?: string } | null>(null);
  const previous = useRef<{ age: number; turn: number; name: string; path: string } | null>(null);
  useEffect(() => { setSoundscape(ekranSes({ path, age, dead, season, profession, propertyTypes })); }, [path, age, dead, season, profession, propertyKey]);
  useEffect(() => { insanSesiAyi(path.startsWith('/online') ? null : state?.turn ?? null); }, [state?.turn, path.startsWith('/online')]);
  // Hancı tanıdığını selamlar: ilk gelişte susar, sonraki gelişlerde kapıdan girerken bir kez.
  // Soy sayfaları ilk açıldığında hanenin kendi ezgisi duyulur (kuşak başına ve oturumda bir kez).
  const ezgi = useRef(''), soy = /^\/oyun\/(nesil|hanedan|roman)$/.test(path) && state ? `${state.seed}:${state.player.generation || 1}` : '';
  useEffect(() => {
    if (!soy || ezgi.current === soy) return;
    const z = setTimeout(() => { if (haneEzgisi(soy.split(':')[0]!, Number(soy.split(':')[1]), 0.4)) ezgi.current = soy; }, 900);
    return () => clearTimeout(z);
  }, [soy]);
  const handa = path === '/online/han';
  useEffect(() => {
    if (!handa) return;
    let z: ReturnType<typeof setTimeout> | undefined, on = true;
    void hanGelisi().then(g => { if (on && g) z = setTimeout(() => insanSesi('selam', null, { pay: g === 'ozledi' ? 1.15 : 0.9 }), 1300); });
    return () => { on = false; if (z) clearTimeout(z); };
  }, [handa]);
  useEffect(() => {
    if (!state) { previous.current = null; return; }
    const old = previous.current;
    if (path !== '/oyun/ayarlar' && old && old.name === state.player.name && state.turn > old.turn && age > old.age && !dead && hayatEvre(age) !== hayatEvre(old.age)) playEffect('bolum_davul');
    if (old && old.path !== path && ['roman', 'kronik', 'tarih'].includes(path.split('/').pop() || '')) playEffect('sayfa');
    previous.current = { age, turn: state.turn, name: state.player.name, path };
  }, [path, age, dead, state?.turn, state?.player.name]);
  useEffect(() => {
    if (!state) { history.current = null; return; }
    const identity = state.player.name + '|' + state.player.surname + '|' + state.player.generation;
    const q = state.hseq || 0, offer = state.npcTeklif ? state.npcTeklif.id + ':' + state.npcTeklif.turn : undefined;
    const m = state.monthScene as SahneOzet | undefined;
    const sahne = m ? m.id + (m.done ? ':bitti' : '') : undefined, secim = m?.secim ? m.id + ':' + m.secim.id : undefined;
    const old = history.current;
    if (path !== '/oyun/ayarlar' && old && old.identity === identity && q >= old.q && !dead) {
      // Tek durum değişiminde en çok bir efekt: büyük an > kart seçimi sonucu > kart açılışı > NPC kapıda.
      const yeni = state.history.filter(e => (e.q || 0) > old.q), dert = dertSesi(yeni);
      if (dert) setTimeout(() => insanSesi(dert), 1600); // ay sesinden sonra, uzaktan
      const ata = yeni.find(e => e.k?.startsWith('yanki.ata.'));
      const yanki = !!ata && olayEfekti(yeni) === 'cip_yanki' && ataYankisi(String(ata.p?.[0] ?? '')); // atanın nefesi dönerken başka ses girmez
      const effect = yanki ? null : olayEfekti(yeni)
        ?? (m?.secim && secim !== old.secim ? sahneSecimEfekti(m.secim) : null)
        ?? (m && sahne !== old.sahne ? sahneAcilisEfekti(m) : null);
      if (effect) playEffect(effect);
      else if (!yanki && offer && offer !== old.offer && state.npcTeklif?.turn === state.turn) playEffect('kapi');
    }
    history.current = { identity, q, offer, sahne, secim };
  }, [state?.hseq, state?.npcTeklif, state?.monthScene, state?.player.generation, state?.player.name, dead]);
  return null;
}
