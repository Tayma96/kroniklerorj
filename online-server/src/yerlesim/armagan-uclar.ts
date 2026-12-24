// Debdebe armağanının oyun tarafı (ana tasarım §6.1–6.2, gelir kararı madde 8): HesapDO stoktan bir armağan harcayınca
// alanın teveccühü tutarıyla yazılır, armağan alanın vitrinine verenin adıyla girer ve süreli süsünü bırakır
// (gosteri.ts). En büyük armağan (`tellal`) bütün yerleşime duyurulur ve kroniğe geçer. İadede hepsi geri alınır.
// Akçe hareketi yoktur (alana ya da hancıya para payı yok). Bu modül Debdebe (`cosmetic`) verisini okumaz: tutar, ürün,
// süs ve süre HesapDO'dan değer olarak gelir. istekNo ile tekrar güvenlidir.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { ayniHesap } from "../takma.ts";
import { engelliMi } from "./engel.ts";
import { ARMAGAN_NOTU_EN_COK, armaganCikar, armaganKaydet, SUS_EN_UZUN, SUS_TURLERI, susGorunumu, susTazele, type SusTuru } from "./gosteri.ts";
import { olduMu } from "./hanedan.ts";
import { kronikEkle } from "./kronik.ts";
import type { YerlesimMotoru } from "./motor.ts";
import { oyuncuRef } from "./ortak.ts";
import { sakinTeveccuhYaz, teveccuhCikar, teveccuhEkle } from "./teveccuh.ts";
import { VITRIN_EN_COK } from "./teklif.ts";
import { teklifKimlik, toplumAl } from "./toplum.ts";

/** [PARAMETRE] Tek armağanın en çok teveccüh tutarı (HesapDO kataloğunun üstünde güvenlik sınırı). */
export const ARMAGAN_TEVECCUH_EN_COK = 1000;

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function tutarCoz(ham: unknown): number | undefined {
  return typeof ham === "number" && Number.isInteger(ham) && ham > 0 && ham <= ARMAGAN_TEVECCUH_EN_COK ? ham : undefined;
}

/** Süs: tür ve süre birlikte ve sınır içinde; yoksa süssüz armağan. */
function susCoz(ham: unknown): { st: SusTuru; sm: number } | undefined {
  if (!nesneMi(ham) || !(SUS_TURLERI as readonly unknown[]).includes(ham.tur)) return undefined;
  if (typeof ham.sure !== "number" || !Number.isInteger(ham.sure) || ham.sure <= 0 || ham.sure > SUS_EN_UZUN) return undefined;
  return { st: ham.tur as SusTuru, sm: ham.sure };
}

/**
 * `hesapId` veren; `govde.hedef` alanın hesap kimliği ya da yerel oyuncu kimliği (aynı yerleşimin sakini).
 * `govde.kimlik` armağanın tekil kimliği (iade bununla bulur), `an` sunucu anı, `not` süzülmüş not, `sus` süreli süs,
 * `tellal` yerleşime duyuru ve kronik satırı.
 */
export async function armaganTeveccuh(motor: YerlesimMotoru, hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const tutar = tutarCoz(govde.tutar);
  if (tutar === undefined || typeof govde.urun !== "string" || typeof govde.kimlik !== "string" || typeof govde.an !== "number") return hata("gecersiz_istek");
  const hs = typeof govde.hedef === "string" ? motor.kasaba.sakin.find((x) => ayniHesap(x.h, govde.hedef) || x.o === govde.hedef) : undefined;
  if (!hs) return hata("kisi_yok");
  const urun = govde.urun.slice(0, 40);
  const kimlik = govde.kimlik.slice(0, 64);
  const an = govde.an;
  const not = typeof govde.not === "string" ? Array.from(govde.not).slice(0, ARMAGAN_NOTU_EN_COK).join("") : "";
  return motor.ekonomiYaz(hesapId, govde, "diger", [hs.o], (kar, ay, ek) => {
    const k = motor.kasaba;
    const alan = k.kar.get(hs.o);
    if (!alan || olduMu(alan)) return hata("kisi_yok");
    if (alan.o === kar.o) return hata("kendi_hedef");
    if (engelliMi(k.tp, kar.o, alan.o)) return hata("engelli");
    const teveccuh = teveccuhEkle(alan, kar, "debdebe", ay, tutar);
    sakinTeveccuhYaz(hs, alan, ay);
    const tp = toplumAl(k);
    const i = tp.tn++;
    armaganKaydet(alan, { i, v: kar.o, va: kar.ad, ay, u: urun, z: an, k: kimlik, ...(not ? { nt: not } : {}), ...susCoz(govde.sus) }, VITRIN_EN_COK);
    susTazele(hs, alan);
    ek.toplum = true;
    ek.digerleri.push(alan.o);
    const armagan = teklifKimlik(i);
    const p = { urun, kim: oyuncuRef(kar), kisi: oyuncuRef(alan), armagan };
    ek.olaylar.push({ t: "debdebe", w: kar.o, h: alan.o, g: alan.o, n: 9, k: "olay.debdebe.armagan", p });
    ek.olaylar.push({ t: "debdebe", w: kar.o, h: alan.o, g: kar.o, n: 3, k: "olay.debdebe.verdin", p });
    if (govde.tellal === true) {
      ek.olaylar.push({ t: "debdebe", w: kar.o, h: alan.o, g: "", n: 5, k: "olay.debdebe.tellal", p });
      kronikEkle(k, { a: ay, t: "armagan", k: "kronik.debdebe.hilat", p: { kisi: oyuncuRef(alan), kim: oyuncuRef(kar), armagan } });
    }
    const sus = susGorunumu(hs, an);
    return basarili({ alanHesap: hs.h, alan: { id: alan.o, ad: alan.ad }, veren: { id: kar.o, ad: kar.ad }, teveccuh, armagan, ...(sus ? { sus } : {}) });
  });
}

/**
 * İade: `hesapId` alan. Teveccüh geri alınır, armağan vitrinden ve süsten çıkar, duyuru ve kronik satırı düzeltilir. Alan
 * göç ettiyse eski yerleşimde yalnız duyuru temizlenir (`sakin_yok` döner; HesapDO güncel yerleşimine gönderir).
 */
export async function armaganGeri(motor: YerlesimMotoru, hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const tutar = tutarCoz(govde.tutar);
  if (tutar === undefined) return hata("gecersiz_istek");
  // Duyuru eski yerleşimde, armağan alanın yanındadır: numara (yerel) duyuruyu, kimlik kaydı bulur.
  if (typeof govde.armagan === "string" && govde.yer === motor.kasaba.y) await motor.armaganDuyurusuSil(govde.armagan);
  return motor.ekonomiYaz(hesapId, govde, "diger", [], (kar, ay, ek) => {
    const dusulen = teveccuhCikar(kar, ay, tutar);
    const s = motor.kasaba.sakin.find((x) => x.o === kar.o);
    const a = typeof govde.kimlik === "string" ? armaganCikar(kar, govde.kimlik) : undefined;
    if (s) {
      sakinTeveccuhYaz(s, kar, ay);
      if (a) susTazele(s, kar);
    }
    if (a?.u) ek.olaylar.push({ t: "debdebe", w: "", h: kar.o, g: kar.o, n: 2, k: "olay.debdebe.geri", p: { urun: a.u } });
    return basarili({ dusulen });
  });
}
