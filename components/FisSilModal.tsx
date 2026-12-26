import * as Haptics from "expo-haptics";

import { fisSil } from "../lib/fisler";
import { UyariModal } from "./UyariModal";

/** Fişi ürünleriyle birlikte siler. fisId null iken kapalıdır. */
export function FisSilModal({ fisId, kapat, silindi }: { fisId: string | null; kapat: () => void; silindi?: () => void }) {
  const sil = () => {
    if (!fisId) return;
    fisSil(fisId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    kapat();
    silindi?.();
  };

  return (
    <UyariModal
      acik={fisId !== null}
      ikon="trash-outline"
      baslik="Fişi Sil"
      mesaj="Bu fiş ve ürünleri tamamen silinecek. Bu işlem geri alınamaz."
      kapat={kapat}
      butonlar={[{ metin: "Vazgeç", bas: kapat }, { metin: "Evet, Sil", bas: sil, tur: "sil" }]}
    />
  );
}
