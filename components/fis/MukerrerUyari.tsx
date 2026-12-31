import { UyariModal } from "@/components/ortak/UyariModal";

/** Aynı mağaza, gün ve tutarda fiş varsa kaydetmeden önce sorar. */
export const MukerrerUyari = ({ acik, kapat, ekle }: { acik: boolean; kapat: () => void; ekle: () => void }) => (
  <UyariModal
    acik={acik}
    baslik="Bu fiş kayıtlı olabilir"
    mesaj="Aynı mağaza, tarih ve tutarda bir fişin var. Yine de eklensin mi?"
    kapat={kapat}
    butonlar={[{ metin: "Vazgeç", bas: kapat }, { metin: "Yine de ekle", bas: ekle, ana: true }]}
  />
);
