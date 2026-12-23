// Suç koşulları: dünyanın gerçek durumunun (mevsim, olay, nöbetçi, hedef) yaklaşımlara etkisi — saf tablo, durum ve RNG içermez.
// o: icra oranına ek (puan/100) · l: ganimet çarpanı · a: takip (yakalanma) çarpanı. "hep" üç yaklaşıma da uygulanır.
export type SucIs = "yankesicilik" | "dukkan_soyma" | "soygun" | "konak_soygunu";
export type SucYol = "sessiz" | "hile" | "zor";
export interface KosulEtki { o?: number; l?: number; a?: number }
export type KosulEtkisi = Partial<Record<SucYol | "hep", KosulEtki>>;
export interface KosulTanim { icon: string; is: Partial<Record<SucIs, KosulEtkisi>> }

const her = (e: KosulEtkisi): Partial<Record<SucIs, KosulEtkisi>> => ({ yankesicilik: e, dukkan_soyma: e, soygun: e, konak_soygunu: e });
const KALABALIK: Partial<Record<SucIs, KosulEtkisi>> = {
  yankesicilik: { hep: { l: 1.2 }, hile: { o: 0.05 } }, dukkan_soyma: { hile: { o: 0.06 }, zor: { o: -0.05 } },
  soygun: { hep: { l: 1.15 }, hile: { o: 0.03 } }, konak_soygunu: { sessiz: { o: 0.07 }, zor: { o: -0.02 } },
};
const KITLIK = her({ hep: { l: 0.85 }, hile: { o: 0.06 }, zor: { o: -0.03 } });
const BOLLUK: Partial<Record<SucIs, KosulEtkisi>> = { yankesicilik: { hep: { l: 1.15 } }, dukkan_soyma: { hep: { l: 1.2 }, sessiz: { o: -0.02 } }, soygun: { hep: { l: 1.2 }, zor: { o: -0.03 } }, konak_soygunu: { hep: { l: 1.08 } } };

// ── Yerin hâli (en çok biri görünür; sıra öncelik sırasıdır) ──
export const YER_KOSUL: Record<string, KosulTanim> = {
  isyan: { icon: "crossed-swords", is: her({ hep: { a: 0.8 }, zor: { o: 0.06 }, hile: { o: -0.03 } }) },
  veba: { icon: "skull", is: { yankesicilik: { hep: { o: -0.06 } }, dukkan_soyma: { sessiz: { o: 0.07 }, hep: { l: 0.9 } }, soygun: { hep: { l: 0.85 }, zor: { o: 0.05 } }, konak_soygunu: { sessiz: { o: 0.05 }, hile: { o: -0.06 } } } },
  yangin: { icon: "flame", is: { yankesicilik: { hile: { o: 0.05 } }, dukkan_soyma: { sessiz: { o: 0.06 }, hep: { a: 0.85 } }, soygun: { hep: { a: 0.9 } }, konak_soygunu: { sessiz: { o: 0.05 }, hep: { a: 0.85 } } } },
  panayir: { icon: "party", is: KALABALIK },
  dugun: { icon: "party", is: KALABALIK },
  senlik: { icon: "party", is: KALABALIK },
  eskiya: { icon: "crossed-swords", is: { yankesicilik: { hep: { a: 0.9 } }, dukkan_soyma: { hep: { a: 0.85 }, zor: { o: 0.03 } }, soygun: { hep: { a: 1.2 }, zor: { o: -0.05 }, hile: { o: 0.05 } }, konak_soygunu: { hep: { a: 0.85 }, zor: { o: 0.03 } } } },
  savas: { icon: "shield", is: { yankesicilik: { hep: { a: 0.85 } }, dukkan_soyma: { hep: { a: 0.85 }, zor: { o: 0.04 } }, soygun: { hep: { l: 0.9 }, zor: { o: -0.05 }, hile: { o: 0.04 } }, konak_soygunu: { hep: { a: 0.85 }, zor: { o: 0.05 } } } },
  kuraklik: { icon: "sun", is: KITLIK },
  kitlik: { icon: "bread", is: KITLIK },
  ticaret: { icon: "camel", is: BOLLUK },
  maden: { icon: "anvil", is: BOLLUK },
  bereket: { icon: "wheat", is: her({ hep: { l: 1.12 }, hile: { o: 0.02 } }) },
  goc: { icon: "walk", is: her({ hile: { o: 0.06 }, sessiz: { o: -0.02 } }) },
};
// Şenlik ayları: events.ts FESTIVALS ile aynı (denetim karşılaştırır; events motoru çağırdığı için buradan içe alınamaz).
export const SENLIK_AYLARI = [2, 7, 11];
// Zindandaki gerçek kişinin yeri: hiçbir yerleşim değildir; kadro, evlilik ve göç havuzları onu kendiliğinden dışarıda bırakır.
export const ZINDAN_YER = "@zindan";
// ── Mevsim: şehir işiyle yol işi ayrı konuşur ──
export const MEVSIM_KOSUL: Record<string, KosulTanim> = {
  kis: { icon: "wool", is: { yankesicilik: { hep: { l: 0.9 } }, dukkan_soyma: { sessiz: { o: 0.05 } }, soygun: { hep: { l: 0.88 }, sessiz: { o: 0.04 } }, konak_soygunu: { sessiz: { o: 0.05 } } } },
  bahar: { icon: "wheat", is: { yankesicilik: { hile: { o: 0.03 } }, dukkan_soyma: { hile: { o: 0.04 } }, soygun: { hep: { l: 1.05 }, zor: { o: -0.05 } }, konak_soygunu: { hile: { o: 0.05 } } } },
  yaz: { icon: "sun", is: { yankesicilik: { sessiz: { o: 0.04 } }, dukkan_soyma: { sessiz: { o: -0.05 }, zor: { o: 0.05 } }, soygun: { hep: { l: 1.08 }, hile: { o: 0.04 } }, konak_soygunu: { sessiz: { o: -0.05 }, zor: { o: 0.07 } } } },
  guz: { icon: "coins", is: { yankesicilik: { hep: { l: 1.1 } }, dukkan_soyma: { hep: { l: 1.12 } }, soygun: { hep: { l: 1.1 }, zor: { o: 0.05 } }, konak_soygunu: { hep: { l: 1.06 }, zor: { o: 0.02 } } } },
};
// ── Nöbetçinin huyu (o ay kolluğu tutan gerçek kişi) — rv: rüşvet bedeli çarpanı (0 = almaz), sz: sızma payı ──
export const NOBET_KOSUL: Record<string, KosulTanim & { rv: number; sz: number; kac: number }> = {
  ilkeli: { icon: "shield", rv: 0, sz: 0, kac: 0, is: her({ hile: { o: -0.05 } }) },
  cikarci: { icon: "coins", rv: 0.7, sz: -0.12, kac: 0, is: her({ hile: { o: 0.03 }, sessiz: { o: -0.01 } }) },
  cekingen: { icon: "eye", rv: 1, sz: 0.06, kac: 0.08, is: her({ zor: { o: 0.06 } }) },
  sicak: { icon: "speaker", rv: 1.15, sz: 0, kac: 0, is: her({ hile: { o: 0.05 }, sessiz: { o: 0.01 } }) },
};
// ── Gözlenmiş hedefin hâli (yalnız keşif yapılmışsa bilinir) ──
export const HEDEF_KOSUL: Record<string, KosulTanim> = {
  silahli: { icon: "crossed-swords", is: her({ zor: { o: -0.08 }, sessiz: { o: 0.02 } }) },
  ihtiyar: { icon: "hourglass", is: her({ zor: { o: 0.05 }, sessiz: { o: -0.03 } }) },
  dalgin: { icon: "star", is: her({ sessiz: { o: 0.07 } }) },
  uyanik: { icon: "eye", is: her({ hile: { o: -0.07 }, zor: { o: 0.02 } }) },
  safdil: { icon: "family", is: her({ hile: { o: 0.07 } }) },
  varlikli: { icon: "coins", is: her({ hep: { l: 1.15 } }) },
};
export function kosulTopla(liste: { et: KosulEtkisi }[], yol: SucYol): { o: number; l: number; a: number } {
  let o = 0, l = 1, a = 1;
  for (const k of liste) for (const e of [k.et.hep, k.et[yol]]) if (e) { o += e.o || 0; l *= e.l ?? 1; a *= e.a ?? 1; }
  return { o: Math.max(-0.12, Math.min(0.14, o)), l: Math.max(0.7, Math.min(1.45, l)), a: Math.max(0.65, Math.min(1.3, a)) };
}
// Ortağın mesleği hangi işe yatkın olduğunu söyler; listede yoksa huyu belirler.
export const ORTAK_USTALIK: Record<string, SucYol> = {
  avcı: "sessiz", çoban: "sessiz", balıkçı: "sessiz", dokumacı: "sessiz", şifacı: "sessiz",
  tüccar: "hile", müzisyen: "hile", hancı: "hile", katip: "hile", kuyumcu: "hile",
  demirci: "zor", asker: "zor", marangoz: "zor", çiftçi: "zor", fırıncı: "hile",
};
