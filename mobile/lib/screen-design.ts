import { SAHNE_GORSEL, type SahneTema } from "./sahne-tema";

// Her gerçek rota tasarım envanterinde yer alır. Mekanik/MP protokolü burada yoktur.
export type DesignFamily = "life" | "craft" | "people" | "realm" | "journey" | "book" | "system";
export type ScreenDesign = { route: string; titleKey: string; family: DesignFamily; scene: SahneTema | null; icon: string };
const page = (route: string, titleKey: string, family: DesignFamily, scene: SahneTema | null, icon: string): ScreenDesign => ({ route, titleKey, family, scene, icon });
export const SCREEN_DESIGNS: readonly ScreenDesign[] = [
  page("/", "menu.title", "life", "gurbet_yol", "book"),
  page("/yeni-oyun", "new.title", "life", "dogum", "leaf"),
  page("/sinematik", "sin.baslik", "life", "dogum", "scroll"),
  page("/oyun", "flow.anotherMonth", "life", "gurbet_yol", "hourglass"),
  page("/oyun/karakter", "tab.character", "life", "ev_varlikli", "karakter"),
  page("/oyun/sehir", "scr.sehir", "journey", "cami_avlu", "castle"),
  page("/oyun/npc/[id]", "tab.relations", "people", "ev_yoksul", "family"),
  page("/oyun/atolye", "scr.atolye", "craft", "atolye_demirci", "anvil"),
  page("/oyun/pazar", "scr.pazar", "craft", "cami_avlu", "scales"),
  page("/oyun/meslek", "scr.meslek", "craft", "ahi_tekke", "anvil"),
  page("/oyun/emek", "scr.emek", "system", null, "book"),
  page("/oyun/mulkler", "scr.mulkler", "craft", "hasat", "house"),
  page("/oyun/beceriler", "scr.beceriler", "craft", "medrese", "medal"),
  page("/oyun/mektep", "scr.mektep", "craft", "medrese", "mektep"),
  page("/oyun/gorevler", "scr.gorevler", "craft", "ahi_tekke", "scroll-open"),
  page("/oyun/iliskiler", "rel.headTitle", "people", "cami_avlu", "family"),
  page("/oyun/mahalle", "scr.mahalle", "people", "ev_yoksul", "house"),
  page("/oyun/sosyal", "scr.sosyal", "people", "dugun", "family"),
  page("/oyun/copcatan", "cc.title", "people", "dugun", "ring"),
  page("/oyun/ocak", "scr.ocak", "people", "ev_varlikli", "family"),
  page("/oyun/nesil", "scr.nesil", "people", "dogum", "leaf"),
  page("/oyun/hanedan", "scr.hanedan", "realm", "ev_varlikli", "crown"),
  page("/oyun/diplomasi", "dp.title", "realm", "kadi_divan", "scroll-open"),
  page("/oyun/orgutler", "scr.orgutler", "realm", "ahi_tekke", "banner"),
  page("/oyun/savas", "scr.savas", "realm", "mogol_baskin", "crossed-swords"),
  page("/oyun/suc", "scr.suc", "realm", "kadi_divan", "scales"),
  page("/oyun/harita", "scr.harita", "journey", "gurbet_yol", "map"),
  page("/oyun/diyar/[name]", "city.localInfo", "journey", "cami_avlu", "castle"),
  page("/oyun/haberler", "scr.haberler", "book", "cami_avlu", "speaker"),
  page("/oyun/tarih", "scr.tarih", "book", "medrese", "scroll-open"),
  page("/oyun/kronik", "scr.kronik", "book", "medrese", "book"),
  page("/oyun/roman", "rom.eyebrow", "book", "ev_varlikli", "book"),
  page("/oyun/hikayeler", "scr.hikayeler", "book", "gurbet_yol", "book"),
  page("/oyun/divan", "divan.title", "book", "kadi_divan", "scroll-open"),
  page("/oyun/basarimlar", "scr.basarimlar", "book", "medrese", "medal"),
  page("/oyun/menu", "menu.title", "system", "ev_varlikli", "compass"),
  page("/oyun/ayarlar", "settings.title", "system", null, "ayarlar"),
  page("/oyun/sss", "scr.sss", "system", null, "book"),
  page("/online", "onl.g.baslik", "system", "gurbet_yol", "compass"),
  page("/online/profil", "onl.adim.kimlik", "life", "dogum", "karakter"),
  page("/online/yerlesim", "onl.adim.yerlesim", "journey", "gurbet_yol", "map"),
  page("/online/davet", "onl.d.ust", "people", "cami_avlu", "family"),
  page("/online/varis", "onl.adim.varis", "life", "hasat", "house"),
  page("/online/yasam", "onl.nav.yasam", "life", "cami_avlu", "house"),
  page("/online/mahalle", "onl.nav.mahalle", "people", "cami_avlu", "map"),
  page("/online/kisi/[id]", "onl.ki.ust", "people", "ev_yoksul", "family"),
  page("/online/tanidiklar", "onl.nav.tanidiklar", "people", "dugun", "family"),
  page("/online/karakter", "onl.nav.karakter", "life", "medrese", "hood"),
  page("/online/meslek", "onl.ms.ust", "craft", "atolye_demirci", "anvil"),
  page("/online/isler", "onl.is.kisa", "life", "hasat", "saw"),
  page("/online/lonca", "onl.lo.kisa", "people", "cami_avlu", "banner"),
  page("/online/siparisler", "onl.sp.kisa", "people", "atolye_demirci", "scroll-open"),
  page("/online/oyuncu/[id]", "onl.tp.ust", "people", "cami_avlu", "family"),
  page("/online/gelen", "onl.tp.gk.baslik", "people", "cami_avlu", "scroll"),
  page("/online/beceri-agaci", "onl.ba.ust", "craft", "atolye_demirci", "anvil"),
  page("/online/han", "onl.han.kisa", "people", "dugun", "flame"),
  page("/online/han/[masa]", "onl.han.masaKisa", "people", "dugun", "flame"),
  page("/online/hanedan", "onl.hd.kisa", "realm", "ev_varlikli", "banner"),
  page("/online/kronik", "onl.kr.baslik", "book", "medrese", "book"),
  page("/online/donus", "onl.dn.ust", "life", "gurbet_yol", "house"),
];
export function screenDesign(path: string): ScreenDesign {
  const route = path.replace(/\/$/, "") || "/";
  const key = route.startsWith("/oyun/npc/") ? "/oyun/npc/[id]" : route.startsWith("/oyun/diyar/") ? "/oyun/diyar/[name]" : route.startsWith("/online/kisi/") ? "/online/kisi/[id]" : route.startsWith("/online/oyuncu/") ? "/online/oyuncu/[id]" : route.startsWith("/online/han/") ? "/online/han/[masa]" : route;
  return SCREEN_DESIGNS.find(d => d.route === key) || SCREEN_DESIGNS[2];
}
/** Sayfanın üst bant resmi; ayar ve yardım sayfalarında yoktur. */
export function screenArt(path: string) { const s = screenDesign(path).scene; return s ? SAHNE_GORSEL[s] : null; }
