// Az oyunculu dünya (17 Aralık denetimi): hiç oyuncu girmemiş beyliklerin BolgeDO'su kurulmadığı için Sultanlık onları
// "rapor eksik" sayıyor, Moğol seferde kademesine tırmanıyor ve bütün göstergeler çöküyordu. Sultanlık alarmı artık rapor
// göndermeyen beyliği uyandırır; uyanan bölge NPC valiyle her ay vergi/haraç/rapor gönderir.
// Senaryo: 1, 2 ve 5 etkin beylikle 12 oyun ayı; gerçek BolgeDO + SultanlikDO, alarmlar sırayla.
import test from "node:test";
import assert from "node:assert/strict";
import { BolgeDO, SultanlikDO } from "../src/index.ts";
import { BEYLIKLER } from "../src/dunya-veri.ts";
import { AY_MS, sonrakiDonum } from "../src/saat.ts";
import { bolgeCagir } from "../src/siyaset/ic.ts";
import { GOSTERGE } from "../src/siyaset/sabitler.ts";
import type { BolgeDurumu, SultanlikDurumu } from "../src/siyaset/tipler.ts";
import type { Env } from "../src/tipler.ts";
import { sahteAdAlani } from "./yardimci.ts";

async function senaryo(etkin: number, ay: number) {
  const s0 = sonrakiDonum(Date.UTC(2027, 0, 5)) + 5_000;
  let saat = s0;
  const env = {} as Env;
  const bolgeler = sahteAdAlani((ctx) => new BolgeDO(ctx, env, () => saat));
  const sultanlik = sahteAdAlani((ctx) => new SultanlikDO(ctx, env, () => saat));
  env.BOLGE = bolgeler;
  env.SULTANLIK = sultanlik;
  // Oyuncuların girdiği beylikler (Divan görünümü bölgeyi kurar).
  for (const b of BEYLIKLER.slice(0, etkin)) assert.equal((await bolgeCagir(env, { islem: "gorunum", bolge: b.id, hesapId: "oyuncu" })).ok, true);
  const alarmlar = async () => {
    for (let tur = 0; tur < 5; tur++) {
      let calisti = false;
      for (const k of [...bolgeler.ornekler.values(), ...sultanlik.ornekler.values()]) {
        if (k.depolama.alarmAni !== null && k.depolama.alarmAni <= saat) {
          k.depolama.alarmAni = null;
          await k.ornek.alarm();
          calisti = true;
        }
      }
      if (!calisti) return;
    }
  };
  for (let i = 0; i < ay; i++) {
    saat = sonrakiDonum(saat) + 10_000; // ay dönümü: bölgeler ayı işler, rapor + haraç gönderir
    await alarmlar();
    saat += 31 * 60 * 1000; // Sultanlık değerlendirmesi (+30 dk) ve eksik bölgeleri uyandırma
    await alarmlar();
  }
  assert.ok(saat - s0 >= ay * AY_MS - AY_MS);
  const sd = [...sultanlik.ornekler.values()][0]!.depolama.veri.get("sultanlik") as SultanlikDurumu;
  const bd = [...bolgeler.ornekler.values()].map((k) => k.depolama.veri.get("bolge") as BolgeDurumu).filter(Boolean);
  return { sd, bd };
}

for (const etkin of [1, 2, 5]) {
  test(`az oyunculu dünya: ${etkin} etkin beylikle 12 oyun ayı Sultanlık çökmez, Moğol memnun kalır`, async () => {
    const { sd, bd } = await senaryo(etkin, 12);
    assert.equal(bd.length, BEYLIKLER.length, "rapor göndermeyen beylikler uyandırıldı");
    assert.equal(sd.mogol.tutum, 0, `Moğol tutumu memnun (gerilim ${sd.mogol.gerilim})`);
    assert.ok(sd.mogol.gerilim < 25, `gerilim eşiğin altında: ${sd.mogol.gerilim}`);
    assert.ok(sd.hazine > 0, `hazine eksiye/sıfıra düşmedi: ${sd.hazine}`);
    assert.notEqual(sd.mesruiyet.kademe, "zayif");
    for (const d of bd) {
      for (const [g, x] of Object.entries(d.g)) assert.ok(x >= GOSTERGE.zayif, `${d.id} ${g} ${x} zayıf eşiğin altında`);
      assert.ok(d.ay >= sd.ay, `${d.id} ayı işliyor`);
    }
    // Son ay bütün beyliklerin raporu Sultanlıkta.
    assert.equal(BEYLIKLER.filter((b) => (sd.raporlar[b.id]?.ay ?? -1) >= sd.ay).length, BEYLIKLER.length);
  });
}
