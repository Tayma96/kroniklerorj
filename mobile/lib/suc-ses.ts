// Suç ekranının sesi: her durum değişiminde yalnız EN AĞIR olan tek ses çalar (zindan > yakalanma > başarı).
import { useEffect, useRef } from "react";
import { playDungeon, playLock, playStaff } from "./sound";
import { insanSesi } from "./ses-insan";

/** Sonucu canlı an (gece işi) açığa çıkaracaksa sayfa sesi bir kez susar; an aynı sesi kapıda kendisi çalar. */
let sus = false; export const sucSesSus = () => { sus = true; };
/** `is`: son bitmiş işin değişmez kimliği (yoksa null); `basarili`: o iş kazançla mı bitti. İlk çizimde ses yoktur. */
export function useSucSes(d: { zindan: boolean; yakalandi: boolean; is: string | null; basarili: boolean }) {
  const once = useRef(d);
  useEffect(() => {
    const o = once.current; once.current = d;
    if (sus && (d.is !== o.is || d.yakalandi !== o.yakalandi)) { sus = false; return; }
    if (d.zindan && !o.zindan) playDungeon();
    else if (d.yakalandi && !o.yakalandi) { insanSesi("bekci"); playStaff(); }
    else if (d.is && d.is !== o.is && d.basarili) playLock();
  }, [d.zindan, d.yakalandi, d.is, d.basarili]);
}
