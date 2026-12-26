// Firestore emülatörü ister: npm run test:kurallar
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, setLogLevel, updateDoc, where, writeBatch } from "firebase/firestore";

let env;
const ben = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const fis = { kullanici_id: "ali", magaza_adi: "Bim", tarih: "01.12.2026", kategori: "Market", toplam_tutar: 45.9 };
const urun = { kullanici_id: "ali", fis_id: "f1", urun_adi: "Süt", fiyat: 45.9, kategori: "Temel Gıda" };
const GUN = 86400000;
const bugun = () => Math.floor(Date.now() / GUN) * GUN;

before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-akillifis", firestore: { rules: await readFile("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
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
  for (const kotu of [{ toplam_tutar: -5 }, { magaza_adi: "x".repeat(200) }, { baska: 1 }, { tarih: 5 }]) await assertFails(setDoc(doc(db, "Fisler/k"), { ...fis, ...kotu }));
  await assertFails(setDoc(doc(db, "Baska/k"), { kullanici_id: "ali" }));
});

test("geri bildirim yalnız gönderilir", async () => {
  const db = ben("ali");
  const g = { kullanici_id: "ali", kullanici_ismi: "Ali", baslik: "b", mesaj: "m", tarih: serverTimestamp(), durum: "Okunmadı" };
  await assertSucceeds(setDoc(doc(db, "GeriBildirimler/g"), g));
  await assertFails(getDoc(doc(db, "GeriBildirimler/g")));
  await assertFails(setDoc(doc(db, "GeriBildirimler/h"), { ...g, mesaj: "x".repeat(3000) }));
});

test("okuma sayacı yalnız birer artar, 40'ta durur, geriye alınamaz", async () => {
  const db = ben("ali");
  const ref = doc(db, "Kullanim/ali");
  await assertFails(setDoc(ref, { gun: bugun(), adet: 0 }));
  await assertFails(setDoc(ref, { gun: bugun() + GUN, adet: 1 }));
  await assertSucceeds(setDoc(ref, { gun: bugun(), adet: 1 }));
  await assertFails(setDoc(ref, { gun: bugun(), adet: 1 }));
  await assertFails(setDoc(ref, { gun: bugun() - GUN, adet: 1 }));
  await assertFails(deleteDoc(ref));
  await assertFails(setDoc(doc(ben("veli"), "Kullanim/ali"), { gun: bugun(), adet: 2 }));
  for (let i = 2; i <= 40; i++) await assertSucceeds(setDoc(ref, { gun: bugun(), adet: i }));
  await assertFails(setDoc(ref, { gun: bugun(), adet: 41 }));
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "Kullanim/ali"), { gun: bugun() - GUN, adet: 40 }));
  await assertSucceeds(setDoc(ref, { gun: bugun(), adet: 1 })); // yeni gün
});
