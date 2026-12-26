import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import handler from "../api/fis-oku.js";
import sharp from "sharp";
import { duzelt, egimBul } from "../lib/duzelt.js";
import { fisiOkut, yanitiCoz } from "../lib/fis.js";

const sar = (v) => ({ candidates: [{ content: { parts: [{ text: typeof v === "string" ? v : JSON.stringify(v) }] } }] });

const satir = (tur, metin, tutar = null) => ({ tur, metin, tutar });
const fis = (...satirlar) => sar({ fisMi: true, magazaAdi: "Bim", tarih: "14.11.2026", kategori: "Market", satirlar });
const fiyatlar = (s) => s.fis.urunler.map((u) => u.fiyat);

test("bozuk yanıt ve fiş olmayan görsel", () => {
  assert.equal(yanitiCoz(sar({ fisMi: false })), null);
  assert.equal(yanitiCoz(sar('{"fisMi": true, "satirlar": [')), null);
  assert.equal(yanitiCoz({}), null);
  assert.equal(yanitiCoz(fis()), null);
  const { fis: f } = yanitiCoz(sar({ fisMi: true, magazaAdi: "Bim", tarih: "yok", kategori: "Uydurma", satirlar: [satir("urun", " Süt  1L ", 10.555), satir("urun", ""), null] }));
  assert.deepEqual(f, { magazaAdi: "Bim", tarih: "", toplamTutar: 0, kategori: "Diğer", urunler: [{ ad: "Süt 1L", fiyat: 10.56, kategori: "Diğer" }] });
});

test("adet satırı ürün değildir, okunmayan fiyat komşudan alınmaz", () => {
  const s = yanitiCoz(fis(satir("carpan", "2 AD X 109,00"), satir("urun", "Süt", 218), satir("urun", "Ekmek"), satir("urun", "Çay", 90), satir("toplam", "TOPLAM", 320)));
  assert.deepEqual(fiyatlar(s), [218, 0, 90]);
  assert.deepEqual(s.fis.urunler.map((u) => !!u.okunamadi), [false, true, false]);
  assert.deepEqual([s.eksik, s.fark], [1, 1200]);
});

test("indirim üstteki üründen, sepet indirimi gerekirse öncekilerden de düşer", () => {
  assert.deepEqual(fiyatlar(yanitiCoz(fis(satir("urun", "A", 100), satir("indirim", "İND", -10), satir("urun", "B", 50), satir("toplam", "TOPLAM", 140)))), [90, 50]);
  const s = yanitiCoz(fis(satir("urun", "A", 100), satir("urun", "B", 5), satir("diger", "ARA TOPLAM", 105), satir("indirim", "SEPET", 20), satir("toplam", "TOPLAM", 85)));
  assert.deepEqual([fiyatlar(s), s.fark], [[85, 0], 0]);
});

test("yalnız bilgi olan indirim ve toplamdan sonraki satırlar hesaba katılmaz", () => {
  const s = yanitiCoz(fis(satir("urun", "A", 90), satir("indirim", "KAZANCINIZ", 10), satir("toplam", "TOPLAM", 90), satir("indirim", "PARO", 5), satir("urun", "KART", 90)));
  assert.deepEqual([fiyatlar(s), s.fark], [[90], 0]);
});

test("servis yanıt vermezse ya da hesap tutmazsa ikinci model okur", async () => {
  const iyi = fis(satir("urun", "A", 10), satir("toplam", "TOPLAM", 10));
  const kotu = fis(satir("urun", "A", 4), satir("toplam", "TOPLAM", 10));
  const oku = async (yanitlar) => {
    const sorulan = [];
    const sor = async (model) => {
      sorulan.push(model);
      if (!yanitlar[model]) throw new Error("503");
      return yanitlar[model];
    };
    return { ...(await fisiOkut("", { modeller: ["a", "b", "c"], sor, sure: 30_000 })), sorulan: sorulan.join("") };
  };
  const ilkFiyat = (s) => s.fis?.urunler[0].fiyat;
  let s = await oku({ a: iyi, b: kotu });
  assert.deepEqual([ilkFiyat(s), s.sorulan], [10, "a"]);
  s = await oku({ a: kotu, b: iyi });
  assert.deepEqual([ilkFiyat(s), s.sorulan], [10, "ab"]);
  assert.equal(ilkFiyat(await oku({ b: iyi })), 10);
  assert.equal((await oku({ a: kotu, b: kotu, c: iyi })).sorulan, "ab"); // kullanıcı üçüncü okumayı beklemez
  assert.equal(ilkFiyat(await oku({ a: kotu })), 4); // yedek ulaşılamazsa eldeki okuma kalır
  assert.deepEqual([(await oku({})).ulasildi, (await oku({ a: sar({ fisMi: false }), b: sar({ fisMi: false }) })).ulasildi], [false, true]);
});

test("eğik fiş düzeltilir, düz fişe dokunulmaz", async () => {
  const yaz = (aci) => sharp(Buffer.from(`<svg width="640" height="1200"><rect width="640" height="1200" fill="#fff"/><g transform="rotate(${aci} 320 600)" font-family="monospace" font-size="24">${
    Array.from({ length: 24 }, (_, i) => `<rect x="70" y="${120 + i * 40}" width="${160 + (i % 5) * 30}" height="16"/><rect x="480" y="${120 + i * 40}" width="80" height="16"/>`).join("")}</g></svg>`)).jpeg().toBuffer();
  assert.equal(await egimBul(await yaz(0)), 0);
  for (const aci of [-9, 5]) assert.ok(Math.abs((await egimBul(await yaz(aci))) - aci) <= 0.5);
  const egik = (await yaz(5)).toString("base64");
  const duz = await duzelt(egik);
  assert.ok(duz.startsWith("/9j/") && Math.abs(await egimBul(Buffer.from(duz, "base64"))) < 0.75);
  assert.equal(await duzelt("bozuk"), "bozuk");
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
