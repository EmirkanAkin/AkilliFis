import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { UyariModal } from "../components/ortak/UyariModal";
import { useGeri } from "../lib/geri";
import { RENK } from "../lib/tema";
import { OkumaHatasi } from "../lib/veri/hata";
import { paylasilaniAl, paylasimiBirak, pdfSil } from "../lib/veri/paylasilan";
import type { Foto } from "../lib/veri/taslak";
import { useStore } from "../lib/veri/useStore";

/** Başka uygulamadan "Paylaş" ile gelen fişi alır ve okumaya yollar. */
export default function Paylas() {
  const router = useRouter();
  const geri = useGeri();
  const kuruldu = useStore((d) => d.kuruldu);
  const [soru, setSoru] = useState<{ foto: Foto; eskisiVar: boolean } | null>(null);
  const [hata, setHata] = useState("");

  const oku = useCallback((foto: Foto) => {
    useStore.getState().setFoto(foto);
    router.replace({ pathname: "/kamera", params: { oku: "1" } });
  }, [router]);

  useEffect(() => {
    if (!kuruldu) return;
    let acik = true;
    paylasilaniAl().then((gelen) => {
      if (!acik) return;
      if (!gelen) return setHata("Yalnız fotoğraf ya da PDF paylaşabilirsin.");
      const eskisiVar = useStore.getState().foto !== null;
      if (eskisiVar || gelen.tekrar) setSoru({ foto: gelen.foto, eskisiVar });
      else oku(gelen.foto);
    }).catch((e) => {
      if (acik) setHata(e instanceof OkumaHatasi ? e.message : "Paylaşılan dosya açılamadı. Yeniden paylaşmayı dene.");
    }).finally(paylasimiBirak);
    return () => { acik = false; };
  }, [kuruldu, oku]);

  const birak = () => { if (soru?.foto.pdf) pdfSil(soru.foto.uri); };
  const vazgec = () => { birak(); geri(); };

  if (!kuruldu) return <Redirect href="/" />;
  return (
    <View style={s.ekran}>
      <ActivityIndicator color={RENK.vurgu} size="large" />
      <UyariModal acik={hata !== ""} baslik="Fiş alınamadı" mesaj={hata} kapat={geri} butonlar={[{ metin: "Tamam", bas: geri }]} />
      <UyariModal
        acik={soru !== null}
        baslik={soru?.eskisiVar ? "Okunmayı bekleyen bir fiş var" : "Bu fişi daha önce paylaştın"}
        mesaj={soru?.eskisiVar ? "Paylaştığın fişi okursan bekleyen fişin fotoğrafı silinir." : "Aynı dosya yeniden geldi. Bir daha okunsun mu?"}
        altAlta={soru?.eskisiVar}
        kapat={vazgec}
        butonlar={[
          soru?.eskisiVar ? { metin: "Bekleyeni aç", bas: () => { birak(); router.replace("/kamera"); } } : { metin: "Hayır", bas: vazgec },
          { metin: soru?.eskisiVar ? "Paylaştığımı oku" : "Yeniden oku", bas: () => { if (soru) oku(soru.foto); }, ana: true },
        ]}
      />
    </View>
  );
}

const s = StyleSheet.create({ ekran: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: RENK.zemin } });
