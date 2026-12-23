// Hesap kimliği (HesapDO adı) hiçbir istemci yanıtında dönmez. Asıl tarama yardimci.ts (bütün /v1/ yanıtları) ve
// han-yardimci.ts'tedir (masa soketi); burada iki oyunculu dolu bir dünyada bütün okuma uçları gezilir.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ayniHesap, TAKMA_DESENI, takmaKimlik, takmaMetin } from "../src/takma.ts";
import { dunyaKur } from "./dunya-yardimci.ts";
import { hesapKimligiSizintisi } from "./yardimci.ts";

const H = "0123456789abcdef".repeat(4);

test("takma kimlik: sabit, ayırt edici, hesap kimliğini taşımaz; tarayıcı kimliği metin içinde ve anahtarda da bulur", () => {
  const t = takmaKimlik(H);
  assert.ok(TAKMA_DESENI.test(t) && t === takmaKimlik(H) && !H.includes(t.slice(1)));
  const cok = new Set(Array.from({ length: 2000 }, (_, i) => takmaKimlik(i.toString(16).padStart(64, "0"))));
  assert.equal(cok.size, 2000, "ayrık");
  assert.deepEqual([ayniHesap(H, t), ayniHesap(H, H), ayniHesap(H, "kbaska"), ayniHesap(H, undefined)], [true, true, false, false]);
  assert.equal(takmaMetin(JSON.stringify({ kim: H, not: `${H}:is-1` })), JSON.stringify({ kim: t, not: `${t}:is-1` }));
  assert.equal(hesapKimligiSizintisi({ a: [{ b: `x:${H}` }] }), ".a.0.b");
  assert.ok(hesapKimligiSizintisi({ [H]: 1 }), "anahtar da taranır");
  assert.equal(hesapKimligiSizintisi({ profil: { hesapId: H } }, H), undefined, "yalnız kendi profili");
  assert.ok(hesapKimligiSizintisi({ profil: { hesapId: H } }, "f".repeat(64)), "başkasının profili sızıntıdır");
});

test("dolu dünyada bütün GET uçları, olaylar, defter ve masa soketi hesap kimliği taşımaz", async () => {
  const d = await dunyaKur();
  const [a, b] = [await d.oyuncu("Ayhan"), await d.oyuncu("Bahar", { cins: "kadın" })];
  for (const p of [a, b]) p.yetiskin({ ev: { odun: 20, bez: 10 } });
  const iyi = async (r: Promise<{ d: number; g: unknown }>) => {
    const y = await r;
    assert.equal(y.d, 200, JSON.stringify(y.g));
    return y.g as Record<string, any>;
  };
  // Dünya dolsun: işletme, işe alım, devir teklifi, ilan, oyuncu teklifi, vasiyet, masa.
  await iyi(a.post("/v1/mulk/edin", { tur: "dukkan" }));
  const I = "/v1/isletme/develi.dukkan.1";
  await iyi(a.post(`${I}/yatir`, { tutar: 500 }));
  await iyi(a.post(`${I}/emanet`, { yon: "koy", tutar: 200 }));
  const t = await iyi(a.post(`${I}/personel`, { islem: "teklif", hedef: b.id, rol: "yonetici", maas: 20 }));
  assert.equal(t.teklif.hedef.o, b.id);
  await iyi(b.get(I));
  await iyi(b.post(`${I}/personel`, { islem: "kabul" }));
  await iyi(a.post(`${I}/devir`, { islem: "teklif", alici: b.id, fiyat: 5 }));
  await iyi(a.post("/v1/pazar/ilan", { tur: "sat", mal: "odun", adet: 2, fiyat: 2, sure: 2 }));
  await iyi(a.post("/v1/teklif", { tur: "hediye", hedef: b.id, tutar: 5 }));
  const [sa, sb] = [await a.baglan(1), await b.baglan(1)];
  const masa = [...d.masa.ornekler.values()].at(-1)!.ornek;
  await masa.webSocketMessage(sa, JSON.stringify({ t: "otur" }));
  await masa.webSocketMessage(sb, JSON.stringify({ t: "otur" }));
  await masa.webSocketMessage(sb, JSON.stringify({ t: "yaz", metin: "selam" }));
  assert.equal(sa.son("ileti")?.hesap, takmaKimlik(b.hesap));
  // Masada görülen takma kimlik eylemde, armağanda ve şikâyette aynı kişiyi gösterir.
  const ittifak = await iyi(a.post("/v1/han/eylem", { masa: 1, tur: "ittifak", hedef: takmaKimlik(b.hesap) }));
  assert.equal(ittifak.olay.hedef, takmaKimlik(b.hesap));
  await iyi(a.post("/v1/han/ikram", { masa: 1, hedef: takmaKimlik(b.hesap), ikram: "serbet" }));
  assert.equal((await a.post("/v1/han/ikram", { masa: 1, hedef: takmaKimlik(a.hesap), ikram: "serbet" })).g.hata, "kendi_hedef");
  await iyi(a.post("/v1/sikayet", { hedef: takmaKimlik(b.hesap), neden: "kufur" }));
  await d.ilerle(2);

  // index.ts başlığındaki bütün GET uçları: yeni uç eklendiğinde kendiliğinden taranır.
  const baslik = readFileSync(new URL("../src/index.ts", import.meta.url).pathname, "utf8");
  const uclar = [...new Set([...baslik.matchAll(/GET +(\/v1\/[^\s`]+)/g)].map((m) => m[1]!))].filter((u) => !u.includes("/baglan"));
  assert.ok(uclar.length > 40);
  const degerler: Record<string, string> = { mal: "odun", kalite: "1", fiyat: "2", adet: "1", hedef: "karapinar", urun: "", varis: "", ay: "", imlec: "0", dil: "tr", npc: "n1", no: "1", meslek: "ciftci", kayit: "", bolge: "", han: "1", mallar: "odun:1" };
  let gecen = 0;
  for (const u of uclar) {
    const [yol, sorgu = ""] = u.split("?") as [string, string?];
    const q = sorgu.split("&").map((x) => x.split("=")[0]!).filter((x) => degerler[x]).map((x) => `${x}=${degerler[x]}`).join("&");
    const kimler = yol.includes("/isletme/") ? ["develi.dukkan.1"] : yol.includes("/kunye/") ? [(await a.get("/v1/numara")).g.numara ?? "1"] : yol.includes(":id") ? [a.id, b.id, "n1"] : ["1"];
    for (const kim of kimler) for (const p of [a, b]) {
      const r = await p.get(`${yol.replace(/:[a-z]+/, String(kim))}${q ? `?${q}` : ""}`);
      assert.ok(r.d < 500, `${u}: ${r.d} ${JSON.stringify(r.g).slice(0, 200)}`);
      if (r.d === 200) gecen++;
    }
  }
  assert.ok(gecen > 80, `dolu yanıt sayısı ${gecen}`);
  const olaylar = JSON.stringify((await b.get("/v1/olaylar?imlec=0&dil=tr")).g);
  assert.ok(olaylar.includes("olay."), "olaylar boş değil");
});
