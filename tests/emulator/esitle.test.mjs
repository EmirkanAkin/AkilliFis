// Firestore emülatörü ister: npm run test:kurallar
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, disableNetwork, doc, enableNetwork, getDoc, getDocs, setDoc, setLogLevel, Timestamp } from "firebase/firestore";

import { ayarGonder, ayarGonderildi, ayarYaz, BOS_AYARLAR, uzaktanAyar } from "../../lib/veri/ayarlar.ts";
import { esitle } from "../../lib/veri/esitle.ts";
import { BOS_DEFTER, fisKaldir, fisYaz, hesabaTasi } from "../../lib/veri/kayit.ts";
import { bulutuSil } from "../../lib/veri/silme.ts";

// Emülatörün adresini firebase-tools verir; 8080 doluysa başka kapıda da çalışır.
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080").split(":");
let env;
before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-akillifis-esitle", firestore: { rules: await readFile("firebase/firestore.rules", "utf8"), host, port: Number(port) } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

const f = (id, tutar = 10, eklenme = 1000) => ({ id, magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: tutar, eklenme, urunler: [{ ad: "Süt", fiyat: tutar, kategori: "Temel Gıda" }] });
/** Uygulamanın telefondaki hâli. `kapat` uygulamayı öldürür; `defter` diskte kalandır. */
function telefon(uid, defter = BOS_DEFTER, { internet = true } = {}) {
  const db = env.authenticatedContext(uid).firestore();
  const t = { db, defter, hatalar: [], hazir: false };
  t.acildi = (internet ? Promise.resolve() : disableNetwork(db)).then(() => {
    t.e = esitle({ db, uid, oku: () => t.defter, yaz: (d) => { t.defter = d; }, hazir: () => { t.hazir = true; }, hata: (e) => t.hatalar.push(e.code), tamam: () => {}, ara: 100 });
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

test("çok fişli hesabın hepsi gider; sunucunun almadığı fiş ötekileri bekletmez", async () => {
  const fisler = Array.from({ length: 130 }, (_, i) => f(`f${i}`, i + 1, 1000 + i));
  fisler[60].magaza_adi = "x".repeat(200); // kurallar bunu almaz
  let n = 0;
  const t = telefon("ali", hesabaTasi({ ...BOS_DEFTER, tumFisler: fisler }, () => `t${n++}`));
  await olana(() => t.hatalar.length > 0 && Object.keys(t.defter.bekleyen).length === 1, "gönderim");
  assert.deepEqual(Object.keys(t.defter.bekleyen), ["t60"]);
  assert.equal((await bulut()).length, 129);
  t.degistir((d) => fisYaz(d, { ...d.tumFisler.find((x) => x.id === "t60"), magaza_adi: "Bim" }));
  await bosta(t);
  assert.equal((await bulut()).length, 130);
  t.kapat();
});

test("kaydedilen fiş buluttan geri gelince liste ikinci kez kurulmaz", async () => {
  const t = telefon("ali");
  await bosta(t);
  t.degistir((d) => fisYaz(d, f("a")));
  const { tumFisler, imlec } = t.defter;
  await olana(() => t.defter.imlec > imlec, "geri gelme");
  assert.ok(t.defter.tumFisler === tumFisler);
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

test("sunucunun almadığı kayıt, yeni değişiklik olmadan yeniden denenir", async () => {
  const t = telefon("ali");
  await bosta(t);
  // Kural önce reddeder, sonra düzelir: geçici sunucu hatasının yerine geçer.
  const kural = await readFile("firebase/firestore.rules", "utf8");
  const yukle = (rules) => fetch(`http://${host}:${port}/emulator/v1/projects/demo-akillifis-esitle:securityRules`, { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "r", content: rules }] } }) });
  await yukle(kural.replace("allow create: if benim(request.resource.data) && gecerliFis", "allow create: if false && gecerliFis"));
  t.degistir((d) => fisYaz(d, f("a")));
  await olana(() => t.hatalar.length > 0, "ret");
  assert.deepEqual(await bulut(), []);
  await yukle(kural);
  await bosta(t);
  assert.deepEqual((await bulut()).map((x) => x.id), ["a"]);
  t.kapat();
});

test("iki telefonda değişen ayrı satırlar birbirini ezmez, silinen satır bulutta da silinir", async () => {
  const belge = () => doc(env.authenticatedContext("ali").firestore(), "Kullanicilar/ali");
  await setDoc(belge(), { id: "ali", isim: "Ali", aylik_butce: "5.000" });
  const yolla = async (d) => { await ayarGonder(belge(), d); return ayarGonderildi(d, d); };
  const al = async (d) => uzaktanAyar(d, (await getDoc(belge())).data());
  const kira = { ad: "Kira", tutar: 100, kategori: "Kira/Ev", siklik: "ay", ilk: "31.12.2026", son: "31.12.2026" };

  let bir = ayarYaz(ayarYaz(BOS_AYARLAR, "duzenli", { k: kira }), "kategori_butce", { "Kafe/Restoran": 500 });
  let iki = ayarYaz(BOS_AYARLAR, "kararlar", { "sut|1000ml": "pinarsut|1000ml", "a~b": "farkli" });
  [bir, iki] = [await yolla(bir), await yolla(iki)];
  [bir, iki] = [await al(bir), await al(iki)];
  assert.deepEqual(bir.ayarlar, iki.ayarlar);
  assert.deepEqual([bir.ayarBekleyen, bir.ayarlar.duzenli.k.tutar, bir.ayarlar.kararlar["a~b"]], [[], 100, "farkli"]);

  const { son: _son, ...yeniKira } = { ...kira, ilk: "05.01.2027" }; // günü değişen ödemenin eski sayımı bulutta kalmaz
  iki = await yolla(ayarYaz(ayarYaz(iki, "duzenli", { k: yeniKira }), "kararlar", { "sut|1000ml": null }));
  bir = await al(await yolla(ayarYaz(bir, "kategori_butce", { "Kafe/Restoran": null, Market: 4000 })));
  assert.deepEqual(bir.ayarlar, { kategori_butce: { Market: 4000 }, duzenli: { k: yeniKira }, kararlar: { "a~b": "farkli" } });
  assert.equal((await getDoc(belge())).data().isim, "Ali");
});

test("bütün veriler silinir: fiş, eski ürün, geri bildirim ve profil; başkasınınkine dokunulmaz", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const uid of ["ali", "veli"]) {
      await setDoc(doc(db, `Kullanicilar/${uid}`), { id: uid, isim: uid });
      await setDoc(doc(db, `GeriBildirimler/${uid}`), { kullanici_id: uid, kullanici_ismi: uid, mesaj: "m" });
      await setDoc(doc(db, `Urunler/${uid}`), { kullanici_id: uid, fis_id: "x" });
      await Promise.all(Array.from({ length: uid === "ali" ? 460 : 1 }, (_, i) => setDoc(doc(db, `Fisler/${uid}${i}`), { kullanici_id: uid })));
    }
  });
  await bulutuSil(env.authenticatedContext("ali").firestore(), "ali");
  for (const ad of ["Fisler", "Urunler", "GeriBildirimler", "Kullanicilar"]) assert.deepEqual((await bulut(ad)).map((x) => x.id), [ad === "Fisler" ? "veli0" : "veli"], ad);
});
