import * as Haptics from "expo-haptics";

import { fisSil } from "@/lib/veri/fisler";
import { UyariModal } from "@/components/ortak/UyariModal";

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
      baslik="Fiş silinsin mi?"
      mesaj="Fiş ve içindeki ürünler silinir, geri getirilemez."
      kapat={kapat}
      butonlar={[{ metin: "Vazgeç", bas: kapat }, { metin: "Sil", bas: sil, ana: true, sil: true }]}
    />
  );
}
