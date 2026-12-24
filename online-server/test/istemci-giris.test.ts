// Giriş ekranı: profil okunamadığında oyuncu yeni sanılıp profil kurmaya yönlendirilmez (mobile/app/online/index.tsx).
import assert from "node:assert/strict";
import test from "node:test";
import { istemciDerle } from "./istemci-uyum/derle.ts";

test("profil okunamadı ≠ profil yok: bağlantı ve sunucu hatasında yeniden okunur", async () => {
  const I = await istemciDerle();
  if (!I) return;
  for (const kod of ["ag_yok", "zaman_asimi", "sunucu_hatasi", "hiz_siniri"]) assert.equal(I.profilBelirsizMi("sunucu", false, kod), true, kod);
  assert.equal(I.profilBelirsizMi("sunucu", false, null), false, "sunucu profil yok dedi: yeni oyuncu");
  assert.equal(I.profilBelirsizMi("sunucu", false, "ad_yasak"), false, "form hatası");
  assert.equal(I.profilBelirsizMi("sunucu", true, "ag_yok"), false);
  assert.equal(I.profilBelirsizMi("gelistirici", false, "ag_yok"), false);
  assert.equal(I.profilBelirsizMi(undefined, false, "ag_yok"), false);
});
