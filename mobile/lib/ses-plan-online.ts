import type { OrtamPlan } from './ses-plan';
// Çevrimiçi ekranlar: eskiden hepsi ana tema + ocak çalıyordu; artık mekâna göre (han, çarşı, atölye, yol, kronik).
export function cevrimiciSes(path: string): OrtamPlan {
  const p = path.split('/').filter(Boolean); const s = p[1] || '';
  if (s === 'han' || s === 'debdebe') return { music: 'senlik', ambiance: 'han' };
  if (s === 'pazar' || s === 'carsi' || s === 'siparisler' || s === 'ismarlama') return { music: 'carsi', ambiance: 'carsi' };
  if (s === 'meslek' || s === 'isletme' || s === 'lonca' || s === 'hizmet' || s === 'beceri-agaci') return { music: 'ustalik', ambiance: 'ors' };
  if (s === 'kervan' || s === 'goc') return { music: 'yolculuk', ambiance: 'kervan' };
  if (['kronik', 'hanedan', 'defter', 'varis', 'levha', 'kunye'].includes(s)) return { music: 'miras', ambiance: 'ocak' };
  if (s === 'siyaset') return { music: 'divan', ambiance: 'avlu' };
  if (s === 'yeralti') return { music: 'gerilim', ambiance: 'yaz_gece' };
  if (s === 'mulk' || s === 'yasam' || s === 'mahalle' || s === 'sokak' || s === 'yerlesim') return { music: 'gunluk', ambiance: 'avlu' };
  return { music: 'ana_tema', ambiance: 'ocak' };
}
