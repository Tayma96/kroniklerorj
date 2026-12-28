// Han masa oyunlarının sesi (Çanak Zarı, Dokuz Taş): sunucudan gelen görünümü okur, hiçbir şey göndermez.
// Hamle sayacı (n) artınca tek kısa ses; oyun bitince kazanan için yumuşak başarı, öbürlerine sessiz. Masaya ilk girişte
// ya da başka oyuna geçince geçmiş hamleler çalınmaz. Efekt ayarı kapalıysa mikser zaten çalmaz.
import { useEffect, useRef } from 'react';
import { playEffect } from './sound';
import { insanSesi } from './ses-insan';
import type { OyunGorunumu } from './online/masa-oyun-veri';

export function useMasaOyunSesi(o: OyunGorunumu | null | undefined, ben: string | null) {
  const son = useRef<{ id: number; n: number; asama: string } | null>(null);
  useEffect(() => {
    if (!o) { son.current = null; return; }
    const once = son.current;
    son.current = { id: o.id, n: o.n, asama: o.asama };
    if (!once || once.id !== o.id) return;
    if (o.asama === 'bitti' && once.asama !== 'bitti') {
      if (ben && o.sonuc?.kazanan.includes(ben)) playEffect('basari');
      setTimeout(() => insanSesi('ooo', null, { pay: 0.8 }), 350); // masadakiler
      return;
    }
    if (o.asama !== 'oyun' || o.n <= once.n) return;
    if (o.tur === 'canak') { playEffect('zar_canak'); return; }
    const d = o.durum as { son?: { al?: number } } | undefined;
    playEffect(d?.son?.al !== undefined ? 'tas_al' : 'tas_koy');
  }, [o?.id, o?.n, o?.asama]); // eslint-disable-line react-hooks/exhaustive-deps
}
