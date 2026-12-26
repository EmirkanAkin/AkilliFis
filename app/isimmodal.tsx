import { useRouter } from "expo-router";
import { useState } from "react";

import { AltPencereIci } from "../components/AltPencere";
import { Dugme, Girdi } from "../components/arayuz";
import { profilGuncelle } from "../lib/oturum";
import { useStore } from "../store/useStore";

export default function IsimDuzenle() {
  const router = useRouter();
  const [isim, setIsim] = useState(useStore.getState().isim);
  const gecerli = isim.trim() !== "";
  const kaydet = () => {
    if (!gecerli) return;
    profilGuncelle({ isim: isim.trim() });
    router.back();
  };
  return (
    <AltPencereIci baslik="Adın" kapat={() => router.back()}>
      <Girdi etiket="Adın" etiketGizli value={isim} onChangeText={setIsim} placeholder="Adın" autoFocus autoCapitalize="words" maxLength={40} returnKeyType="done" onSubmitEditing={kaydet} />
      <Dugme metin="Kaydet" tur="vurgu" boy="buyuk" pasif={!gecerli} bas={kaydet} />
    </AltPencereIci>
  );
}
