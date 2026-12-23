// Failin kararları (çevrimiçi suç): iz kaybettirme, zararı gizlice yerine koyma, teslim olma, ortakla susma ya da
// itiraf; ağacın açtığı gözdağı ve sıyrılma. Hepsi bedellidir, biri hep açıktır. Kararların kasabaya görünen etkisi ay
// dönümünde işler (suc-hukum.ts): karar anı kimseyi ele vermez. Saf: hata dönerse hiçbir şey değişmez.

import { MALLAR, type MalId } from "../icerik/mallar.ts";
import { basarili, hata, type HataKodu } from "../tipler.ts";
import { hakAcik } from "./beceri-etki.ts";
import { iliskiAl } from "./eylem.ts";
import { halDegistir } from "./hal.ts";
import { BECERILER, OZELLIKLER, takatHarca, type Beceri, type Ozellik } from "./karakter.ts";
import { adliAdet } from "./kalite.ts";
import { envanterEkle } from "./npc-taban.ts";
import { npcRef } from "./ortak.ts";
import { IZLER, delilDus, dosyaAcik, dosyaKimlik, emanetEkle, kademeBul, sucKimlikCoz, yasayanFailler, type Ganimet, type SucDosyasi } from "./suc-dosya.ts";
import { dugumVar } from "./suc-agac.ts";
import { hukumVer, dereceler } from "./suc-hukum.ts";
import { ganimetDegeri, type SucSonucu } from "./suc.ts";
import { dokumKur, zarAt } from "./ucgen-ortak.ts";
import { sirliZar, zarHazir } from "./zar-sirri.ts";
import type { Dokum, Karakter, Kasaba } from "./tipler.ts";

/** [PARAMETRE] İz kaybettirme: takat, sus payı (kasabaya döner), silinen delil. Bulanan izin gücü ay dönümünde yarılanır. */
export const IZ_SIL = { takat: 1, akce: 2, taban: 8, gizlilikBolen: 10, susturma: 5 } as const;
/** [PARAMETRE] Zararı yerine koyunca düşen delil. */
export const IADE_DELIL = 10;
/** [PARAMETRE] Gözdağı: takat, düşen delil, tanığın kini. */
export const GOZDAGI = { takat: 1, delil: 8, gorus: -15 } as const;
/** [PARAMETRE] Sıyrılma: takat, oran, tutulunca ve sıyrılınca yenen dayak (can). */
export const SIYRILMA = { takat: 1, taban: 35, dovusBolen: 4, ozellikCarpan: 2, alt: 15, ust: 75, canTutuldu: -18, canSiyrildi: -6 } as const;

const be = (k: Karakter, b: Beceri): number => k.be[BECERILER.indexOf(b)] ?? 0;
const oz = (k: Karakter, o: Ozellik): number => k.oz[OZELLIKLER.indexOf(o)] ?? 5;

/** Failin yürüyen dosyası; başkasının dosyası ile olmayan dosya aynı yanıtı verir. */
export function benimDosyam(k: Kasaba, o: string, ham: unknown): SucDosyasi | undefined {
  const no = sucKimlikCoz(ham, "sd");
  return k.su?.d.find((d) => d.i === no && dosyaAcik(d) && d.f.includes(o));
}

/** İz kaybettirmenin değeri (önizleme ve iş aynı sayıyı kullanır); hancının söylentiyi durdurma hakkı katılır. */
export const izSilDegeri = (kar: Karakter): number =>
  IZ_SIL.taban + Math.floor(be(kar, "gizlilik") / IZ_SIL.gizlilikBolen) + (hakAcik(kar, "soylentiDurdurma") ? IZ_SIL.susturma : 0);

/** Yerine koymanın bedeli: elde duran mal aynen, eksiği taban değeriyle akçe. */
export function iadeBedeli(kar: Karakter, pay: Ganimet | undefined): { akce: number; mal: Record<string, number> } {
  const x = { akce: pay?.akce ?? 0, mal: {} as Record<string, number> };
  for (const [m, n] of Object.entries(pay?.mal ?? {})) {
    const elde = Math.min(n, Math.max(0, (kar.ev?.[m] ?? 0) - adliAdet(kar, m)));
    if (elde > 0) x.mal[m] = elde;
    x.akce += (n - elde) * MALLAR[m as MalId].taban;
  }
  return x;
}

export function siyrilmaSansi(kar: Karakter): Dokum {
  const d = dokumKur();
  d.ekle("sans.suc.siyrilma", SIYRILMA.taban);
  d.ekle("sans.suc.dovus", Math.floor(be(kar, "dovus") / SIYRILMA.dovusBolen));
  d.ekle("sans.suc.guc", (oz(kar, "guc") - 5) * SIYRILMA.ozellikCarpan);
  d.ekle("sans.suc.ceviklik", (oz(kar, "ceviklik") - 5) * SIYRILMA.ozellikCarpan);
  return d.bitir(SIYRILMA.alt, SIYRILMA.ust);
}

export const KARARLAR = ["izSil", "yerineKoy", "gozdagi", "siyril", "sus", "itiraf", "teslim"] as const;
export type Karar = (typeof KARARLAR)[number];

/** Karar bugün neden kapalı (açıksa undefined). `yok`: bu dosyada hiç anlamı olmayan karar (ekranda gösterilmez). */
export function kararEngeli(k: Kasaba, kar: Karakter, d: SucDosyasi, karar: Karar, ay: number): HataKodu | "yok" | undefined {
  const ortakli = yasayanFailler(k, d).length > 1;
  switch (karar) {
    case "izSil":
      if (d.d === "celp") return "suc_dosya_kadida";
      if (d.iz?.[kar.o] === ay) return "suc_iz_silindi";
      return kar.pa < IZ_SIL.akce ? "para_yok" : undefined;
    case "yerineKoy":
      if (!d.b || !ganimetDegeri(d.py[kar.o]) || d.ia?.includes(kar.o)) return "yok";
      return kar.pa < iadeBedeli(kar, d.py[kar.o]).akce ? "para_yok" : undefined;
    case "gozdagi":
      if (!dugumVar(kar, "gozdagi") || d.gz || !d.z[1]) return "yok";
      return d.d === "celp" ? "suc_dosya_kadida" : undefined;
    case "siyril":
      return !dugumVar(kar, "disDis") || d.d !== "celp" || d.sy?.[kar.o] !== undefined ? "yok" : undefined;
    case "sus":
    case "itiraf":
      return ortakli ? undefined : "yok";
    case "teslim":
      // İki yaşayan ortak varken karar gizlidir (itiraf/sus); tek başına kalan fail kadıya gider ve iş orada biter.
      return ortakli ? "yok" : undefined;
  }
}

/** POST {islem: izSil {dosya, iz} | yerineKoy | gozdagi | siyril | sus | itiraf | teslim {dosya}}. */
export function failKarari(k: Kasaba, kar: Karakter, g: Record<string, unknown>, ay: number): SucSonucu {
  const karar = KARARLAR.find((x) => x === g.islem);
  if (!karar) return hata("gecersiz_istek");
  const d = benimDosyam(k, kar.o, g.dosya);
  if (!d) return hata("suc_dosya_yok");
  const engel = kararEngeli(k, kar, d, karar, ay);
  if (engel) return hata(engel === "yok" ? "suc_karar_yok" : engel);
  const bitir = (sonuc: Record<string, unknown>): SucSonucu => basarili({ yanit: { sonuc: { is: d.t, dosya: dosyaKimlik(d.i), kademe: kademeBul(d.dl), ...sonuc } }, olaylar: [] });
  switch (karar) {
    case "izSil": {
      const iz = IZLER.find((x) => x === g.iz);
      if (!iz || !d.z[IZLER.indexOf(iz)]) return hata("gecersiz_istek");
      if (!takatHarca(kar, ay, IZ_SIL.takat)) return hata("takat_yok");
      kar.pa -= IZ_SIL.akce;
      emanetEkle(d, { akce: IZ_SIL.akce });
      (d.iz ??= {})[kar.o] = ay;
      if (!d.sp?.includes(iz)) (d.sp ??= []).push(iz);
      delilDus(d, izSilDegeri(kar));
      return bitir({ tur: "izSil", iz });
    }
    case "yerineKoy": {
      const bedel = iadeBedeli(kar, d.py[kar.o]);
      kar.pa -= bedel.akce;
      for (const [m, n] of Object.entries(bedel.mal)) envanterEkle(kar, m as MalId, -n);
      emanetEkle(d, bedel);
      (d.ia ??= []).push(kar.o);
      delilDus(d, IADE_DELIL);
      return bitir({ tur: "yerineKoy", bedel });
    }
    case "gozdagi": {
      if (!zarHazir()) return hata("yapilandirma_eksik");
      if (!takatHarca(kar, ay, GOZDAGI.takat)) return hata("takat_yok");
      const zar = sirliZar("sucTanik", k.y, d.i);
      const npcler = [...k.dizin.values()].sort((a, b) => a.i - b.i);
      const tanik = npcler[Math.floor(zar() * npcler.length)];
      const ili = k.ili.get(kar.o);
      if (tanik && ili) iliskiAl(ili, tanik.i).an.push(["gozdagi", GOZDAGI.gorus, ay]);
      d.gz = 1;
      delilDus(d, GOZDAGI.delil);
      return bitir({ tur: "gozdagi", tanik: tanik ? npcRef(tanik) : null });
    }
    case "siyril": {
      if (!zarHazir()) return hata("yapilandirma_eksik");
      const sans = siyrilmaSansi(kar);
      if (!takatHarca(kar, ay, SIYRILMA.takat)) return hata("takat_yok");
      const oldu = zarAt(sirliZar("sucKacis", k.y, d.i, kar.o)) <= sans.toplam;
      (d.sy ??= {})[kar.o] = oldu ? 1 : 0;
      const hal = halDegistir(kar, ay, { can: oldu ? SIYRILMA.canSiyrildi : SIYRILMA.canTutuldu }, "hal.neden.sucKacis");
      return bitir({ tur: oldu ? "siyrildi" : "tutuldu", sans, can: hal.can ?? 0 });
    }
    case "sus":
    case "itiraf":
      (d.kr ??= {})[kar.o] = karar;
      return bitir({ tur: karar });
    case "teslim": {
      const m = dereceler({ ...d, kr: { [kar.o]: "itiraf" } }, [kar.o]);
      const r = hukumVer(k, d, ay, m, "teslim");
      return basarili({ yanit: { sonuc: { tur: "teslim", is: d.t, dosya: dosyaKimlik(d.i), kademe: null, ceza: r.cezalar.get(kar.o) ?? null } }, olaylar: r.olaylar });
    }
  }
}
