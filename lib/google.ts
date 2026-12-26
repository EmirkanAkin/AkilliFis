// Google ile giriş. Anonim hesap Google'a bağlanır; telefon değişse de kayıtlar aynı hesapla geri gelir.
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { GoogleAuthProvider, linkWithCredential, reauthenticateWithCredential, signInWithCredential, updateCurrentUser, type OAuthCredential } from "firebase/auth";
import { Platform } from "react-native";

import { auth, eskiBaglanti } from "../firebaseConfig";
import { useStore } from "../store/useStore";
import { googleBagliMi, listeninTamaminiBekle } from "./oturum";

const ISTEMCI = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
export const GOOGLE_VAR = Platform.OS === "android" && !!ISTEMCI;

async function hesapSec(): Promise<OAuthCredential | null> {
  GoogleSignin.configure({ webClientId: ISTEMCI });
  await GoogleSignin.hasPlayServices();
  await GoogleSignin.signOut().catch(() => {}); // hesap seçme ekranı her seferinde çıksın
  const secim = await GoogleSignin.signIn();
  return secim.type === "success" && secim.data.idToken ? GoogleAuthProvider.credential(secim.data.idToken) : null;
}

/** `false`: kullanıcı vazgeçti. Bu Google hesabı daha önce kullanıldıysa o hesaba geçilir, telefondaki fişler de oraya taşınır. */
export async function googleIleGir(): Promise<boolean> {
  const kimlik = await hesapSec();
  if (!kimlik) return false;
  await auth.authStateReady();
  if (!auth.currentUser) {
    await signInWithCredential(auth, kimlik);
  } else {
    try {
      await linkWithCredential(auth.currentUser, kimlik);
    } catch (hata: any) {
      if (hata?.code !== "auth/credential-already-in-use") throw hata;
      // Fişler yeni hesaba telefondaki listeden taşınır; liste eksikken geçilirse kalanı kaybolur.
      await listeninTamaminiBekle();
      // Önceki hesabın buluttaki kopyası, taşıma bitince silinsin diye oturumu ayrı tutulur.
      await updateCurrentUser(eskiBaglanti().auth, auth.currentUser);
      const { profilYaz } = useStore.getState();
      profilYaz({ eskiHesap: true });
      try {
        await signInWithCredential(auth, kimlik);
      } catch (e) {
        profilYaz({ eskiHesap: false });
        throw e;
      }
    }
  }
  useStore.getState().profilYaz({ googleBagli: googleBagliMi() });
  return true;
}

/** Google hesabını silmeden önce sahibinin sen olduğunu yeniden doğrular. `false`: kullanıcı vazgeçti. */
export async function googleIleOnayla(): Promise<boolean> {
  const kimlik = await hesapSec();
  if (!kimlik || !auth.currentUser) return false;
  await reauthenticateWithCredential(auth.currentUser, kimlik);
  return true;
}

/** Uygulamanın Google hesabındaki iznini de kaldırır. */
export const googleIzniniBirak = () => GoogleSignin.revokeAccess().catch(() => {});
