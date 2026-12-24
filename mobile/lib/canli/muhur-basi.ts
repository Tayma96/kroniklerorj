// Mührün basış mantığı (arayüzsüz, saat dışarıdan): kısa dokunuş ipucudur, yarım basış vazgeçmektir, tam basış sözü BİR kez mühürler.
// Vurduktan sonra hiçbir yol (bırakma, geri tuşu, ikinci dokunuş) sözü bozamaz ya da yineleyemez.
export const KISA = 200; // bundan kısa basış ne basar ne düşürür
export type BasiSaati = { simdi: () => number; kur: (f: () => void, ms: number) => unknown; iptal: (z: unknown) => void };
export function muhurBasisi(saat: BasiSaati, sure: number, is: { bastir: () => void; gevset: () => void; vur: () => void; vazgec: () => void }) {
  let durum: "bekle" | "bas" | "vurdu" | "son" = "bekle", t0 = 0, z: unknown;
  const vur = () => { if (durum !== "bekle" && durum !== "bas") return; durum = "vurdu"; saat.iptal(z); is.vur(); };
  const vazgec = () => { if (durum === "vurdu" || durum === "son") return; durum = "son"; saat.iptal(z); is.vazgec(); };
  return {
    bas() { if (durum !== "bekle") return; durum = "bas"; t0 = saat.simdi(); is.bastir(); z = saat.kur(vur, sure); },
    birak() { if (durum !== "bas") return; if (saat.simdi() - t0 > KISA) { vazgec(); return; } durum = "bekle"; saat.iptal(z); is.gevset(); },
    /** Yarıda kesilme (arka plan, arama): ne basılır ne vazgeçilir, yeniden denenir. */
    kes() { if (durum !== "bas") return; durum = "bekle"; saat.iptal(z); is.gevset(); },
    vur, vazgec, bitir() { saat.iptal(z); durum = "son"; },
  };
}
