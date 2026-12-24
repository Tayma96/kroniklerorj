// Oyun içi geri yolu: geri tuşu ve "Geri" düğmesi oyuncuyu geldiği ekrana (geldiği kişiye, diyara) döndürür.
// Sekme yönlendiricisinin hazır seçenekleri yetmiyor: "firstRoute" hep ana sayfaya atar; "fullHistory" kişiden kişiye
// geçişi unutur ve ana sayfada bile eski ekranları sayar. Kurallar:
//  • Ana sayfa köktür: oraya gelince (Ayı İlerlet, vâris, yeni ocak, geri) geçmiş silinir; oradan geri oyunun giriş menüsüdür.
//  • Alt çubuktan sekme seçmek (JUMP_TO) yeni bir başlangıçtır: geri ana sayfaya döner.
//  • Ekran içi geçiş (router.push; sekme yönlendiricisine NAVIGATE diye gelir) yola eklenir; aynı ekranın başka kişisi/diyarı da ayrı adımdır.
// Denetim: scripts/_smoke/yayin-check.cjs (gerçek yönlendiriciyle).
type Adim = { type: string; key: string; params?: object };
type Rota = { key: string; name: string; params?: object };
type Durum = { index: number; routes: Rota[]; history: Adim[] };
type Eylem = { type: string };
type Yonlendirici = {
  getStateForAction(state: any, action: any, options: any): any;
  getStateForRouteFocus(state: any, key: string): any;
};
const KOK = "index", EN_UZUN = 40;
const ayni = (a?: object, b?: object) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

export function geriGecmisi(once: Durum, sonra: Durum, eylem: string): Durum {
  const simdi = sonra.routes[sonra.index];
  const adim: Adim = { type: "route", key: simdi.key, params: simdi.params };
  if (simdi.name === KOK) return sonra.history.length === 1 && sonra.history[0].key === simdi.key ? sonra : { ...sonra, history: [adim] };
  if (eylem === "JUMP_TO" && sonra.index !== once.index) {
    const kok = sonra.routes.find((r) => r.name === KOK);
    return kok ? { ...sonra, history: [{ type: "route", key: kok.key, params: kok.params }, adim] } : sonra;
  }
  if ((eylem === "JUMP_TO" || eylem === "NAVIGATE") && sonra.index === once.index) {
    const gecmis = ayni(once.routes[once.index].params, simdi.params) ? once.history.slice(0, -1) : once.history;
    return { ...sonra, history: [...gecmis, adim] };
  }
  // Çok uzun gezintide yol sınırlı kalır; en eski adım (ana sayfa) hep durur.
  return sonra.history.length > EN_UZUN ? { ...sonra, history: [sonra.history[0], ...sonra.history.slice(1 - EN_UZUN)] } : sonra;
}

/** `<Tabs backBehavior="fullHistory" UNSTABLE_router={geriYolu}>` */
export function geriYolu(asil: Yonlendirici) {
  return {
    getStateForAction(state: any, action: any, options: any) {
      const sonra = asil.getStateForAction(state, action, options);
      return sonra && sonra !== state && Array.isArray(sonra.history) ? geriGecmisi(state, sonra, (action as Eylem).type) : sonra;
    },
    getStateForRouteFocus(state: any, key: string) {
      const sonra = asil.getStateForRouteFocus(state, key);
      return sonra !== state ? geriGecmisi(state, sonra, "ODAK") : sonra;
    },
  };
}
