import type { SahneTema } from "./sahne-tema";

// Her gerçek rota tasarım envanterinde yer alır. Mekanik/MP protokolü burada yoktur.
export type DesignFamily = "life" | "craft" | "people" | "realm" | "journey" | "book" | "system";
export type ScreenDesign = { route: string; titleKey: string; family: DesignFamily; scene: SahneTema | null; icon: string };
export const page = (route: string, titleKey: string, family: DesignFamily, scene: SahneTema | null, icon: string): ScreenDesign => ({ route, titleKey, family, scene, icon });
