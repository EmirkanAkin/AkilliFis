import { deleteUser, onAuthStateChanged, signInAnonymously, signOut } from "firebase/auth";
import { collection, doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, type FirestoreError } from "firebase/firestore";

import { auth, db } from "../firebaseConfig";
import { useStore } from "../store/useStore";
import { esitle } from "./esitle";
import { bekle, fisKimligi } from "./fisler";
import { hesabaTasi } from "./kayit";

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

/** Hesabı kapatır; sıradaki açılış yepyeni bir anonim hesapla başlar. */
export async function hesabiKapat() {
  const user = auth.currentUser;
  // Önce yerel profil: oturum kapanınca dinleyici "kurulmuş ama oturumsuz" sanıp yeni hesap açmasın.
  durdur();
  useStore.getState().sifirla();
  if (user) await deleteUser(user).catch(() => signOut(auth));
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
  notSayaci = setTimeout(() => {
    const s = useStore.getState();
    if (Object.keys(s.bekleyen).length) s.baglantiYaz(INTERNET_YOK);
  }, 12_000);
  esitleyici?.gonder();
}

/** Oturumu izler ve eşitlemeyi başlatır. Kök düzende bir kez çağrılır. */
export function dinle() {
  const s = useStore.getState;
  const hata = (e: FirestoreError) => s().baglantiYaz(e.code === "unavailable" ? INTERNET_YOK : "Buluta ulaşılamadı. Kayıtların telefonda duruyor, yeniden denenecek.");

  const kapat = onAuthStateChanged(auth, (user) => {
    durdur();
    s().profilYaz({ googleBagli: googleBagliMi() });
    if (!user) {
      // Daha önce kurulum yapılmış ama oturum kaybolmuşsa yeniden aç.
      const { isim, butce, kuruldu } = s();
      if (kuruldu) hesapKur(isim, butce).catch(() => s().baglantiYaz(INTERNET_YOK));
      s().yuklendi();
      return;
    }
    if (s().uid && s().uid !== user.uid) {
      s().defteriYaz((d) => hesabaTasi(d, fisKimligi));
      s().profilYaz({ profilBekliyor: false });
    }
    s().profilYaz({ uid: user.uid });
    profilDinleyici = onSnapshot(profilBelgesi(user.uid), (d) => {
      const v = d.data();
      if (v && !s().profilBekliyor) s().profilYaz({ ...(v.isim ? { isim: String(v.isim) } : {}), ...(v.aylik_butce ? { butce: String(v.aylik_butce) } : {}) });
    }, () => {});
    profiliGonder();
    esitleyici = esitle({
      db,
      uid: user.uid,
      oku: s,
      yaz: (d) => s().defteriYaz(() => d),
      hazir: () => s().yuklendi(),
      hata,
      tamam: () => s().baglantiYaz(null),
    });
    if (Object.keys(s().bekleyen).length) simdiGonder();
  });
  return () => { kapat(); durdur(); };
}
