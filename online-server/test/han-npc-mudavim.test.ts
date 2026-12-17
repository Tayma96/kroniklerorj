// Boş hana NPC müdavimler (saf): deterministik seçim, söylenti repliği, görünme eşiği, doğrulama.
import test from "node:test";
import assert from "node:assert/strict";
import { NPC_DILIM_MS, NPC_MUDAVIM_EN_COK, NPC_SOZ_SAYISI, gorunenNpc, npcDilimi, npcListesiCoz, npcMudavimSec } from "../src/han/npc-mudavim.ts";
import { npcMekani } from "../src/yerlesim/cizelge.ts";
import { toplumAl } from "../src/yerlesim/toplum.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

test("seçim deterministik: aynı tohum aynı kişi ve söz; dilim değişince değişebilir; yalnız handaki yetişkinler", () => {
  const k = testKasabasi("develi", 400);
  const a = npcMudavimSec(k, 1, 1, 100);
  const b = npcMudavimSec(testKasabasi("develi", 400), 1, 1, 100);
  assert.deepEqual(a, b);
  assert.ok(a.length >= 1 && a.length <= NPC_MUDAVIM_EN_COK);
  for (const n of a) {
    const npc = k.dizin.get(Number(n.id.slice(1)))!;
    assert.equal(npcMekani(k, npc, k.ay), "han");
    assert.match(n.soz.k, new RegExp(`^onl\\.han\\.npc\\.s[0-${NPC_SOZ_SAYISI - 1}]$`));
  }
  const farkli = [2, 3, 4, 5, 6].map((d) => npcMudavimSec(k, 1, 1, d).map((n) => n.id).join(","));
  assert.ok(new Set(farkli).size > 1, "dilim değişince müdavimler döner");
  assert.ok(npcMudavimSec(k, 1, 2, 100).length > 0, "öteki masa da NPC alır");
  assert.equal(npcDilimi(NPC_DILIM_MS * 7 + 5), 7);
});

test("NPC bildiği han söylentisini anar (konu oyuncunun adıyla); bilmiyorsa genel söz", () => {
  const k = testKasabasi("develi", 400);
  const o = oyuncuEkle(k, 1);
  const secilen = npcMudavimSec(k, 1, 1, 9);
  const ilk = secilen[0]!;
  const tp = toplumAl(k);
  tp.sy.push({ i: tp.sn++, t: "hanYemin", k: o.o, h: "", a: k.ay, b: { [ilk.id.slice(1)]: 80 } });
  const sonra = npcMudavimSec(k, 1, 1, 9);
  assert.deepEqual(sonra[0]?.soz, { k: "onl.han.npc.y.hanYemin", p: "Oyuncu1" });
  // Yalanlanmış söylenti anılmaz.
  tp.sy[tp.sy.length - 1]!.y = 1;
  assert.match(npcMudavimSec(k, 1, 1, 9)[0]!.soz.k, /^onl\.han\.npc\.s/);
});

test("görünme eşiği: 0 oyuncuda 2, 1 oyuncuda 1, 2 ve üstünde hiç (koltuk tutmazlar)", () => {
  const l = npcListesiCoz([
    { id: "n1", adlar: { tr: "A", en: "A", es: "A", pt: "A", ar: "A", ru: "A" }, soz: { k: "onl.han.npc.s1" } },
    { id: "n2", adlar: { tr: "B", en: "B", es: "B", pt: "B", ar: "B", ru: "B" }, soz: { k: "onl.han.npc.y.hanIhbar", p: "Ali" } },
  ]);
  assert.equal(l.length, 2);
  assert.equal(gorunenNpc(l, 0).length, 2);
  assert.equal(gorunenNpc(l, 1).length, 1);
  assert.equal(gorunenNpc(l, 2).length, 0);
  assert.equal(gorunenNpc(undefined, 0).length, 0);
});

test("doğrulama: hesap biçimli kimlik, yabancı anahtar, eksik dil ve fazla kayıt düşer", () => {
  const ad = { tr: "A", en: "A", es: "A", pt: "A", ar: "A", ru: "A" };
  assert.deepEqual(npcListesiCoz("x"), []);
  assert.equal(npcListesiCoz([{ id: "abc123", adlar: ad, soz: { k: "onl.han.npc.s1" } }]).length, 0);
  assert.equal(npcListesiCoz([{ id: "n1", adlar: ad, soz: { k: "onl.h.genel" } }]).length, 0);
  assert.equal(npcListesiCoz([{ id: "n1", adlar: { tr: "A" }, soz: { k: "onl.han.npc.s1" } }]).length, 0);
  const cok = [1, 2, 3, 4].map((i) => ({ id: `n${i}`, adlar: ad, soz: { k: "onl.han.npc.s0" } }));
  assert.equal(npcListesiCoz(cok).length, NPC_MUDAVIM_EN_COK);
});
