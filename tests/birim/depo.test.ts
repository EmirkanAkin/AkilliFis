import assert from "node:assert/strict";
import { test } from "node:test";

import { defterDeposu, type Depo } from "../../lib/veri/depo.ts";
import { BOS_DEFTER, type Defter, type Fis } from "../../lib/veri/kayit.ts";

const f = (id: string, ad = "x".repeat(150_000)): Fis => ({ id, magaza_adi: ad, tarih: "01.12.2026", kategori: "Market", toplam_tutar: 10, eklenme: 1, urunler: [] });
function kur() {
  const kayit = new Map<string, string>();
  let bozuk = false;
  let hatalar = 0;
  const yazilan: string[] = [];
  const bekle = () => new Promise((c) => setTimeout(c, 1));
  const depo: Depo = {
    getItem: async (ad) => kayit.get(ad) ?? null,
    getAllKeys: async () => { await bekle(); return [...kayit.keys()]; },
    multiGet: async (adlar) => adlar.map((ad) => [ad, kayit.get(ad) ?? null] as const),
    multiSet: async (l) => { await bekle(); if (bozuk) throw new Error("dolu"); l.forEach(([k, v]) => { kayit.set(k, v); yazilan.push(k); }); },
    multiRemove: async (l) => l.forEach((k) => kayit.delete(k)),
    removeItem: async (ad) => { kayit.delete(ad); },
  };
  const d = defterDeposu<Defter>(depo, () => { hatalar++; });
  return { kayit, yazilan, yaz: (x: Partial<Defter>) => d.setItem("d", { state: { ...BOS_DEFTER, ...x }, version: 0 }), oku: async () => (await d.getItem("d"))?.state, boz: (b: boolean) => { bozuk = b; }, hatalar: () => hatalar };
}
const parcalar = (k: Map<string, string>) => [...k.keys()].filter((x) => x.startsWith("d:")).sort();

test("liste kısalınca ve her şey silinince eski fişler telefonda kalmaz", async () => {
  const t = kur();
  t.kayit.set("d:7", "[eski sürümden kalan]");
  t.kayit.set("diger", "dokunma");
  await t.yaz({ tumFisler: ["a", "b", "c", "e", "g"].map((id) => f(id)), imlec: 5 });
  assert.deepEqual(parcalar(t.kayit), ["d:0", "d:1", "d:2"]);
  assert.equal((await t.oku())!.tumFisler.length, 5);
  await t.yaz({ tumFisler: [f("a")], imlec: 5 });
  assert.deepEqual(parcalar(t.kayit), ["d:0"]);
  await t.yaz({});
  assert.deepEqual([...t.kayit.keys()].sort(), ["d", "diger"]);
});

test("art arda yazımda sonuncusu kalır, temizlik onun parçasını silmez", async () => {
  const t = kur();
  await Promise.all([t.yaz({ tumFisler: [f("a")] }), t.yaz({}), t.yaz({ tumFisler: ["a", "b", "c", "e"].map((id) => f(id)), imlec: 9 })]);
  assert.deepEqual((await t.oku())!.tumFisler.map((x) => x.id), ["a", "b", "c", "e"]);
});

test("parça eksikse liste boş ve okunmamış sayılır, buluttan yeniden gelir", async () => {
  const t = kur();
  await t.yaz({ tumFisler: [f("a")], imlec: 5 });
  t.kayit.delete("d:0");
  assert.deepEqual([(await t.oku())!.tumFisler, (await t.oku())!.imlec], [[], null]);
});

test("yazılamayan kayıt bildirilir ve aynı veri yeniden yazılabilir", async () => {
  const t = kur();
  const x = { tumFisler: [f("a")] };
  t.boz(true);
  await t.yaz(x);
  assert.equal(t.hatalar(), 1);
  t.boz(false);
  await t.yaz(x);
  assert.equal((await t.oku())!.tumFisler.length, 1);
});

test("fişler aynıyken yalnız ana kayıt yazılır; araya giren hatadan sonra hepsi yeniden yazılır", async () => {
  const t = kur();
  const tumFisler = [f("a"), f("b")];
  await t.yaz({ tumFisler, imlec: 1 });
  t.yazilan.length = 0;
  await t.yaz({ tumFisler, imlec: 2 });
  assert.deepEqual(t.yazilan, ["d"]);
  assert.deepEqual([(await t.oku())!.tumFisler.length, (await t.oku())!.imlec], [2, 2]);
  t.boz(true);
  await t.yaz({ tumFisler: [f("c")], imlec: 3 });
  t.boz(false);
  t.yazilan.length = 0;
  await t.yaz({ tumFisler, imlec: 4 });
  assert.deepEqual(t.yazilan, ["d:0", "d"]);
  assert.deepEqual([(await t.oku())!.tumFisler.length, (await t.oku())!.imlec], [2, 4]);
});

test("bozuk parçada ötekiler ve gönderilmemiş fişler durur; okunamayan buluttan gelir", async () => {
  const t = kur();
  const bekleyen = { a: { surum: 1 }, e: { surum: 2 }, silinen: { surum: 1, silindi: true as const } };
  await t.yaz({ tumFisler: ["a", "b", "c", "e"].map((id) => f(id)), bekleyen, imlec: 5 });
  assert.deepEqual(parcalar(t.kayit), ["d:0", "d:1"]);
  t.kayit.set("d:1", "[{yarım");
  const d = (await t.oku())!;
  assert.deepEqual([d.tumFisler.map((x) => x.id), Object.keys(d.bekleyen), d.imlec], [["a", "b"], ["a", "silinen"], null]);
});

test("ana kayıt bozulursa fişler parçalardan geri gelir ve gönderilmeyi bekler", async () => {
  const t = kur();
  await t.yaz({ tumFisler: [f("a"), f("b")], imlec: 5 });
  t.kayit.set("d", "{yarım");
  const d = (await t.oku())!;
  assert.deepEqual([d.tumFisler.map((x) => x.id), Object.keys(d.bekleyen), d.imlec], [["a", "b"], ["a", "b"], null]);
  const bos = kur();
  bos.kayit.set("d", "{yarım");
  assert.equal(await bos.oku(), undefined);
});
