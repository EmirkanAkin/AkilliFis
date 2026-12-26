// Google ile giriş. Anonim hesap Google'a bağlanır; telefon değişse de kayıtlar aynı hesapla geri gelir.
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { GoogleAuthProvider, linkWithCredential, signInWithCredential } from "firebase/auth";
import { Platform } from "react-native";

import { auth } from "../firebaseConfig";
import { useStore } from "../store/useStore";
import { googleBagliMi } from "./oturum";

const ISTEMCI = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
export const GOOGLE_VAR = Platform.OS === "android" && !!ISTEMCI;

/** `false`: kullanıcı vazgeçti. Bu Google hesabı daha önce kullanıldıysa o hesaba geçilir, telefondaki fişler de oraya taşınır. */
export async function googleIleGir(): Promise<boolean> {
  GoogleSignin.configure({ webClientId: ISTEMCI });
  await GoogleSignin.hasPlayServices();
  await GoogleSignin.signOut().catch(() => {}); // hesap seçme ekranı her seferinde çıksın
  const secim = await GoogleSignin.signIn();
  if (secim.type !== "success" || !secim.data.idToken) return false;
  const kimlik = GoogleAuthProvider.credential(secim.data.idToken);
  await auth.authStateReady();
  if (!auth.currentUser) {
    await signInWithCredential(auth, kimlik);
  } else {
    try {
      await linkWithCredential(auth.currentUser, kimlik);
    } catch (e: any) {
      if (e?.code !== "auth/credential-already-in-use") throw e;
      await signInWithCredential(auth, kimlik);
    }
  }
  useStore.getState().profilYaz({ googleBagli: googleBagliMi() });
  return true;
}
