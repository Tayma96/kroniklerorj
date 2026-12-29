// Kök düzenin (app/_layout.tsx) oyuna özgü kısmı. Bu dosya tek oyunculunundur: hayat kaydı, kayıt şeridi ve ses yönetmeni.
// Çevrimiçi pakete kabuk.cevrimici.tsx girer (motor ve kayıt hiç yüklenmez).
import type { ReactNode } from "react";
import { View } from "react-native";
import { GameProvider } from "./store";
import { SesYonetmen } from "./ses-yonetmen";
import { KayitDurum, KayitGecisi } from "./kayit-durum";

/** Yığında özel davranışı olan ekranlar. */
export const OZEL_EKRANLAR: readonly { name: string; options: object }[] = [{ name: "meydan", options: { gestureEnabled: false, animation: "fade" } }];

export function OyunKabugu({ children }: { children: ReactNode }) {
  return <GameProvider>
    <SesYonetmen />
    <View style={{ flex: 1 }}><KayitDurum /><KayitGecisi>{children}</KayitGecisi></View>
  </GameProvider>;
}
