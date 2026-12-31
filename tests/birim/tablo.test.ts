import assert from "node:assert/strict";
import { test } from "node:test";

import { excelYap } from "../../lib/hesap/tablo.ts";

/** Sıkıştırılmamış ZIP'in içindeki dosyalar. */
function ac(b: Uint8Array): Record<string, string> {
  const v = new DataView(b.buffer);
  const metin = (bas: number, boy: number) => new TextDecoder().decode(b.subarray(bas, bas + boy));
  const dosyalar: Record<string, string> = {};
  for (let p = 0; v.getUint32(p, true) === 0x04034b50;) {
    const [boy, ad] = [v.getUint32(p + 18, true), v.getUint16(p + 26, true)];
    dosyalar[metin(p + 30, ad)] = metin(p + 30 + ad, boy);
    p += 30 + ad + boy;
  }
  return dosyalar;
}

test("Excel dosyası: tarih ve tutar sayı olarak, metin bozulmadan yazılır", () => {
  const d = ac(excelYap([
    { id: "1", magaza_adi: 'Aydın & "Oğlu" <1>\u0001', tarih: "26.12.2026", kategori: "Market", toplam_tutar: "1.250,50", eklenme: 1, urunler: [{ ad: "Elma", fiyat: 30.2, kategori: "Meyve", miktar: 0.755, birim: "kg", birimFiyat: 40 }] },
    { id: "2", magaza_adi: "Bim", tarih: "", kategori: "Market", toplam_tutar: 5, eklenme: 1, urunler: [] },
  ]));
  const [fisler, urunler] = [d["xl/worksheets/sheet1.xml"], d["xl/worksheets/sheet2.xml"]];
  assert.match(d["xl/workbook.xml"], /name="Fişler".*name="Ürünler"/);
  assert.match(fisler, /<c r="A2" s="2"><v>46382<\/v>/); // 26.12.2026
  assert.match(fisler, />Aydın &amp; &quot;Oğlu&quot; &lt;1&gt;</);
  assert.match(fisler, /<c r="E2" s="3"><v>1250.5<\/v>/);
  assert.match(fisler, /<row r="3"><c r="B3"/); // tarihsiz fişte hücre boş kalır
  assert.match(urunler, /<c r="E2"><v>0.755<\/v><\/c>.*>kg<.*<v>40<\/v>.*<v>30.2<\/v>/);
  assert.ok(ac(excelYap([]))["xl/styles.xml"]);
});
