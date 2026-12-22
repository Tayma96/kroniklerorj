// İstemcinin istek izi: belirsiz kalan işlem çift harcamaz, bilerek yinelenen işlem de yutulmaz.
import assert from "node:assert/strict";
import test from "node:test";
import { IZ_OMRU_MS, izAl, izKapat, izTemizle } from "../../mobile/lib/online/istek-izi.ts";

const no = (x: { govde: unknown }) => x.govde as { istekNo: string; istekId?: string };

test("istek izi: belirsiz kalan işlem kısa sürede aynı numarayla, süre geçince yeni numarayla gider", () => {
  izTemizle();
  const a = izAl("/z", { islem: "yatir", tutar: 10, istekNo: "n1" }, 1000);
  izKapat(a.imza, { ok: false, hata: "zaman_asimi" }, 0);
  assert.equal(no(izAl("/z", { islem: "yatir", tutar: 10, istekNo: "n2" }, 1000 + IZ_OMRU_MS)).istekNo, "n1");
  assert.equal(no(izAl("/z", { islem: "yatir", tutar: 10, istekNo: "n3" }, 1001 + IZ_OMRU_MS)).istekNo, "n3");
  assert.equal(no(izAl("/z", { islem: "yatir", tutar: 11, istekNo: "n4" }, 1001)).istekNo, "n4");
});
test("istek izi: başarı ve kesin ret izi siler", () => {
  izTemizle();
  for (const [s, d] of [[{ ok: true }, 200], [{ ok: false, hata: "akce_yetersiz" }, 409]] as const) {
    izKapat(izAl("/z", { islem: "ver", istekNo: "a" }, 1).imza, s, d);
    const yeni = izAl("/z", { islem: "ver", istekNo: "b" }, 2);
    assert.equal(no(yeni).istekNo, "b"); izKapat(yeni.imza, { ok: true }, 200);
  }
});
test("istek izi: üretilen istekId numarayla birlikte durur; yanıtta teklifin kimliği değişmez", () => {
  izTemizle();
  izAl("/s", { islem: "darbeBarisTeklif", istekId: "t1", istekNo: "n1" }, 1);
  { const g = no(izAl("/s", { islem: "darbeBarisTeklif", istekId: "t2", istekNo: "n2" }, 2)); assert.deepEqual({ istekNo: g.istekNo, istekId: g.istekId }, { istekNo: "n1", istekId: "t1" }); }
  izAl("/s", { islem: "darbeBarisYanit", karar: "ret", istekId: "x1", istekNo: "m1" }, 1);
  { const g = no(izAl("/s", { islem: "darbeBarisYanit", karar: "ret", istekId: "x2", istekNo: "m2" }, 2)); assert.deepEqual({ istekNo: g.istekNo, istekId: g.istekId }, { istekNo: "m2", istekId: "x2" }); }
});
