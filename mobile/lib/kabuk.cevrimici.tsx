// Kök düzenin çevrimiçi kısmı: oturum ve dünya durumu app/online/_layout.tsx'te kurulur, burada yalnız ses vardır.
import type { ReactNode } from "react";
import { View } from "react-native";
import { SesYonetmen } from "./ses-yonetmen";

export const OZEL_EKRANLAR: readonly { name: string; options: object }[] = [];

export function OyunKabugu({ children }: { children: ReactNode }) {
  return <><SesYonetmen /><View style={{ flex: 1 }}>{children}</View></>;
}
