// İşletme devri: alıcıda edinimle aynı yaş ve nam/lonca şartı aranır (akçe değil), engel iki yönde kapatır, iki taraf
// haber alır; engelleme açık teklifi düşürür.
import assert from "node:assert/strict";
import test from "node:test";
import { dunyaKur } from "./dunya-yardimci.ts";

const I = "/v1/isletme/develi.dukkan.1";

test("devir: yaş ve nam/lonca şartı, engel, bildirim; akçe şartı yok", async () => {
  const d = await dunyaKur();
  const [a, b] = [await d.oyuncu("Satan"), await d.oyuncu("Alan", { cins: "kadın" })];
  a.yetiskin();
  assert.equal((await a.post("/v1/mulk/edin", { tur: "dukkan" })).d, 200);
  const teklif = () => a.post(`${I}/devir`, { islem: "teklif", alici: b.id, fiyat: 0 });
  const kabul = async () => b.post(`${I}/devir`, { islem: "kabul", surum: (await b.get(`${I}/devir`)).g.surum });
  const olay = async (p: typeof a, k: string) => ((await p.get("/v1/olaylar?imlec=0&dil=tr")).g.olaylar as { ozet: { k: string; p: Record<string, unknown> } }[]).filter((x) => x.ozet.k === k);

  // 12 yaşında, namsız: önizleme eksiği söyler, kabul reddeder.
  assert.equal((await teklif()).d, 200);
  assert.deepEqual((await b.get(`${I}/devir`)).g.eksik, ["namYaDaLonca", "yas"]);
  assert.equal((await kabul()).g.hata, "yas_kapisi");
  b.yetiskin({ pa: 0, nm: [0, 0, 0, 0], ms: undefined as never });
  assert.equal((await kabul()).g.hata, "edinim_sarti");
  assert.equal((await olay(b, "olay.is.devirTeklif")).length, 1);
  // Aynı ay geri alıp yeniden teklif akışı doldurmaz.
  assert.equal((await a.post(`${I}/devir`, { islem: "geri" })).d, 200);
  assert.equal((await teklif()).d, 200);
  assert.equal((await olay(b, "olay.is.devirTeklif")).length, 1);

  // Engel: açık teklif düşer, yenisi iki yönde kapalıdır; kalkınca açılır.
  assert.equal((await b.post("/v1/engelle", { hedef: a.id })).d, 200);
  assert.equal(d.kasaba().mk!.t["develi.dukkan.1"]!.dv, undefined);
  assert.equal((await teklif()).g.hata, "engelli");
  assert.equal((await b.post("/v1/engelle", { hedef: a.id, islem: "kaldir" })).d, 200);
  assert.equal((await teklif()).d, 200);

  // Akçesiz ama namlı yetişkin alır; satıcı haber alır.
  b.ayarla({ nm: [30, 30, 0, 0] });
  assert.deepEqual((await b.get(`${I}/devir`)).g.eksik, []);
  const k = await kabul();
  assert.equal(k.d, 200, JSON.stringify(k.g));
  assert.equal(d.kasaba().mk!.t["develi.dukkan.1"]!.s, b.id);
  assert.equal((await olay(a, "olay.is.devirKabul")).length, 1);
});
