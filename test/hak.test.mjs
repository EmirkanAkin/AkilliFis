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
const { hakIade, hakKullan, IADE_SINIRI, KISI_SINIRI, TOPLAM_SINIRI } = await import("../sunucu/lib/hak.js");

let env;
before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: PROJE, firestore: { rules: await readFile("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

const kod = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const kisi = (uid) => ({ uid, jeton: `${kod({ alg: "none" })}.${kod({ sub: uid, user_id: uid, iat: 0, exp: 9e9, aud: PROJE, iss: `https://securetoken.google.com/${PROJE}` })}.` });
const kuralsiz = async (is) => { let s; await env.withSecurityRulesDisabled(async (c) => { s = await is(c.firestore()); }); return s; };
const sayac = async (yol) => { const { gun, ...d } = (await kuralsiz((db) => getDoc(doc(db, yol)))).data(); return d; };
const GUN = Math.floor(Date.now() / 86_400_000) * 86_400_000;

test("okuma iki sayacı artırır; okunamayan fişin hakkı kişiye döner, toplam durur", async () => {
  await hakKullan(kisi("ali"));
  await hakKullan(kisi("ali"));
  await hakKullan(kisi("veli"));
  assert.deepEqual([await sayac("Kullanim/ali"), await sayac("GunlukToplam/okuma")], [{ adet: 2, iade: 0 }, { adet: 3 }]);
  await hakIade(kisi("ali"));
  assert.deepEqual([await sayac("Kullanim/ali"), await sayac("GunlukToplam/okuma")], [{ adet: 1, iade: 1 }, { adet: 3 }]);
});

test("aynı anda gelen istekler sayılmadan geçmez", async () => {
  const sonuc = await Promise.allSettled(["a", "b", "c"].map((u) => hakKullan(kisi(u))));
  const gecen = sonuc.filter((s) => s.status === "fulfilled").length;
  assert.ok(gecen >= 2);
  assert.equal((await sayac("GunlukToplam/okuma")).adet, gecen);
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
