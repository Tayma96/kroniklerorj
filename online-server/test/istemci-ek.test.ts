// Türkçe ek uyumu (bağımsız test 10): "%1'e" gibi ekli kalıbı yazan çevrimiçi çağrı dili de geçirir; yoksa "80'ye" çıkar.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const KOK = new URL("../../mobile/", import.meta.url).pathname;
/** Klasördeki bütün ts/tsx dosyaları (alt klasörlerle). */
function dosyalar(yol: string): string[] {
  return readdirSync(KOK + yol).flatMap((x) => (/\.tsx?$/.test(x) ? [`${KOK}${yol}/${x}`] : x.includes(".") ? [] : dosyalar(`${yol}/${x}`)));
}

/** Türkçe metni ekli yer tutucu taşıyan anahtarlar. */
function ekliAnahtarlar(): Set<string> {
  const sonuc = new Set<string>();
  for (const f of dosyalar("lib/i18n-sayfa").filter((x) => /online/.test(x))) {
    for (const m of readFileSync(f, "utf8").matchAll(/"(onl\.[^"]+)":\s*(?:v\(|\[)\s*"((?:[^"\\]|\\.)*)"/g)) {
      if (/%\d['’][a-zçğıöşü]/.test(m[2]!)) sonuc.add(m[1]!);
    }
  }
  return sonuc;
}

/** Açılan parantezin kapandığı yere kadar olan bölüm. */
function cagriSonu(s: string, bas: number): string {
  let derin = 0;
  for (let j = bas; j < s.length; j++) {
    if ("([{".includes(s[j]!)) derin++;
    if (")]}".includes(s[j]!) && derin-- === 0) return s.slice(bas, j);
  }
  return s.slice(bas);
}

test("ekli Türkçe kalıp dil verilmeden yazılmaz", () => {
  const ekli = ekliAnahtarlar();
  assert.ok(ekli.size > 10);
  const eksik: string[] = [];
  let bakilan = 0;
  for (const f of [...dosyalar("app/online"), ...dosyalar("lib/online")]) {
    const s = readFileSync(f, "utf8");
    for (const m of s.matchAll(/applyParams\(t\("(onl\.[^"]+)"\)\s*,\s*/g)) {
      if (!ekli.has(m[1]!)) continue;
      bakilan++;
      if (!/,\s*(?:lang|dil)\s*$/.test(cagriSonu(s, m.index + m[0].length))) eksik.push(`${f.slice(KOK.length)} ${m[1]}`);
    }
  }
  assert.ok(bakilan > 5);
  assert.deepEqual(eksik, []);
});
