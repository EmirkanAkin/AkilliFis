// Firestore emülatörü ister: npm run test:kurallar
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, disableNetwork, doc, enableNetwork, getDocs, setDoc, setLogLevel, Timestamp } from "firebase/firestore";

import { esitle } from "../lib/esitle.ts";
import { BOS_DEFTER, fisKaldir, fisYaz, hesabaTasi } from "../lib/kayit.ts";

let env;
before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-akillifis-esitle", firestore: { rules: await readFile("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

const f = (id, tutar = 10, eklenme = 1000) => ({ id, magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: tutar, eklenme, urunler: [{ ad: "Süt", fiyat: tutar, kategori: "Temel Gıda" }] });
/** Uygulamanın telefondaki hâli. `kapat` uygulamayı öldürür; `defter` diskte kalandır. */
function telefon(uid, defter = BOS_DEFTER, { internet = true } = {}) {
  const db = env.authenticatedContext(uid).firestore();
  const t = { db, defter, hatalar: [], hazir: false };
  t.acildi = (internet ? Promise.resolve() : disableNetwork(db)).then(() => {
    t.e = esitle({ db, uid, oku: () => t.defter, yaz: (d) => { t.defter = d; }, hazir: () => { t.hazir = true; }, hata: (e) => t.hatalar.push(e.code), tamam: () => {} });
  });
  t.degistir = (islem) => { t.defter = islem(t.defter); t.e.gonder(); };
  t.kapat = () => { t.e.durdur(); return t.defter; };
  return t;
}
const olana = async (kosul, ne) => {
  for (let i = 0; i < 100; i++) {
    if (await kosul()) return;
    await new Promise((c) => setTimeout(c, 50));
  }
  assert.fail(`olmadı: ${ne}`);
};
const bosta = (t) => olana(() => t.hazir && t.defter.imlec !== null && !Object.keys(t.defter.bekleyen).length, "gönderim");
const bulut = async (ad = "Fisler") => {
  let liste;
  await env.withSecurityRulesDisabled(async (c) => { liste = (await getDocs(collection(c.firestore(), ad))).docs.map((d) => ({ id: d.id, ...d.data() })); });
  return liste;
};

test("internetsiz eklenen fiş, uygulama kapansa da sonraki açılışta gider", async () => {
  let t = telefon("ali", { ...BOS_DEFTER, imlec: 0 }, { internet: false });
  await t.acildi;
  t.degistir((d) => fisYaz(d, f("a")));
  await new Promise((c) => setTimeout(c, 200));
  assert.equal((await bulut()).length, 0);
  t = telefon("ali", JSON.parse(JSON.stringify(t.kapat())));
  await bosta(t);
  const [a] = await bulut();
  assert.deepEqual([a.id, a.urunler[0].ad, a.olusturulma_tarihi.toMillis()], ["a", "Süt", 1000]);
  t.kapat();
});

test("eski fişler ürünleriyle taşınır, tutarı ve ürünü değişmez", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (let i = 0; i < 30; i++) {
      await setDoc(doc(db, `Fisler/e${i}`), { kullanici_id: "ali", magaza_adi: "Migros", tarih: "02.11.2026", kategori: "Market", toplam_tutar: "1.250,50", olusturulma_tarihi: Timestamp.fromMillis(5000 + i) });
      await Promise.all(Array.from({ length: 20 }, (_, k) => setDoc(doc(db, `Urunler/e${i}-${k}`), { kullanici_id: "ali", fis_id: `e${i}`, urun_adi: `Ürün ${k}`, fiyat: k, kategori: "Diğer" })));
    }
    await setDoc(doc(db, "Urunler/baskasinin"), { kullanici_id: "veli", fis_id: "v", urun_adi: "X", fiyat: 1, kategori: "Diğer" });
  });
  const t = telefon("ali");
  await bosta(t);
  assert.deepEqual(t.hatalar, []);
  assert.equal(t.defter.tumFisler.length, 30);
  assert.ok(t.defter.tumFisler.every((x) => x.urunler.length === 20 && x.toplam_tutar === "1.250,50"));
  const fisler = await bulut();
  assert.ok(fisler.every((x) => x.urunler.length === 20 && x.degisim && x.olusturulma_tarihi));
  assert.deepEqual((await bulut("Urunler")).map((u) => u.id), ["baskasinin"]);
  t.kapat();
});

test("iki telefon: ekleme, düzeltme ve silme öbürüne geçer; açılışta yalnız değişen okunur", async () => {
  const bir = telefon("ali"), iki = telefon("ali");
  await Promise.all([bosta(bir), bosta(iki)]);
  bir.degistir((d) => fisYaz(d, f("a")));
  await olana(() => iki.defter.tumFisler.length === 1, "ekleme");
  iki.degistir((d) => fisYaz(d, f("a", 25)));
  await olana(() => bir.defter.tumFisler[0].toplam_tutar === 25, "düzeltme");
  const kapali = JSON.parse(JSON.stringify(iki.kapat()));
  bir.degistir((d) => fisYaz(d, f("b")));
  bir.degistir((d) => fisKaldir(d, "a"));
  await bosta(bir);
  const uc = telefon("ali", kapali);
  await olana(() => uc.defter.tumFisler.map((x) => x.id).join() === "b", "kapalıyken silinen");
  assert.ok(uc.defter.imlec > kapali.imlec);
  bir.kapat(); uc.kapat();
});

test("Google hesabına geçince telefondaki fişler o hesaba taşınır, tekrar etmez", async () => {
  const eski = telefon("google");
  await bosta(eski);
  eski.degistir((d) => fisYaz(d, f("a", 10, 1000)));
  await bosta(eski);
  eski.kapat();
  const anonim = telefon("anonim");
  await bosta(anonim);
  anonim.degistir((d) => fisYaz(d, f("ayni", 10, 1000)));
  anonim.degistir((d) => fisYaz(d, f("yeni", 30, 2000)));
  await bosta(anonim);
  let n = 0;
  const t = telefon("google", hesabaTasi(anonim.kapat(), () => `t${n++}`));
  await bosta(t);
  assert.deepEqual(t.defter.tumFisler.map((x) => x.toplam_tutar).sort(), [10, 30]);
  assert.equal((await bulut()).filter((x) => x.kullanici_id === "google").length, 2);
  t.kapat();
});

test("bağlantı uygulama açıkken gelirse kendiliğinden gönderilir", async () => {
  const t = telefon("ali", { ...BOS_DEFTER, imlec: 0 }, { internet: false });
  await t.acildi;
  t.degistir((d) => fisYaz(d, f("a")));
  t.degistir((d) => fisYaz(d, f("a", 77)));
  await enableNetwork(t.db);
  await bosta(t);
  assert.equal((await bulut())[0].toplam_tutar, 77);
  t.kapat();
});
