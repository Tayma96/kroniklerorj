// Hesap silme: yönetim tarafı (Play "hesap silme" şartı; docs/yayin/denetim-online.md ENGEL 1).
//   - Web silme isteği (`POST /hesap-sil/istek`, girişsiz): oyuncu numarası ve/veya e-posta ile kuyruğa girer. IP başına
//     günlük ve genel günlük sınır vardır (ikisi de depoda). Numara tek başına sahipliği kanıtlamaz: e-postasız istek
//     `dogrulanamaz` işaretlenir, panel yöneticiyi uyarır. Sahipliği kanıtlanabilen yol Google ile web silmedir
//     (src/index.ts webGoogleGiris; kuyruğa girmez, doğrudan silinir).
//   - Yönetici ucu `GET /yonetim/silme-istekleri`, `POST /yonetim/hesap-sil {istekNo, gerekce, istek?, numara?, reddet?}`:
//     silme HesapDO'da yürür (`hesapSilYonetim`). Kapanan isteğin e-posta ve açıklaması silinir (veri en aza indirme).
//   - Kimliksizleştirme (`hesapSilindi`, sayfalı + alarmla devam): YonetimDO'daki her kayıtta (işlem kaydı, şikâyet, yaptırım) silinen hesabın
//     kimliği rastgele `anon` ile değişir. Kayıtlar yasal saklama için kalır ama kişiye bağlanamaz.

import { istekNoCoz } from "../mantik.ts";
import { kimlikDegistir, silinmisMi } from "../hesap/silme.ts";
import { sayfaliDonustur, type Donusum, type TaramaIsi } from "../hesap/silme-tarama.ts";
import { numaraCoz, type NumaraSonucu } from "../kunye/numara.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { hane, reddet, tekrar, yaz, yetkiIste, type Oturum, type YonetimBaglami } from "./islem.ts";
import { gerekceCoz, metinTemizle } from "./yaptirim.ts";
import { trGunu } from "./sikayet.ts";

/** [PARAMETRE] Web silme isteği: IP başına günlük ve bütün IP'ler toplamı günlük en çok istek. */
export const SILME_ISTEK_IP_GUNLUK = 3;
export const SILME_ISTEK_GENEL_GUNLUK = 300;
/** [PARAMETRE] Bekleyen istek kuyruğunun en çok uzunluğu. */
export const SILME_BEKLEYEN_EN_COK = 2000;
/** [PARAMETRE] Açıklamanın en uzun hali; panelde gösterilen istek sayısı. */
export const SILME_ACIKLAMA_EN_UZUN = 500;
export const SILME_SAYFA = 100;

const SAYAC = "sayac:silme";
const ISTEK = "silme:"; // + 12 hane → SilmeIstegi
const BEKLEYEN = "silmeBekleyen"; // number[]
const GUN = "silmeGun"; // {gun, n}

export type SilmeDurumu = "bekliyor" | "uygulandi" | "reddedildi";

export interface SilmeIstegi {
  id: number;
  zaman: number;
  numara?: number;
  /** Yalnız bekleyen istekte tutulur; kapanınca silinir. */
  eposta?: string;
  aciklama?: string;
  dil?: string;
  /** Yalnız oyuncu numarasıyla geldi (iletişim yok): sahiplik doğrulanamaz; panel uyarır. */
  dogrulanamaz?: true;
  durum: SilmeDurumu;
  karar?: { zaman: number; kim: string };
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const EPOSTA = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[^\s@<>"]{2,24}$/;

/** Web formu gövdesi: `numara` (8 hane) ya da `eposta` en az biri; `aciklama` isteğe bağlı; `web` bal küpü boş olmalı. */
export function silmeIstegiCoz(govde: unknown): Sonuc<{ numara?: number; eposta?: string; aciklama?: string; dil?: string }> {
  if (!nesneMi(govde)) return hata("silme_istegi_gecersiz");
  if (typeof govde.web === "string" && govde.web.length > 0) return hata("silme_istegi_gecersiz");
  const numaraHam = typeof govde.numara === "string" ? govde.numara.trim() : govde.numara;
  const numara = numaraHam === undefined || numaraHam === "" ? undefined : numaraCoz(numaraHam);
  if (numaraHam !== undefined && numaraHam !== "" && numara === undefined) return hata("silme_istegi_gecersiz");
  const epostaHam = typeof govde.eposta === "string" ? govde.eposta.trim() : "";
  if (epostaHam && (epostaHam.length > 254 || !EPOSTA.test(epostaHam))) return hata("silme_istegi_gecersiz");
  if (numara === undefined && !epostaHam) return hata("silme_istegi_gecersiz");
  const a = typeof govde.aciklama === "string" ? metinTemizle(govde.aciklama) : "";
  if ([...a].length > SILME_ACIKLAMA_EN_UZUN) return hata("silme_istegi_gecersiz");
  const dil = typeof govde.dil === "string" && /^[a-z]{2}$/.test(govde.dil) ? govde.dil : undefined;
  return basarili({
    ...(numara !== undefined ? { numara } : {}),
    ...(epostaHam ? { eposta: epostaHam.toLowerCase() } : {}),
    ...(a ? { aciklama: a } : {}),
    ...(dil ? { dil } : {}),
  });
}

/** Web isteğini kuyruğa ekler. `ipIzni`: YonetimDO'nun depodaki IP kovası (false → hiz_siniri). */
export async function silmeIstegiEkle(b: YonetimBaglami, ipIzni: () => boolean | Promise<boolean>, govde: unknown): Promise<Sonuc<{ id: number }>> {
  const g = silmeIstegiCoz(govde);
  if (!g.ok) return g;
  if (!(await ipIzni())) return hata("hiz_siniri");
  const gun = trGunu(b.simdi);
  const sayac = (await b.depo.al<{ gun: number; n: number }>(GUN)) ?? { gun, n: 0 };
  const n = sayac.gun === gun ? sayac.n : 0;
  if (n >= SILME_ISTEK_GENEL_GUNLUK) return hata("hiz_siniri");
  const bekleyen = (await b.depo.al<number[]>(BEKLEYEN)) ?? [];
  if (bekleyen.length >= SILME_BEKLEYEN_EN_COK) return hata("kuyruk_dolu");
  const id = ((await b.depo.al<number>(SAYAC)) ?? 0) + 1;
  const istek: SilmeIstegi = { id, zaman: b.simdi, durum: "bekliyor", ...g.deger, ...(g.deger.eposta ? {} : { dogrulanamaz: true as const }) };
  await b.depo.koy({ [SAYAC]: id, [ISTEK + hane(id)]: istek, [BEKLEYEN]: [...bekleyen, id], [GUN]: { gun, n: n + 1 } });
  return basarili({ id });
}

const IP_KOVA = "silmeIp:"; // + IP özeti → {g, n}
const IP_KOVA_GUN = "silmeIpGun";

/**
 * Web silme isteği IP kovası (depoda; DO uykudan uyanınca sıfırlanmaz). IP ham saklanmaz: SHA-256 özetinin ilk 16
 * baytı. Gün değişince önceki günün kovaları sayfa sayfa silinir.
 */
export async function silmeIpIzni(depo: YonetimBaglami["depo"], liste: DepoListeleyici | undefined, ip: string, simdi: number): Promise<boolean> {
  const g = Math.floor(simdi / 86_400_000);
  const son = (await depo.al<number>(IP_KOVA_GUN)) ?? g;
  if (son < g && liste) {
    for (let i = 0; i < 8; i++) {
      const sayfa = await liste<unknown>(IP_KOVA, 128);
      if (sayfa.size) await depo.sil([...sayfa.keys()]);
      if (sayfa.size < 128) break;
    }
  }
  const ozet = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("silme-ip:" + ip)));
  const a = IP_KOVA + [...ozet.slice(0, 16)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const d = await depo.al<{ g: number; n: number }>(a);
  const n = d && d.g === g ? d.n : 0;
  if (n >= SILME_ISTEK_IP_GUNLUK) {
    if (son !== g) await depo.koy({ [IP_KOVA_GUN]: g });
    return false;
  }
  await depo.koy({ [a]: { g, n: n + 1 }, [IP_KOVA_GUN]: g });
  return true;
}

/** GET /yonetim/silme-istekleri: bekleyenler (eskiden yeniye) ve son kapananlar. */
export async function silmeIstekleri(o: Oturum): Promise<Sonuc<unknown>> {
  const red = await yetkiIste(o, "hesapSil");
  if (red) return red;
  const son = (await o.b.depo.al<number>(SAYAC)) ?? 0;
  const bekleyen = (await o.b.depo.al<number[]>(BEKLEYEN)) ?? [];
  const idler = [...new Set([...bekleyen.slice(0, SILME_SAYFA), ...Array.from({ length: Math.min(son, 20) }, (_, i) => son - i)])];
  const kayitlar = await o.b.depo.alCok<SilmeIstegi>(idler.map((i) => ISTEK + hane(i)));
  const liste = idler.flatMap((i) => {
    const k = kayitlar.get(ISTEK + hane(i));
    return k ? [k] : [];
  });
  return basarili({
    bekleyen: liste.filter((k) => k.durum === "bekliyor"),
    kapanan: liste.filter((k) => k.durum !== "bekliyor").sort((a, b) => b.id - a.id),
    bekleyenSayi: bekleyen.length,
  });
}

/**
 * POST /yonetim/hesap-sil {istekNo, gerekce, istek?, numara?, reddet?}. `reddet`: isteği uygulamadan kapatır.
 * Uygulamada hedef numaradan çözülür; moderatör kendi hesabını ya da başka yöneticinin hesabını silemez.
 */
export async function hesapSilUygula(
  o: Oturum,
  govde: unknown,
  hedefDenetle: (hedef: string) => Promise<"kendi_hedef" | "yetki_yok" | undefined>,
): Promise<Sonuc<unknown>> {
  const g = nesneMi(govde) ? govde : {};
  const red = await yetkiIste(o, "hesapSil");
  if (red) return red;
  const no = istekNoCoz(g);
  if (!no.ok) return reddet(o, "hesapSil", no.hata);
  const gerekce = gerekceCoz(g.gerekce);
  if (!gerekce.ok) return reddet(o, "hesapSil", gerekce.hata);
  const onceki = await tekrar(o, no.deger);
  if (onceki) return onceki;

  const istekId = g.istek === undefined || g.istek === null || g.istek === "" ? undefined : Number(g.istek);
  if (istekId !== undefined && (!Number.isSafeInteger(istekId) || istekId < 1)) return reddet(o, "hesapSil", "gecersiz_istek");
  const istek = istekId === undefined ? undefined : await o.b.depo.al<SilmeIstegi>(ISTEK + hane(istekId));
  if (istekId !== undefined && !istek) return reddet(o, "hesapSil", "bulunamadi");
  if (istek && istek.durum !== "bekliyor") return reddet(o, "hesapSil", "karar_verildi", { ayrinti: { istek: istek.id } });

  const kapat = async (durum: SilmeDurumu): Promise<Record<string, unknown>> => {
    if (!istek) return {};
    const bekleyen = (await o.b.depo.al<number[]>(BEKLEYEN)) ?? [];
    const kapanan: SilmeIstegi = { id: istek.id, zaman: istek.zaman, ...(istek.numara ? { numara: istek.numara } : {}), ...(istek.dil ? { dil: istek.dil } : {}), ...(istek.dogrulanamaz ? { dogrulanamaz: true as const } : {}), durum, karar: { zaman: o.b.simdi, kim: o.y.eposta } };
    return { [ISTEK + hane(istek.id)]: kapanan, [BEKLEYEN]: bekleyen.filter((x) => x !== istek.id) };
  };

  if (g.reddet === true) {
    if (!istek) return reddet(o, "hesapSil", "gecersiz_istek");
    const sonuc = basarili({ istek: istek.id, durum: "reddedildi" as const });
    await yaz(o, no.deger, "hesapSilRed", { gerekce: gerekce.deger, ayrinti: { istek: istek.id } }, await kapat("reddedildi"), sonuc);
    return sonuc;
  }

  const numara = numaraCoz(g.numara ?? istek?.numara);
  if (numara === undefined) return reddet(o, "hesapSil", "gecersiz_istek", { ayrinti: { istek: istek?.id ?? null } });
  if (!o.b.dunyaCagir || !o.b.hesabaIlet) return reddet(o, "hesapSil", "yapilandirma_eksik");
  const bulunan = await o.b.dunyaCagir<NumaraSonucu>({ islem: "numaraBul", numara: String(numara) });
  if (!bulunan.ok) return reddet(o, "hesapSil", "kisi_yok", { ayrinti: { numara } });
  const hedef = bulunan.deger.hesapId;
  const engel = await hedefDenetle(hedef);
  if (engel) return reddet(o, "hesapSil", engel, { ayrinti: { numara } });
  const r = await o.b.hesabaIlet(hedef, { islem: "hesapSilYonetim", hesapId: hedef, islemNo: no.deger });
  if (!r.ok) return reddet(o, "hesapSil", r.hata, { ayrinti: { numara } });
  // Kayıtta hesap kimliği tutulmaz: yalnız numara (artık kimseye ait değil) ve istek numarası.
  const sonuc = basarili({ istek: istek?.id ?? null, numara, durum: "uygulandi" as const });
  await yaz(o, no.deger, "hesapSil", { gerekce: gerekce.deger, ayrinti: { numara, istek: istek?.id ?? null } }, await kapat("uygulandi"), sonuc);
  return sonuc;
}

/** Önekli sıralı listeleme (YonetimDO depolamasının `list`i). */
export type DepoListeleyici = <T>(onek: string, sinir: number, sonra?: string) => Promise<Map<string, T>>;

/**
 * Silinen hesabın kimliğini YonetimDO'nun bütün kayıtlarında `anon` ile değiştirir (anahtarlar dahil). Sayfalı ve devam
 * ettirilebilir (src/hesap/silme-tarama.ts): bir çağrıda en çok SILME_TARAMA.adim sayfa; bitmediyse `isBirak` ile iş
 * kaydı bırakılır, YonetimDO alarmı sürdürür. Tekrar güvenli: ikinci geçişte değişecek bir şey kalmaz. Yönetici
 * e-postaları ve parametreler etkilenmez (hesap kimliği taşımazlar).
 */
export async function kimliksizlestir(
  depo: YonetimBaglami["depo"],
  liste: DepoListeleyici | undefined,
  hesapId: string,
  anon: string,
  sonra?: string,
  isBirak?: (is: TaramaIsi) => Promise<void>,
): Promise<Sonuc<{ degisen: number; bitti: boolean; sonra?: string }>> {
  if (typeof hesapId !== "string" || hesapId.length < 8 || silinmisMi(hesapId) || !silinmisMi(anon)) return hata("gecersiz_istek");
  if (!liste) return basarili({ degisen: 0, bitti: true });
  const r = await sayfaliDonustur(liste, depo, "", kimlikDonusumu(hesapId, anon), sonra);
  if (!r.bitti && isBirak) await isBirak({ hesapId, anon, ...(r.sonra !== undefined ? { sonra: r.sonra } : {}) });
  return basarili({ degisen: r.degisen, bitti: r.bitti, ...(r.sonra !== undefined ? { sonra: r.sonra } : {}) });
}

/** Anahtar ve değerde hesap kimliği → anon. */
export function kimlikDonusumu(hesapId: string, anon: string): Donusum {
  return (a, v) => {
    const yA = a.includes(hesapId) ? a.split(hesapId).join(anon) : a;
    const yV = kimlikDegistir(v, hesapId, anon);
    return yA === a && yV === v ? undefined : { anahtar: yA, deger: yV };
  };
}
