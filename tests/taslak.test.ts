import assert from "node:assert/strict";
import { test } from "node:test";

import { BOS_TASLAK, taslakDeposu, taslakVar, type Taslak } from "../lib/veri/taslak.ts";

const fis: Taslak = { magazaAdi: "Bim", tarih: "", toplamTutar: 45.9, kategori: "Market", urunler: [{ ad: "Süt", fiyat: 0, kategori: "Temel Gıda", okunamadi: true }] };
const foto = { uri: "file:///x.jpg", en: 10, boy: 20 };
function kur() {
  const kayit = new Map<string, string>();
  const bekle = (ms: number) => new Promise((c) => setTimeout(c, ms));
  return { kayit, depo: taslakDeposu({ getItem: async (a) => kayit.get(a) ?? null, setItem: async (a, d) => { await bekle(5); if (d.includes("dolu")) throw new Error(); kayit.set(a, d); }, removeItem: async (a) => { kayit.delete(a); } }) };
}

test("uygulama kapanınca taslak ve fotoğraf durur, bitince silinir", async () => {
  const { kayit, depo } = kur();
  assert.equal(await depo.oku(), null);
  await depo.yaz({ tempFis: fis, foto });
  assert.deepEqual(await depo.oku(), { tempFis: fis, foto });
  // Silme, süren yazımdan önce bitmez.
  await Promise.all([depo.yaz({ tempFis: fis, foto: null }), depo.yaz({ tempFis: BOS_TASLAK, foto: null })]);
  assert.equal(kayit.size, 0);
});

test("bozuk kayıt açılışı durdurmaz, yazma hatası sonrakini engellemez", async () => {
  const { kayit, depo } = kur();
  kayit.set("fis-takip-taslak", "{bozuk");
  assert.equal(await depo.oku(), null);
  kayit.set("fis-takip-taslak", '{"tempFis":5}');
  assert.deepEqual(await depo.oku(), { tempFis: BOS_TASLAK, foto: null });
  await depo.yaz({ tempFis: { ...fis, magazaAdi: "dolu" }, foto: null });
  await depo.yaz({ tempFis: fis, foto: null });
  assert.equal((await depo.oku())!.tempFis.magazaAdi, "Bim");
  assert.deepEqual([taslakVar(BOS_TASLAK), taslakVar(fis)], [false, true]);
});
