// Süren dövüş gibi tam dikkat isteyen anlarda alt sekme çubuğu ve pusula düğmesi gizlenir: küçük ekranda sahneye yer açılır,
// yanlış dokunuşla meydandan ayrılınmaz. Ekran kendi hâlini bildirir, düzen (app/oyun/_layout.tsx) dinler.
import { useEffect, useState } from "react";

let sayi = 0;
const dinleyen = new Set<() => void>();
const duyur = () => dinleyen.forEach((f) => f());

/** Ekran `acik` olduğu sürece alt çubuğu gizler; ekran kapanınca kendiliğinden geri gelir. */
export function useTamEkran(acik: boolean): void {
  useEffect(() => {
    if (!acik) return;
    sayi++; duyur();
    return () => { sayi--; duyur(); };
  }, [acik]);
}
export function useTamEkranMi(): boolean {
  const [, yenile] = useState(0);
  useEffect(() => { const f = () => yenile((x) => x + 1); dinleyen.add(f); f(); return () => { dinleyen.delete(f); }; }, []);
  return sayi > 0;
}
