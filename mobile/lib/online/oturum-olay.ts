// HTTP katmanından (istemci.ts, ek-istemci.ts) durum sağlayıcısına iki olay. Tek mekanizma: bütün yetkili uçlar buradan geçer.
// - oturum: sunucu gönderilen belirteci reddetti (oturum_gecersiz / oturum_suresi_doldu, HTTP 401). Sağlayıcı yerel oturumu
//   siler ve girişe döner.
// - tekrar: istekNo 24 saatlik pencerede zaten işlenmiş, yanıtı saklı değil (istek_tekrar, HTTP 409). İşlem yapılmış
//   sayılır; sağlayıcı ilgili veriyi sunucudan yeniden yükler (yerel durum tahminle değişmez).
import type { OnlineHata } from "./protokol";

type Dinleyici = () => void;
const oturumDinleyicileri = new Set<Dinleyici>();
const tekrarDinleyicileri = new Set<Dinleyici>();
const guncellemeDinleyicileri = new Set<Dinleyici>();
let guncellemeGerekli = false;

const dinle = (k: Set<Dinleyici>, d: Dinleyici) => { k.add(d); return () => { k.delete(d); }; };
export const oturumDustuDinle = (d: Dinleyici) => dinle(oturumDinleyicileri, d);
export const istekTekrarDinle = (d: Dinleyici) => dinle(tekrarDinleyicileri, d);
/** Sunucu bu istemci sürümünü artık kabul etmiyor (HTTP 426 guncelleme_gerekli): tam ekran "Güncelle" gösterilir. */
export const guncellemeDinle = (d: Dinleyici) => dinle(guncellemeDinleyicileri, d);
export const guncellemeGerekliMi = () => guncellemeGerekli;

/** Sunucu süresinin yarısını geçen belirteci başarılı yanıtta yeniler (başlık `x-oturum-yeni`). */
type YenilemeDinleyici = (gonderilen: string, yeni: string) => void;
const yenilemeDinleyicileri = new Set<YenilemeDinleyici>();
export const oturumYenilendiDinle = (d: YenilemeDinleyici) => { yenilemeDinleyicileri.add(d); return () => { yenilemeDinleyicileri.delete(d); }; };
const BELIRTEC_BICIMI = /^[A-Za-z0-9_-]{1,2048}\.[A-Za-z0-9_-]{43}$/;
export function yenilemeOlayi(yanit: { headers?: { get(ad: string): string | null } }, gonderilen: string | null): void {
  const yeni = yanit.headers?.get("x-oturum-yeni");
  if (gonderilen && yeni && BELIRTEC_BICIMI.test(yeni)) for (const d of [...yenilemeDinleyicileri]) d(gonderilen, yeni);
}

/** Bir yanıt hatasını olaya çevirir. `belirtecGitti`: istekte Bearer belirteci vardı. */
export function yanitOlayi(kod: OnlineHata | string, durum: number, belirtecGitti: boolean): void {
  if (durum === 426 || kod === "guncelleme_gerekli") {
    guncellemeGerekli = true;
    for (const d of [...guncellemeDinleyicileri]) d();
  } else if (belirtecGitti && durum === 401 && (kod === "oturum_gecersiz" || kod === "oturum_suresi_doldu")) {
    for (const d of [...oturumDinleyicileri]) d();
  } else if (durum === 409 && kod === "istek_tekrar") {
    for (const d of [...tekrarDinleyicileri]) d();
  }
}
