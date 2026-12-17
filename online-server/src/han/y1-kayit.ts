// Masa başının ve hancının masa moderasyonu Y1'de yalnız eklenen ayrı bir kayda düşer (kötüye kullanım denetimi);
// yönetim panelinde "Han masası moderasyon kaydı" olarak görünür (GET /yonetim/masa-kayit, `kayitGor` yetkisi).
// İçerik: kimlikler, masa (ya da pano), olay numarası, işlem türü, yetki kaynağı, zaman. Sohbet metni yok.
//
// Hancı moderasyonu (src/han/hanci.ts) için YonetimDO aynı zamanda kapıdır: korunan hesaplar (kurucu/moderatörün
// kendi oyuncu hesabı; panele her girişte işaretlenir) hedef olamaz, hancı başına hız sınırı burada sayılır.

import type { Depo } from "../depo.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { hanciHizSay, hanciIslemiMi, type HanciIslemi } from "./hanci.ts";
import type { Pencere } from "./kurallar.ts";

export const MASA_ATMA_SAYAC = "masaatma#";
export const MASA_ATMA = "masaatma:"; // + 10 haneli sıra → MasaAtmaKaydi
/** Korunan oyuncu hesabı: + hesap kimliği → rol ("kurucu" | "moderator"). */
export const KORUNAN = "korunan:";
/** Hancı moderasyonu hız penceresi: + hesap kimliği → Pencere. */
export const HANCI_HIZ = "hancihiz:";
/** [PARAMETRE] Panelde sayfa başına masa moderasyon kaydı. */
export const MASA_KAYIT_SAYFASI = 50;

export interface MasaAtmaKaydi {
  masa: string;
  kim: string;
  hedef: string;
  olay: number;
  zaman: number;
  /** İşlem türü (yoksa "at": eski kayıt). */
  tur?: HanciIslemi;
  /** Yetki kaynağı (yoksa masa başı). */
  yetki?: "hanci";
}

export async function masaAtmaKaydet(depo: Depo, k: Omit<MasaAtmaKaydi, "tur"> & { tur?: string }): Promise<Sonuc<{ no: number }>> {
  const no = ((await depo.al<number>(MASA_ATMA_SAYAC)) ?? 0) + 1;
  const kayit: MasaAtmaKaydi = {
    masa: String(k.masa).slice(0, 128),
    kim: String(k.kim).slice(0, 128),
    hedef: String(k.hedef).slice(0, 128),
    olay: Number.isInteger(k.olay) ? k.olay : 0,
    zaman: Number.isFinite(k.zaman) ? k.zaman : 0,
    ...(hanciIslemiMi(k.tur) && k.tur !== "at" ? { tur: k.tur } : {}),
    ...(k.yetki === "hanci" ? { yetki: "hanci" as const } : {}),
  };
  await depo.koy({ [MASA_ATMA_SAYAC]: no, [MASA_ATMA + String(no).padStart(10, "0")]: kayit });
  return basarili({ no });
}

/** Panelden gelen yöneticinin kendi oyuncu hesabını korunan olarak işaretler (rolsüzse kaldırır). Değişmediyse yazmaz. */
export async function korunanYaz(depo: Depo, hesap: string, rol: string | undefined): Promise<void> {
  if (!hesap) return;
  const onceki = await depo.al<string>(KORUNAN + hesap);
  if (onceki === rol) return;
  if (rol) await depo.koy({ [KORUNAN + hesap]: rol });
  else await depo.sil([KORUNAN + hesap]);
}

/**
 * Hancı işleminden önce: hedef korunan hesapsa `korunan_hesap`; hancının hız sınırı dolduysa `hiz_siniri`. Deneme
 * sayılır (reddedilen hedef de). Korunan kurucu hesabı hancıysa hız sınırı uygulanmaz.
 */
export async function hanciKontrol(depo: Depo, kim: string, hedef: string, simdi: number): Promise<Sonuc<Record<string, never>>> {
  if (typeof kim !== "string" || !kim || typeof hedef !== "string") return hata("gecersiz_istek");
  const [korunanHedef, kimRol, onceki] = await Promise.all([
    hedef ? depo.al<string>(KORUNAN + hedef) : Promise.resolve(undefined),
    depo.al<string>(KORUNAN + kim),
    depo.al<Pencere>(HANCI_HIZ + kim),
  ]);
  const hiz = hanciHizSay(onceki, simdi, kimRol === "kurucu");
  await depo.koy({ [HANCI_HIZ + kim]: hiz.durum });
  if (korunanHedef) return hata("korunan_hesap");
  if (!hiz.izin) return hata("hiz_siniri");
  return basarili({});
}

/** Panel: masa moderasyon kayıtları yeniden eskiye (imleç: bir önceki sayfanın en küçük numarası). */
export async function masaKayitlari(depo: Depo, imlecHam: string | null | undefined): Promise<Sonuc<{ kayitlar: (MasaAtmaKaydi & { no: number })[]; imlec: number; dahaVar: boolean; toplam: number }>> {
  const son = (await depo.al<number>(MASA_ATMA_SAYAC)) ?? 0;
  let ust = son;
  if (imlecHam !== undefined && imlecHam !== null && imlecHam !== "") {
    const n = Number(imlecHam);
    if (!Number.isInteger(n) || n < 1) return hata("imlec_gecersiz");
    ust = Math.min(n - 1, son);
  }
  const nolar: number[] = [];
  for (let i = ust; i >= 1 && nolar.length < MASA_KAYIT_SAYFASI; i--) nolar.push(i);
  const anahtar = (i: number) => MASA_ATMA + String(i).padStart(10, "0");
  const kayitlar = await depo.alCok<MasaAtmaKaydi>(nolar.map(anahtar));
  const liste = nolar.flatMap((i) => {
    const k = kayitlar.get(anahtar(i));
    return k ? [{ no: i, ...k }] : [];
  });
  const en = nolar.at(-1) ?? 1;
  return basarili({ kayitlar: liste, imlec: en, dahaVar: en > 1, toplam: son });
}
