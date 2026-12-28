// İnsan sesinin ekran kancaları. Durumu yalnız okur; ses kapalıyken ve uygun kayıt yokken hiçbir şey yapmaz.
import { useEffect, useRef } from 'react';
import { insanSesi, type InsanAn, type SesKisisi } from './ses-insan';
import { npcSoyle } from './npc-ses';
import { playEffect, pushSoundscape } from './sound';

/** Kapıya gelen kişinin ilk tepkisi; türü olmayan kart sessizdir. */
const KAPI: Record<string, InsanAn> = {
  borc: 'rica', kardes: 'rica', yardim: 'rica', kefil: 'rica', helal: 'rica', araci: 'rica', imece: 'gulus', dunur: 'gulus', dugun: 'gulus', tanidik: 'gulus',
  cenaze: 'icceki', miras: 'icceki', kirgin: 'kizgin', mahkeme: 'kizgin', hakem: 'kizgin', canborcu: 'irkil',
};
export function kapiAni(m: { tur: string; tur2?: string }): InsanAn | null { return m.tur === 'hesap' ? 'kizgin' : m.tur === 'teklif' ? KAPI[m.tur2 ?? ''] ?? null : null; }
type Kart = { id: string; tur: string; tur2?: string; kisi?: SesKisisi };
/** Karar sahnesi: kişi yüzüyle belirirken bir ses; şanslı seçimin sonucunda bir tepki. Her kartta en çok bir kez açılış. */
export function useKararSesi(model: Kart | null | undefined, sonuc: { iyi?: boolean } | null | undefined) {
  const duyulan = useRef<string | null>(null);
  useEffect(() => {
    if (!model?.kisi || sonuc || duyulan.current === model.id) return;
    const an = kapiAni(model); if (!an) return;
    duyulan.current = model.id;
    const z = setTimeout(() => insanSesi(an, model.kisi), 900); return () => clearTimeout(z); // yüz ve metin belirdikten sonra
  }, [model?.id, !!sonuc]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!model?.kisi || sonuc?.iyi == null) return;
    const an: InsanAn = sonuc.iyi ? 'gulus' : 'kizgin';
    const z = setTimeout(() => insanSesi(an, model.kisi), 1900); return () => clearTimeout(z); // terazinin ibresi durunca
  }, [sonuc]); // eslint-disable-line react-hooks/exhaustive-deps
}
/** Kişi sayfası: Türkçede kayıtlı söz varsa o; yoksa (ve öbür beş dilde) ilişkinin yönüne göre sözsüz tepki. */
export function kisiTepkisi(npc: { id: string; gender: string; age: number }, satir: string, lang: string, fark: number) {
  if (npcSoyle(npc, satir, lang)) return;
  if (fark > 0) insanSesi('gulus', npc); else if (fark < 0) insanSesi('kizgin', npc);
}
/** Özel masa: kapı kapanır, salonun uğultusu duvarın ardında kalır, müzik susar. Masadan kalkınca salon geri gelir. */
export function useOzelMasaSesi(ozel: boolean) {
  useEffect(() => {
    if (!ozel) return;
    playEffect('kapi'); return pushSoundscape({ music: null, ambiance: 'han_duvar' });
  }, [ozel]);
}
