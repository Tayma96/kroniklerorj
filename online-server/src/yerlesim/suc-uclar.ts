// Suç ve asayiş uçları (YerlesimDO → motor): GET /v1/yeralti görünüm, POST /v1/yeralti bütün hamleler. Yazmalar motorun
// istekNo'lu kabuğundan geçer (`sucYaz`): aynı istekNo aynı yanıtı döndürür, ikinci kez iş, ganimet, ceza ya da puan
// üretmez. İstemciden yalnız SEÇİM gelir (iş, plan, usul, iz, karar); oran, zar, ganimet, delil ve ceza sunucunundur.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import type { YerlesimMotoru } from "./motor.ts";
import { dilCoz } from "./ortak.ts";
import { dugumAl } from "./suc-agac.ts";
import { yeraltiGorunumu } from "./suc-gorunum.ts";
import { asayisIslem } from "./suc-iz.ts";
import { KARARLAR, failKarari } from "./suc-karar.ts";
import { ortaklikIslem, sucIsle, type SucSonucu } from "./suc.ts";

const ORTAKLIK: readonly unknown[] = ["davet", "kabul", "ret", "vazgec"];
const ASAYIS: readonly unknown[] = ["izSur", "kurgu"];

export function yeraltiOku(m: YerlesimMotoru, hesapId: string, dil: unknown): Promise<Sonuc<unknown>> {
  return m.sucOku(hesapId, (kar, ay) => basarili(yeraltiGorunumu(m.kasaba, kar, ay, dilCoz(dil))));
}

export function yeraltiUc(m: YerlesimMotoru, hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
  if (typeof govde !== "object" || govde === null || Array.isArray(govde)) return Promise.resolve(hata("gecersiz_istek"));
  const g = govde as Record<string, unknown>;
  const hedef = g.islem === "davet" ? m.sakinKimligi(g.hedef) : undefined;
  return m.sucYaz(hesapId, g, hedef ? [hedef] : [], (kar, ay, ek) => {
    const k = m.kasaba;
    let r: SucSonucu;
    if (g.islem === "isle") r = sucIsle(k, kar, g, ay);
    else if (ORTAKLIK.includes(g.islem)) r = ortaklikIslem(k, kar, { ...g, hedef }, ay);
    else if (ASAYIS.includes(g.islem)) r = asayisIslem(k, kar, g, ay);
    else if ((KARARLAR as readonly unknown[]).includes(g.islem)) r = failKarari(k, kar, g, ay);
    else if (g.islem === "dugum") {
      const d = dugumAl(kar, g.dugum);
      if (!d.ok) return d;
      r = basarili({ yanit: { sonuc: { tur: "dugum", dugum: d.deger.dugum } }, olaylar: [] });
    } else return hata("gecersiz_istek");
    if (!r.ok) return r;
    ek.olaylar.push(...r.deger.olaylar);
    // Görünüm yanıta konmaz: yanıt istek defterinde saklanır; ekran GET ile tazelenir.
    return basarili(r.deger.yanit);
  });
}
