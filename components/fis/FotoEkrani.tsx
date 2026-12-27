import { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KENAR, RENK } from "../../lib/tema";
import type { Foto } from "../../lib/veri/taslak";
import { Dugme, UstBar, Yazi } from "../ortak/arayuz";

interface Ozellikler {
  foto: Foto;
  /** Okunurken yapılan iş; boşsa fotoğraf bekliyordur. */
  durum: string;
  hata: string;
  kapat: () => void;
  durdur: () => void;
  oku: () => void;
  yeni: () => void;
  elle: () => void;
}

/** Çekilen fotoğraf okunana kadar burada durur; okunamazsa aynı fotoğraf yeniden yollanır. */
export function FotoEkrani({ foto, durum, hata, kapat, durdur, oku, yeni, elle }: Ozellikler) {
  const { bottom } = useSafeAreaInsets();
  const [boy, setBoy] = useState(0);
  const [cizgi] = useState(() => new Animated.Value(0));
  const mesgul = durum !== "";

  useEffect(() => {
    if (!mesgul || boy < 50) return;
    cizgi.setValue(0);
    const git = (toValue: number) => Animated.timing(cizgi, { toValue, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([git(boy - 4), git(0)]));
    dongu.start();
    return () => dongu.stop();
  }, [mesgul, cizgi, boy]);

  return (
    <View style={s.ekran}>
      <UstBar baslik={mesgul ? "Fiş okunuyor" : "Fiş okunamadı"} ikon="kapat" geri={kapat} />
      <View style={s.foto} onLayout={(e) => setBoy(e.nativeEvent.layout.height)}>
        <Image source={{ uri: foto.uri }} resizeMode="contain" style={StyleSheet.absoluteFill} accessibilityLabel="Çektiğin fiş" />
        {mesgul && <Animated.View style={[s.cizgi, { transform: [{ translateY: cizgi }] }]} />}
      </View>
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Yazi boy={16} kalin="orta" style={s.ortala} accessibilityLiveRegion="polite">{mesgul ? durum : hata || "Bu fotoğraf henüz okunmadı."}</Yazi>
        {mesgul ? <Dugme metin="Durdur" boy="buyuk" bas={durdur} /> : (
          <>
            <Dugme metin="Yeniden dene" tur="vurgu" boy="buyuk" bas={oku} />
            <View style={s.yanYana}>
              <Dugme metin="Yeni fotoğraf" ikon="kamera" bas={yeni} style={s.esnek} />
              <Dugme metin="Elle ekle" ikon="kalem" bas={elle} style={s.esnek} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  foto: { flex: 1, marginHorizontal: KENAR, borderRadius: 18, overflow: "hidden", backgroundColor: RENK.panel },
  cizgi: { position: "absolute", top: 0, left: 0, right: 0, height: 4, backgroundColor: RENK.vurgu },
  alt: { gap: 12, paddingHorizontal: KENAR, paddingTop: 16 },
  ortala: { textAlign: "center" },
  yanYana: { flexDirection: "row", gap: 12 },
  esnek: { flex: 1 },
});
