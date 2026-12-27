import assert from "node:assert/strict";
import { test } from "node:test";

import { ayinKalani, gunMetni, odemeleriSirala, siradakiGun, yaklasanlar, type Odeme } from "../lib/odeme.ts";
import { tarihYaz } from "../lib/tarih.ts";

const o = (ilk: string, ek: Partial<Odeme> = {}): Odeme => ({ ad: "Kira", tutar: 15000, kategori: "Kira/Ev", siklik: "ay", ilk, ...ek });
const gun = (x: Odeme) => tarihYaz(siradakiGun(x)!);
const BUGUN = new Date(2026, 11, 28, 22);

test("sıradaki ödeme günü: ayın 31'i kısa ayda son güne iner, sonra 31'e döner", () => {
  assert.equal(gun(o("31.12.2026")), "31.12.2026");
  let x = o("31.12.2026");
  const gunler = [];
  for (let i = 0; i < 5; i++) { gunler.push(gun(x)); x = { ...x, son: gun(x) }; }
  assert.deepEqual(gunler, ["31.12.2026", "31.01.2027", "28.02.2027", "31.03.2027", "30.04.2027"]);
  assert.equal(gun(o("29.02.2028", { siklik: "yil", son: "29.02.2028" })), "28.02.2029");
  assert.equal(gun(o("15.01.2027", { son: "15.12.2026" })), "15.01.2027"); // gün ileri alındı
  assert.equal(gun(o("05.11.2026", { son: "20.12.2026" })), "05.01.2027");
  assert.equal(siradakiGun(o("bozuk")), null);
});

test("yaklaşan ve geciken ödemeler, günü en yakın olan başta", () => {
  const hepsi = { a: o("31.12.2026", { ad: "Üç gün" }), b: o("01.01.2027", { ad: "Dört gün" }), c: o("20.12.2026", { ad: "Geciken" }), d: o("28.12.2026", { ad: "Bugün" }), e: o("29.12.2026", { ad: "Yarın" }) };
  assert.deepEqual(yaklasanlar(hepsi, BUGUN).map((s) => s.odeme.ad), ["Geciken", "Bugün", "Yarın", "Üç gün"]);
  assert.deepEqual(odemeleriSirala(hepsi, BUGUN).map((s) => gunMetni(s, BUGUN)), ["8 gün gecikti", "Bugün", "Yarın", "3 gün sonra", "1 Ocak 2027"]);
});

test("ayın kalanı: gecikenler dahil, tutarı değişen ayrı sayılır", () => {
  assert.deepEqual(ayinKalani({ a: o("20.11.2026", { tutar: 100.5 }), b: o("30.12.2026", { tutar: 0 }), c: o("01.01.2027"), d: o("28.12.2026", { tutar: 50, son: "28.12.2026" }) }, BUGUN), { toplam: 201, belirsiz: 1 });
});
