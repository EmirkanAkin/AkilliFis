import * as Haptics from "expo-haptics";
import { useState } from "react";

import { fisSil } from "../lib/fisler";
import { UyariModal } from "./UyariModal";

/** Fişi ürünleriyle birlikte siler. fisId null iken kapalıdır. */
export function FisSilModal({ fisId, kapat, silindi }: { fisId: string | null; kapat: () => void; silindi?: () => void }) {
  const [siliyor, setSiliyor] = useState(false);
  const [hata, setHata] = useState("");
  const cik = () => { setHata(""); kapat(); };

  const sil = async () => {
    if (!fisId) return;
    setSiliyor(true);
    try {
      await fisSil(fisId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      cik();
      silindi?.();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setHata("Fiş silinemedi. Bağlantını kontrol edip yeniden dene.");
    } finally {
      setSiliyor(false);
    }
  };

  return (
    <UyariModal
      acik={fisId !== null}
      ikon="trash-outline"
      baslik="Fişi Sil"
      mesaj={hata || "Bu fiş ve ürünleri tamamen silinecek. Bu işlem geri alınamaz."}
      mesgul={siliyor}
      kapat={cik}
      butonlar={[{ metin: "Vazgeç", bas: cik }, { metin: "Evet, Sil", bas: sil, tur: "sil" }]}
    />
  );
}
