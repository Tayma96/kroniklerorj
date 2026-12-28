// İnsan sesinin tek kapısı: insanSesi(an, kisi). Sözsüzdür (nefes, nida, iç çekme, gülüş), altı dilde aynıdır.
// Kim: kişinin cinsiyeti ve yaşına uyan ses; uygun ses yoksa susar (yanlış ses çalmaktansa sessizlik).
// Ne sıklıkta: ayda en çok iki kişi sesi, aynı kişi 20 saniyede bir, aynı kayıt üst üste gelmez; söz varken nida susar.
// Ses hiçbir bilgiyi tek başına taşımaz: ekranda yazmayan bir şeyi haber vermek için kullanılmaz.
import { insanCal, insanVarMi, ortamiSus, sozVarMi } from './sound';
import { npcSesRolu } from './npc-ses';

export type InsanAn =
  | 'hamle' | 'aci' | 'agir' | 'dusus' | 'soluk' | 'sonnefes' // dövüş ve ölüm
  | 'hucum' | 'bozgun' | 'halk' | 'tutma' | 'ooo' | 'zilgit' // kalabalık
  | 'bebek_sakin' | 'agu' | 'cocuk_agla' // çocuk
  | 'rica' | 'kizgin' | 'gulus' | 'irkil' | 'dusun' | 'selam' // kapıdaki kişi
  | 'icceki' | 'hickirik' | 'oksuruk' | 'bekci';
/** Cinsiyet iki adla da gelebilir (gender / cins), yaş da (age / yas); NPC, dövüşçü ve sahne kişisi olduğu gibi verilir. */
export type SesKisisi = { id?: string; seed?: string; gender?: string; cins?: string; age?: number; yas?: number };

type Sinif = 'dovus' | 'kisi' | 'kalabalik' | 'cocuk' | 'yas';
type Kural = { sinif: Sinif; ses: number; /** aynı anın en az aralığı (ms) */ ara: number; /** müziği kısar */ kis?: boolean; /** çalma olasılığı: her vuruşta bağırılmaz */ sans?: number };
const KURAL: Record<InsanAn, Kural> = {
  hamle: { sinif: 'dovus', ses: 0.42, ara: 900, sans: 0.6 }, aci: { sinif: 'dovus', ses: 0.5, ara: 700, sans: 0.85 },
  agir: { sinif: 'dovus', ses: 0.56, ara: 1200 }, dusus: { sinif: 'dovus', ses: 0.62, ara: 2000 }, soluk: { sinif: 'dovus', ses: 0.4, ara: 9000 },
  sonnefes: { sinif: 'yas', ses: 0.6, ara: 8000 },
  hucum: { sinif: 'kalabalik', ses: 0.5, ara: 9000, kis: true }, bozgun: { sinif: 'kalabalik', ses: 0.46, ara: 15000, kis: true },
  halk: { sinif: 'kalabalik', ses: 0.5, ara: 8000, kis: true }, tutma: { sinif: 'kalabalik', ses: 0.4, ara: 20000 },
  ooo: { sinif: 'kalabalik', ses: 0.44, ara: 12000 }, zilgit: { sinif: 'kalabalik', ses: 0.42, ara: 20000, kis: true },
  bebek_sakin: { sinif: 'cocuk', ses: 0.5, ara: 6000, kis: true }, agu: { sinif: 'cocuk', ses: 0.5, ara: 1500, kis: true }, cocuk_agla: { sinif: 'cocuk', ses: 0.26, ara: 120000 },
  rica: { sinif: 'kisi', ses: 0.56, ara: 20000, kis: true }, kizgin: { sinif: 'kisi', ses: 0.5, ara: 20000, kis: true }, gulus: { sinif: 'kisi', ses: 0.6, ara: 20000, kis: true },
  irkil: { sinif: 'kisi', ses: 0.46, ara: 20000, kis: true }, dusun: { sinif: 'kisi', ses: 0.48, ara: 25000 }, selam: { sinif: 'kisi', ses: 0.5, ara: 60000, kis: true },
  icceki: { sinif: 'yas', ses: 0.5, ara: 20000, kis: true }, hickirik: { sinif: 'yas', ses: 0.44, ara: 60000, kis: true },
  oksuruk: { sinif: 'yas', ses: 0.36, ara: 90000 }, bekci: { sinif: 'kalabalik', ses: 0.4, ara: 20000 },
};
const AYLIK = 2, AY_YERINE = 180_000, KISI_ARA = 20_000;

const karma = (id: string) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) >>> 0; return h; };
/** Kişiye özgü perde: aynı kayıt, her insanda biraz daha kalın ya da ince; aynı kişide hep aynı. */
export function kisiPerdesi(id: string | undefined): number { return id ? 0.94 + (karma(id) % 13) / 100 : 1; }

/** Çalınacak havuz: önce kişinin kendi sesi (rol), sonra yaş ve cinsiyet kümesi, sonra kimsenin sesi olmayan kayıt. */
export function insanHavuzu(an: InsanAn, kisi?: SesKisisi, varMi: (h: string) => boolean = insanVarMi): { havuz: string; hiz: number } | null {
  const cins = kisi?.gender ?? kisi?.cins, yas = kisi?.age ?? kisi?.yas ?? 30, kim = kisi?.id ?? kisi?.seed;
  const perde = kisiPerdesi(kim);
  if (kisi && cins && yas >= 16) {
    const rol = npcSesRolu({ id: kim ?? '', gender: cins, age: yas });
    if (rol && varMi(`${an}_${rol}`)) return { havuz: `${an}_${rol}`, hiz: perde };
    const g = cins === 'kadın' ? 'k' : 'e', yasli = yas >= 55;
    if (yasli && varMi(`${an}_y${g}`)) return { havuz: `${an}_y${g}`, hiz: perde };
    if (varMi(`${an}_${g}`)) return { havuz: `${an}_${g}`, hiz: yasli ? perde * 0.95 : perde };
  }
  if (varMi(`${an}_n`)) return { havuz: `${an}_n`, hiz: 1 };
  if (!kisi) for (const g of ['e', 'ye', 'k']) if (varMi(`${an}_${g}`)) return { havuz: `${an}_${g}`, hiz: 1 }; // bekçi, hancı, öksüren komşu: kişi kaydı yok
  return null;
}

let ay: number | null = null, ayBas = 0, aySayi = 0;
const sonAn = new Map<string, number>(), sonKisi = new Map<string, number>();
/** Oyunun ayı değişince kişi sesi hakkı yenilenir (SesYonetmen bildirir). Ay akmayan yerde (çevrimiçi) hak üç dakikada yenilenir. */
export function insanSesiAyi(tur: number | null) { if (tur !== ay) { ay = tur; ayBas = Date.now(); aySayi = 0; } }

export type InsanSecim = { /** düzeye çarpan: uzaktaki ses için 0,6 gibi */ pay?: number; /** olasılık elemesini atla (son vuruş, tören anı) */ kesin?: boolean };
/** Tek kapı. Çaldıysa true. Ayar kapalıysa, söz sürüyorsa, sırası gelmediyse ya da uygun ses yoksa sessizce false. */
export function insanSesi(an: InsanAn, kisi?: SesKisisi | null, secim: InsanSecim = {}): boolean {
  const k = KURAL[an], simdi = Date.now(), kim = kisi?.id ?? kisi?.seed;
  if (sozVarMi()) return false; // söz > nida
  const anahtar = an + (k.sinif === 'dovus' ? ':' + (kim ?? '') : '');
  if (simdi - (sonAn.get(anahtar) ?? -Infinity) < k.ara) return false;
  if (!secim.kesin && k.sans != null && Math.random() > k.sans) return false;
  if (k.sinif === 'kisi') {
    if (simdi - ayBas > AY_YERINE) { ayBas = simdi; aySayi = 0; }
    if (aySayi >= AYLIK || (kim && simdi - (sonKisi.get(kim) ?? -Infinity) < KISI_ARA)) return false;
  }
  const h = insanHavuzu(an, kisi ?? undefined); if (!h) return false;
  const oynak = k.sinif === 'dovus' ? 0.97 + Math.random() * 0.06 : 0.99 + Math.random() * 0.02;
  if (!insanCal(h.havuz, { ses: k.ses * (secim.pay ?? 1), hiz: h.hiz * oynak, kis: !!k.kis })) return false;
  sonAn.set(anahtar, simdi);
  if (k.sinif === 'kisi') { aySayi++; if (kim) sonKisi.set(kim, simdi); }
  if (sonKisi.size > 80) sonKisi.clear();
  return true;
}

// ── Hazır anlar: çağıran ekran tek satır yazar ──
/** Dövüş teması. `agir`: güçlü darbe ya da bitiriş. Kim vurduysa nidası, kim yediyse acısı; ikisi aynı karede bağırmaz. */
export function dovusSesi(o: { vuran?: SesKisisi | null; yiyen?: SesKisisi | null; isabet: boolean; agir?: boolean; dustu?: boolean }) {
  if (o.dustu && o.yiyen) { insanSesi('dusus', o.yiyen, { kesin: true }); return; }
  if (o.isabet && o.yiyen && insanSesi(o.agir ? 'agir' : 'aci', o.yiyen)) return;
  if (o.vuran) insanSesi('hamle', o.vuran);
}
/** Ölüm: dünya susar, tek nefes; ardından `sonra` (matem) çalar. Geri dönen işlev bekleyeni iptal eder. */
export function olumSesi(sonra: () => void): () => void {
  ortamiSus(2200); const nefes = insanSesi('sonnefes');
  const z = setTimeout(sonra, nefes ? 1500 : 0); return () => clearTimeout(z);
}
/** Atanın yankısı: ölürken duyulan son nefesi, eski kararı anıldığında uzaktan ve bir kez daha sönerek döner. Nefes sessizdir; cinsiyet söylemez, perdesi atanın adına göre sabittir. */
export function ataYankisi(ad: string): boolean {
  if (sozVarMi() || !insanVarMi('sonnefes_n')) return false;
  const hiz = kisiPerdesi(ad); ortamiSus(3400, 600);
  setTimeout(() => insanCal('sonnefes_n', { ses: 0.42, hiz, kis: false }), 500);
  setTimeout(() => insanCal('sonnefes_n', { ses: 0.16, hiz: hiz * 0.96, kis: false }), 2500); // ilki bitince: aynı kayıt kendini kesmesin
  return true;
}
/** Taç: soluklar tutulur, sonra `an` (zafer) ve halkın sesi. */
export function tacSesi(an: () => void): () => void {
  ortamiSus(1300); const tuttu = insanSesi('tutma', null, { kesin: true }), z = [setTimeout(an, tuttu ? 1000 : 0), setTimeout(() => insanSesi('halk'), tuttu ? 1900 : 900)];
  return () => z.forEach(clearTimeout);
}
