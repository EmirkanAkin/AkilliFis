import assert from "node:assert/strict";
import { test } from "node:test";

import { OkumaHatasi } from "../../lib/fis/hata.ts";
import { bastanOkunacak, dosyalardanKur, kuyrukDeposu, okumaBitti, oncekineDonen, siradaki, type Cekim, type Taslak } from "../../lib/fis/kuyruk.ts";
import { okuyucu, type Okuma } from "../../lib/fis/okuyucu.ts";

const fis: Taslak = { magazaAdi: "Bim", tarih: "", toplamTutar: 45.9, kategori: "Market", urunler: [{ ad: "Süt", fiyat: 0, kategori: "Temel Gıda", okunamadi: true }] };
const cekim = (id: string): Cekim => ({ id, an: 1, foto: { uri: `file:///${id}.jpg` } });
const bekle = (ms: number) => new Promise((c) => setTimeout(c, ms));

test("kuyruk uygulama kapanınca durur, boşalınca silinir", async () => {
  const kayit = new Map<string, string>();
  let hata = 0;
  const depo = kuyrukDeposu({ getItem: async (a) => kayit.get(a) ?? null, setItem: async (a, d) => { await bekle(5); if (d.includes("dolu")) throw new Error(); kayit.set(a, d); }, removeItem: async (a) => { kayit.delete(a); } }, () => { hata++; });
  assert.deepEqual(await depo.oku(), { kuyruk: [], bozuk: false });
  await depo.yaz([cekim("a"), { ...cekim("b"), fis }]);
  assert.deepEqual((await depo.oku()).kuyruk, [cekim("a"), { ...cekim("b"), fis }]);
  // Silme, süren yazımdan önce bitmez.
  await Promise.all([depo.yaz([cekim("a")]), depo.yaz([])]);
  assert.equal(kayit.size, 0);
  // Yazma hatası sonrakini engellemez.
  await depo.yaz([cekim("dolu")]);
  await depo.yaz([cekim("c")]);
  assert.deepEqual([hata, (await depo.oku()).kuyruk[0].id], [1, "c"]);
  for (const bozuk of ["{bozuk", "5", '[null,{"id":"x"},{"id":"y","fis":{}}]']) {
    kayit.set("fis-takip-kuyruk", bozuk);
    assert.deepEqual(await depo.oku(), { kuyruk: [], bozuk: true });
  }
  kayit.set("fis-takip-kuyruk", JSON.stringify([cekim("a"), null]));
  assert.deepEqual(await depo.oku(), { kuyruk: [cekim("a")], bozuk: true });
});

test("kuyruk okunamazsa boş sayılmaz; fişler klasördeki fotoğraflardan geri gelir", async () => {
  let kez = 0;
  const okunmaz = (kac: number) => kuyrukDeposu({ getItem: async () => { if (kez++ < kac) throw new Error("okunamadı"); return JSON.stringify([cekim("a")]); }, setItem: async () => {}, removeItem: async () => {} }, () => {});
  assert.deepEqual(await okunmaz(1).oku(), { kuyruk: [cekim("a")], bozuk: false }); // geçici hata
  kez = 0;
  assert.deepEqual(await okunmaz(9).oku(), { kuyruk: [], bozuk: true });
  const foto = (id: string) => ({ id, foto: { uri: `file:///${id}.jpg` } });
  assert.deepEqual(dosyalardanKur([foto("1700000002000-b"), foto("1700000001000-a")]).map((c) => [c.id, c.an, !!siradaki([c])]), [["1700000001000-a", 1700000001000, true], ["1700000002000-b", 1700000002000, true]]);
});

function kur(kuyruk: Cekim[], oku: (uri: string, iptal: AbortSignal) => Promise<Taslak>) {
  const d = { kuyruk, izin: true, durum: { okunan: null, not: null } as Okuma, istek: [] as string[] };
  const o = okuyucu({
    ara: 5,
    kuyruk: () => d.kuyruk,
    izin: () => d.izin,
    oku: (foto, iptal) => { d.istek.push(foto.uri.slice(8, -4)); return oku(foto.uri.slice(8, -4), iptal); },
    bitti: (id, sonuc) => { d.kuyruk = d.kuyruk.map((c) => (c.id === id ? { ...c, ...sonuc } : c)); },
    durum: (x) => { d.durum = x; },
  });
  return { d, o };
}

test("internetsiz çekilen beş fiş, bağlantı gelince sırayla okunur", async () => {
  let internet = false;
  const { d, o } = kur(["1", "2", "3", "4", "5"].map(cekim), async () => { await bekle(1); if (!internet) throw new OkumaHatasi("İnternet yok.", "baglanti"); return fis; });
  o.simdi();
  await bekle(60);
  assert.ok(d.istek.length > 2 && d.istek.every((id) => id === "1"), "yalnız ilki denenir");
  assert.equal(siradaki(d.kuyruk)?.id, "1"); // kaç kez denenirse denensin vazgeçilmez
  assert.equal(d.durum.not, "İnternet yok.");
  internet = true;
  d.istek = [];
  o.simdi();
  await bekle(60);
  assert.deepEqual(d.istek, ["1", "2", "3", "4", "5"]);
  assert.ok(d.kuyruk.every((c) => c.fis));
  assert.deepEqual(d.durum, { okunan: null, not: null });
});

test("okunamayan fiş ötekileri bekletmez; yanıt vermeyen sunucu dört kez denenir", async () => {
  const { d, o } = kur(["bulanik", "bozuk", "agir", "iyi"].map(cekim), async (id) => {
    if (id === "bulanik") throw new OkumaHatasi("Fiş bulunamadı.");
    if (id === "bozuk") throw new Error("dosya yok");
    if (id === "agir") throw new OkumaHatasi("Sunucu yoğun.", "sunucu");
    return fis;
  });
  o.simdi();
  await bekle(150);
  assert.deepEqual(d.istek, ["bulanik", "bozuk", "agir", "agir", "agir", "agir", "iyi"]);
  assert.deepEqual(d.kuyruk.map((c) => c.hata), ["Fiş bulunamadı.", "Fotoğraf açılamadı. Fişi yeniden çek ya da elle ekle.", "Sunucu yoğun.", undefined]);
  assert.ok(d.kuyruk[3].fis);
});

test("izin yokken okunmaz, silinen fişin sonucu yazılmaz", async () => {
  const { d, o } = kur([cekim("a"), cekim("b")], (_, iptal) => new Promise((c, r) => { const s = setTimeout(() => c(fis), 20); iptal.addEventListener("abort", () => { clearTimeout(s); r(new Error("iptal")); }); }));
  d.izin = false;
  o.simdi();
  await bekle(5);
  assert.deepEqual(d.istek, []);
  d.izin = true;
  o.simdi();
  o.simdi(); // aynı fiş iki kez yollanmaz
  await bekle(5);
  d.kuyruk = d.kuyruk.filter((c) => c.id !== "a");
  o.birak("a");
  await bekle(50);
  assert.deepEqual(d.istek, ["a", "b"]);
  assert.deepEqual(d.kuyruk.map((c) => [c.id, !!c.fis]), [["b", true]]);
});

test("baştan okutulan fişte fiyatı daha çok okunan kalır, vazgeçilince öncekine dönülür", () => {
  const eski = { ...cekim("a"), fis };
  const okunan = { ...fis, urunler: [{ ad: "Süt", fiyat: 45.9, kategori: "Temel Gıda" }] };
  const sirada = bastanOkunacak(eski);
  assert.equal(siradaki([sirada])?.id, "a");
  assert.deepEqual(oncekineDonen(sirada), eski);
  assert.deepEqual(okumaBitti(sirada, { fis: okunan }), { ...eski, fis: okunan });
  assert.deepEqual(okumaBitti(bastanOkunacak({ ...eski, fis: okunan }), { fis }), { ...eski, fis: okunan }); // yenisi daha kötü
  assert.deepEqual(okumaBitti(sirada, { fis: { ...fis, urunler: [] } }), eski);
  // Okunamazsa ekranda hata görünür, eldeki okuma kaybolmaz.
  assert.deepEqual(oncekineDonen(okumaBitti(sirada, { hata: "Okunamadı." })), eski);
  assert.deepEqual(okumaBitti(cekim("b"), { fis }), { ...cekim("b"), fis });
  // Yeniden okunan fiş düzeltilmemiş sayılır; öncekinde kalınırsa düzeltmeler korunur.
  const duzeltilen = { ...eski, elle: true as const };
  assert.equal(okumaBitti(bastanOkunacak(duzeltilen), { fis: okunan }).elle, undefined);
  assert.deepEqual(okumaBitti(bastanOkunacak(duzeltilen), { fis: { ...fis, urunler: [] } }), duzeltilen);
  assert.deepEqual(bastanOkunacak({ ...eski, foto: null }), { ...eski, foto: null }); // fotoğrafı yoksa okutulamaz
});
