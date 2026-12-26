import assert from "node:assert/strict";
import { test } from "node:test";
import handler from "../api/fis-oku.js";
import { sonucuTemizle } from "../lib/fis.js";

const sar = (v) => ({ candidates: [{ content: { parts: [{ text: typeof v === "string" ? v : JSON.stringify(v) }] } }] });

test("yanıt temizliği", () => {
  assert.equal(sonucuTemizle(sar({ fisMi: false })), null);
  assert.equal(sonucuTemizle(sar('{"fisMi": true, "urunler": [')), null);
  assert.equal(sonucuTemizle({}), null);
  assert.deepEqual(
    sonucuTemizle(sar({ fisMi: true, magazaAdi: "Bim", tarih: "yok", toplamTutar: 10.555, kategori: "Uydurma", urunler: [{ ad: " Süt  1L ", fiyat: -5, kategori: "X" }, { ad: "" }] })),
    { magazaAdi: "Bim", tarih: "", toplamTutar: 10.56, kategori: "Diğer", urunler: [{ ad: "Süt 1L", fiyat: 0, kategori: "Diğer" }] },
  );
});

const cagir = async (req) => {
  const sonuc = {};
  const res = { setHeader() {}, status(k) { sonuc.kod = k; return res; }, json(g) { sonuc.govde = g; } };
  await handler({ headers: {}, method: "POST", ...req }, res);
  return sonuc;
};
test("oturumsuz ya da sahte jetonlu istek reddedilir", async () => {
  assert.equal((await cagir({ method: "GET" })).kod, 405);
  assert.equal((await cagir({})).kod, 401);
  assert.equal((await cagir({ headers: { authorization: "Bearer sahte.jeton.x" } })).kod, 401);
});
test("aynı adresten 20 istekten sonrası frenlenir", async () => {
  const headers = { "x-forwarded-for": "9.9.9.9" };
  for (let i = 0; i < 20; i++) assert.equal((await cagir({ headers })).kod, 401);
  assert.equal((await cagir({ headers })).kod, 429);
});
