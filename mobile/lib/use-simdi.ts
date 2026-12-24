import { useEffect, useState } from "react";
import { useIsFocused } from "expo-router";

// Ekrandaki "kalan süre" saati. Üstüne başka ekran açılınca durur (yığın alttaki ekranı kaldırmaz: boşuna çizim pil yakar);
// öne gelince hemen güncellenir.
export function useSimdi(ms: number, acik = true): number {
  const odak = useIsFocused();
  const [simdi, setSimdi] = useState(() => Date.now());
  useEffect(() => {
    if (!acik || !odak) return;
    setSimdi((x) => (Date.now() - x < 1000 ? x : Date.now()));
    const id = setInterval(() => setSimdi(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, acik, odak]);
  return simdi;
}
