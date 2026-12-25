// Sunucunun verdiği düello sonucunun (kazanan ve iki toplam) üç değişimlik temsili. Saf ve belirli: sonucu değiştirmez,
// aynı olay herkeste aynı oynar. Toplamlar yakınsa çekişmeli, açıksa tek taraflı görünür; son vuruş hep kazananındır.
import type { SonVurus } from "../combat";
export interface DuelloAdim { v: SonVurus; sol: number; sag: number; bitti: "sol" | "sag" | null }
type Pay = Pick<SonVurus, "mv" | "em" | "sonuc">;
const SOL_VURUR: Pay[] = [{ mv: "hamle", em: "ozel", sonuc: "isabet" }, { mv: "savustur", em: "hamle", sonuc: "savusturma" }, { mv: "ozel", em: "savustur", sonuc: "kirma" }];
const SAG_VURUR: Pay[] = [{ mv: "ozel", em: "hamle", sonuc: "iska" }, { mv: "hamle", em: "savustur", sonuc: "savusturuldu" }, { mv: "savustur", em: "ozel", sonuc: "kirildi" }];
const DENK: Pay[] = [{ mv: "hamle", em: "hamle", sonuc: "karsilikli" }, { mv: "savustur", em: "savustur", sonuc: "siyirma" }];

export function duelloTemsili(solKazandi: boolean, solToplam: number, sagToplam: number): DuelloAdim[] {
  const iz = Math.abs(Math.round(solToplam) * 31 + Math.round(sagToplam) * 17 + (solKazandi ? 5 : 0));
  const fark = Math.abs(solToplam - sagToplam) / Math.max(1, Math.max(solToplam, sagToplam)), cekisme = fark < 0.12;
  const vur = (solMu: boolean, i: number, hasar: number): SonVurus => { const p = (solMu ? SOL_VURUR : SAG_VURUR)[i % 3]; return { ...p, verilen: solMu ? hasar : 0, alinan: solMu ? 0 : hasar }; };
  const denk = DENK[iz % 2], h = 24 + (iz % 9);
  const ilk: SonVurus = cekisme ? vur(!solKazandi, iz, 34 + (iz % 7)) : { ...denk, verilen: h - 6, alinan: h - 6 };
  const orta: SonVurus = cekisme ? { ...denk, verilen: h, alinan: h } : vur(solKazandi, iz + 1, h + 12);
  let sol = 100, sag = 100;
  return [ilk, orta, null].map((x, i) => {
    const v = x ?? vur(solKazandi, iz + 2, solKazandi ? sag : sol);
    sol -= v.alinan; sag -= v.verilen;
    return { v, sol, sag, bitti: i === 2 ? (solKazandi ? "sag" : "sol") : null };
  });
}
