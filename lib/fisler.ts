// Fişleri telefondaki deftere yazar; buluta gönderme işi esitle.ts'tedir. Bu yüzden internet yokken de anında biter.
import { collection, doc, getDocsFromServer, query, waitForPendingWrites, where, writeBatch, type DocumentReference } from "firebase/firestore";

import { auth, db } from "../firebaseConfig";
import { useStore } from "../store/useStore";
import { fisKaldir, fisYaz, type Fis, type FisUrunu } from "./kayit";
import { simdiGonder } from "./oturum";
import { kurusla } from "./para";

export interface YeniFis { magaza: string; tarih: string; kategori: string; toplam: number }

const PAKET = 450; // Firestore sınırı 500
const EN_COK_URUN = 400;
const BEKLEME = 12_000;

/** Bağlantı yokken Firestore yazımı sonsuza kadar bekler; ekran kilitlenmesin diye süre koyarız. */
export async function bekle(yazim: Promise<unknown>): Promise<void> {
  let sayac: ReturnType<typeof setTimeout> | undefined;
  const sure = new Promise((_, birak) => { sayac = setTimeout(() => birak(new Error("baglanti-yok")), BEKLEME); });
  try {
    await Promise.race([yazim, sure]);
  } finally {
    clearTimeout(sayac);
  }
}

export const fisKimligi = () => doc(collection(db, "Fisler")).id;
const temizUrunler = (liste: FisUrunu[]): FisUrunu[] =>
  liste.slice(0, EN_COK_URUN).map((u) => ({ ad: u.ad.trim().slice(0, 120), fiyat: kurusla(u.fiyat), kategori: u.kategori }));

export function fisKaydet(fis: YeniFis, urunler: FisUrunu[]) {
  const { defteriYaz } = useStore.getState();
  defteriYaz((d) => fisYaz(d, {
    id: fisKimligi(),
    magaza_adi: fis.magaza.trim().slice(0, 80),
    tarih: fis.tarih,
    kategori: fis.kategori,
    toplam_tutar: kurusla(fis.toplam),
    eklenme: Date.now(),
    urunler: temizUrunler(urunler.length ? urunler : [{ ad: "Genel Harcama", fiyat: fis.toplam, kategori: fis.kategori }]),
  }));
  simdiGonder();
}

function degistir(fisId: string, degisen: Partial<Fis>) {
  const { tumFisler, defteriYaz } = useStore.getState();
  const fis = tumFisler.find((f) => f.id === fisId);
  if (!fis) return;
  defteriYaz((d) => fisYaz(d, { ...fis, ...degisen }));
  simdiGonder();
}
export const urunleriGuncelle = (fisId: string, urunler: FisUrunu[], toplam: number) => degistir(fisId, { urunler: temizUrunler(urunler), toplam_tutar: kurusla(toplam) });
export const bilgiGuncelle = (fisId: string, b: { magaza: string; tarih: string; kategori: string }) =>
  degistir(fisId, { magaza_adi: b.magaza.trim().slice(0, 80), tarih: b.tarih, kategori: b.kategori });

export function fisSil(fisId: string) {
  useStore.getState().defteriYaz((d) => fisKaldir(d, fisId));
  simdiGonder();
}

/** Kullanıcının buluttaki bütün verisini siler. Profil en son gider ki yarıda kalırsa yeniden denenebilsin. */
export async function herSeyiSil() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("oturum-yok");
  await bekle(waitForPendingWrites(db)); // yoldaki fiş, silmeden sonra geri gelmesin
  const hepsi: DocumentReference[] = [];
  for (const ad of ["Urunler", "Fisler"]) {
    const s = await getDocsFromServer(query(collection(db, ad), where("kullanici_id", "==", uid)));
    hepsi.push(...s.docs.map((d) => d.ref));
  }
  hepsi.push(doc(db, "Kullanicilar", uid));
  for (let i = 0; i < hepsi.length; i += PAKET) {
    const paket = writeBatch(db);
    hepsi.slice(i, i + PAKET).forEach((r) => paket.delete(r));
    await bekle(paket.commit());
  }
}
