// Fiş ve ürün yazımları. Fiş ile ürünleri hep aynı pakette (batch) yazılır: ya hepsi olur ya hiçbiri.
import { collection, doc, getDocs, query, serverTimestamp, where, writeBatch, type DocumentReference, type WriteBatch } from "firebase/firestore";

import { auth, db } from "../firebaseConfig";
import { kurusla } from "./para";

export interface YeniFis { magaza: string; tarih: string; kategori: string; toplam: number }
export interface YeniUrun { id?: string; ad: string; fiyat: number; kategori: string }

const PAKET = 450; // Firestore sınırı 500
const BEKLEME = 12_000;

/** Bağlantı yokken Firestore yazımı sonsuza kadar bekler; ekran kilitlenmesin diye süre koyarız. */
export type YazimSonucu = "kaydedildi" | "sirada";
export async function bekle(yazim: Promise<unknown>): Promise<YazimSonucu> {
  let sayac: ReturnType<typeof setTimeout> | undefined;
  const sure = new Promise<YazimSonucu>((coz) => { sayac = setTimeout(() => coz("sirada"), BEKLEME); });
  try {
    return await Promise.race([yazim.then((): YazimSonucu => "kaydedildi"), sure]);
  } finally {
    clearTimeout(sayac);
  }
}

function kimlik(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("oturum-yok");
  return uid;
}

const urunVerisi = (uid: string, fisId: string, u: YeniUrun) => ({
  fis_id: fisId,
  urun_adi: u.ad.trim().slice(0, 120),
  fiyat: kurusla(u.fiyat),
  kategori: u.kategori,
  kullanici_id: uid,
});

async function fisinUrunleri(uid: string, fisId: string): Promise<DocumentReference[]> {
  const s = await getDocs(query(collection(db, "Urunler"), where("kullanici_id", "==", uid), where("fis_id", "==", fisId)));
  return s.docs.map((d) => d.ref);
}

export async function fisKaydet(fis: YeniFis, urunler: YeniUrun[]): Promise<YazimSonucu> {
  const uid = kimlik();
  const ref = doc(collection(db, "Fisler"));
  const paket = writeBatch(db);
  paket.set(ref, {
    kullanici_id: uid,
    magaza_adi: fis.magaza.trim().slice(0, 80),
    tarih: fis.tarih,
    kategori: fis.kategori,
    toplam_tutar: kurusla(fis.toplam),
    olusturulma_tarihi: serverTimestamp(),
  });
  const liste = urunler.length ? urunler : [{ ad: "Genel Harcama", fiyat: fis.toplam, kategori: fis.kategori }];
  for (const u of liste.slice(0, PAKET)) paket.set(doc(collection(db, "Urunler")), urunVerisi(uid, ref.id, u));
  return bekle(paket.commit());
}

/** Değişenleri günceller, çıkarılanları siler, yenileri ekler: hepsi tek pakette. */
export async function urunleriGuncelle(fisId: string, eski: { id: string }[], yeni: YeniUrun[], toplam: number) {
  const uid = kimlik();
  const paket = writeBatch(db);
  const eskiIdler = new Set(eski.map((u) => u.id));
  const kalan = new Set(yeni.map((u) => u.id));
  paket.update(doc(db, "Fisler", fisId), { toplam_tutar: kurusla(toplam) });
  for (const u of eski) if (!kalan.has(u.id)) paket.delete(doc(db, "Urunler", u.id));
  for (const u of yeni) {
    const ref = u.id && eskiIdler.has(u.id) ? doc(db, "Urunler", u.id) : doc(collection(db, "Urunler"));
    paket.set(ref, urunVerisi(uid, fisId, u));
  }
  return bekle(paket.commit());
}

export async function magazaAdiGuncelle(fisId: string, ad: string) {
  kimlik();
  const paket = writeBatch(db);
  paket.update(doc(db, "Fisler", fisId), { magaza_adi: ad.trim().slice(0, 80) });
  return bekle(paket.commit());
}

export async function fisSil(fisId: string) {
  const uid = kimlik();
  const urunler = await fisinUrunleri(uid, fisId);
  const paket = writeBatch(db);
  paket.delete(doc(db, "Fisler", fisId));
  urunler.slice(0, PAKET).forEach((r) => paket.delete(r));
  return bekle(paket.commit());
}

/** Kullanıcının bütün verisini siler. Profil en son gider ki yarıda kalırsa yeniden denenebilsin. */
export async function herSeyiSil() {
  const uid = kimlik();
  const hepsi: DocumentReference[] = [];
  for (const ad of ["Urunler", "Fisler"]) {
    const s = await getDocs(query(collection(db, ad), where("kullanici_id", "==", uid)));
    hepsi.push(...s.docs.map((d) => d.ref));
  }
  hepsi.push(doc(db, "Kullanicilar", uid));
  for (let i = 0; i < hepsi.length; i += PAKET) {
    const paket: WriteBatch = writeBatch(db);
    hepsi.slice(i, i + PAKET).forEach((r) => paket.delete(r));
    if ((await bekle(paket.commit())) === "sirada") throw new Error("baglanti-yok");
  }
}
