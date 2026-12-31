import { cekimSil } from "@/lib/fis/cekimler";
import { UyariModal } from "@/components/ortak/UyariModal";

/** Kaydedilmemiş fişi silmeden önce sorar. id null iken kapalıdır. */
export const CekimSilModal = ({ id, kapat }: { id: string | null; kapat: () => void }) => (
  <UyariModal
    acik={id !== null}
    baslik="Fiş silinsin mi?"
    mesaj="Bu fişi daha kaydetmedin. Fotoğrafıyla birlikte silinir, geri getirilemez."
    kapat={kapat}
    butonlar={[{ metin: "Vazgeç", bas: kapat }, { metin: "Sil", bas: () => { if (id) cekimSil(id); kapat(); }, ana: true, sil: true }]}
  />
);
