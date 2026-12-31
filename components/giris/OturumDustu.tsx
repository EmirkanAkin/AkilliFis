import { useRouter } from "expo-router";
import { useState } from "react";

import { googleIleGir } from "@/lib/veri/google";
import { telefondakiniSil } from "@/lib/veri/oturum";
import { useStore } from "@/lib/veri/useStore";
import { Dugme } from "@/components/ortak/arayuz";
import { UyariModal } from "@/components/ortak/UyariModal";

/** Google hesabının oturumu kapandıysa ana sayfada sorar: yeniden girilsin mi, buradaki kayıtlar da silinsin mi? */
export function OturumDustu() {
  const router = useRouter();
  const dustu = useStore((d) => d.oturumDustu);
  const [adim, setAdim] = useState<"sor" | "sil" | "hata" | "sonra">("sor");
  const [giriyor, setGiriyor] = useState(false);
  const gir = async () => {
    setGiriyor(true);
    try {
      await googleIleGir();
    } catch {
      setAdim("hata");
    } finally {
      setGiriyor(false);
    }
  };
  if (!dustu) return null;
  return (
    <>
      {adim === "sonra" && <Dugme metin="Google ile yeniden gir" ikon="hesap" bas={() => setAdim("sor")} />}
      <UyariModal
        acik={adim === "sor"}
        baslik="Google oturumun kapandı"
        mesaj="Fişlerin bu telefonda duruyor ama artık yedeklenmiyor. Yeniden girersen hesabına kaydedilir. Hesabını başka bir telefonda sildiysen buradakileri de silebilirsin."
        mesgul={giriyor}
        kapat={() => setAdim("sonra")}
        butonlar={[{ metin: "Google ile yeniden gir", bas: gir, ana: true }, { metin: "Sonra", bas: () => setAdim("sonra") }, { metin: "Bu telefondakileri sil", bas: () => setAdim("sil"), sil: true }]}
      />
      <UyariModal
        acik={adim === "sil"}
        baslik="Bu telefondakiler silinsin mi?"
        mesaj="Bu telefondaki bütün fişler, bütçeler ve fotoğraflar silinir. Geri getirilemez."
        kapat={() => setAdim("sor")}
        butonlar={[{ metin: "Vazgeç", bas: () => setAdim("sor") }, { metin: "Hepsini sil", bas: () => { telefondakiniSil(); router.replace("/ilk-giris"); }, ana: true, sil: true }]}
      />
      <UyariModal acik={adim === "hata"} baslik="Google'a bağlanılamadı" mesaj="İnternet bağlantını kontrol edip yeniden dene. Fişlerin telefonda duruyor." kapat={() => setAdim("sonra")} butonlar={[{ metin: "Tamam", bas: () => setAdim("sonra") }]} />
    </>
  );
}
