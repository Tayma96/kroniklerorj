// Takma kimlik: hesap kimliği (HesapDO, 64 onaltılık hane) istemciye dönmez. Han masası oyuncuları birbirine bir
// kimlikle göstermek zorundadır (koltuk, sustur, armağan…); telde o kimliğin yerine bu takma ad geçer. Hesaptan
// türer (bütün DO'larda aynı, ek kayıt yok), geri çevrilemez; istemcinin geri yolladığı takma ad sunucuda bilinen
// hesaplarla karşılaştırılarak çözülür. Saf fonksiyonlar.

import { karma } from "./yerlesim/rastgele.ts";

export const HESAP_KIMLIGI = /\b[0-9a-f]{64}\b/g;
const TAM = /^[0-9a-f]{64}$/;
export const TAKMA_DESENI = /^k[0-9a-z]{28}$/;

/** Hesabın takma kimliği. Hesap kimliği biçiminde olmayan metin (test adı, zaten takma) aynen döner. */
export function takmaKimlik(hesap: string): string {
  if (!TAM.test(hesap)) return hesap;
  let s = "k";
  // Her parça farklı döndürülmüş metinden: 128 bit; 256 bitlik kimlik geri bulunamaz.
  for (let i = 0; i < 4; i++) s += karma(i, hesap.slice(i * 13), hesap.slice(0, i * 13)).toString(36).padStart(7, "0");
  return s;
}

/** Metindeki (JSON) bütün hesap kimliklerini takma kimliğe çevirir. */
export const takmaMetin = (metin: string): string => metin.replace(HESAP_KIMLIGI, takmaKimlik);

/** İstemciden gelen kimlik (takma ya da eski istemcide hesap kimliği) bu hesabı mı gösteriyor. */
export const ayniHesap = (hesap: string, ham: unknown): boolean => typeof ham === "string" && (ham === hesap || ham === takmaKimlik(hesap));
