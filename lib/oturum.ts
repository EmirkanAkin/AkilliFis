import { deleteUser, onAuthStateChanged, signInAnonymously, signOut } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where, type FirestoreError } from "firebase/firestore";

import { auth, db } from "../firebaseConfig";
import { useStore, type Fis, type Urun } from "../store/useStore";
import { bekle } from "./fisler";
import { fisSirala } from "./istatistik";

/** Oturumu açar (gerekirse anonim hesap kurar) ve profil belgesinin var olduğundan emin olur. */
export async function hesapKur(isim: string, butce: string) {
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  const ref = doc(db, "Kullanicilar", user.uid);
  const varMi = (await getDoc(ref)).exists();
  await setDoc(ref, { id: user.uid, isim, aylik_butce: butce, ...(varMi ? {} : { kayit_tarihi: new Date().toISOString() }) }, { merge: true });
  useStore.getState().profilYaz({ uid: user.uid, isim, butce });
}

export async function profilGuncelle(alanlar: { isim?: string; aylik_butce?: string }) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("oturum-yok");
  await bekle(setDoc(doc(db, "Kullanicilar", uid), alanlar, { merge: true }));
  useStore.getState().profilYaz({ ...(alanlar.isim ? { isim: alanlar.isim } : {}), ...(alanlar.aylik_butce ? { butce: alanlar.aylik_butce } : {}) });
}

export async function geriBildirimGonder(baslik: string, mesaj: string) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("oturum-yok");
  const sonuc = await bekle(setDoc(doc(collection(db, "GeriBildirimler")), {
    kullanici_id: uid,
    kullanici_ismi: useStore.getState().isim.slice(0, 60),
    baslik: baslik.trim(),
    mesaj: mesaj.trim(),
    tarih: serverTimestamp(),
    durum: "Okunmadı",
  }));
  if (sonuc === "sirada") throw new Error("baglanti-yok");
}

/** Hesabı kapatır; sıradaki açılış yepyeni bir anonim hesapla başlar. */
export async function hesabiKapat() {
  const user = auth.currentUser;
  // Önce yerel profil: oturum kapanınca dinleyici "kurulmuş ama oturumsuz" sanıp yeni hesap açmasın.
  useStore.getState().sifirla();
  if (user) await deleteUser(user).catch(() => signOut(auth));
}

/** Oturuma bağlı canlı dinleyiciler. Kök düzende bir kez başlatılır. */
export function dinle() {
  let birak: (() => void)[] = [];
  const s = useStore.getState;
  const hata = (e: FirestoreError) => s().baglantiYaz(e.code === "permission-denied" ? "Verilere erişilemiyor. Uygulamayı yeniden aç." : "Bağlantı sorunu var, son kayıtlı veriler gösteriliyor.");

  const kapat = onAuthStateChanged(auth, (user) => {
    birak.forEach((b) => b());
    birak = [];
    if (!user) {
      // Daha önce kurulum yapılmış ama oturum kaybolmuşsa yeniden aç.
      const { isim, butce, kuruldu } = s();
      if (kuruldu) hesapKur(isim, butce).catch(() => s().baglantiYaz("Oturum açılamadı. İnternet bağlantını kontrol et."));
      s().yuklendi();
      return;
    }
    if (s().uid && s().uid !== user.uid) s().listeleriYaz({ tumFisler: [], tumUrunler: [] });
    s().profilYaz({ uid: user.uid });
    birak.push(
      onSnapshot(doc(db, "Kullanicilar", user.uid), (d) => {
        const v = d.data();
        if (v) s().profilYaz({ ...(v.isim ? { isim: String(v.isim) } : {}), ...(v.aylik_butce ? { butce: String(v.aylik_butce) } : {}) });
      }, hata),
      onSnapshot(query(collection(db, "Fisler"), where("kullanici_id", "==", user.uid)), (snap) => {
        // Bağlantı yokken gelen boş ön bellek, kayıtlı listeyi silmesin.
        if (snap.metadata.fromCache && snap.empty) return s().yuklendi();
        const fisler = snap.docs.map((d) => {
          const { olusturulma_tarihi: an, ...v } = d.data({ serverTimestamps: "estimate" });
          return { ...v, id: d.id, eklenme: an?.toMillis?.() ?? 0 } as Fis;
        });
        s().listeleriYaz({ tumFisler: fisSirala(fisler) });
        s().yuklendi();
        if (!snap.metadata.fromCache) s().baglantiYaz(null);
      }, (e) => { hata(e); s().yuklendi(); }),
      onSnapshot(query(collection(db, "Urunler"), where("kullanici_id", "==", user.uid)), (snap) => {
        if (snap.metadata.fromCache && snap.empty) return;
        s().listeleriYaz({ tumUrunler: snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Urun) });
      }, hata),
    );
  });
  return () => { kapat(); birak.forEach((b) => b()); };
}
