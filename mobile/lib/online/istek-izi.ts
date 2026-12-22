// istekNo'nun izi: aynı işlem (aynı uç, aynı gövde) kesin sonuçlanana kadar AYNI istek numarasıyla gider.
// Yanıt yolda kaybolursa (ağ koptu, zaman aşımı, 5xx) sunucu işi yapmış olabilir; oyuncu düğmeye yeniden basınca yeni
// numara üretilirse akçe iki kez harcanır. Ekranlar numarayı her basışta üretir; bu modül iki HTTP taşıyıcısında
// (istemci.ts, ek-istemci.ts) araya girip belirsiz kalan numarayı geri koyar. Başarı ya da kesin ret gelince iz silinir.
// İz birkaç dakika yaşar: oyuncu sonucu ekranda görüp çok sonra aynı işi BİLEREK yinelerse bu yeni bir işlemdir.
// Yalnız bellekte tutulur. Yaprak dosyadır.
type Numara = { istekNo: string; istekId?: string };
export const IZ_OMRU_MS = 3 * 60_000;
const iz = new Map<string, { no: Numara; an: number }>();
const EN_COK = 64;

export interface IzliIstek { govde: unknown; imza: string | null }

/** Gövdedeki numarayı, aynı işlem hâlâ belirsizse eskisiyle değiştirir. istekNo'suz gövde olduğu gibi döner. */
export function izAl(yol: string, govde: unknown, simdi = Date.now()): IzliIstek {
  if (typeof govde !== "object" || govde === null || typeof (govde as { istekNo?: unknown }).istekNo !== "string") return { govde, imza: null };
  const { istekNo, ...kalan } = govde as Record<string, unknown> & { istekNo: string };
  // `karar` taşıyan yanıtlarda istekId yanıtlanan teklifin kimliğidir: imzada kalır, hiç değiştirilmez.
  const { istekId, ...istekIdsiz } = kalan;
  const uretilen = typeof istekId === "string" && !("karar" in kalan), is = uretilen ? istekIdsiz : kalan;
  const imza = yol + "\n" + JSON.stringify(is);
  const eski = iz.get(imza);
  let no = eski && simdi - eski.an <= IZ_OMRU_MS ? eski.no : null;
  if (!no) {
    no = { istekNo, ...(uretilen ? { istekId: istekId as string } : {}) };
    iz.delete(imza);
    if (iz.size >= EN_COK) iz.delete(iz.keys().next().value as string);
    iz.set(imza, { no, an: simdi });
  }
  return { govde: { ...is, ...no }, imza };
}

/** Sunucunun işi yapıp yapmadığı bilinmiyor mu? (4xx kesin rettir; 401/408/425/426/429 işlenmeden döner, numara durur.) */
const belirsizMi = (hata: string, durum: number) =>
  durum === 0 || durum >= 500 || durum === 401 || durum === 408 || durum === 425 || durum === 426 || durum === 429 || (durum < 400 && hata === "gecersiz_yanit");

export function izKapat(imza: string | null, sonuc: { ok: boolean; hata?: string }, durum: number): void {
  if (imza !== null && (sonuc.ok || !belirsizMi(sonuc.hata ?? "", durum))) iz.delete(imza);
}

/** Oturum değişince: başka hesabın numarası taşınmaz. */
export const izTemizle = () => iz.clear();
