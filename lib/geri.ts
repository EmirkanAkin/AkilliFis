import { useRouter } from "expo-router";
import { useCallback } from "react";

/** Önceki ekrana döner. Uygulama doğrudan bu ekranla açıldıysa (paylaşım gibi) ana sayfaya gider. */
export function useGeri() {
  const router = useRouter();
  return useCallback(() => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)"); }, [router]);
}
