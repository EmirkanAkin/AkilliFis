// Telefondaki defteri Firestore ile eşitler. Kayıt telefonda durduğu için uygulama kapansa da bekleyen gönderilir;
// buluttan da yalnız son açılıştan beri değişenler okunur.
import {
  collection, doc, getDocsFromServer, onSnapshot, orderBy, query, serverTimestamp, Timestamp, where, writeBatch,
  type DocumentData, type Firestore, type FirestoreError,
} from "firebase/firestore";

import { eskidenCevir, gonderildi, tamListe, uzaktanAl, type Defter, type Fis } from "./kayit.ts";
import { PAKET } from "./silme.ts";

const ORTUSME = 60_000; // aynı anda yazılan iki kayıttan geç işlenen atlanmasın
const GONDERIM = 50; // bir pakette giden fiş
const YENIDEN = 15_000;
const EN_UZUN_ARA = 10 * 60_000;

interface EsitlemeAyari {
  db: Firestore;
  uid: string;
  oku: () => Defter;
  yaz: (d: Defter) => void;
  /** İlk tam okuma bitti ya da yapılamadı. */
  hazir: () => void;
  hata: (e: FirestoreError) => void;
  /** Bekleyen bütün kayıtlar gönderildi. */
  tamam: () => void;
  /** İlk yeniden deneme arası (ms). Her başarısızlıkta iki katına çıkar. */
  ara?: number;
}

const an = (v: any): number => v?.toMillis?.() ?? 0;
const fise = (id: string, v: DocumentData, urunler: any[] = []): Fis => eskidenCevir([{ ...v, id, eklenme: an(v.olusturulma_tarihi) }], urunler)[0];

const belge = (uid: string, f: Fis) => ({
  kullanici_id: uid,
  magaza_adi: f.magaza_adi,
  tarih: f.tarih,
  kategori: f.kategori,
  toplam_tutar: f.toplam_tutar,
  urunler: f.urunler,
  ...(f.eklenme ? { olusturulma_tarihi: Timestamp.fromMillis(f.eklenme) } : {}),
  degisim: serverTimestamp(),
});
/** Silinen fişin yerinde iz kalır; öbür telefon da silindiğini öğrenir. */
const iz = (uid: string) => ({ kullanici_id: uid, magaza_adi: "", tarih: "", kategori: "", toplam_tutar: 0, silindi: true, degisim: serverTimestamp() });

export function esitle({ db, uid, oku, yaz, hazir, hata, tamam, ara = YENIDEN }: EsitlemeAyari) {
  const fisler = collection(db, "Fisler");
  const yolda = new Map<string, number>();
  let durdu = false;
  let dinleyici: (() => void) | undefined;
  let sayac: ReturnType<typeof setTimeout> | undefined;
  let gonderSayaci: ReturnType<typeof setTimeout> | undefined;
  let sonrakiAra = ara;

  /** Kayıtları tek pakette yollar. `false`: sunucu en az birini almadı, yeniden denenmeli. */
  const yolla = async (idler: string[]): Promise<boolean> => {
    const { bekleyen, tumFisler } = oku();
    const eldeki = new Map(tumFisler.map((f) => [f.id, f]));
    const giden = new Map(idler.filter((id) => bekleyen[id] && yolda.get(id) !== bekleyen[id].surum && (bekleyen[id].silindi || eldeki.has(id))).map((id) => [id, bekleyen[id].surum]));
    if (!giden.size) return true;
    const paket = writeBatch(db);
    for (const [id, surum] of giden) {
      yolda.set(id, surum);
      paket.set(doc(fisler, id), bekleyen[id].silindi ? iz(uid) : belge(uid, eldeki.get(id)!));
    }
    const birak = () => { for (const [id, surum] of giden) if (yolda.get(id) === surum) yolda.delete(id); };
    try {
      await paket.commit();
    } catch (e) {
      birak();
      if (durdu) return false;
      // Paket ya hep ya hiç yazılır; alınmayan tek kayıt ötekileri bekletmesin diye tek tek denenir.
      if (giden.size > 1) return !(await Promise.all([...giden.keys()].map((id) => yolla([id])))).includes(false);
      hata(e as FirestoreError);
      return false;
    }
    birak();
    if (!durdu) yaz(gonderildi(oku(), giden));
    return true;
  };

  /** Bekleyenleri yollar. İlk tam okuma bitmeden göndermeyiz; taşınan fiş bulutta zaten olabilir. */
  const gonder = async () => {
    if (durdu || oku().imlec === null) return;
    const idler = Object.keys(oku().bekleyen);
    if (!idler.length) return;
    const paketler = Array.from({ length: Math.ceil(idler.length / GONDERIM) }, (_, i) => idler.slice(i * GONDERIM, (i + 1) * GONDERIM));
    const sonuc = await Promise.all(paketler.map(yolla));
    if (durdu) return;
    if (sonuc.includes(false)) {
      clearTimeout(gonderSayaci);
      gonderSayaci = setTimeout(gonder, sonrakiAra);
      sonrakiAra = Math.min(sonrakiAra * 2, EN_UZUN_ARA);
      return;
    }
    sonrakiAra = ara;
    if (!Object.keys(oku().bekleyen).length) tamam();
  };

  const hepsiniOku = async () => {
    const benim = where("kullanici_id", "==", uid);
    const [f, u] = await Promise.all([getDocsFromServer(query(fisler, benim)), getDocsFromServer(query(collection(db, "Urunler"), benim))]);
    if (durdu) return;
    const urunler = u.docs.map((d) => d.data());
    const canli = f.docs.filter((d) => !d.data().silindi);
    const liste = canli.map((d) => fise(d.id, d.data(), urunler));
    const eski = canli.filter((d) => !d.data().urunler);

    // Eski biçimdeki fişin ürünleri fişin içine taşınır; ikisi aynı pakette olduğundan yarıda kalmaz.
    let paket = writeBatch(db);
    let adet = 0;
    for (const d of eski) {
      const kendi = u.docs.filter((x) => x.data().fis_id === d.id).slice(0, PAKET);
      if (adet && adet + kendi.length + 1 > PAKET) {
        await paket.commit();
        paket = writeBatch(db);
        adet = 0;
      }
      paket.update(d.ref, { urunler: liste.find((x) => x.id === d.id)!.urunler, degisim: serverTimestamp() });
      kendi.forEach((x) => paket.delete(x.ref));
      adet += kendi.length + 1;
    }
    if (adet) await paket.commit();
    if (!durdu) yaz(tamListe(oku(), liste, Math.max(0, ...f.docs.map((d) => an(d.data().degisim)))));
  };

  const degisenleriDinle = () => {
    const sorgu = query(fisler, where("kullanici_id", "==", uid), where("degisim", ">", Timestamp.fromMillis(Math.max(0, oku().imlec! - ORTUSME))), orderBy("degisim"));
    dinleyici = onSnapshot(sorgu, (s) => {
      const gelen = s.docChanges().filter((c) => c.type !== "removed" && !c.doc.metadata.hasPendingWrites).map((c) => c.doc);
      if (!gelen.length) return;
      yaz(uzaktanAl(
        oku(),
        gelen.filter((d) => !d.data().silindi).map((d) => fise(d.id, d.data())),
        gelen.filter((d) => d.data().silindi).map((d) => d.id),
        Math.max(oku().imlec!, ...gelen.map((d) => an(d.data().degisim))),
      ));
    }, (e) => {
      hata(e);
      yenidenDene();
    });
  };

  const basla = async () => {
    try {
      if (oku().imlec === null) await hepsiniOku();
      if (durdu) return;
      degisenleriDinle();
      gonder();
    } catch (e) {
      if (durdu) return;
      hata(e as FirestoreError);
      yenidenDene();
    }
    hazir();
  };
  const yenidenDene = () => { if (!durdu) sayac = setTimeout(basla, ara); };

  basla();
  return {
    gonder,
    durdur() {
      durdu = true;
      clearTimeout(sayac);
      clearTimeout(gonderSayaci);
      dinleyici?.();
    },
  };
}
