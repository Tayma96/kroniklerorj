// Çevrimiçi yerel depo: AsyncStorage üzerinde küçük bir soyutlama; bütün anahtarlar "kronikler_online_" ile başlar
// ve tek oyunculu kayıtla hiçbir anahtarı paylaşmaz.
// Oturum belirteci cihazın güvenli deposunda (Android Keystore / iOS Keychain; expo-secure-store) tutulur. Belirteç
// AsyncStorage'a düz yalnız web önizlemesinde yazılır; cihazda güvenli depo yoksa oturum yalnız bellekte kalır
// (uygulama kapanınca yeniden giriş istenir). Eski sürümün AsyncStorage'daki belirteci
// ilk okumada güvenli depoya taşınır ve eski yerinden silinir.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { Cinsiyet } from "./protokol";
import { izTemizle } from "./istek-izi";

const ONEK = "kronikler_online_";
const OTURUM = ONEK + "oturum";
const TASLAK = ONEK + "taslak";
const SINEMATIK = ONEK + "sinematik";
const IMLEC = ONEK + "imlec";
const MESLEK = ONEK + "meslek";
const AKIS_IZI = ONEK + "akis_izi";
const TEST_CIHAZ = ONEK + "testCihaz";
const KURULUM = ONEK + "kurulum";
const HATIRLATMA = ONEK + "hatirlatma";
const HAN_SECIMI = ONEK + "hanSecimi";

// Sunucunun oturum biçimi: base64url(yük).base64url(HMAC-SHA256).
const OTURUM_BICIMI = /^[A-Za-z0-9_-]{1,2048}\.[A-Za-z0-9_-]{43}$/;
const ISTEK_NO_BICIMI = /^[A-Za-z0-9_-]{8,64}$/;

async function oku(anahtar: string): Promise<string | null> {
  try { return await AsyncStorage.getItem(anahtar); } catch { return null; }
}
async function yaz(anahtar: string, deger: string): Promise<void> {
  try { await AsyncStorage.setItem(anahtar, deger); } catch {}
}
async function sil(anahtar: string): Promise<void> {
  try { await AsyncStorage.removeItem(anahtar); } catch {}
}

type GizliDepo = typeof import("expo-secure-store");
let gizliModul: GizliDepo | null | undefined;
let gizliVar: Promise<boolean> | undefined;
/** Güvenli depo modülü; yerel modül derlemede yoksa null (içe aktarma hatası uygulamayı düşürmez). */
function gizli(): GizliDepo | null {
  if (gizliModul === undefined) {
    try { gizliModul = require("expo-secure-store") as GizliDepo; } catch { gizliModul = null; }
  }
  return gizliModul;
}
function gizliKullanilir(): Promise<boolean> {
  return (gizliVar ??= (async () => {
    try { return (await gizli()?.isAvailableAsync()) === true; } catch { return false; }
  })());
}

export async function oturumOku(): Promise<string | null> {
  const g = (await gizliKullanilir()) ? gizli() : null;
  if (g) {
    try {
      const v = await g.getItemAsync(OTURUM);
      if (v && OTURUM_BICIMI.test(v)) return v;
    } catch { /* anahtar deposu okunamadı: eski depoya bakılır, yoksa yeniden giriş istenir */ }
  }
  const eski = await oku(OTURUM);
  if (!eski || !OTURUM_BICIMI.test(eski)) return null;
  if (g) {
    try {
      await g.setItemAsync(OTURUM, eski);
      await sil(OTURUM);
    } catch { /* taşınamadı: belirteç eski yerinde kalır, sonraki açılışta yeniden denenir */ }
  }
  return eski;
}
export async function oturumYaz(belirtec: string): Promise<void> {
  const g = (await gizliKullanilir()) ? gizli() : null;
  if (g) {
    try {
      await g.setItemAsync(OTURUM, belirtec);
      await sil(OTURUM);
      return;
    } catch { /* güvenli depoya yazılamadı */ }
  }
  // Düz depoya yalnız web önizlemesinde (cihazda belirteç düz metin olarak diske yazılmaz).
  if (Platform.OS === "web") await yaz(OTURUM, belirtec);
}
export async function oturumSil(): Promise<void> {
  izTemizle();
  try { await gizli()?.deleteItemAsync(OTURUM); } catch {}
  await sil(OTURUM);
}

/** Henüz sunucuya kaydedilmemiş profil taslağı; istekNo yeniden denemelerde aynı kalır. */
export interface Taslak {
  ad: string;
  cinsiyet: Cinsiyet | null;
  istekNo: string;
  /** Seçilen yerleşim kimliği (davetsiz yol). */
  yerlesim?: string;
  /** Kabul edilen koşul sürümü (Play uyumu; profil kurulurken sunucuya gider). Yaş sorulmaz. */
  onay?: number;
}

export async function taslakOku(): Promise<Taslak | null> {
  const ham = await oku(TASLAK);
  if (!ham) return null;
  try {
    const v: unknown = JSON.parse(ham);
    if (typeof v !== "object" || v === null) return null;
    const { ad, cinsiyet, istekNo, yerlesim, onay } = v as Record<string, unknown>;
    if (typeof ad !== "string" || ad.length > 64 || typeof istekNo !== "string" || !ISTEK_NO_BICIMI.test(istekNo)) return null;
    return {
      ad,
      cinsiyet: cinsiyet === "erkek" || cinsiyet === "kadın" ? cinsiyet : null,
      istekNo,
      ...(typeof yerlesim === "string" && yerlesim.length <= 32 ? { yerlesim } : {}),
      ...(typeof onay === "number" && Number.isInteger(onay) ? { onay } : {}),
    };
  } catch {
    return null;
  }
}
export const taslakYaz = (t: Taslak) => yaz(TASLAK, JSON.stringify(t));
export const taslakSil = () => sil(TASLAK);

/** Açılış sinematiği bu hesapta izlendi mi (hesap kimliği tutulur, başka hesapla girince yeniden oynar). */
export async function sinematikGoruldu(hesapId: string): Promise<boolean> {
  return (await oku(SINEMATIK)) === hesapId;
}
export const sinematikIsaretle = (hesapId: string) => yaz(SINEMATIK, hesapId);

/**
 * Olay defteri imleci: bu hesapta en son okunan olay sırası (GET /v1/olaylar?imlec=). Hesap kimliğiyle saklanır;
 * başka hesapla girilince sıfırdan başlar.
 */
export async function imlecOku(hesapId: string): Promise<number | null> {
  const ham = await oku(IMLEC);
  if (!ham) return null;
  try {
    const v: unknown = JSON.parse(ham);
    if (typeof v !== "object" || v === null) return null;
    const { h, i } = v as Record<string, unknown>;
    return h === hesapId && typeof i === "number" && Number.isSafeInteger(i) && i >= 0 ? i : null;
  } catch {
    return null;
  }
}
export const imlecYaz = (hesapId: string, imlec: number) => yaz(IMLEC, JSON.stringify({ h: hesapId, i: Math.max(0, Math.floor(imlec)) }));

/**
 * Son meslek yanıtının yerel kopyası (meslek kaydı, kademe eşikleri, envanter). Sunucu GET /v1/yerlesim'de meslek
 * göndermediği sürece ekran açılışında bilinen son durumu gösterir; sunucu her yazma yanıtında doğrusunu döndürür.
 * Biçim denetimi çağıranda (protokol.ts meslekKaydiMi) yapılır.
 */
export async function meslekOku(hesapId: string): Promise<{ m: unknown; k: unknown; e: unknown } | null> {
  const ham = await oku(MESLEK);
  if (!ham) return null;
  try {
    const v: unknown = JSON.parse(ham);
    if (typeof v !== "object" || v === null) return null;
    const { h, m, k, e } = v as Record<string, unknown>;
    return h === hesapId ? { m, k, e } : null;
  } catch {
    return null;
  }
}
export const meslekYaz = (hesapId: string, m: unknown, k: unknown, e: unknown) => yaz(MESLEK, JSON.stringify({ h: hesapId, m, k, e }));

/** Akışın "yaptıkların" satırları (akis-izi.ts): yalnız bu cihazda, bu hesap için. Biçim denetimi çağırandadır. */
export async function akisIziOku(hesapId: string): Promise<unknown[]> {
  const ham = await oku(AKIS_IZI);
  if (!ham) return [];
  try {
    const v: unknown = JSON.parse(ham);
    const { h, l } = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
    return h === hesapId && Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}
export const akisIziYaz = (hesapId: string, l: unknown[]) => yaz(AKIS_IZI, JSON.stringify({ h: hesapId, l }));

const TEST_CIHAZ_BICIMI = /^test-[A-Za-z0-9_-]{16,64}$/;

/**
 * Test hesabını cihazda sabit tutar; aynı cihaz sonraki girişte aynı test hesabına döner. Güvenlik D5: kimlik test
 * girişinde hesabın tek sırrıdır, bu yüzden güvenli depoda (Keystore/Keychain; Android otomatik yedeğine girmez)
 * tutulur; eski sürümün AsyncStorage'daki kimliği ilk okumada taşınır.
 */
export async function testCihazKimligi(): Promise<string> {
  const g = (await gizliKullanilir()) ? gizli() : null;
  if (g) {
    try {
      const v = await g.getItemAsync(TEST_CIHAZ);
      if (v && TEST_CIHAZ_BICIMI.test(v)) return v;
    } catch { /* okunamadı: eski depoya bakılır */ }
  }
  const onceki = await oku(TEST_CIHAZ);
  // Eski kısa kimlik biçime uyuyorsa aynen döner (hesap kaybolmaz); yenisi 24 rastgele bayt (192 bit).
  const kimlik = onceki && TEST_CIHAZ_BICIMI.test(onceki) ? onceki : "test-" + rastgeleKimlik(24);
  if (g) {
    try {
      await g.setItemAsync(TEST_CIHAZ, kimlik);
      await sil(TEST_CIHAZ);
      return kimlik;
    } catch { /* güvenli depoya yazılamadı: düz depoda kalır */ }
  }
  if (kimlik !== onceki) await yaz(TEST_CIHAZ, kimlik);
  return kimlik;
}

/**
 * Kalıcı rastgele kurulum kimliği (ekonomi denetimi O4): girişte sunucuya gider, sunucu tuzlu özetini hesap kümesi
 * izine katar (aynı cihazdaki alt hesaplar aynı küme sayılır). Kişisel veri değildir: cihazdan, hesaptan ya da
 * donanımdan türetilmez, yalnız bu kurulumda bir kez üretilir; hesap silinince yerel veriyle birlikte silinir.
 */
export async function kurulumKimligi(): Promise<string> {
  const onceki = await oku(KURULUM);
  if (onceki && /^[A-Za-z0-9_-]{16,64}$/.test(onceki)) return onceki;
  const yeni = rastgeleKimlik(24);
  await yaz(KURULUM, yeni);
  return yeni;
}

type KriptoModul = typeof import("expo-crypto");
let kriptoModul: KriptoModul | null | undefined;
/** Rastgele baytlar: çalışma zamanının crypto.getRandomValues'u, yoksa expo-crypto (Hermes); ikisi de yoksa false. */
function guvenliRastgele(bayt: Uint8Array): boolean {
  const kripto = (globalThis as { crypto?: { getRandomValues?: (b: Uint8Array) => Uint8Array } }).crypto;
  if (kripto?.getRandomValues) { try { kripto.getRandomValues(bayt); return true; } catch { /* expo-crypto denenir */ } }
  if (kriptoModul === undefined) {
    try { kriptoModul = require("expo-crypto") as KriptoModul; } catch { kriptoModul = null; }
  }
  try { kriptoModul?.getRandomValues(bayt); return !!kriptoModul; } catch { return false; }
}

/** n rastgele bayttan base64url (A-Za-z0-9_-) dizgi; güvenli kaynak yoksa (yalnız eski yerel derleme) Math.random karışımı. */
function rastgeleKimlik(n: number): string {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bayt = new Uint8Array(n);
  const doldu = guvenliRastgele(bayt);
  if (!doldu) {
    let t = Date.now() ^ Math.floor((globalThis as { performance?: { now(): number } }).performance?.now?.() ?? 0);
    for (let i = 0; i < n; i++) { t = (Math.imul(t ^ (t >>> 15), 2246822507) + i) | 0; bayt[i] = (Math.floor(Math.random() * 256) ^ t) & 255; }
  }
  let s = "";
  for (let i = 0; i < n; i += 3) {
    const x = (bayt[i] << 16) | ((bayt[i + 1] ?? 0) << 8) | (bayt[i + 2] ?? 0);
    s += a[(x >>> 18) & 63] + a[(x >>> 12) & 63] + a[(x >>> 6) & 63] + a[x & 63];
  }
  return s.slice(0, Math.ceil((n * 4) / 3));
}

/** Yeni bir istek numarası: zaman + 20 rastgele karakter (sunucu biçimi [A-Za-z0-9_-]{8,64}). */
export function istekNoUret(): string {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bayt = new Uint8Array(20);
  if (!guvenliRastgele(bayt)) for (let i = 0; i < bayt.length; i++) bayt[i] = Math.floor(Math.random() * 256);
  let s = Date.now().toString(36) + "-";
  for (const b of bayt) s += a[b % a.length];
  return s;
}

/** İsteğe bağlı barınma hatırlatması (varsayılan kapalı; hatirlatma.ts). */
export async function hatirlatmaOku(): Promise<boolean> {
  return (await oku(HATIRLATMA)) === "1";
}
export const hatirlatmaYaz = (acik: boolean) => (acik ? yaz(HATIRLATMA, "1") : sil(HATIRLATMA));

/** Arka Sokak'ın ilk açıklaması: her rol için cihazda bir kez görünür. */
export async function sucIlkGoruldu(rol: string): Promise<boolean> {
  return (await oku(ONEK + "suc_ilk_" + rol)) === "gordu";
}
export const sucIlkIsaretle = (rol: string) => yaz(ONEK + "suc_ilk_" + rol, "gordu");

/** 4.9: yerleşim başına son seçilen han numarası (cihazda; yalnız kolaylık, sunucu hiçbir şeyi buna bağlamaz). */
async function hanSecimleri(): Promise<Record<string, number>> {
  try {
    const v = JSON.parse((await oku(HAN_SECIMI)) ?? "{}") as unknown;
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, number>) : {};
  } catch { return {}; }
}
export async function hanSecimiOku(yerlesim: string): Promise<number | null> {
  const n = (await hanSecimleri())[yerlesim];
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 9 ? n : null;
}
export async function hanSecimiYaz(yerlesim: string, no: number): Promise<void> {
  const l = await hanSecimleri();
  if (l[yerlesim] === no) return;
  delete l[yerlesim];
  l[yerlesim] = no;
  // Göçten sonra eski yerleşimler birikmesin: en çok 12 kayıt.
  const anahtarlar = Object.keys(l);
  for (const k of anahtarlar.slice(0, Math.max(0, anahtarlar.length - 12))) delete l[k];
  await yaz(HAN_SECIMI, JSON.stringify(l));
}

/** Hesap silindikten sonra: çevrimiçi yerel verinin tamamı (oturum, taslak, imleç, önbellek; "kronikler_online_" önekli). */
export async function yerelTemizle(): Promise<void> {
  await oturumSil();
  try { await gizli()?.deleteItemAsync(TEST_CIHAZ); } catch {}
  try {
    const anahtarlar = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(ONEK));
    if (anahtarlar.length) await AsyncStorage.multiRemove(anahtarlar);
  } catch { /* depo okunamadı: tek tek bilinenler silinir */
    for (const k of [TASLAK, SINEMATIK, IMLEC, MESLEK, AKIS_IZI, HATIRLATMA, HAN_SECIMI]) await sil(k);
  }
}
