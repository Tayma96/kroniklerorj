// Portrelerde yüzün ortası (kare kesimin oranı): dar ışıkta yüz tam alevin üstüne otursun diye. Yeni portre eklenirse satırı da eklenir; yoksa orta alınır.
import { npcEvre, npcKimlik } from "../npc-portre";
type Yer = [number, number];
// [ergen, genç, olgun, yaşlı]
const NPC: Record<string, Yer[]> = {
  e01: [[.64, .47], [.62, .37], [.42, .38], [.51, .42]], e02: [[.53, .47], [.57, .41], [.55, .36], [.67, .46]], e03: [[.64, .45], [.38, .35], [.36, .36], [.39, .42]], e04: [[.47, .42], [.32, .47], [.36, .47], [.29, .47]],
  e05: [[.62, .42], [.55, .43], [.45, .38], [.42, .42]], e06: [[.58, .50], [.40, .50], [.44, .42], [.25, .45]], e07: [[.53, .47], [.53, .46], [.39, .46], [.34, .45]], e08: [[.62, .42], [.36, .30], [.45, .36], [.42, .42]],
  k01: [[.67, .40], [.54, .42], [.34, .38], [.53, .36]], k02: [[.39, .43], [.28, .42], [.42, .38], [.49, .40]], k03: [[.51, .42], [.43, .37], [.28, .39], [.36, .38]], k04: [[.39, .42], [.36, .40], [.32, .39], [.29, .42]],
  k05: [[.58, .47], [.46, .42], [.39, .41], [.36, .41]], k06: [[.50, .43], [.38, .37], [.19, .33], [.32, .38]], k07: [[.44, .43], [.32, .36], [.38, .32], [.36, .38]], k08: [[.57, .44], [.62, .42], [.31, .42], [.33, .38]],
};
const EVRE = { ergen: 0, genc: 1, olgun: 2, yasli: 3 } as const;
export function yuzYeri(k: { yas: number; cins: "erkek" | "kadın"; seed?: string }): Yer {
  const e = npcEvre(k.yas); if (!e || e === "cocuk") return [.5, .42];
  if (k.seed) return NPC[npcKimlik(k.seed, k.cins)]?.[EVRE[e]] ?? [.5, .42];
  return k.cins === "erkek" ? [.65, e === "ergen" ? .30 : .41] : [e === "ergen" ? .70 : .65, .33]; // oyuncu portreleri aynı kadraj
}
