import assert from "node:assert/strict";
import { test } from "node:test";

import { ayOzeti, donemFisleri, fisSirala, haftalikGunler, kategoriDagilimi, mukerrerBul } from "../lib/istatistik.ts";
import { magazaRengi } from "../lib/magaza.ts";
import { paraGirdi, paraOku, paraYaz } from "../lib/para.ts";
import { ayBasligi, gunAy, haftaBasi, tarihOku, tarihYaz } from "../lib/tarih.ts";

test("para okuma: kuruş ve binlik kaybolmaz", () => {
  for (const [m, n] of [["45,90", 45.9], ["45.90", 45.9], ["1.250,50", 1250.5], ["1,250.50", 1250.5], ["1.250", 1250], ["18.000", 18000],
    ["1.250.000", 1250000], ["12.5", 12.5], ["0,05", 0.05], ["*218,00 TL", 218], [109.999, 110]] as const) assert.equal(paraOku(m), n, String(m));
  for (const m of ["", "abc", null, undefined, NaN, {}]) assert.equal(paraOku(m), null);
});

test("para yazma", () => {
  assert.equal(paraYaz(1250.5), "1.250,50");
  assert.equal(paraYaz("1.250,50"), "1.250,50");
  assert.equal(paraYaz(null), "0,00");
  assert.equal(paraYaz(-1234567.891), "-1.234.567,89");
  assert.equal(paraYaz(999.6, 0), "1.000");
});

test("yazarken biçimlendirme", () => {
  let v = "";
  for (const h of "1250,55") v = paraGirdi(v + h, v);
  assert.equal(v, "1.250,55");
  v = "";
  for (const h of "45.90") v = paraGirdi(v + h, v);
  assert.equal(v, "45,90");
  assert.equal(paraGirdi("1.25", "1.250"), "125"); // silme
  assert.equal(paraGirdi("45.90", ""), "45,90"); // yapıştırma
  assert.equal(paraGirdi("1,2,", "1,2"), "1,2");
  assert.equal(paraGirdi(",", ""), "0,");
});

test("tarih: geçersiz tarih bugün sayılmaz", () => {
  assert.equal(tarihOku(""), null);
  assert.equal(tarihOku("31.02.2026"), null);
  assert.equal(tarihOku("2026-01-05"), null);
  assert.equal(tarihYaz(tarihOku("5.3.2026")!), "05.03.2026");
  assert.equal(gunAy("bozuk"), "Tarih yok");
  assert.equal(ayBasligi("01.04.2026"), "NİSAN 2026");
  assert.equal(haftaBasi(new Date(2026, 11, 27)).getDate(), 21); // pazar → aynı haftanın pazartesisi
});

const f = (id: string, tarih: string, toplam_tutar: number | string, kategori = "Market") => ({ id, tarih, toplam_tutar, kategori, magaza_adi: "Bim" });

test("ay karşılaştırması aynı güne kadar yapılır, ocakta yıl döner", () => {
  const o = ayOzeti([f("a", "05.01.2027", 100), f("b", "03.12.2026", 200), f("c", "28.12.2026", 900), f("d", "", 50)], new Date(2027, 0, 10));
  assert.deepEqual([o.buAy, o.gecenAy, o.durum, o.yuzde, o.fisSayisi], [100, 200, "az", 50, 1]);
  assert.equal(ayOzeti([], new Date()).durum, "yok");
});

test("dönem ve haftalık günler", () => {
  const bugun = new Date(2026, 11, 26);
  const liste = [f("a", "21.12.2026", 10), f("b", "20.12.2026", 20), f("c", "01.12.2026", 5), f("d", "bozuk", 99), f("e", "28.12.2026", 7)];
  assert.deepEqual(donemFisleri(liste, "BU HAFTA", bugun).map((x) => x.id), ["a"]);
  assert.equal(donemFisleri(liste, "BU AY", bugun).length, 4);
  const g = haftalikGunler(liste, bugun);
  assert.deepEqual([g[0].oran, g[1].oran, g[0].tutar], [1, 0, 10]);
});

test("kategori dağılımı fiş toplamına eşittir", () => {
  const d = kategoriDagilimi(
    [f("indirim", "", 90), f("eksik", "", 100), f("urunsuz", "", "30,50", "Kafe")],
    [{ fis_id: "indirim", fiyat: 100, kategori: "Temizlik" }, { fis_id: "eksik", fiyat: 60, kategori: "Giyim" }, { fis_id: "baska", fiyat: 999 }],
  );
  assert.equal(d.reduce((t, k) => t + k.tutar, 0), 220.5);
  assert.deepEqual(Object.fromEntries(d.map((k) => [k.ad, k.tutar])), { Temizlik: 90, Giyim: 60, Market: 40, Kafe: 30.5 });
});

test("mükerrer fiş ve sıralama", () => {
  const liste = [f("a", "01.01.2026", 45.9)];
  assert.equal(mukerrerBul(liste, { magaza: " BİM ", tarih: "01.01.2026", toplam: 45.9 })?.id, "a");
  assert.equal(mukerrerBul(liste, { magaza: "Bim", tarih: "02.01.2026", toplam: 45.9 }), undefined);
  assert.deepEqual(fisSirala([f("tarihsiz", "", 1), f("eski", "01.01.2025", 1), f("yeni", "01.01.2026", 1)]).map((x) => x.id), ["yeni", "eski", "tarihsiz"]);
});

test("marka rengi kelime bazında eşleşir", () => {
  assert.equal(magazaRengi("BİM"), magazaRengi("bim"));
  assert.notEqual(magazaRengi("Sokak Lezzetleri"), magazaRengi("Şok"));
  assert.match(magazaRengi("Bilinmeyen Yer"), /^#[0-9A-F]{6}$/);
});
