import { useIsFocused } from "expo-router";
import { useSadeMod } from "./use-sade-mod";

// Süs animasyonu şu an dönmeli mi? Sekmeler geçişte ekranı kaldırmaz: arkada kalan ekranın sonsuz döngüleri pil yakar.
// Sade modda ya da ekran öndeyken değilse false. Pencere (Modal) içindekiler kendi ekranının odağını taşır, çalışmayı sürdürür;
// kökteki katmanlar hep önde sayılır.
export function useCanli(): boolean {
  const sade = useSadeMod(), odak = useIsFocused();
  return !sade && odak;
}
