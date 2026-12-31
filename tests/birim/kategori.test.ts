import assert from "node:assert/strict";
import { test } from "node:test";

import { KATEGORILER, kategoriAdi, kategoriCevir, kategoriStili } from "../../lib/hesap/kategoriler.ts";
import { eskidenCevir, kategorileriCevir, type Fis } from "../../lib/veri/kayit.ts";
// @ts-ignore: sunucu düz JavaScript
import { FIS_KATEGORILERI, URUN_KATEGORILERI } from "../../sunucu/lib/fis.js";

test("uygulama ile sunucunun kategorileri aynı, her birinin rengi ayrı", () => {
  const adlar = Object.keys(KATEGORILER);
  assert.deepEqual([...new Set([...FIS_KATEGORILERI, ...URUN_KATEGORILERI])].sort(), [...adlar].sort());
  assert.equal(new Set(adlar.map((a) => KATEGORILER[a].renk)).size, adlar.length);
  assert.equal(new Set(adlar.map((a) => KATEGORILER[a].ikon)).size, adlar.length);
});

test("eski kategori adı çevrilir, tanınmayan bozulmaz", () => {
  assert.deepEqual([kategoriAdi("Kafe"), kategoriAdi("Bilinmeyen"), kategoriAdi(), kategoriCevir("Bilinmeyen")], ["Kafe/Restoran", "Diğer", "Diğer", "Bilinmeyen"]);
  assert.equal(kategoriStili("Kafe"), KATEGORILER["Kafe/Restoran"]);
  const fis = (id: string, kategori: string, urun: string): Fis => ({ id, magaza_adi: "", tarih: "", toplam_tutar: 1, kategori, eklenme: 0, urunler: [{ ad: "x", fiyat: 1, kategori: urun, miktar: 2 }] });
  const liste = [fis("a", "Market", "Temizlik"), fis("b", "Kafe", "Diğer"), fis("c", "Diğer", "Kafe")];
  const yeni = kategorileriCevir(liste);
  assert.equal(yeni[0], liste[0]);
  assert.deepEqual([yeni[1].kategori, yeni[2].urunler[0]], ["Kafe/Restoran", { ad: "x", fiyat: 1, kategori: "Kafe/Restoran", miktar: 2 }]);
  assert.equal(eskidenCevir([{ id: "a", kategori: "Kafe" }], [])[0].kategori, "Kafe/Restoran");
});
