// Zaviye kasasından üyeye akçe: alıcının aylık aktarım toplamına yazılır ve sınırda durur; yatıranlardan biri alıcıyla
// aynı kümedeyse çıkmaz. Engelleme açık daveti ve hami teklifini düşürür.
import assert from "node:assert/strict";
import test from "node:test";
import { AKTARIM_TOPLAM, toplamSerbestKalan } from "../src/yerlesim/aktarim-sayac.ts";
import { toplulukEngeli, zaviyeIslem } from "../src/yerlesim/lonca-grup.ts";
import { toplulukKimligiTasi } from "../src/yerlesim/topluluk.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function ayriHane(k: Kasaba, kar: Karakter, e: number): void {
  kar.e = e;
  k.sakin.find((s) => s.o === kar.o)!.e = e;
}

function kur() {
  const k = testKasabasi("develi", 400);
  const u = Array.from({ length: 6 }, (_, i) => oyuncuEkle(k, i + 1, k.ay - 240));
  u.forEach((x, i) => {
    x.pa = 1000;
    ayriHane(k, x, 90_000 + i);
  });
  assert.ok(zaviyeIslem(k, u[0]!, { islem: "kur", ad: "Demirciler", sekil: "kalkan", renk: "al" }, k.ay).ok);
  for (const x of u.slice(1)) {
    zaviyeIslem(k, u[0]!, { islem: "davet", hedef: x.o }, k.ay);
    assert.ok(zaviyeIslem(k, x, { islem: "katil", zaviye: "z1" }, k.ay).ok);
  }
  return { k, u, ay: k.ay + 3 };
}

test("kasadan verilen alıcının aylık toplamına yazılır, sınırda durur", () => {
  const { k, u, ay } = kur();
  const [bas, yatiran, alan] = [u[0]!, u[1]!, u[2]!];
  assert.ok(zaviyeIslem(k, yatiran, { islem: "yatir", tutar: 100 }, ay).ok);
  assert.ok(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 30 }, ay).ok);
  assert.equal(toplamSerbestKalan(alan, ay), AKTARIM_TOPLAM - 30);
  alan.ss = [ay, AKTARIM_TOPLAM - 10];
  const pa = alan.pa;
  assert.deepEqual(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 11 }, ay), { ok: false, hata: "aktarim_siniri" });
  assert.ok(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 10 }, ay).ok);
  assert.equal(alan.pa, pa + 10);
});

test("yatıran alıcıyla aynı kümedeyse ret; alıcının kendi yatırdığı engel değildir", () => {
  const { k, u, ay } = kur();
  const [bas, yatiran, alan] = [u[0]!, u[1]!, u[2]!];
  assert.ok(zaviyeIslem(k, alan, { islem: "yatir", tutar: 50 }, ay).ok);
  assert.ok(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 10 }, ay).ok);
  for (const x of [yatiran, alan]) {
    x.kk = ["iz-1"];
    k.sakin.find((s) => s.o === x.o)!.kk = ["iz-1"];
  }
  assert.ok(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 10 }, ay).ok, "yatırmamış üye sorun değil");
  assert.ok(zaviyeIslem(k, yatiran, { islem: "yatir", tutar: 5 }, ay).ok);
  assert.deepEqual(zaviyeIslem(k, bas, { islem: "ver", hedef: alan.o, tutar: 10 }, ay), { ok: false, hata: "ayni_kume" });
  toplulukKimligiTasi(k, yatiran.o, "o99");
  assert.deepEqual([k.tl!.zv[0]!.yt!["o99"], k.tl!.zv[0]!.yt![yatiran.o]], [5, undefined], "yatırılan vârise geçer");
});

test("engelleme açık zaviye davetini ve hami teklifini düşürür", () => {
  const { k, u } = kur();
  const yeni = oyuncuEkle(k, 9, k.ay - 240);
  assert.ok(zaviyeIslem(k, u[0]!, { islem: "davet", hedef: yeni.o }, k.ay).ok);
  k.tl!.hb.push({ h: u[0]!.o, c: yeni.o, g: u[0]!.o, d: "acik", ay: k.ay, as: 0 });
  toplulukEngeli(k, yeni.o, u[0]!.o);
  assert.equal(k.tl!.zv[0]!.dv.length, 0);
  assert.equal(k.tl!.hb.at(-1)!.d, "dustu");
});
