import { useRouter } from "expo-router";
import { useState } from "react";

import { AltPencereIci } from "@/components/ortak/AltPencere";
import { Dugme, Girdi } from "@/components/ortak/arayuz";
import { profilGuncelle } from "@/lib/veri/oturum";
import { paraGirdi, paraOku } from "@/lib/hesap/para";
import { useStore } from "@/lib/veri/useStore";

export default function ButceDuzenle() {
  const router = useRouter();
  const [butce, setButce] = useState(() => { const { butce: eski } = useStore.getState(); return eski === "0" ? "" : eski; });
  const gecerli = (paraOku(butce) ?? 0) > 0;
  const kaydet = () => {
    if (!gecerli) return;
    profilGuncelle({ butce });
    router.back();
  };
  return (
    <AltPencereIci baslik="Aylık bütçe" kapat={() => router.back()}>
      <Girdi etiket="Aylık bütçe" etiketGizli value={butce} onChangeText={(t) => setButce((eski) => paraGirdi(t, eski))} placeholder="Örn. 20.000" autoFocus keyboardType="decimal-pad" maxLength={14} birim="TL" onSubmitEditing={kaydet} />
      <Dugme metin="Kaydet" tur="vurgu" boy="buyuk" pasif={!gecerli} bas={kaydet} />
    </AltPencereIci>
  );
}
