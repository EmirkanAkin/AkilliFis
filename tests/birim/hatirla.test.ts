import assert from "node:assert/strict";
import { test } from "node:test";

import { hatirla, magazaKategorisi, magazaOnerileri } from "../../lib/hesap/hatirla.ts";
import type { Fis } from "../../lib/veri/kayit.ts";
import type { Taslak } from "../../lib/fis/kuyruk.ts";

const fis = (magaza_adi: string, kategori: string, urunler: [string, string][] = []): Fis => ({ id: magaza_adi + urunler.length, magaza_adi, tarih: "20.12.2026", toplam_tutar: 10, kategori, eklenme: 1, urunler: urunler.map(([ad, k]) => ({ ad, fiyat: 10, kategori: k })) });
const taslak = (magazaAdi: string, kategori: string, urunler: [string, string][]): Taslak => ({ magazaAdi, tarih: "", toplamTutar: 10, kategori, urunler: urunler.map(([ad, k]) => ({ ad, fiyat: 10, kategori: k })) });
const kategoriler = (t: Taslak) => [t.kategori, ...t.urunler.map((u) => u.kategori)];

test("okunan fişte ürünün ve mağazanın son kategorisi gelir", () => {
  const eski = [
    fis("Gratis", "Kozmetik/Kişisel", [["Islak Mendil", "Temizlik"], ["Poşet", "Diğer"]]),
    fis("GRATİS", "Alışveriş", [["ISLAK MENDİL", "Sağlık"], ["Süt 1 L", "Atıştırmalık/İçecek"], ["Poşet", "Temizlik"]]),
  ];
  const t = taslak("gratis", "Market", [["Islak mendil", "Diğer"], ["SÜT 1LT", "Temel Gıda"], ["Ekmek", "Temel Gıda"]]);
  assert.deepEqual(kategoriler(hatirla(t, eski, {})), ["Kozmetik/Kişisel", "Temizlik", "Atıştırmalık/İçecek", "Temel Gıda"]);
  assert.deepEqual(kategoriler(t), ["Market", "Diğer", "Temel Gıda", "Temel Gıda"]); // gelen nesne değişmez
});

test("genel kategori okunanın yerine geçmez, bağlanan ad aynı üründür", () => {
  const eski = [fis("Bim", "Diğer", [["Süt 1 L", "Market"], ["Deterjan", "Temizlik"]])];
  assert.deepEqual(kategoriler(hatirla(taslak("Bim", "Market", [["Süt 1 L", "Temel Gıda"]]), eski, {})), ["Market", "Temel Gıda"]);
  assert.deepEqual(kategoriler(hatirla(taslak("", "Market", [["Omo", "Diğer"], ["Genel Harcama", "Fatura"]]), eski, { omo: "deterjan" })), ["Market", "Temizlik", "Fatura"]);
});

test("mağaza önerileri: en çok gidilen başta, tamamı yazılınca biter", () => {
  const eski = [fis("Migros", "Market"), fis("Şok", "Market"), fis("Simit Sarayı", "Kafe/Restoran"), fis("Şok", "Market", [["a", "Diğer"]]), fis("LC Waikiki", "Giyim")];
  assert.deepEqual(magazaOnerileri(eski, "s"), ["Şok", "Simit Sarayı"]);
  assert.deepEqual(magazaOnerileri(eski, "wai"), ["LC Waikiki"]);
  assert.deepEqual([magazaOnerileri(eski, "ŞOK "), magazaOnerileri(eski, " "), magazaOnerileri(eski, "x")], [[], [], []]);
  assert.deepEqual([magazaKategorisi(eski, " simit sarayı"), magazaKategorisi(eski, "Simit"), magazaKategorisi(eski, "")], ["Kafe/Restoran", undefined, undefined]);
});
