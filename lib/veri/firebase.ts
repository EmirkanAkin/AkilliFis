import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
// @ts-ignore: Firebase, React Native girişindeki bu işlevi tip tanımlarına koymuyor.
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { Platform } from "react-native";

// Bunlar gizli değildir; veriyi firestore.rules korur.
const AYAR = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: "akillifis.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: "akillifis.firebasestorage.app",
  messagingSenderId: "1062272519950",
  appId: "1:1062272519950:web:0e368ba186dd51d765d15f",
};

// Geliştirmede: EXPO_PUBLIC_EMULATOR=127.0.0.1 (telefonda bilgisayarın yerel adresi)
const emulator = process.env.EXPO_PUBLIC_EMULATOR;
function baglan(app: FirebaseApp): { auth: Auth; db: Firestore } {
  const auth: Auth = Platform.OS === "web" ? getAuth(app) : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator, 8080);
  }
  return { auth, db };
}

export const { auth, db } = baglan(initializeApp(AYAR));

let eski: ReturnType<typeof baglan> | undefined;
/** Hesap değişince önceki hesabın oturumu burada durur; buluttaki kopyası silinene kadar uygulama kapansa da kaybolmaz. */
export const eskiBaglanti = () => (eski ??= baglan(getApps().find((a) => a.name === "eski") ?? initializeApp(AYAR, "eski")));

