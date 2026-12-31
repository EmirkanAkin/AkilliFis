import assert from "node:assert/strict";
import { test } from "node:test";

import { ayarGonderildi, ayarYaz, BOS_AYARLAR, hepsiniGonder, uzaktanAyar } from "../../lib/veri/ayarlar.ts";

test("gönderilmeyi bekleyen satır buluttan gelenle ezilmez, ötekiler buluta uyar", () => {
  let d = ayarYaz(BOS_AYARLAR, "kategori_butce", { "Kafe/Restoran": 500, Market: 4000 });
  assert.deepEqual(d.ayarBekleyen, ["kategori_butce/Kafe/Restoran", "kategori_butce/Market"]);
  d = ayarGonderildi(d, d);
  d = ayarYaz(d, "kategori_butce", { "Kafe/Restoran": 600 });
  d = ayarYaz(d, "kategori_butce", { Market: null });
  d = uzaktanAyar(d, { kategori_butce: { "Kafe/Restoran": 500, Market: 4000, Giyim: 1000 }, kararlar: { a: "b" } });
  assert.deepEqual(d.ayarlar, { kategori_butce: { "Kafe/Restoran": 600, Giyim: 1000 }, duzenli: {}, kararlar: { a: "b" } });
  d = uzaktanAyar({ ...d, ayarBekleyen: [] }, { isim: "Ali" });
  assert.deepEqual(d.ayarlar, BOS_AYARLAR.ayarlar);
});

test("gönderilirken yeniden değişen satır beklemede kalır", () => {
  const giden = ayarYaz(BOS_AYARLAR, "kategori_butce", { Market: 1, Giyim: 2 });
  const d = ayarGonderildi(ayarYaz(giden, "kategori_butce", { Market: 3, Diğer: 4 }), giden);
  assert.deepEqual(d.ayarBekleyen, ["kategori_butce/Market", "kategori_butce/Diğer"]);
});

test("aynı içerik gelince hiçbir şey değişmez, hesap değişince hepsi gönderilir", () => {
  const odeme = { ad: "Kira", tutar: 1, kategori: "Kira/Ev", siklik: "ay", ilk: "01.01.2027" } as const;
  const d = { ...ayarYaz(ayarYaz(BOS_AYARLAR, "duzenli", { k: odeme }), "kararlar", { a: "b" }), ayarBekleyen: [] };
  assert.equal(uzaktanAyar(d, { duzenli: { k: { ilk: "01.01.2027", siklik: "ay", kategori: "Kira/Ev", tutar: 1, ad: "Kira" } }, kararlar: { a: "b" } }), d);
  assert.deepEqual(hepsiniGonder(d).ayarBekleyen, ["duzenli/k", "kararlar/a"]);
});
