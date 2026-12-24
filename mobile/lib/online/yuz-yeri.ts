// NPC ve oyuncu portrelerinde yüzün yeri: [yüz ortası x, çene y], resmin orta karesine göre yüzde (assets/npc paftasından
// ölçüldü). Armağan sahnesi portreyi yüze göre ortalar; hilat yakası boyna oturur.
import { npcEvre, npcKimlik, type NpcKimlik } from "../npc-portre";

const YER: Partial<Record<NpcKimlik, Record<"genc" | "olgun" | "yasli", readonly [number, number]>>> = {
  e01: { genc: [62, 58], olgun: [40, 62], yasli: [53, 62] }, e02: { genc: [54, 58], olgun: [57, 60], yasli: [72, 66] },
  e03: { genc: [36, 53], olgun: [36, 62], yasli: [46, 62] }, e04: { genc: [33, 69], olgun: [36, 74], yasli: [29, 74] },
  e06: { genc: [42, 60], olgun: [42, 58], yasli: [30, 68] }, e07: { genc: [53, 62], olgun: [36, 62], yasli: [34, 62] },
  e08: { genc: [34, 50], olgun: [50, 57], yasli: [42, 66] },
  k01: { genc: [55, 62], olgun: [34, 58], yasli: [61, 58] }, k02: { genc: [28, 55], olgun: [42, 58], yasli: [44, 58] },
  k03: { genc: [47, 56], olgun: [34, 58], yasli: [36, 58] }, k04: { genc: [36, 66], olgun: [33, 60], yasli: [33, 66] },
  k05: { genc: [44, 58], olgun: [38, 56], yasli: [43, 64] }, k06: { genc: [39, 56], olgun: [23, 56], yasli: [36, 62] },
  k07: { genc: [36, 52], olgun: [41, 54], yasli: [35, 58] }, k08: { genc: [61, 60], olgun: [33, 62], yasli: [34, 62] },
};
const CENE = 0.58;

/** Resmin (w×h) içinden yüzü ortalayan kare pencere. Çocuk ve ergen atlasında orta kare kalır. */
export function yuzPenceresi(w: number, h: number, yas: number, cins: "erkek" | "kadın", tohum: string): { sx: number; sy: number; boy: number } {
  const evre = npcEvre(yas), y = evre === "genc" || evre === "olgun" || evre === "yasli" ? YER[npcKimlik(tohum, cins)]?.[evre] : undefined;
  const tam = Math.min(w, h);
  if (!y) return { sx: (w - tam) / 2, sy: (h - tam) / 2, boy: tam };
  const boy = tam * Math.min(1, y[1] / 100 / CENE), orta = w / 2 + (y[0] / 100 - 0.5) * tam;
  return { sx: Math.max(0, Math.min(w - boy, orta - boy / 2)), sy: 0, boy };
}
