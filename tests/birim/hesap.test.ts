import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { aramaMetni, ayOzeti, birikim, butceDurumu, butceNotu, butceToplami, donemFisleri, donemGunu, enCokGeri, fisSirala, fisteAra, fiyatOnerisi, duzenlenmisToplam, gruplaDagilim, butceAzaldi, kategoriDagilimi, mukerrerBul, urundeAra } from "../../lib/hesap/istatistik.ts";
import { miktarAl, miktarMetni, miktarOku, paraGirdi, paraOku, paraYaz, sigacakBoy, TUTAR_EN_COK, tutarOlur } from "../../lib/hesap/para.ts";
import { ayBasligi, fisTarihiOlur, gunAy, haftaBasi, tarihOku, tarihYaz } from "../../lib/hesap/tarih.ts";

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
  assert.equal(ayBasligi("01.04.2026"), "Nisan 2026");
  assert.equal(haftaBasi(new Date(2026, 11, 27)).getDate(), 21); // pazar → aynı haftanın pazartesisi
});

test("fişten okunan tarih: ileri ve çok eski tarih yazılmaz", () => {
  const bugun = new Date(2026, 11, 27, 15);
  for (const [t, olur] of [["27.12.2026", true], ["28.12.2026", false], ["27.12.2023", true], ["26.12.2023", false], ["14.11.2006", false]] as const) assert.equal(fisTarihiOlur(tarihOku(t)!, bugun), olur, t);
});

const f = (id: string, tarih: string, toplam_tutar: number | string, kategori = "Market") => ({ id, tarih, toplam_tutar, kategori, magaza_adi: "Bim" });

test("ay karşılaştırması aynı güne kadar yapılır, ocakta yıl döner", () => {
  const o = ayOzeti([f("a", "05.01.2027", 100), f("b", "03.12.2026", 200), f("c", "28.12.2026", 900), f("d", "", 50)], new Date(2027, 0, 10));
  assert.deepEqual([o.buAy, o.fark, o.durum, o.fisSayisi], [100, -100, "az", 1]);
  assert.equal(ayOzeti([], new Date()).durum, "yok");
});

test("dönemin fişleri", () => {
  const bugun = new Date(2026, 11, 26);
  const liste = [f("a", "21.12.2026", 10), f("b", "20.12.2026", 20), f("c", "01.12.2026", 5), f("d", "bozuk", 99), f("e", "28.12.2026", 7)];
  assert.deepEqual(donemFisleri(liste, "BU HAFTA", bugun).map((x) => x.id), ["a"]);
  assert.equal(donemFisleri(liste, "BU AY", bugun).length, 4);
});

test("kategori dağılımı fiş toplamına eşittir", () => {
  const d = kategoriDagilimi(
    [{ ...f("indirim", "", 90), urunler: [{ fiyat: 100, kategori: "Temizlik" }] }, { ...f("eksik", "", 100), urunler: [{ fiyat: 60, kategori: "Giyim" }] }, f("urunsuz", "", "30,50", "Kafe")],
  );
  assert.equal(d.reduce((t, k) => t + k.tutar, 0), 220.5);
  assert.deepEqual(Object.fromEntries(d.map((k) => [k.ad, k.tutar])), { Temizlik: 90, Giyim: 60, Market: 40, Kafe: 30.5 });
});

test("kategori bütçesi: ürünler kendi kategorisinde, Market'te fişin tamamı, yalnız bu ay", () => {
  const fisler = [
    { ...f("a", "05.12.2026", 100), urunler: [{ fiyat: 60, kategori: "Temel Gıda" }, { fiyat: 40, kategori: "Temizlik" }] },
    { ...f("b", "05.11.2026", 900), urunler: [{ fiyat: 900, kategori: "Temizlik" }] },
    f("c", "06.12.2026", 30, "Giyim"),
  ];
  const d = butceDurumu(fisler, { Market: 80, Temizlik: 40, Giyim: 300 }, undefined, new Date(2026, 11, 28));
  assert.deepEqual(d.map((b) => [b.ad, b.harcanan, butceNotu(b.kalan)]), [["Market", 100, "20,00 TL aştın"], ["Temizlik", 40, "Bütçesi doldu"], ["Giyim", 30, "270,00 TL kaldı"]]);
  assert.deepEqual(butceDurumu(fisler, { Giyim: 300 }, ["Eğitim", "Market", "Giyim"], new Date(2026, 11, 28)).map((b) => b.ad), ["Giyim", "Market", "Eğitim"]);
  assert.deepEqual([butceToplami({ Market: 5000, "Temel Gıda": 3000, Giyim: 1000 }), butceToplami({ "Temel Gıda": 3000, Giyim: 1000 })], [6000, 4000]);
});

test("mükerrer fiş ve sıralama", () => {
  const liste = [f("a", "01.01.2026", 45.9)];
  assert.equal(mukerrerBul(liste, { magaza: " BİM ", tarih: "01.01.2026", toplam: 45.9 })?.id, "a");
  assert.equal(mukerrerBul(liste, { magaza: "Bim", tarih: "02.01.2026", toplam: 45.9 }), undefined);
  // Fişte "MIGROS" yazınca okunan ad "Mıgros" olur.
  for (const [eski, yeni] of [["Migros", "MIGROS"], ["Migros", "Mıgros"], ["Şok", "SOK"]]) assert.ok(mukerrerBul([{ ...liste[0], magaza_adi: eski }], { magaza: yeni, tarih: "01.01.2026", toplam: 45.9 }), `${eski} / ${yeni}`);
  assert.deepEqual(fisSirala([f("tarihsiz", "", 1), f("eski", "01.01.2025", 1), f("yeni", "01.01.2026", 1)]).map((x) => x.id), ["yeni", "eski", "tarihsiz"]);
});

test("birikim: önceki dönem aynı güne kadar sayılır", () => {
  const liste = [f("a", "02.12.2026", 100), f("b", "26.12.2026", 50.5), f("c", "02.12.2026", 1), f("d", "10.11.2026", 200), f("e", "28.11.2026", 900), f("g", "15.06.2025", 40)];
  const ay = birikim(liste, "BU AY", new Date(2026, 11, 26));
  assert.deepEqual(ay.buDonem, [{ gun: 1, toplam: 101 }, { gun: 25, toplam: 151.5 }]);
  assert.deepEqual([ay.oncekiDonem.at(-1), ay.oncekiToplam, ay.yuzde, ay.uzunluk, ay.simdi], [{ gun: 27, toplam: 1100 }, 200, -24, 31, 25]);
  const yil = birikim(liste, "BU YIL", new Date(2026, 11, 26));
  assert.deepEqual([yil.toplam, yil.oncekiToplam], [1251.5, 40]);
  const hafta = birikim(liste, "BU HAFTA", new Date(2026, 11, 26));
  assert.deepEqual([hafta.toplam, hafta.yuzde, hafta.simdi, hafta.uzunluk], [50.5, null, 5, 7]);
});

test("yanlış okunan fiyat bulunur", () => {
  const u = (...fiyatlar: number[]) => fiyatlar.map((fiyat) => ({ fiyat }));
  assert.deepEqual(fiyatOnerisi(u(42.5, 218, 64.9, 109, 175.75), 550.15), { sira: 4, fiyat: 115.75 });
  assert.equal(fiyatOnerisi(u(42.5, 218), 260.5), null); // toplam tutuyor
  assert.equal(fiyatOnerisi(u(100, 50), 137.45), null); // indirim: tek rakamla açıklanamaz
  assert.equal(fiyatOnerisi(u(20, 30), 40), null); // iki ürün de olabilir
  assert.deepEqual(fiyatOnerisi([{ fiyat: 0, okunamadi: true }, { fiyat: 30 }], 45.9), { sira: 0, fiyat: 15.9 });
  assert.equal(fiyatOnerisi([{ fiyat: 0, okunamadi: true }, { fiyat: 0, okunamadi: true }], 45.9), null);
  assert.equal(fiyatOnerisi(u(20), 0), null);
});

test("ürün değişince fişin toplamı", () => {
  assert.equal(duzenlenmisToplam(100, 100, 120), 120);
  assert.equal(duzenlenmisToplam(90, 100, 120), 110); // 10 TL indirim korunur
  assert.equal(duzenlenmisToplam(100, 90, 100), 100); // yanlış okunan fiyat düzeldi
  assert.equal(duzenlenmisToplam(10, 100, 50), 0);
});

test("miktar: tek adet yazılmaz, birim fiyat yoksa hesaplanır", () => {
  assert.deepEqual(["2", "0,755", "1.5", "", "0", "x", "-2", 1e6].map(miktarOku), [2, 0.755, 1.5, null, null, null, null, null]);
  assert.deepEqual(miktarAl({ fiyat: 10 }), {});
  assert.deepEqual(miktarAl({ miktar: 1, birim: "adet", fiyat: 10 }), {});
  assert.deepEqual(miktarAl({ miktar: "0,755", birim: "kg", fiyat: 30.2 }), { miktar: 0.755, birim: "kg", birimFiyat: 40 });
  assert.deepEqual(miktarAl({ miktar: 2, birim: "uydurma", birimFiyat: 50, fiyat: 80 }), { miktar: 2, birim: "adet", birimFiyat: 50 });
  assert.deepEqual(miktarAl({ miktar: 2, fiyat: 0 }), { miktar: 2, birim: "adet" });
  assert.deepEqual([miktarMetni({ miktar: 2, birim: "adet", birimFiyat: 109 }), miktarMetni({ miktar: 0.755, birim: "kg", birimFiyat: 40 }), miktarMetni({ miktar: 2 }), miktarMetni({})], ["2 x 109,00", "0,755 kg x 40,00", "2 adet", ""]);
});

test("arama ürün adına da bakar, Türkçe harf aranmaz", () => {
  const fis = { magaza_adi: "ŞOK", urunler: [{ ad: "Süt 1 L" }, { ad: "Çay" }] };
  const ara = (m: string) => fisteAra(fis, "Market", aramaMetni(m));
  assert.deepEqual([ara(""), ara("sok"), ara("MARKET"), ara("sut"), ara("ÇAY"), ara("ekmek")], [{}, {}, {}, { urun: "Süt 1 L" }, { urun: "Çay" }, null]);
  const urun = { adlar: [{ ad: "Süt 1 L" }, { ad: "SÜT 1LT" }] };
  assert.deepEqual(["", "1lt", "cay"].map((m) => urundeAra(urun, m)), [true, true, false]);
});

test("geçmiş dönem: biten ay, öncekinin tamamıyla karşılaştırılır", () => {
  const bugun = new Date(2026, 11, 27, 15);
  const gun = (d: "BU HAFTA" | "BU AY" | "BU YIL", geri: number) => tarihYaz(donemGunu(d, geri, bugun));
  assert.deepEqual([gun("BU AY", 0), gun("BU AY", 1), gun("BU AY", 10), gun("BU AY", 12)], ["27.12.2026", "30.11.2026", "28.02.2026", "31.12.2025"]);
  assert.deepEqual([gun("BU HAFTA", 1), gun("BU HAFTA", 52), gun("BU YIL", 2)], ["20.12.2026", "28.12.2025", "31.12.2024"]);

  const liste = [f("a", "10.02.2026", 50), f("b", "31.01.2026", 100), f("c", "05.01.2026", 100)];
  const subat = birikim(liste, "BU AY", donemGunu("BU AY", 10, bugun), true);
  assert.deepEqual([subat.toplam, subat.oncekiToplam, subat.yuzde], [50, 200, -75]); // 31 Ocak da sayılır
  assert.equal(donemFisleri(liste, "BU AY", donemGunu("BU AY", 11, bugun)).length, 2);
  assert.deepEqual([enCokGeri(liste, "BU AY", bugun), enCokGeri(liste, "BU YIL", bugun), enCokGeri(liste, "BU HAFTA", bugun), enCokGeri([], "BU AY", bugun)], [11, 0, 50, 0]);
  assert.equal(enCokGeri([f("ileri", "05.01.2027", 1)], "BU AY", bugun), 0);
});

test("büyük tutar kâğıda sığana kadar küçülür", () => {
  const yer = 280; // 360 genişlikte ekran
  assert.equal(sigacakBoy("4.850,25", 46, yer), 46);
  assert.equal(sigacakBoy("0,00", 46, yer / 1.3), 46);
  for (const tutar of ["45.678,90", "123.456,78", "1.234.567,89", "-12.345.678,90"]) {
    const boy = sigacakBoy(tutar, 46, yer / 1.3);
    const rakam = tutar.replace(/\D/g, "").length;
    assert.ok(boy < 46 && boy * (rakam * 0.632 + (tutar.length - rakam) * 0.25 + 0.61) <= yer / 1.3, tutar);
  }
});

test("tutar kutusuna Firestore'un almayacağı sayı yazılamaz", () => {
  let kutu = "";
  for (const h of "9999999999,99") kutu = paraGirdi(kutu + h, kutu);
  assert.equal(kutu, "99.999.999,99");
  assert.ok(tutarOlur(paraOku(kutu)!) && !tutarOlur(0) && !tutarOlur(TUTAR_EN_COK + 1));
  assert.equal(paraGirdi("250000000", "12"), "12"); // yapıştırma
  const kural = readFileSync("firebase/firestore.rules", "utf8");
  assert.match(kural, new RegExp(`v <= ${TUTAR_EN_COK}\\)`));
});

test("iki katlı dağılım: üst satırlar fişlerin toplamını tutar, Market'in içi altında durur", () => {
  const d = gruplaDagilim([
    { id: "a", tarih: "01.12.2026", kategori: "Market", toplam_tutar: 100, urunler: [{ fiyat: 70, kategori: "Temel Gıda" }, { fiyat: 30, kategori: "Temizlik" }] },
    { id: "b", tarih: "02.12.2026", kategori: "Temizlik", toplam_tutar: 40, urunler: [{ fiyat: 40, kategori: "Temizlik" }] },
  ]);
  assert.deepEqual(d, [
    { ad: "Market", tutar: 100, alt: [{ ad: "Temel Gıda", tutar: 70 }, { ad: "Temizlik", tutar: 30 }] },
    { ad: "Temizlik", tutar: 40, alt: [] },
  ]);
  assert.deepEqual([butceAzaldi(89, 100), butceAzaldi(90, 100), butceAzaldi(100, 100), butceAzaldi(101, 100), butceAzaldi(5, 0)], [false, true, true, false, false]);
});
