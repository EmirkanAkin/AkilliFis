import { deleteUser, onAuthStateChanged, signInAnonymously, signOut, type User } from "firebase/auth";
import { collection, doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, waitForPendingWrites, type FirestoreError } from "firebase/firestore";

import { ayarGonder, ayarGonderildi, hepsiniGonder, uzaktanAyar, ayarYaz as satirYaz, type Alan, type Ayarlar } from "./ayarlar";
import { bekleyenleriTemizle, saklananlariTasi, saklananlariTemizle } from "../fis/dosya";
import { auth, db, eskiBaglanti } from "./firebase";
import { useStore } from "./useStore";
import { esitle } from "./esitle";
import { fisKimligi } from "./fisler";
import { hesabaTasi } from "./kayit";
import { bekle, bulutuSil } from "./silme";

const INTERNET_YOK = "İnternet yok. Kayıtların telefonda duruyor, bağlantı gelince gönderilecek.";
const profilBelgesi = (uid: string) => doc(db, "Kullanicilar", uid);
export const googleBagliMi = () => !!auth.currentUser?.providerData.some((p) => p.providerId === "google.com");

/** Oturumu açar (gerekirse anonim hesap kurar) ve profil belgesinin var olduğundan emin olur. */
export async function hesapKur(isim: string, butce: string) {
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  const varMi = (await getDocFromServer(profilBelgesi(user.uid))).exists();
  await setDoc(profilBelgesi(user.uid), { id: user.uid, isim, aylik_butce: butce, ...(varMi ? {} : { kayit_tarihi: new Date().toISOString() }) }, { merge: true });
  useStore.getState().profilYaz({ uid: user.uid, isim, butce });
}

/** Açık oturumun buluttaki profilini telefona alır. Profil yoksa false. */
export async function profiliGetir() {
  const user = auth.currentUser;
  const v = user && (await getDocFromServer(profilBelgesi(user.uid))).data();
  if (!v?.isim) return false;
  useStore.getState().profilYaz({ uid: user!.uid, isim: String(v.isim), butce: String(v.aylik_butce ?? "0") });
  return true;
}

/** Profili telefona hemen, buluta internet gelince yazar. */
export function profilGuncelle(p: { isim?: string; butce?: string }) {
  useStore.getState().profilYaz({ ...p, profilBekliyor: true });
  profiliGonder();
}
function profiliGonder() {
  const { uid, isim, butce, profilBekliyor } = useStore.getState();
  if (!uid || !profilBekliyor || auth.currentUser?.uid !== uid) return;
  setDoc(profilBelgesi(uid), { id: uid, isim, aylik_butce: butce }, { merge: true }).then(() => {
    const s = useStore.getState();
    if (s.uid === uid && s.isim === isim && s.butce === butce) s.profilYaz({ profilBekliyor: false });
  }, () => {});
}

/** Kategori bütçesi, düzenli ödeme ya da ürün cevabı yazar; `null` olan satır silinir. */
export function ayarYaz<A extends Alan>(alan: A, degisen: { [k: string]: Ayarlar[A][string] | null }) {
  useStore.getState().ayarlariYaz((d) => satirYaz(d, alan, degisen));
  ayarlariGonder();
}
function ayarlariGonder() {
  const { uid, ayarlar, ayarBekleyen, ayarlariYaz } = useStore.getState();
  if (!uid || !ayarBekleyen.length || auth.currentUser?.uid !== uid) return;
  const giden = { ayarlar, ayarBekleyen };
  ayarGonder(profilBelgesi(uid), giden).then(() => {
    if (useStore.getState().uid === uid) ayarlariYaz((d) => ayarGonderildi(d, giden));
  }, () => {});
}

export async function geriBildirimGonder(baslik: string, mesaj: string) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("oturum-yok");
  await bekle(setDoc(doc(collection(db, "GeriBildirimler")), {
    kullanici_id: uid,
    kullanici_ismi: useStore.getState().isim.slice(0, 60),
    baslik: baslik.trim(),
    mesaj: mesaj.trim(),
    tarih: serverTimestamp(),
    durum: "Okunmadı",
  }));
}

/**
 * Buluttaki ve telefondaki her şeyi, sonra hesabı siler; sıradaki açılış yepyeni bir anonim hesapla başlar.
 * `false`: veriler silindi ama Google bağlantısı silinemedi. Google hesabı bağlıysa önce googleIleOnayla çağrılır.
 */
export async function herSeyiSil(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user && useStore.getState().oturumDustu) { telefondakiniSil(); return true; }
  if (!user) throw new Error("oturum-yok");
  durdur(); // bekleyen fiş, silmeden sonra yeniden gönderilmesin
  try {
    await bekle(waitForPendingWrites(db));
    await eskiHesabiSil(true);
    await bulutuSil(db, user.uid);
  } catch (e) {
    useStore.getState().defteriYaz((d) => ({ ...d, imlec: null })); // yarıda kaldıysa liste bulutta kalanı göstersin
    esitlemeyiBaslat(user);
    throw e;
  }
  // Önce yerel profil: oturum kapanınca dinleyici "kurulmuş ama oturumsuz" sanıp yeni hesap açmasın.
  const google = googleBagliMi();
  telefondakiniSil();
  try {
    await deleteUser(user);
    return true;
  } catch {
    await signOut(auth);
    return !google; // isimsiz hesapta geriye kişisel bilgi kalmaz
  }
}

/** Yalnız bu telefondaki kayıtları ve fotoğrafları siler; buluta dokunmaz. */
export function telefondakiniSil() {
  useStore.getState().sifirla();
  dosyaIsi(() => { bekleyenleriTemizle(new Set()); saklananlariTemizle(new Set()); });
}

/** Fotoğraf klasörüne ulaşılamaması hesabı ve kayıtları etkilemez. */
function dosyaIsi(is: () => void) {
  try { is(); } catch (e) { console.warn(e); }
}

let eskiSiliniyor = false;
/** Google hesabına geçilince eskide kalan fişleri siler. Yeni hesaba hepsi gitmeden dokunmaz. */
async function eskiHesabiSil(hemen = false) {
  const { uid, eskiHesap, bekleyen, imlec, profilYaz } = useStore.getState();
  // Telefondaki liste daha yeni hesaba geçmediyse taşıma başlamamıştır.
  if (!eskiHesap || eskiSiliniyor || uid !== auth.currentUser?.uid || (!hemen && (imlec === null || Object.keys(bekleyen).length))) return;
  eskiSiliniyor = true;
  try {
    const eski = eskiBaglanti();
    await eski.auth.authStateReady();
    const user = eski.auth.currentUser;
    if (user?.uid === uid) return; // hesap değişimi henüz bitmedi
    if (user) {
      await bulutuSil(eski.db, user.uid);
      await deleteUser(user).catch(() => signOut(eski.auth));
    }
    profilYaz({ eskiHesap: false });
  } finally {
    eskiSiliniyor = false;
  }
}

/** Buluttaki fişlerin hepsi telefona inene kadar bekler; 15 saniyede inmezse hata atar. */
export async function listeninTamaminiBekle() {
  for (let i = 0; useStore.getState().imlec === null; i++) {
    if (i === 60) throw new Error("liste-eksik");
    await new Promise((c) => setTimeout(c, 250));
  }
}

let esitleyici: ReturnType<typeof esitle> | undefined;
let profilDinleyici: (() => void) | undefined;
let notSayaci: ReturnType<typeof setTimeout> | undefined;
function durdur() {
  clearTimeout(notSayaci);
  esitleyici?.durdur();
  profilDinleyici?.();
  esitleyici = profilDinleyici = undefined;
}

/** Bekleyen kayıtları yollar; bir süre gitmezse kullanıcıya kayıtların güvende olduğunu söyler. */
export function simdiGonder() {
  clearTimeout(notSayaci);
  if (useStore.getState().oturumDustu) return; // neden gitmediği ana sayfada yazıyor
  notSayaci = setTimeout(() => {
    const s = useStore.getState();
    if (Object.keys(s.bekleyen).length) s.baglantiYaz(INTERNET_YOK);
  }, 12_000);
  esitleyici?.gonder();
}

const hata = (e: FirestoreError) => useStore.getState().baglantiYaz(e.code === "unavailable" ? INTERNET_YOK : "Buluta ulaşılamadı. Kayıtların telefonda duruyor, yeniden denenecek.");

function esitlemeyiBaslat(user: User) {
  const s = useStore.getState;
  profilDinleyici = onSnapshot(profilBelgesi(user.uid), (d) => {
    const v = d.data();
    if (v && !s().profilBekliyor) s().profilYaz({ ...(v.isim ? { isim: String(v.isim) } : {}), ...(v.aylik_butce ? { butce: String(v.aylik_butce) } : {}) });
    // Sunucuya ulaşmadan gelen belgede yalnız buradan yazılanlar vardır.
    if (v && !d.metadata.fromCache) s().ayarlariYaz((a) => uzaktanAyar(a, v));
  }, () => {});
  profiliGonder();
  ayarlariGonder();
  esitleyici = esitle({
    db,
    uid: user.uid,
    oku: s,
    yaz: (d) => s().defteriYaz(() => d),
    hazir: () => {
      s().yuklendi();
      // Başka telefonda silinen fişin fotoğrafı burada kalmasın. Liste tam gelmediyse dokunulmaz.
      if (s().imlec !== null) dosyaIsi(() => saklananlariTemizle(new Set(s().tumFisler.map((f) => f.id))));
      eskiHesabiSil().catch(() => {});
    },
    hata,
    tamam: () => { s().baglantiYaz(null); eskiHesabiSil().catch(() => {}); },
  });
  if (Object.keys(s().bekleyen).length) simdiGonder();
}

/** Oturumu izler ve eşitlemeyi başlatır. Kök düzende bir kez çağrılır. */
export function dinle() {
  const s = useStore.getState;
  const kapat = onAuthStateChanged(auth, (user) => {
    durdur();
    if (!user) {
      const { isim, butce, kuruldu, googleBagli, oturumDustu } = s();
      // Google'a bağlı hesap öbür telefonda silinmiş olabilir. Kendiliğinden yeni hesap açılırsa silinen fişler buluta geri gider; kullanıcıya sorulur.
      if (kuruldu && (googleBagli || oturumDustu)) s().profilYaz({ googleBagli: false, oturumDustu: true });
      // İsimsiz hesap yalnız bu telefondadır: oturum kaybolmuşsa yeniden aç.
      else if (kuruldu) hesapKur(isim, butce).catch(() => s().baglantiYaz(INTERNET_YOK));
      s().yuklendi();
      return;
    }
    const dustu = s().oturumDustu;
    s().profilYaz({ googleBagli: googleBagliMi(), oturumDustu: false });
    if (s().uid && s().uid !== user.uid) {
      const eski = s().tumFisler;
      s().defteriYaz((d) => hesabaTasi(d, fisKimligi));
      const yeniId = new Map(eski.map((f, i) => [f.id, s().tumFisler[i].id]));
      dosyaIsi(() => saklananlariTasi(yeniId));
      s().profilYaz({ profilBekliyor: false });
      s().ayarlariYaz(hepsiniGonder);
    }
    s().profilYaz({ uid: user.uid });
    // Silinen hesabın yerine açılan yeni hesapta ad ve bütçe yoktur.
    if (dustu) profiliGetir().then((bulundu) => { if (!bulundu) profilGuncelle({}); }, () => {});
    esitlemeyiBaslat(user);
  });
  return () => { kapat(); durdur(); };
}
