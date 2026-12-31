// Bir kullanıcının buluttaki bütün belgelerini siler. Hangi bağlantıyla çağrıldıysa onun yetkisiyle çalışır.
import { collection, doc, getDocsFromServer, query, where, writeBatch, type DocumentReference, type Firestore } from "firebase/firestore";

/** Bir pakette en çok yazma. Firestore sınırı 500. */
export const PAKET = 450;
const BEKLEME = 12_000;

/** Bağlantı yokken Firestore yazımı sonsuza kadar bekler; ekran kilitlenmesin diye süre koyarız. */
export async function bekle<T>(yazim: Promise<T>): Promise<T> {
  let sayac: ReturnType<typeof setTimeout> | undefined;
  const sure = new Promise<never>((_, birak) => { sayac = setTimeout(() => birak(new Error("baglanti-yok")), BEKLEME); });
  try {
    return await Promise.race([yazim, sure]);
  } finally {
    clearTimeout(sayac);
  }
}

/** Profil en son gider ki yarıda kalırsa yeniden denenebilsin. */
export async function bulutuSil(db: Firestore, uid: string) {
  const hepsi: DocumentReference[] = [];
  for (const ad of ["Urunler", "Fisler", "GeriBildirimler"]) {
    const s = await bekle(getDocsFromServer(query(collection(db, ad), where("kullanici_id", "==", uid))));
    hepsi.push(...s.docs.map((d) => d.ref));
  }
  hepsi.push(doc(db, "Kullanicilar", uid));
  for (let i = 0; i < hepsi.length; i += PAKET) {
    const paket = writeBatch(db);
    hepsi.slice(i, i + PAKET).forEach((r) => paket.delete(r));
    await bekle(paket.commit());
  }
}
