// Kronikler Online: ses yalnız bulunulan ekrana bakar (han, çarşı, atölye, yol…); tek oyunculunun motoru ve kaydı yoktur.
import { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { cevrimiciSes } from './ses-plan-online';
import { setSoundscape } from './sound';
import { insanSesi, insanSesiAyi } from './ses-insan';
import { hanGelisi } from './ses-insan-han';
export function SesYonetmen() {
  const path = usePathname();
  useEffect(() => { setSoundscape(cevrimiciSes(path)); }, [path]);
  useEffect(() => { insanSesiAyi(null); }, []);
  // Hancı tanıdığını selamlar: ilk gelişte susar, sonraki gelişlerde kapıdan girerken bir kez.
  const handa = path === '/online/han';
  useEffect(() => {
    if (!handa) return;
    let z: ReturnType<typeof setTimeout> | undefined, on = true;
    void hanGelisi().then(g => { if (on && g) z = setTimeout(() => insanSesi('selam', null, { pay: g === 'ozledi' ? 1.15 : 0.9 }), 1300); });
    return () => { on = false; if (z) clearTimeout(z); };
  }, [handa]);
  return null;
}
