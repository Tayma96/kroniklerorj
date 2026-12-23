// Bağımsız test 4: herkese açık metinde telefon, bağlantı, e-posta ve yarım kalan küfür.
import test from "node:test";
import assert from "node:assert/strict";
import { MASKE, metinUygunsuzMu, sohbetMaskele } from "../src/han/filtre.ts";

const M = MASKE;

test("telefon: ayraçlı, uluslararası, Arap-Hint ve Fars rakamlı yazım maskelenir", () => {
  for (const t of [
    "0532 123 45 67", "05321234567", "5321234567", "+90 532 123 45 67", "+90 (532) 123-45-67", "0(532)1234567", "0532.123.45.67",
    "0-532-123-4567", "0 5 3 2 1 2 3 4 5 6 7", "+44 20 7946 0958", "(555) 123-4567", "+34 612 345 678", "612 345 678", "+55 11 91234-5678",
    "+7 (916) 123-45-67", "8 916 123 45 67", "٠٥٣٢ ١٢٣ ٤٥ ٦٧", "+٩٦٦ ٥٠ ١٢٣ ٤٥٦٧", "۰۹۱۲ ۳۴۵ ۶۷۸۹", "０５３２１２３４５６７",
  ]) assert.equal(sohbetMaskele(`ara: ${t} bekle`), `ara: ${M} bekle`, t);
  assert.equal(sohbetMaskele("0532 123 45 67 www.site.com"), `${M} ${M}`, "test raporundaki ileti");
});

test("bağlantı ve e-posta 6 dilde maskelenir", () => {
  for (const t of [
    "www.site.com", "https://ornek.org/a?b=1", "HTTP://SITE.NET", "site.com", "alt.site.com.tr/yol", "t.me/ali", "bit.ly/3xYz", "discord.gg/abc",
    "сайт.рф", "site nokta com", "site dot com", "sitio punto com", "сайт точка ком", "site (ponto) com", "site [dot] net", "site . com",
    "ali@ornek.com", "ali.veli+1@posta.com.tr", "ali (at) ornek (dot) com", "ali @ gmail . com", "ali@gmail", "ali@gmail nokta com",
  ]) assert.equal(sohbetMaskele(t), M, t);
  assert.equal(sohbetMaskele("yaz bana: ali@ornek.com, olur mu"), `yaz bana: ${M}, olur mu`);
  assert.equal(sohbetMaskele("راسلني على ali@ornek.com الآن"), `راسلني على ${M} الآن`);
});

test("sıradan sayı, fiyat, tarih ve cümle dokunulmaz", () => {
  for (const t of [
    "80 akçe veririm", "1.250 akçe", "1.250.000 akçe", "1.250.000.000", "12-18 ay sürer", "12.03.1250 - 14.03.1250", "03.12.1250 günü 15:30",
    "10 20 30 40 50 60", "5, 10, 15, 20, 25, 30, 35", "1 2 3 4 5 6 7 8 9 10 11", "1250 1251 1252", "3 nal 45 akçe, 2 kılıç 180 akçe",
    "100 200 300 400", "١٢٥٠ أقجة", "٨٠ أقجة لكل حدوة", "1 250 000 акче", "3x150 + 20", "%50 indirim, 1/2 pay",
    "Geldim.Sonra gittim.", "Ben.de geldim", "bu nokta net değil", "cheguei. Com você", "até certo ponto com você", "@ali gel", "@ali. Gel buraya", "s.a. kardeşim",
  ]) assert.equal(sohbetMaskele(t), t, t);
});

test("küfür kalıbı yarım kalmaz", () => {
  for (const t of ["orospu çocuğu", "OROSPU ÇOCUKLARI", "amına koyayım", "ananı sikeyim", "piç'in", "son of a bitch", "piece of shit", "hijo de puta",
    "filho da puta", "vai tomar no cu", "ابن الشرموطة", "كس امك", "сукин сын", "пошёл на хуй"]) assert.equal(sohbetMaskele(`a, ${t}!`), `a, ${M}!`, t);
  for (const t of ["çocuğu gördün mü", "ananı selamla", "it dog", "son of a smith", "hijo de Pedro", "filho da Maria", "ابن محمد", "сын мой", "твою мать видел"]) assert.equal(sohbetMaskele(t), t, t);
});

test("ad süzgeci yalnız küfre bakar; ada nokta ya da sayı koymak ret sebebi olmaz", () => {
  assert.equal(metinUygunsuzMu("Orospu Çocuğu"), true);
  for (const ad of ["Ayşe Hatun", "Demir Usta", "Hacı Bektaş", "Anna Sitedot", "Işık Han"]) assert.equal(metinUygunsuzMu(ad), false, ad);
});

test("bitişik yazılmış Türkçe söz bağlantı sanılmaz; yoluyla yazılmış adres yine maskelenir", () => {
  for (const x of ["geldim.su getir", "yok.dev gibi adam"]) assert.equal(sohbetMaskele(x), x);
  assert.equal(sohbetMaskele("site.dev/ali"), "•••");
});

test("pazar konuşması gizlenmez: fiyat dizisi, boşluğu unutulmuş cümle, çağın sözleri", () => {
  for (const t of [
    "120 45 38 24 16 akçe", "precio 120 115 110 105 98", "цена 120 115 110 105 98", "السعر ١٢٠ ١١٥ ١١٠ ١٠٥ ٩٨", "120 115 45 38 akçe", "1250 340 225 90",
    "Gel.Biz buradayız", "Mal hazır.Net fiyat 40 akçe", "Dükkân kapandı.Online ol gel", "ok.Online now",
    "bastard sword 60 akce", "two bastard swords", "ass for sale", "сука и щенки 20",
  ]) assert.equal(sohbetMaskele(t), t, t);
  for (const t of ["532 123 45 67", "8 916 123 45 67", "555 123 4567", "532 1234567", "5 3 2 1 2 3 4 5 6 7", "magaza.online", "gel.biz", "you bastard", "сука"]) {
    assert.ok(sohbetMaskele(t).includes(M), t);
  }
});
