// istekNo'nun izi: aynı işlem (aynı uç, aynı gövde) kesin sonuçlanana kadar AYNI istek numarasıyla gider.
// Yanıt yolda kaybolursa (ağ koptu, zaman aşımı, 5xx) sunucu işi yapmış olabilir; oyuncu düğmeye yeniden basınca yeni
// numara üretilirse akçe iki kez harcanır. Ekranlar numarayı her basışta üretir; bu modül iki HTTP taşıyıcısında
// (istemci.ts, ek-istemci.ts) araya girip belirsiz kalan numarayı geri koyar. Başarı ya da kesin ret gelince iz silinir.
// Yalnız bellekte tutulur. Yaprak dosyadır.
type Numara = { istekNo: string; istekId?: string };
const iz = new Map<string, Numara>();
const EN_COK = 64;

export interface IzliIstek { govde: unknown; imza: string | null }

/** Gövdedeki numarayı, aynı işlem hâlâ belirsizse eskisiyle değiştirir. istekNo'suz gövde olduğu gibi döner. */
export function izAl(yol: string, govde: unknown): IzliIstek {
  if (typeof govde !== "object" || govde === null || typeof (govde as { istekNo?: unknown }).istekNo !== "string") return { govde, imza: null };
  const { istekNo, istekId, ...is } = govde as Record<string, unknown> & { istekNo: string; istekId?: unknown };
  const imza = yol + "\n" + JSON.stringify(is);
  let no = iz.get(imza);
  if (!no) {
    no = { istekNo, ...(typeof istekId === "string" ? { istekId } : {}) };
    if (iz.size >= EN_COK) iz.delete(iz.keys().next().value as string);
    iz.set(imza, no);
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
