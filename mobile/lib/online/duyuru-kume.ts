// Bu açılışta kapatılan duyurular (bellekte; play-ui DuyuruBandi). Çıkışta ve hesap silmede sıfırlanır (durum.tsx);
// ayrı dosya: durum.tsx ile play-ui.tsx arasında döngü olmasın.
export const kapatilanDuyurular = new Set<number>();
export function duyuruKapatilanSifirla(): void {
  kapatilanDuyurular.clear();
}
