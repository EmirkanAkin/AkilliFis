// Firestore emülatörü ister: npm run test:kurallar. Sunucunun sayaç işlemlerini gerçek kurallarla dener.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, setLogLevel } from "firebase/firestore";

const PROJE = "demo-akillifis-hak";
process.env.FIREBASE_PROJECT_ID = PROJE;
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
const { gunBasi, hakIade, hakKullan, HIZ_SINIRI, IADE_SINIRI, KISI_SINIRI, TOPLAM_SINIRI } = await import("../sunucu/lib/hak.js");

let env;
before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: PROJE, firestore: { rules: await readFile("firebase/firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

const kod = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const kisi = (uid, adres = uid) => ({ uid, adres, jeton: `${kod({ alg: "none" })}.${kod({ sub: uid, user_id: uid, iat: 0, exp: 9e9, aud: PROJE, iss: `https://securetoken.google.com/${PROJE}` })}.` });
const kuralsiz = async (is) => { let s; await env.withSecurityRulesDisabled(async (c) => { s = await is(c.firestore()); }); return s; };
const sayac = async (yol) => { const { gun, pencere, ...d } = (await kuralsiz((db) => getDoc(doc(db, yol)))).data(); return d; };
const GUN = gunBasi();

test("okuma iki sayacı artırır; okunamayan fişin hakkı kişiye döner, toplam durur", async () => {
  await hakKullan(kisi("ali"));
  await hakKullan(kisi("ali"));
  await hakKullan(kisi("veli"));
  assert.deepEqual([await sayac("Kullanim/ali"), await sayac("GunlukToplam/okuma")], [{ adet: 2, iade: 0 }, { adet: 3 }]);
  await hakIade(kisi("ali"));
  assert.deepEqual([await sayac("Kullanim/ali"), await sayac("GunlukToplam/okuma")], [{ adet: 1, iade: 1 }, { adet: 3 }]);
});

test("aynı anda okutanların hepsi geçer ve sayılır", async () => {
  for (let tur = 1; tur <= 10; tur++) {
    await Promise.all(["a", "b", "c"].map((u) => hakKullan(kisi(u))));
    assert.equal((await sayac("GunlukToplam/okuma")).adet, tur * 3);
  }
});

test("kişi ve toplam sınırı 429 verir, iade sınırı aşılmaz", async () => {
  await kuralsiz(async (db) => {
    await setDoc(doc(db, "Kullanim/ali"), { gun: GUN, adet: KISI_SINIRI, iade: IADE_SINIRI });
    await setDoc(doc(db, "GunlukToplam/okuma"), { gun: GUN, adet: TOPLAM_SINIRI });
  });
  await assert.rejects(hakKullan(kisi("ali")), { kod: 429, message: /40 fiş/ });
  await assert.rejects(hakKullan(kisi("veli")), { kod: 429, message: /bugünlük doldu/ });
  await hakIade(kisi("ali"));
  assert.deepEqual(await sayac("Kullanim/ali"), { adet: KISI_SINIRI, iade: IADE_SINIRI });
});

test("2.2 sunucusunun iadesiz sayacı da sürer", async () => {
  await kuralsiz((db) => setDoc(doc(db, "Kullanim/ali"), { gun: GUN, adet: 7 }));
  await hakKullan(kisi("ali"));
  assert.deepEqual(await sayac("Kullanim/ali"), { adet: 8, iade: 0 });
});

test("hak Türkiye'de gece yarısı yenilenir", () => {
  const gun = (iso) => new Date(gunBasi(Date.parse(iso))).toISOString();
  assert.equal(gun("2026-12-27T20:59:59Z"), "2026-12-26T21:00:00.000Z"); // Türkiye'de 23.59
  assert.equal(gun("2026-12-27T21:00:00Z"), "2026-12-27T21:00:00.000Z"); // Türkiye'de 00.00
});

test("aynı adresten gelen farklı hesaplar tek sayaçta toplanır", async () => {
  for (let i = 0; i < HIZ_SINIRI; i++) await hakKullan(kisi(`h${i}`, "1.2.3.4"));
  await assert.rejects(hakKullan(kisi("yeni", "1.2.3.4")), { kod: 429, message: /Çok hızlı/ });
  await hakKullan(kisi("yeni", "5.6.7.8"));
});
