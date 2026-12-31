import assert from "node:assert/strict";
import { test } from "node:test";

import { ayir, birlestir, degisim, enUcuz, farkliDe, fiyatDefteri, kok, magazaFarklari, olcuFiyati, sorular, urunleriTopla, yuzdeYaz, zamGelenler, type Degisen, type Kararlar } from "../../lib/hesap/fiyat.ts";
import { benzer, urunAdi } from "../../lib/hesap/urunAdi.ts";
import type { Fis, FisUrunu } from "../../lib/veri/kayit.ts";

const u = (ad: string, fiyat: number, ek: Partial<FisUrunu> = {}): FisUrunu => ({ ad, fiyat, kategori: "Temel Gıda", ...ek });
const f = (id: string, magaza_adi: string, tarih: string, ...urunler: FisUrunu[]): Fis => ({ id, magaza_adi, tarih, kategori: "Market", toplam_tutar: 1, eklenme: 1, urunler });
const uygula = (k: Kararlar, d: Degisen): Kararlar => Object.fromEntries(Object.entries({ ...k, ...d }).filter(([, v]) => v !== null)) as Kararlar;
const BUGUN = new Date(2026, 11, 28);

test("aynı ad farklı yazılsa da tek ürün, farklı boy ayrı ürün", () => {
  const a = (ad: string) => urunAdi(ad)?.anahtar;
  for (const ad of ["PINAR SÜT 1LT", "Pınar Süt 1 L", "pinar  sut 1000 ml", "Pınar Süt 1,0 lt."]) assert.equal(a(ad), "pinarsut|1000ml", ad);
  assert.notEqual(a("Pınar Süt 500 ml"), a("Pınar Süt 1 L"));
  assert.deepEqual([a("Yumurta 30'lu"), a("YUMURTA 30LU"), a("Meyve Suyu 6x200 ml"), a("Süt %3,5 1L"), a("Domates kg")], ["yumurta|30li", "yumurta|30li", "meyvesuyu|6x200ml", "sut3_5|1000ml", "domates"]);
  assert.deepEqual([a("Genel Harcama"), a("Bilinmeyen Ürün"), a("12345"), a("")], [undefined, undefined, undefined, undefined]);
  assert.deepEqual([urunAdi("Kola 2,5 L")?.icerik, urunAdi("Meyve Suyu 6x200 ml")?.icerik, urunAdi("Pirinç 500 gr")?.icerik], [{ miktar: 2.5, birim: "lt" }, { miktar: 1.2, birim: "lt" }, { miktar: 0.5, birim: "kg" }]);
});

test("benzerlik: kısaltma ve eksik sözcük sorulur, başka marka ve başka boy sorulmaz", () => {
  const b = (x: string, y: string) => { const [p, q] = [urunAdi(x)!, urunAdi(y)!]; assert.equal(benzer(p, q), benzer(q, p)); return benzer(p, q); };
  for (const [x, y] of [["Süt 1 L", "Pınar Süt 1 L"], ["Pınar Y.Yağlı Süt 1L", "Pınar Yarım Yağlı Süt 1 L"], ["PINAR YRM YAG SUT", "Pınar Yarım Yağlı Süt 1L"], ["Domates", "Domats"], ["Pınar Süt", "Pınar Süt 1 L"]]) assert.ok(b(x, y), `${x} / ${y}`);
  for (const [x, y] of [["Pınar Süt 1 L", "Sek Süt 1 L"], ["Pınar Süt 1 L", "Pınar Süt 500 ml"], ["Su 1 L", "Süt 1 L"], ["Ekmek", "Tam Buğday Unlu Ekmek"], ["Çay", "Çayır Peyniri"], ["Süt %1", "Süt %3"]]) assert.ok(!b(x, y), `${x} / ${y}`);
});

const UC_SUT = [
  f("c", "Migros", "20.12.2026", u("Süt 1 L", 52.5), u("Ekmek", 15)),
  f("b", "Bim", "10.12.2026", u("SÜT 1LT", 91.8, { miktar: 2, birim: "adet", birimFiyat: 45.9 })),
  f("a", "Bim", "01.11.2026", u("Süt 1 l", 39.9), u("Ekmek", 15)),
];
test("aynı süt üç fişte: tek ürün, üç fiyat, doğru birim fiyat", () => {
  const urunler = urunleriTopla(UC_SUT, {});
  assert.equal(urunler.size, 2);
  const sut = urunler.get("sut|1000ml")!;
  assert.deepEqual(sut.alislar.map((a) => [a.magaza, a.birimFiyat, a.miktar]), [["Migros", 52.5, 1], ["Bim", 45.9, 2], ["Bim", 39.9, 1]]);
  const d = degisim(sut)!;
  assert.deepEqual([d.fark, yuzdeYaz(d.yuzde), d.onceki.fis], [6.6, "+%14", "b"]);
  assert.equal(degisim(sut, 2), null);
  assert.equal(enUcuz(sut).fis, "a");
  assert.equal(zamGelenler(urunler.values(), BUGUN).length, 0); // Migros'tan ilk alış; Bim'e göre fark zam değil
  assert.deepEqual(magazaFarklari(urunler.values(), BUGUN).map((z) => [z.urun.ad, z.onceki.magaza, z.fark]), [["Süt 1 L", "Bim", 6.6]]);
  const bim = [f("d", "BİM", "22.12.2026", u("Süt 1 L", 52.5), u("Ekmek", 15.5)), ...UC_SUT.slice(1).map((x) => ({ ...x, magaza_adi: "BİM" }))];
  const bimUrunleri = urunleriTopla(bim, {});
  assert.deepEqual(zamGelenler(bimUrunleri.values(), BUGUN).map((z) => [z.urun.ad, z.fark]), [["Süt 1 L", 6.6]]); // ekmekteki %3 sayılmaz
  assert.equal(zamGelenler(bimUrunleri.values(), new Date(2027, 5, 1)).length, 0); // çoktan alınmış
  assert.deepEqual([yuzdeYaz(0.97), yuzdeYaz(1.01), yuzdeYaz(0.4)], ["+%1", "+%1", "+%0,4"]);
});

test("birim fiyat: kilo ile adet karşılaştırılmaz, aynı fişteki satırlar birleşir, fatura sayılmaz", () => {
  const urunler = urunleriTopla([
    f("c", "Bim", "20.12.2026", u("Domates", 30, { miktar: 0.5, birim: "kg" }), u("Domates", 90, { miktar: 1.5, birim: "kg" }), u("Hediye", 0)),
    f("b", "Bim", "10.12.2026", u("Domates", 25)),
    f("a", "Bim", "", u("Domates", 40, { miktar: 1, birim: "kg" }), u("Elektrik", 500, { kategori: "Fatura" })),
  ], {});
  assert.deepEqual([...urunler.keys()], ["domates"]);
  const d = urunler.get("domates")!;
  assert.deepEqual([d.alislar.length, d.alislar[0].miktar, d.alislar[0].birimFiyat], [3, 2, 60]);
  assert.equal(degisim(d), null); // kiloyla alınan öteki fişin tarihi yok
  assert.equal(enUcuz(d).fis, "a");
  assert.deepEqual(olcuFiyati({ ...d.alislar[1], ad: "Pirinç 500 g", birimFiyat: 40 }), { fiyat: 80, birim: "kg" });
  assert.equal(olcuFiyati({ ...d.alislar[1], ad: "Süt 1 L" }), null);
});

test("emin olunamayan sorulur; cevap hatırlanır, birleşen ad ayrılabilir", () => {
  const fisler = [f("c", "Migros", "20.12.2026", u("Pınar Süt 1 L", 50)), f("b", "Bim", "10.12.2026", u("Süt 1 L", 45)), f("a", "Şok", "01.12.2026", u("Laktozsuz Süt 1 L", 48))];
  const sor = (k: Kararlar) => sorular(urunleriTopla(fisler, k), k).map(([a, b]) => `${a.ad}/${b.ad}`);
  assert.deepEqual(sor({}), ["Pınar Süt 1 L/Süt 1 L", "Süt 1 L/Laktozsuz Süt 1 L"]);

  let k: Kararlar = {};
  const urun = (id: string) => urunleriTopla(fisler, k).get(id)!;
  k = uygula(k, farkliDe(urun("sut|1000ml"), urun("laktozsuzsut|1000ml")));
  assert.deepEqual(sor(k), ["Pınar Süt 1 L/Süt 1 L"]);
  k = uygula(k, birlestir(k, urun("pinarsut|1000ml"), urun("sut|1000ml")));
  assert.deepEqual(sor(k), []); // "farklı" cevabı birleşen üründe de geçerli
  assert.deepEqual([urun("pinarsut|1000ml").alislar.length, urun("pinarsut|1000ml").adlar.length], [2, 2]);

  const ayri = uygula(k, ayir(k, "pinarsut|1000ml", "sut|1000ml"));
  assert.equal(urunleriTopla(fisler, ayri).size, 3);
  assert.deepEqual(sor(ayri), []);
  const kokAyri = uygula(k, ayir(k, "pinarsut|1000ml", "pinarsut|1000ml")); // ürüne adını veren ayrılırsa ötekiler birlikte kalır
  assert.equal(urunleriTopla(fisler, kokAyri).size, 3);
  assert.deepEqual(sor(kokAyri), []);
});

test("birleşen ürün başka ürünle birleşince hepsi tek ürün olur, karşılıklı bağ kilitlenmez", () => {
  const fisler = ["Aa Bir", "Bb Bir", "Cc Bir", "Dd Bir"].map((ad, i) => f(String(i), "Bim", "20.12.2026", u(ad, 10)));
  let k: Kararlar = {};
  const urun = (id: string) => urunleriTopla(fisler, k).get(id)!;
  k = uygula(k, birlestir(k, urun("aabir"), urun("bbbir")));
  k = uygula(k, birlestir(k, urun("ccbir"), urun("ddbir")));
  k = uygula(k, birlestir(k, urun("ccbir"), urun("aabir")));
  assert.deepEqual([...urunleriTopla(fisler, k).keys()], ["ccbir"]);
  k = uygula(k, ayir(k, "ccbir", "ccbir"));
  assert.deepEqual([...urunleriTopla(fisler, k).values()].map((x) => x.adlar.length).sort(), [1, 3]);
  assert.deepEqual([kok({ a: "b", b: "a" }, "a"), kok({ a: "b", b: "a" }, "b"), kok({ c: "a", a: "b", b: "a" }, "c")], ["a", "a", "a"]);
});

test("aynı fişte ayrı yazılan ve fiyatı çok farklı olan sorulmaz", () => {
  const sor = (...fisler: Fis[]) => sorular(urunleriTopla(fisler, {}), {}).length;
  assert.equal(sor(f("a", "Bim", "20.12.2026", u("Süt", 40), u("Kakaolu Süt", 45))), 0);
  assert.equal(sor(f("a", "Bim", "20.12.2026", u("Süt", 40)), f("b", "Bim", "19.12.2026", u("Kakaolu Süt", 15))), 0);
  assert.equal(sor(f("a", "Bim", "20.12.2026", u("Süt", 40)), f("b", "Bim", "19.12.2026", u("Kakaolu Süt", 45))), 1);
});

test("binlerce fişte hesap uzamaz, değişmeyen veride yenilenmez", () => {
  const ad = (n: number) => `${["Süt", "Peynir", "Zeytin", "Makarna", "Deterjan"][n % 5]} Marka${String.fromCharCode(97 + (n % 23))}${String.fromCharCode(97 + ((n >> 3) % 23))} ${n % 7}00 g`;
  const fisler = Array.from({ length: 2000 }, (_, i) => f(`f${i}`, "Bim", "20.12.2026", ...Array.from({ length: 20 }, (_, k) => u(ad(i * 31 + k * 7), 10 + k))));
  const k = {};
  const bas = performance.now();
  const defter = fiyatDefteri(fisler, k);
  assert.ok(performance.now() - bas < 3000, `${performance.now() - bas} ms`);
  assert.equal(fiyatDefteri(fisler, k), defter);
  assert.notEqual(fiyatDefteri([...fisler], k), defter);
});

test("mağazanın farklı yazılışı başka mağaza sayılmaz: zam görünür, kendisi kendinden ucuz çıkmaz", () => {
  for (const [eski, yeni] of [["Migros", "MIGROS"], ["Migros", "Mıgros"], ["Şok", "Sok"]]) {
    const urunler = urunleriTopla([f("b", yeni, "20.12.2026", u("Süt 1 L", 50)), f("a", eski, "10.12.2026", u("Süt 1 L", 40))], {}).values().toArray();
    assert.deepEqual([zamGelenler(urunler, BUGUN).length, magazaFarklari(urunler, BUGUN).length], [1, 0], `${eski} / ${yeni}`);
  }
});

test("soru sayısı 20'de durur, hep aynı sorular gelir", () => {
  const harf = (i: number) => String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26)).repeat(3);
  const fisler = Array.from({ length: 60 }, (_, i) => f(`f${i}`, "Bim", "20.12.2026", u(`${i % 2 ? "" : "Pınar "}${harf(i >> 1)} 1 kg`, 50)));
  const hepsi = sorular(urunleriTopla(fisler, {}), {});
  assert.equal(hepsi.length, 20);
  assert.deepEqual(sorular(urunleriTopla(fisler.slice(0, 20), {}), {}).map(([a, b]) => a.id + b.id), hepsi.slice(0, 10).map(([a, b]) => a.id + b.id));
});
