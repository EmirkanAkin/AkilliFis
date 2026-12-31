import { simdiOku } from "@/lib/fis/cekimler";
import { useStore } from "@/lib/veri/useStore";
import { UyariModal } from "@/components/ortak/UyariModal";

/** İlk fiş okunmadan önce fotoğrafın nereye gittiğini bir kez söyler. Onaylanmadan hiçbir fotoğraf yollanmaz. */
export function FotoBilgisi({ kapat, elle }: { kapat: () => void; elle: () => void }) {
  const soylendi = useStore((d) => d.fotoBilgisi);
  return (
    <UyariModal
      acik={!soylendi}
      baslik="Fotoğraf nereye gidiyor?"
      mesaj={"Fişini okuması için fotoğrafı ya da PDF'i Google'ın yapay zekâ servisine yolluyoruz. Biz saklamıyoruz, ama Google hizmetini geliştirmek için inceleyebilir. Üstünde kimlik ya da kart bilgisi olan fişi çekme.\n\nAyrıntısı Profil'deki Gizlilik sayfasında."}
      kapat={kapat}
      butonlar={[{ metin: "Elle ekle", bas: elle }, { metin: "Anladım", bas: () => { useStore.getState().profilYaz({ fotoBilgisi: true }); simdiOku(); }, ana: true }]}
    />
  );
}
