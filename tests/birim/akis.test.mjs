// Hesap ve fiş akışları: oturum kapanması, bütün verileri silme, bekleyen fotoğraflar, sunucuya yollama.
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";

import { kisi, oturum, t } from "../yardimci/taklit.mjs";

const { useStore } = await import("../../lib/veri/useStore.ts");
const { dinle, herSeyiSil } = await import("../../lib/veri/oturum.ts");
const { cekimEkle, cekimiKaydet, kuyruguGetir, taslagiYaz } = await import("../../lib/fis/cekimler.ts");
const { fisiOku } = await import("../../lib/fis/fisOku.ts");
const { odemeYaz, odendi } = await import("../../lib/veri/islemler.ts");

const s = useStore.getState;
const bekle = (ms = 5) => new Promise((c) => setTimeout(c, ms));
const fis = (id) => ({ id, magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: 10, eklenme: 1, urunler: [] });
let kapat = () => {};
const ac = (user, durum = {}) => {
  s().profilYaz({ uid: user.uid, isim: "Ali", butce: "5.000", googlesizBilgi: true, ...durum });
  s().defteriYaz((d) => ({ ...d, tumFisler: [fis("a"), fis("b")], imlec: 5 }));
  kapat = dinle();
  oturum(user);
};
after(() => kapat()); // bekleyen sayaç testi açık tutmasın
beforeEach(() => {
  kapat();
  s().sifirla();
  Object.assign(t, { depoBozuk: false, isimsizAcilan: 0, eslesen: [] });
  t.auth.currentUser = null;
  t.belgeler.clear();
  t.bekleyen.clear();
});

test("Google hesabı öbür telefonda silinince fişler yeni hesaba gitmez, kullanıcıya sorulur", async () => {
  ac(kisi("google", true));
  assert.deepEqual([s().googleBagli, t.eslesen], [true, ["google"]]);
  oturum(null);
  await bekle();
  assert.deepEqual([t.isimsizAcilan, t.eslesen, s().oturumDustu, s().tumFisler.length], [0, ["google"], true, 2]);
  // Uygulama yeniden açılsa da sormayı sürdürür.
  oturum(null);
  await bekle();
  assert.deepEqual([t.isimsizAcilan, s().oturumDustu], [0, true]);
  // "Bütün verilerimi sil" oturum yokken de telefondakini siler.
  assert.equal(await herSeyiSil(), true);
  assert.deepEqual([s().tumFisler, s().kuruldu, s().oturumDustu], [[], false, false]);
});

test("oturumu düşen kullanıcı yeniden girince fişleri kalır; hesap yeniyse adı ve bütçesi de yazılır", async () => {
  ac(kisi("google", true));
  oturum(null);
  oturum(kisi("google", true)); // aynı hesap
  await bekle();
  assert.deepEqual([s().oturumDustu, s().imlec, Object.keys(s().bekleyen)], [false, 5, []]);
  oturum(null);
  oturum(kisi("google2", true)); // silinmiş hesabın yerine yenisi
  await bekle();
  assert.deepEqual([s().uid, s().tumFisler.length, Object.keys(s().bekleyen).length, s().imlec], ["google2", 2, 2, null]);
  assert.deepEqual([t.belgeler.get("Kullanicilar/google2").isim, t.belgeler.get("Kullanicilar/google2").aylik_butce], ["Ali", "5.000"]);
});

test("isimsiz hesabın oturumu kaybolursa yenisi açılır, fişler taşınır", async () => {
  ac(kisi("eski"));
  oturum(null);
  await bekle();
  assert.deepEqual([t.isimsizAcilan, s().uid, s().oturumDustu, s().tumFisler.length, Object.keys(s().bekleyen).length], [1, "isimsiz1", false, 2, 2]);
});

test("bütün verileri silince telefon boşalır ve kendiliğinden hesap açılmaz", async () => {
  ac(kisi("google", true));
  t.bekleyen.set("1-a", ".jpg");
  assert.equal(await herSeyiSil(), true);
  await bekle();
  assert.deepEqual([s().tumFisler, s().kuruldu, s().oturumDustu, t.isimsizAcilan, t.bekleyen.size], [[], false, false, 0, 0]);
});

test("kuyruk okunamazsa fotoğraflar silinmez, geri gelir; okununca artıklar temizlenir", async () => {
  t.bekleyen.set("1700000000001-a", ".jpg").set("1700000000002-b", ".jpg");
  t.depoBozuk = true;
  await kuyruguGetir();
  assert.deepEqual([t.bekleyen.size, s().kuyruk.map((c) => c.id)], [2, ["1700000000001-a", "1700000000002-b"]]);
  await bekle();
  t.depoBozuk = false;
  t.bekleyen.set("artik", ".jpg");
  await kuyruguGetir();
  assert.deepEqual([...t.bekleyen.keys()], ["1700000000001-a", "1700000000002-b"]);
});

test("çekilen fiş okunur, kaydedilince deftere geçer ve fotoğrafı silinir", async (c) => {
  t.auth.currentUser = kisi("ali");
  s().profilYaz({ fotoBilgisi: true });
  c.mock.method(globalThis, "fetch", async () => Response.json({ magazaAdi: "BİM", tarih: "01.12.2026", toplamTutar: 45.9, kategori: "Market", urunler: [{ ad: "SÜT 1L", fiyat: 45.9, kategori: "Temel Gıda" }, { ad: "HATALI", fiyat: 9e9 }] }));
  const id = await cekimEkle({ uri: "x" });
  await bekle(20);
  const { fis: okunan } = s().kuyruk[0];
  assert.deepEqual([okunan.magazaAdi, okunan.toplamTutar, okunan.urunler.map((u) => u.fiyat)], ["Bim", 45.9, [45.9, 0]]); // sınırı aşan fiyat okunmamış sayılır
  cekimiKaydet(id, { magaza: "Bim", tarih: "01.12.2026", kategori: "Market", toplam: 45.9 }, okunan.urunler);
  assert.deepEqual([s().kuyruk.length, s().tumFisler.length, t.bekleyen.size], [0, 1, 0]);
  // Kategorisi düzeltilen ürün bir daha okununca düzeltilmiş hâliyle gelir.
  cekimiKaydet(undefined, { magaza: "Bim", tarih: "02.12.2026", kategori: "Market", toplam: 45.9 }, [{ ...okunan.urunler[0], kategori: "Atıştırmalık/İçecek" }]);
  await cekimEkle({ uri: "y" });
  await bekle(20);
  assert.equal(s().kuyruk[0].fis.urunler[0].kategori, "Atıştırmalık/İçecek");
});

test("sunucuya yollama: süre fotoğrafın boyuna göre uzar, silinen fiş yollanmaz, hata türü ayrılır", async (c) => {
  t.auth.currentUser = kisi("ali");
  const foto = { uri: "file:///a.jpg" };
  const sureler = [];
  const asil = globalThis.setTimeout;
  c.mock.method(globalThis, "setTimeout", (is, ms, ...k) => { sureler.push(ms); return asil(is, ms, ...k); });
  const istek = c.mock.method(globalThis, "fetch", async () => Response.json({ hata: "Doldu." }, { status: 429 }));
  await assert.rejects(fisiOku(foto, new AbortController().signal), { tur: "sinir", message: "Doldu." });
  assert.ok(sureler.some((ms) => ms > 45_000));
  assert.equal(istek.mock.calls[0].arguments[1].headers.Authorization, "Bearer jeton-ali");
  const iptal = new AbortController();
  const okuma = fisiOku(foto, iptal.signal);
  iptal.abort(); // fotoğraf hazırlanırken silindi
  await assert.rejects(okuma);
  assert.equal(istek.mock.callCount(), 1);
  for (const [kod, tur] of [[401, "sunucu"], [422, "fis"], [503, "sunucu"]]) {
    istek.mock.mockImplementation(async () => Response.json({ hata: "x" }, { status: kod }));
    await assert.rejects(fisiOku(foto, new AbortController().signal), { tur });
  }
  t.auth.currentUser = null;
  await assert.rejects(fisiOku(foto, new AbortController().signal), { tur: "baglanti", message: /İnternet yok/ });
  s().profilYaz({ oturumDustu: true });
  await assert.rejects(fisiOku(foto, new AbortController().signal), { tur: "baglanti", message: /oturumun kapalı/ });
});

test("art arda okunan fişlerde kategori düzeltmesi, düzeltilmemiş ötekilere de geçer", () => {
  const taslak = (kategori) => ({ magazaAdi: "Şok", tarih: "01.12.2026", toplamTutar: 10, kategori: "Market", urunler: [{ ad: "Islak Mendil", fiyat: 10, kategori }] });
  const cekim = (id) => ({ id, an: 1, foto: null, fis: taslak("Diğer") });
  s().kuyruguYaz(() => [cekim("1"), cekim("2"), cekim("3")]);
  taslagiYaz("3", { urunler: [{ ad: "Islak Mendil", fiyat: 10, kategori: "Sağlık" }] });
  cekimiKaydet("1", { magaza: "Şok", tarih: "01.12.2026", kategori: "Market", toplam: 10 }, taslak("Temizlik").urunler);
  assert.deepEqual(s().kuyruk.map((c) => [c.id, c.fis.urunler[0].kategori]), [["2", "Temizlik"], ["3", "Sağlık"]]);
  s().kuyruguYaz(() => []);
});

test("son taksit ödenince ödeme listeden kalkar, harcaması kalır", () => {
  odemeYaz("t", { ad: "Telefon", tutar: 2000, kategori: "Teknoloji", siklik: "ay", ilk: "05.11.2026", kez: 2 });
  odendi("t", new Date(2026, 10, 5), 2000, "05.11.2026");
  assert.equal(s().ayarlar.duzenli.t.son, "05.11.2026");
  odendi("t", new Date(2026, 11, 5), 2000, "05.12.2026");
  assert.deepEqual([s().ayarlar.duzenli.t, s().tumFisler.map((f) => [f.magaza_adi, f.urunler[0].ad])], [undefined, [["Telefon", "Genel Harcama"], ["Telefon", "Genel Harcama"]]]);
});
