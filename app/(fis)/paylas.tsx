import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { UyariModal } from "@/components/ortak/UyariModal";
import { useGeri } from "@/lib/arayuz/useGeri";
import type { Paylasim } from "@/lib/fis/paylasim";
import { RENK } from "@/lib/arayuz/tema";
import { cekimleriEkle } from "@/lib/fis/cekimler";
import { paylasilanlar, paylasimiBirak } from "@/lib/fis/paylasilan";
import { useStore } from "@/lib/veri/useStore";

/** Başka uygulamadan "Paylaş" ile gelen fişleri sıraya alır. */
export default function Paylas() {
  const router = useRouter();
  const geri = useGeri();
  const kuruldu = useStore((d) => d.kuruldu);
  const [tekrar, setTekrar] = useState<Paylasim[] | null>(null);
  const [hata, setHata] = useState("");
  /** Bir kısmı alındıysa hatadan sonra listeye gidilir. */
  const [alinan, setAlinan] = useState(0);

  const al = useCallback(async (gelen: Paylasim[]) => {
    setTekrar(null);
    const { idler, hata } = await cekimleriEkle(gelen);
    setAlinan(idler.length);
    if (hata) setHata(hata);
    else if (idler.length === 1) router.replace({ pathname: "/cekim", params: { id: idler[0] } });
    else router.replace("/bekleyenler");
  }, [router]);

  useEffect(() => {
    if (!kuruldu) return;
    let acik = true;
    paylasilanlar().then((p) => {
      if (!acik) return;
      if (!p.gelen.length) setHata("Yalnız fotoğraf ya da PDF paylaşabilirsin.");
      else if (p.tekrar) setTekrar(p.gelen);
      else return al(p.gelen);
    }).catch(() => { if (acik) setHata("Paylaşılan dosya açılamadı. Yeniden paylaşmayı dene."); });
    return () => { acik = false; paylasimiBirak(); };
  }, [kuruldu, al]);

  if (!kuruldu) return <Redirect href="/" />;
  const kapat = () => { if (alinan) router.replace("/bekleyenler"); else geri(); };
  return (
    <View style={s.ekran}>
      <ActivityIndicator color={RENK.vurgu} size="large" />
      <UyariModal acik={hata !== ""} baslik="Fiş alınamadı" mesaj={hata} kapat={kapat} butonlar={[{ metin: "Tamam", bas: kapat }]} />
      <UyariModal acik={tekrar !== null} baslik="Bu fişi daha önce paylaştın" mesaj="Aynı dosya yeniden geldi. Bir daha okunsun mu?" kapat={geri} butonlar={[{ metin: "Hayır", bas: geri }, { metin: "Yeniden oku", bas: () => { if (tekrar) al(tekrar); }, ana: true }]} />
    </View>
  );
}

const s = StyleSheet.create({ ekran: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: RENK.zemin } });
