import { useRouter } from "expo-router";
import { useEffect } from "react";

import { useStore } from "../veri/useStore";

/** Bekleyen fişi verir. Fiş kaydedilince ya da silinince ekrandan çıkar: başka bekleyen varsa listeye, yoksa ana sayfaya. */
export function useCekim(id: string) {
  const router = useRouter();
  const cekim = useStore((d) => d.kuyruk.find((c) => c.id === id));
  const yok = !cekim;
  useEffect(() => {
    if (yok) router.dismissTo(useStore.getState().kuyruk.length ? "/bekleyenler" : "/(tabs)");
  }, [yok, router]);
  return cekim;
}
