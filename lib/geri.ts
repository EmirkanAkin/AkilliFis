import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

/** Önceki ekrana döner. Uygulama doğrudan bu ekranla açıldıysa (paylaşım gibi) ana sayfaya gider. */
export function useGeri() {
  const router = useRouter();
  return useCallback(() => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)"); }, [router]);
}

/** Telefonun geri tuşu `bas`ı çağırır. Yalnız ekran öndeyken dinler; üstüne açılan ekranda tuş her zamanki gibi çalışır. */
export function useGeriTusu(bas: () => void, acik = true) {
  useFocusEffect(useCallback(() => {
    if (!acik) return;
    const abonelik = BackHandler.addEventListener("hardwareBackPress", () => { bas(); return true; });
    return () => abonelik.remove();
  }, [bas, acik]));
}
