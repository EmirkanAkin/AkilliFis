// Firestore emülatörü ister: npm run test:kurallar
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, setLogLevel, updateDoc, where, writeBatch } from "firebase/firestore";

// Emülatörün adresini firebase-tools verir; 8080 doluysa başka kapıda da çalışır.
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080").split(":");
let env;
const ben = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const fis = { kullanici_id: "ali", magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: 45.9 };
const urun = { kullanici_id: "ali", fis_id: "f1", urun_adi: "Süt", fiyat: 45.9, kategori: "Temel Gıda" };
const GUN = 86400000;
const SAAT3 = 3 * 3600000;
const bugun = () => Math.floor((Date.now() + SAAT3) / GUN) * GUN - SAAT3;

before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-akillifis", firestore: { rules: await readFile("firebase/firestore.rules", "utf8"), host, port: Number(port) } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "Fisler/f1"), fis);
    await setDoc(doc(db, "Urunler/u1"), urun);
    await setDoc(doc(db, "Kullanicilar/ali"), { id: "ali", isim: "Ali", aylik_butce: "5.000" });
  });
});
after(() => env.cleanup());

test("başkasının verisi okunamaz, değiştirilemez, silinemez", async () => {
  for (const uid of ["veli", null]) {
    const db = ben(uid);
    for (const yol of ["Fisler/f1", "Urunler/u1", "Kullanicilar/ali"]) {
      await assertFails(getDoc(doc(db, yol)));
      await assertFails(deleteDoc(doc(db, yol)));
    }
    await assertFails(getDocs(collection(db, "Fisler")));
    await assertFails(getDocs(query(collection(db, "Urunler"), where("fis_id", "==", "f1"))));
    await assertFails(updateDoc(doc(db, "Fisler/f1"), { toplam_tutar: 1 }));
    await assertFails(setDoc(doc(db, "Fisler/yeni"), fis));
  }
  await assertFails(updateDoc(doc(ben("ali"), "Fisler/f1"), { kullanici_id: "veli" }));
});

test("sahibi listeler, fişle ürünleri tek pakette yazar ve siler", async () => {
  const db = ben("ali");
  await assertSucceeds(getDocs(query(collection(db, "Urunler"), where("kullanici_id", "==", "ali"), where("fis_id", "==", "f1"))));
  const yaz = writeBatch(db);
  yaz.set(doc(db, "Fisler/f2"), { ...fis, olusturulma_tarihi: serverTimestamp() });
  for (let i = 0; i < 60; i++) yaz.set(doc(db, `Urunler/x${i}`), { ...urun, fis_id: "f2" });
  await assertSucceeds(yaz.commit());
  const sil = writeBatch(db);
  sil.delete(doc(db, "Fisler/f1")).delete(doc(db, "Urunler/u1")).delete(doc(db, "Kullanicilar/ali"));
  await assertSucceeds(sil.commit());
});

test("bozuk veri reddedilir", async () => {
  const db = ben("ali");
  for (const kotu of [{ toplam_tutar: -5 }, { magaza_adi: "x".repeat(200) }, { baska: 1 }, { tarih: 5 }, { olusturulma_tarihi: "dün" }]) await assertFails(setDoc(doc(db, "Fisler/k"), { ...fis, ...kotu }));
  await assertFails(setDoc(doc(db, "Baska/k"), { kullanici_id: "ali" }));
});

test("profil: bütçe, düzenli ödeme ve cevaplar yazılır; tanınmayan alan ve çok büyük liste yazılmaz", async () => {
  const ref = doc(ben("ali"), "Kullanicilar/ali");
  const odeme = { ad: "Kira", tutar: 15000, kategori: "Kira/Ev", siklik: "ay", ilk: "01.01.2027" };
  await assertSucceeds(setDoc(ref, { id: "ali", kategori_butce: { Market: 4000 }, duzenli: { k1: odeme }, kararlar: { "sut|1000ml": "pinarsut|1000ml" } }, { merge: true }));
  await assertSucceeds(setDoc(ref, { id: "ali", isim: "Ali V", aylik_butce: "9.000" }, { merge: true })); // 2.5.0'ın yazdığı
  await assertFails(setDoc(ref, { kategori_butce: "x" }, { merge: true }));
  await assertFails(setDoc(ref, { baska: {} }, { merge: true }));
  await assertFails(setDoc(ref, { duzenli: Object.fromEntries(Array.from({ length: 250 }, (_, i) => [`o${i}`, odeme])) }, { merge: true }));
  await assertFails(setDoc(doc(ben("veli"), "Kullanicilar/ali"), { kararlar: { a: "b" } }, { merge: true }));
});

test("geri bildirimi yalnız sahibi görür ve siler", async () => {
  const db = ben("ali");
  const g = { kullanici_id: "ali", kullanici_ismi: "Ali", baslik: "b", mesaj: "m", tarih: serverTimestamp(), durum: "Okunmadı" };
  await assertSucceeds(setDoc(doc(db, "GeriBildirimler/g"), g));
  const benimkiler = (d, uid) => getDocs(query(collection(d, "GeriBildirimler"), where("kullanici_id", "==", uid)));
  await assertFails(updateDoc(doc(db, "GeriBildirimler/g"), { mesaj: "değişti" }));
  await assertFails(getDoc(doc(ben("veli"), "GeriBildirimler/g")));
  await assertFails(benimkiler(ben("veli"), "ali"));
  await assertFails(deleteDoc(doc(ben("veli"), "GeriBildirimler/g")));
  await assertSucceeds(benimkiler(db, "ali"));
  await assertSucceeds(deleteDoc(doc(db, "GeriBildirimler/g")));
  for (const kotu of [{ mesaj: "x".repeat(3000) }, { tarih: "bugün" }]) await assertFails(setDoc(doc(db, "GeriBildirimler/h"), { ...g, ...kotu }));
  const { tarih: _tarih, ...tarihsiz } = g;
  await assertFails(setDoc(doc(db, "GeriBildirimler/h"), tarihsiz));
});

test("okuma sayaçlarını hiçbir kullanıcı yazamaz, silemez; yalnız kendininkini okur", async () => {
  const sayaclar = { "Kullanim/ali": { gun: bugun(), adet: 5, iade: 0 }, "GunlukToplam/okuma": { gun: bugun(), adet: 5 }, [`HizSiniri/${"a".repeat(64)}`]: { pencere: Math.floor(Date.now() / 600000) * 600000, adet: 5 } };
  const db = ben("ali");
  // Sayaç daha yokken de yazılamaz: birkaç hesap açan biri ortak sayacı dolduramaz.
  for (const [yol, d] of Object.entries(sayaclar)) await assertFails(setDoc(doc(db, yol), { ...d, adet: 1 }));
  await assertFails(writeBatch(db).set(doc(db, "Kullanim/ali"), { gun: bugun(), adet: 1, iade: 0 }).set(doc(db, "GunlukToplam/okuma"), { gun: bugun(), adet: 1 }).commit());
  await env.withSecurityRulesDisabled((c) => Promise.all(Object.entries(sayaclar).map(([yol, d]) => setDoc(doc(c.firestore(), yol), d))));
  for (const [yol, d] of Object.entries(sayaclar)) {
    await assertFails(setDoc(doc(db, yol), { ...d, adet: 6 }));
    await assertFails(setDoc(doc(db, yol), { ...d, adet: 4, iade: 1 }));
    await assertFails(deleteDoc(doc(db, yol)));
    await assertFails(getDoc(doc(ben("veli"), yol)));
  }
  await assertSucceeds(getDoc(doc(db, "Kullanim/ali")));
});
