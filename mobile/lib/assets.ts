// Statik görsel haritası (RN require literal yol ister).
// Yaş kuşağı × mevsim. cocuk (0-12) · genc (13-29) · orta (30-54) · yasli (55+).
const HERO: Record<string, Record<string, any>> = {
  cocuk: {
    "Yaz": require("../assets/hero/cocuk_yaz.webp"),
    "Kış": require("../assets/hero/cocuk_kis.webp"),
    "Sonbahar": require("../assets/hero/cocuk_sonbahar.webp"),
    "İlkbahar": require("../assets/hero/cocuk_ilkbahar.webp"),
  },
  genc: {
    "Yaz": require("../assets/hero/genc_yaz.webp"),
    "Kış": require("../assets/hero/genc_kis.webp"),
    "Sonbahar": require("../assets/hero/genc_sonbahar.webp"),
    "İlkbahar": require("../assets/hero/genc_ilkbahar.webp"),
  },
  orta: {
    "Yaz": require("../assets/hero/orta_yaz.webp"),
    "Kış": require("../assets/hero/orta_kis.webp"),
    "Sonbahar": require("../assets/hero/orta_sonbahar.webp"),
    "İlkbahar": require("../assets/hero/orta_ilkbahar.webp"),
  },
  yasli: {
    "Yaz": require("../assets/hero/yasli_yaz.webp"),
    "Kış": require("../assets/hero/yasli_kis.webp"),
    "Sonbahar": require("../assets/hero/yasli_sonbahar.webp"),
    "İlkbahar": require("../assets/hero/yasli_ilkbahar.webp"),
  },
};
export function heroBand(age: number): string {
  if (age < 13) return "cocuk";
  if (age < 30) return "genc";
  if (age < 55) return "orta";
  return "yasli";
}
export function heroImage(age: number, season: string): any {
  const set = HERO[heroBand(age)] || HERO.cocuk;
  return set[season] || set["Yaz"];
}

// Her hero resminin gök maskesi (beyaz = gök): ay geçişinde güneş, hilal ve yıldız surların ardında kalır (lib/sayfa/ana/gok-ciz.ts).
const HERO_MASKE: Record<string, Record<string, any>> = {
  cocuk: { "Yaz": require("../assets/hero/gok/cocuk_yaz.webp"), "Kış": require("../assets/hero/gok/cocuk_kis.webp"), "Sonbahar": require("../assets/hero/gok/cocuk_sonbahar.webp"), "İlkbahar": require("../assets/hero/gok/cocuk_ilkbahar.webp") },
  genc: { "Yaz": require("../assets/hero/gok/genc_yaz.webp"), "Kış": require("../assets/hero/gok/genc_kis.webp"), "Sonbahar": require("../assets/hero/gok/genc_sonbahar.webp"), "İlkbahar": require("../assets/hero/gok/genc_ilkbahar.webp") },
  orta: { "Yaz": require("../assets/hero/gok/orta_yaz.webp"), "Kış": require("../assets/hero/gok/orta_kis.webp"), "Sonbahar": require("../assets/hero/gok/orta_sonbahar.webp"), "İlkbahar": require("../assets/hero/gok/orta_ilkbahar.webp") },
  yasli: { "Yaz": require("../assets/hero/gok/yasli_yaz.webp"), "Kış": require("../assets/hero/gok/yasli_kis.webp"), "Sonbahar": require("../assets/hero/gok/yasli_sonbahar.webp"), "İlkbahar": require("../assets/hero/gok/yasli_ilkbahar.webp") },
};
export function heroMaske(age: number, season: string): any { const set = HERO_MASKE[heroBand(age)]; return set[season] || set["Yaz"]; }

// Ana ekran ve şehir başlıkları için yazısız, mevsime ayrılmış kasaba görselleri.
const TOWN_SEASON: Record<string, any> = {
  "İlkbahar": require("../assets/tasarim/v4/town-ilkbahar.webp"),
  "Yaz": require("../assets/tasarim/v4/town-yaz.webp"),
  "Sonbahar": require("../assets/tasarim/v4/town-sonbahar.webp"),
  "Kış": require("../assets/tasarim/v4/town-kis.webp"),
};
export function townSeasonImage(season: string): any { return TOWN_SEASON[season] || TOWN_SEASON["Yaz"]; }

// Şehir mekânı kartlarının her biri kendi sahnesini kullanır (aynı panoramanın kırpıntısı değil).
const VENUE: Record<string, any> = {
  pazar: require("../assets/arka/pazar_yeri.webp"),
  mahalle: require("../assets/arka/mahalle_sokak.webp"),
  mulkler: require("../assets/arka/arazi_tapu.webp"),
  hanedan: require("../assets/arka/konak_avlu.webp"),
  atolye: require("../assets/arka/atolye_demirci.webp"),
  mektep: require("../assets/arka/medrese.webp"),
  orgutler: require("../assets/arka/lonca_avlu.webp"),
  iliskiler: require("../assets/arka/komsu_sofra.webp"),
  haberler: require("../assets/arka/tellal_meydan.webp"),
};
export function venueImage(id: string): any { return VENUE[id] || VENUE.pazar; }

// Mülk illüstrasyonları (FLUX üretimi; 13. yy Anadolu yağlıboya — portre/hero ile aynı stil).
const MULK: Record<string, any> = {
  tarla: require("../assets/mulk/tarla.webp"),
  ev: require("../assets/mulk/ev.webp"),
  dukkan: require("../assets/mulk/dukkan.webp"),
  han: require("../assets/mulk/han.webp"),
  degirmen: require("../assets/mulk/degirmen.webp"),
  bag: require("../assets/mulk/bag.webp"),
  atolye: require("../assets/arka/atolye_demirci.webp"),
};
export const MULK_BOS = require("../assets/mulk/bos.webp");
export const MULK_HERO = require("../assets/mulk/mulk_hero.webp");
export function mulkImage(type: string): any { return MULK[type] || MULK.ev; }

// Mektep illüstrasyonları (FLUX; ders amblemleri + okul atmosferi).
const MEKTEP: Record<string, any> = {
  din: require("../assets/mektep/din.webp"),
  matematik: require("../assets/mektep/matematik.webp"),
  edebiyat: require("../assets/mektep/edebiyat.webp"),
  beden: require("../assets/mektep/beden.webp"),
};
export const MEKTEP_HERO = require("../assets/mektep/mektep_hero.webp");
export function subjImage(id: string): any { return MEKTEP[id]; }

// Diyar haritası — 5 beylik bölgeli Anadolu (hero).
export const MAP_HERO = require("../assets/map/anadolu.webp");

// Portreler — yaş kuşağı + cinsiyete göre.
const PORTRE: Record<string, any> = {
  e_cocuk: require("../assets/portre/e_cocuk.webp"), e_ergen: require("../assets/portre/e_ergen.webp"),
  e_genc: require("../assets/portre/e_genc.webp"), e_yetiskin: require("../assets/portre/e_yetiskin.webp"),
  e_olgun: require("../assets/portre/e_olgun.webp"), e_yasli: require("../assets/portre/e_yasli.webp"),
  e_ihtiyar: require("../assets/portre/e_ihtiyar.webp"),
  k_cocuk: require("../assets/portre/k_cocuk.webp"), k_ergen: require("../assets/portre/k_ergen.webp"),
  k_genc: require("../assets/portre/k_genc.webp"), k_yetiskin: require("../assets/portre/k_yetiskin.webp"),
  k_olgun: require("../assets/portre/k_olgun.webp"), k_yasli: require("../assets/portre/k_yasli.webp"),
  k_ihtiyar: require("../assets/portre/k_ihtiyar.webp"),
};
function band(age: number): string {
  if (age <= 12) return "cocuk"; if (age <= 17) return "ergen"; if (age <= 24) return "genc";
  if (age <= 32) return "yetiskin"; if (age <= 45) return "olgun"; if (age <= 59) return "yasli"; return "ihtiyar";
}
export function portreImage(age: number, gender: "erkek" | "kadın"): any {
  const c = gender === "kadın" ? "k" : "e";
  return PORTRE[`${c}_${band(age)}`];
}

/** Portrenin yaş sırası (assets/canli/tac/yuz.webp atlasının sütunu); çocuk −1. */
export function portreSira(age: number): number { return ["ergen", "genc", "yetiskin", "olgun", "yasli", "ihtiyar"].indexOf(band(age)); }

// Hanedan armaları — soyada göre deterministik seçilir.
const ARMA: any[] = [
  require("../assets/arma/kurt.webp"), require("../assets/arma/tac.webp"), require("../assets/arma/hancer.webp"),
  require("../assets/arma/hilal.webp"), require("../assets/arma/kilic.webp"), require("../assets/arma/bugday.webp"),
];
// Madalyonun resim içindeki yeri (orta x, orta y, yarıçap; 384 karede): mühür bu daireyi balmumuna basar.
const ARMA_YER: [number, number, number][] = [[188, 182, 174], [188, 180, 162], [190, 182, 167], [190, 180, 154], [191, 180, 144], [188, 180, 169]];
export function armaNo(seed: string | number): number {
  const str = String(seed || "x"); let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h % ARMA.length;
}
export function armaImage(seed: string | number): any { return ARMA[armaNo(seed)]; }
/** Hanenin sancak rengi (armayla aynı sıra): al, lacivert, firuze… kumaşın 0–1 rengi. */
const ARMA_RENK: [number, number, number][] = [[0.20, 0.30, 0.86], [0.96, 0.10, 0.09], [0.66, 0.09, 0.34], [0.07, 0.60, 0.62], [0.10, 0.50, 0.22], [0.74, 0.25, 0.07]];
export function armaRengi(seed: string | number): [number, number, number] { return ARMA_RENK[armaNo(seed)]; }
export function armaYeri(seed: string | number): [number, number, number] { return ARMA_YER[armaNo(seed)]; }
