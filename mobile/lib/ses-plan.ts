import type { MuzikId, OrtamId, EfektId } from './ses-katalog';
import type { SahneTema } from './sahne-tema';
export function hayatEvre(age: number): MuzikId { return age < 13 ? 'cocukluk' : age < 18 ? 'genclik' : age < 25 ? 'ciraklik' : age < 40 ? 'ustalik' : age < 60 ? 'olgunluk' : 'yaslilik'; }
export type OrtamPlan = { music: MuzikId | null; ambiance: OrtamId | null }; // music null: sessiz (ör. kendi müziğini taşıyan giriş sinematiği)
export type SesBaglam = { path: string; age: number; dead?: boolean; season: string; profession?: string; propertyTypes?: readonly string[] };
const SEZON: Record<string, OrtamId> = { 'İlkbahar': 'bahar_kus', 'Yaz': 'yaz_cayir', 'Sonbahar': 'guz_ruzgar', 'Kış': 'kis_ruzgar' };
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
export function ekranSes(b: SesBaglam): OrtamPlan {
  const screen = b.path.split('/').filter(Boolean).pop() || '';
  if (b.path.startsWith('/online')) return cevrimiciSes(b.path);
  if (b.path.startsWith('/meydan')) return { music: 'akin', ambiance: 'cenk_alani' }; // ordu savaşı kendi yolunda açılır; uzaktan insan uğultusu gelir
  if (!b.path.startsWith('/oyun')) return { music: b.path.includes('yeni-oyun') ? 'cocukluk' : 'ana_tema', ambiance: 'ocak' };
  if (b.dead) return { music: 'cenaze', ambiance: 'ocak' };
  if (screen === 'savas') return { music: 'gerilim', ambiance: 'bozkir' };
  if (screen === 'suc') return { music: 'gerilim', ambiance: b.season === 'Kış' ? 'kis_ruzgar' : b.season === 'Sonbahar' ? 'guz_ruzgar' : 'yaz_gece' }; // böcek sesi yalnız ılık gecede
  if (screen === 'pazar') return { music: 'carsi', ambiance: 'carsi' };
  if (screen === 'atolye') return { music: 'ustalik', ambiance: b.profession === 'demirci' ? 'ors' : b.profession === 'dokumacı' ? 'dokuma' : 'ocak' };
  if (screen === 'mektep') return { music: 'genclik', ambiance: 'avlu' };
  if (screen === 'divan') return { music: 'divan', ambiance: 'avlu' };
  if (screen === 'harita' || b.path.includes('/diyar/')) return { music: 'yolculuk', ambiance: b.season === 'Kış' ? 'kis_ruzgar' : 'kervan' };
  if (['nesil', 'roman', 'kronik', 'tarih', 'hanedan'].includes(screen)) return { music: 'miras', ambiance: b.season === 'Sonbahar' ? 'yagmur' : 'ocak' }; // güzün eski defterler yağmur altında okunur
  if (screen === 'mulkler') return { music: 'gunluk', ambiance: b.propertyTypes?.includes('degirmen') ? 'degirmen' : 'ocak' };
  if (screen === 'sehir') return { music: 'carsi', ambiance: 'avlu' };
  return { music: hayatEvre(b.age), ambiance: SEZON[b.season] || 'bahar_kus' };
}
export function sahneSes(theme: SahneTema, festival = false): OrtamPlan {
  const map: Record<SahneTema, OrtamPlan> = {
    yangin: { music: 'akin', ambiance: 'guz_ruzgar' }, sefer: { music: 'akin', ambiance: 'bozkir' }, yolcu: { music: 'kitlik', ambiance: 'kis_ruzgar' }, ocak_gece: { music: 'gunluk', ambiance: 'ocak' },
    kasaba: { music: 'gunluk', ambiance: 'avlu' }, kasaba_kis: { music: 'gunluk', ambiance: 'kis_ruzgar' },
    dugun: { music: festival ? 'senlik' : 'dugun', ambiance: 'carsi' }, cenaze: { music: 'cenaze', ambiance: 'guz_ruzgar' },
    mogol_baskin: { music: 'akin', ambiance: 'bozkir' }, kitlik: { music: 'kitlik', ambiance: 'kis_ruzgar' },
    medrese: { music: 'genclik', ambiance: 'avlu' }, ahi_tekke: { music: 'ciraklik', ambiance: 'dokuma' },
    kadi_divan: { music: 'divan', ambiance: 'avlu' }, gurbet_yol: { music: 'yolculuk', ambiance: 'kervan' },
    ev_yoksul: { music: 'gunluk', ambiance: 'ocak' }, ev_varlikli: { music: 'olgunluk', ambiance: 'ocak' },
    pazar_yeri: { music: 'carsi', ambiance: 'carsi' }, mahalle_sokak: { music: 'gunluk', ambiance: 'avlu' }, konak_avlu: { music: 'miras', ambiance: 'avlu' },
    tellal_meydan: { music: 'gunluk', ambiance: 'carsi' }, komsu_sofra: { music: 'gunluk', ambiance: 'ocak' }, yazi_masasi: { music: 'miras', ambiance: 'ocak' },
    taskin: { music: 'gerilim', ambiance: 'dere' }, kuyu_basi: { music: 'gunluk', ambiance: 'avlu' }, camur_kese: { music: 'gunluk', ambiance: 'carsi' }, zar_masasi: { music: 'gerilim', ambiance: 'han' },
    lonca_avlu: { music: 'ustalik', ambiance: 'ors' }, is_ambar: { music: 'gunluk', ambiance: 'suru' }, hayrat_cesme: { music: 'tekke', ambiance: 'dere' }, arazi_tapu: { music: 'gunluk', ambiance: 'suru' },
    han_ici: { music: 'gunluk', ambiance: 'ocak' }, haydut_pususu: { music: 'gerilim', ambiance: 'bozkir' }, hilat: { music: 'olgunluk', ambiance: 'avlu' },
    atolye_demirci: { music: 'ustalik', ambiance: 'ors' }, hasat: { music: 'gunluk', ambiance: 'suru' },
    nehir: { music: 'gunluk', ambiance: 'dere' }, dogum: { music: 'dogum', ambiance: 'ocak' }, cami_avlu: { music: 'tekke', ambiance: 'avlu' }, mahzen: { music: 'gerilim', ambiance: 'yaz_gece' }, zindan: { music: 'kitlik', ambiance: 'guz_ruzgar' },
  };
  return map[theme];
}

// Tek durum değişiminde en çok bir anlatı efekti; günlüğün çevrilmiş cümlesi okunmaz.
// Önem sırası: büyük kişisel anlar (şehit, gazi, icazet, peştamal, vakıf, unvan, hüküm) önce, sonra sınav sonucu, sonra eski çipler.
const AN_EFEKT: readonly [RegExp, EfektId][] = [
  [/^f6\.savas\.olum/, 'sehit'], [/^f6\.savas\.gazi/, 'gazi'],
  [/^mek\.icazet\.aldi/, 'icazet'], [/^(evj\.(cirak\.)?pestamal|ms\.sinav\.gecti)/, 'pestamal'],
  [/^isl\.vakfedildi/, 'vakif'], [/^huner\.(unvan|log\.unvan)/, 'unvan'],
  [/^divan\./, 'muhur'], [/^ms\.kapi\.secti/, 'muhur'], [/^f6\.hus\.baris/, 'basari'],
  [/^(mek\.sinav\.(gecti|ustun)|court\.ev\.sinavWin|isl\.zar\.buyukKazan)/, 'basari'],
  [/^(mek\.(icazet|sinav)\.kaldi|ms\.sinav\.kaldi|evj\.sinav\.kaldi|court\.ev\.sinavLose|isl\.zar\.buyuk(Kayip|Kavga|Borc))/, 'basarisiz'],
  [/^isl\.kararGeldi/, 'defter'], [/^teh\.ah\./, 'tehlike'],
];
export function olayEfekti(events: readonly { k?: string }[]): EfektId | null {
  for (const [re, id] of AN_EFEKT) if (events.some(e => re.test(e.k || ''))) return id;
  if (events.some(e => e.k?.startsWith('hatir.kin.'))) return 'cip_kin';
  if (events.some(e => e.k?.startsWith('hatir.minnet.'))) return 'cip_minnet';
  if (events.some(e => /^yanki\.(comert|durust|cesur|temkin|hirs|hile|ata|kapi)\./.test(e.k || ''))) return 'cip_yanki';
  if (events.some(e => e.k === 'evj.buyHaggle' || e.k === 'evj.sellHaggle')) return 'akce_tek';
  return null;
}

// Kasabanın derdi sokaktan duyulur: salgında öksürük, kıtlıkta uzakta ağlayan çocuk. Haber ekranda zaten yazar; ses yalnız duygusunu taşır.
export function dertSesi(events: readonly { k?: string }[]): 'oksuruk' | 'cocuk_agla' | null {
  if (events.some(e => /^(epoch\.salgin|lev\.veba)/.test(e.k || ''))) return 'oksuruk';
  if (events.some(e => /^(evj\.scarcity|crown\.ev\.famine)/.test(e.k || ''))) return 'cocuk_agla';
  return null;
}

// Ay sahnesi kartları (F3–F6): kart açılınca tek ipucu, seçimde sonuç. Motor kaydına dokunmaz; yalnız okur.
export type SahneOzet = { id: string; done: boolean; danis?: unknown; kan?: unknown; mek?: { id?: string }; hus?: unknown; secim?: { id: string; etki: Record<string, number> } };
export function sahneAcilisEfekti(m: SahneOzet): EfektId | null {
  if (m.done) return null;
  if (m.kan) return 'tehlike';
  if (m.mek?.id === 'usta') return 'kapi';
  if (m.danis) return 'fisilti';
  return null;
}
// Seçimin gerçekleşen etkisi: zar başarılı/başarısız ayrımı motor kaydından değil, oyuncuya olan net sonuçtan okunur.
export function sahneSecimEfekti(secim: { id: string; etki: Record<string, number> }): EfektId | null {
  const e = secim.etki, net = (e.reputation || 0) + (e.honor || 0) + (e.fame || 0) + Math.sign(e.money || 0) * 2 + (e.health || 0) + (e.stat_points || 0) * 3;
  if (secim.id === 'mek.usta') return 'muhur';
  if (secim.id.startsWith('mek.') || secim.id === 'hus' || secim.id.startsWith('kan.') || secim.id.startsWith('kir.')) return net > 0 ? 'basari' : net < 0 ? 'basarisiz' : 'kalem';
  return null;
}
// Ana ekran panellerindeki seçimler (mikro an, kan defteri, Kül Yemini destanı, divan arzuhali): kısa, tek efekt; tutarlı his.
export type PanelSecim = 'micro' | 'kan' | 'destan' | 'divan';
export function panelSecimEfekti(tur: PanelSecim): EfektId { return tur === 'micro' ? 'kalem' : tur === 'kan' ? 'tehlike' : 'muhur'; }
