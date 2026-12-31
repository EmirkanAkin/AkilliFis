import assert from "node:assert/strict";
import { test } from "node:test";

import { BOS_DEFTER, eskidenCevir, fisKaldir, fisYaz, gonderildi, hesabaTasi, tamListe, uzaktanAl, type Fis } from "../../lib/veri/kayit.ts";

const f = (id: string, ek: Partial<Fis> = {}): Fis => ({ id, magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: 10, eklenme: 1000, urunler: [{ ad: "Süt", fiyat: 10, kategori: "Temel Gıda" }], ...ek });
const idler = (d: { tumFisler: Fis[] }) => d.tumFisler.map((x) => x.id).sort().join("");

test("gönderilirken yeniden değişen fiş beklemede kalır", () => {
  let d = fisYaz(BOS_DEFTER, f("a"));
  const ilk = d.bekleyen.a.surum;
  d = fisYaz(d, f("a", { toplam_tutar: 20 }));
  d = gonderildi(d, new Map([["a", ilk]]));
  assert.ok(d.bekleyen.a);
  d = gonderildi(d, new Map([["a", d.bekleyen.a.surum]]));
  assert.deepEqual([d.bekleyen, d.tumFisler.length, d.tumFisler[0].toplam_tutar], [{}, 1, 20]);
});

test("buluttan gelen, gönderilmemiş değişikliği ezmez", () => {
  let d = fisYaz(fisYaz(BOS_DEFTER, f("a", { toplam_tutar: 99 })), f("b"));
  d = gonderildi(d, new Map([["b", 1]]));
  d = uzaktanAl(d, [f("a"), f("c")], ["b"], 5000);
  assert.deepEqual([idler(d), d.tumFisler.find((x) => x.id === "a")!.toplam_tutar, d.imlec], ["ac", 99, 5000]);
  d = tamListe(fisKaldir(d, "c"), [f("a"), f("c"), f("d")], 6000);
  assert.deepEqual([idler(d), d.bekleyen.c.silindi], ["ad", true]);
});

test("hesap değişince fişler taşınır, orada olan ikinci kez eklenmez", () => {
  let n = 0;
  const d = hesabaTasi({ tumFisler: [f("a"), f("b", { eklenme: 2000 })], bekleyen: {}, imlec: 9 }, () => `y${n++}`);
  assert.deepEqual([d.imlec, Object.keys(d.bekleyen).length], [null, 2]);
  const s = tamListe(d, [f("eski-a")], 1);
  assert.deepEqual(s.tumFisler.map((x) => x.id).sort(), ["eski-a", "y1"]);
  assert.deepEqual(Object.keys(s.bekleyen), ["y1"]);
});

test("eski biçimdeki telefon kaydı çevrilir", () => {
  const [x] = eskidenCevir([{ id: "a", magaza_adi: "Bim", tarih: "", toplam_tutar: "1.250,50", kategori: "Market" }], [{ fis_id: "a", urun_adi: "Süt", fiyat: "45,90", kategori: "Diğer" }, { fis_id: "b", urun_adi: "X", fiyat: 1 }]);
  assert.deepEqual([x.toplam_tutar, x.urunler, x.eklenme], ["1.250,50", [{ ad: "Süt", fiyat: 45.9, kategori: "Diğer" }], 0]);
});

test("gönderdiğimiz fiş aynı içerikle geri gelince liste yeniden kurulmaz, değişen fiş işlenir", () => {
  const d = { ...BOS_DEFTER, tumFisler: [f("a"), f("b")] };
  const { id, ...digerleri } = f("a");
  const geri = { ...digerleri, urunler: [{ kategori: "Temel Gıda", fiyat: 10, ad: "Süt" }], id }; // alanların sırası buluttan farklı gelir
  const s = uzaktanAl(d, [geri], [], 7000);
  assert.ok(s.tumFisler === d.tumFisler);
  assert.equal(s.imlec, 7000);
  for (const ek of [{ toplam_tutar: 11 }, { urunler: [{ ad: "Süt", fiyat: 10, kategori: "Diğer" }] }, { urunler: [{ ad: "Süt", fiyat: 10, kategori: "Temel Gıda", miktar: 2 }] }, { urunler: [] }]) {
    const yeni = uzaktanAl(d, [f("a", ek)], [], 7000).tumFisler;
    assert.deepEqual(yeni.find((x) => x.id === "a"), f("a", ek));
    assert.equal(yeni.length, 2);
  }
});
