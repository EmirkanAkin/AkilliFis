import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CekimSilModal } from "@/components/fis/CekimSilModal";
import { FotoBilgisi } from "@/components/fis/FotoBilgisi";
import { Dugme, IkonDugme, UstBar, Yazi } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";
import { useCekim } from "@/lib/arayuz/useCekim";
import { useGeri } from "@/lib/arayuz/useGeri";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { oncekineDon, yenidenOku } from "@/lib/fis/cekimler";
import { useStore } from "@/lib/veri/useStore";

/** Yeni çekilen fiş okunurken burada görünür. Ekran kapansa da okuma sürer; okununca kontrol ekranı açılır. */
export default function Cekim() {
  const router = useRouter();
  const geri = useGeri();
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cekim = useCekim(id);
  const mesgul = useStore((d) => d.okuma.okunan === id);
  const not = useStore((d) => d.okuma.not);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  const [boy, setBoy] = useState(0);
  const azHareket = useReducedMotion();
  const [cizgi] = useState(() => new Animated.Value(0));
  const okundu = !!cekim?.fis;
  const hata = cekim?.hata;

  useEffect(() => {
    if (!okundu) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.replace({ pathname: "/kontrol", params: { id } });
  }, [okundu, id, router]);
  useEffect(() => { if (hata) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); }, [hata]);

  useEffect(() => {
    if (!mesgul || azHareket || boy < 50) return;
    cizgi.setValue(0);
    const git = (toValue: number) => Animated.timing(cizgi, { toValue, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([git(boy - 4), git(0)]));
    dongu.start();
    return () => dongu.stop();
  }, [mesgul, azHareket, cizgi, boy]);

  if (!cekim) return <View style={s.ekran} />;
  const { foto } = cekim;
  const yeniFis = () => router.replace("/kamera");
  const elle = <Dugme metin="Elle ekle" ikon="kalem" bas={() => router.replace({ pathname: "/elle-ekle", params: { cekim: id } })} style={s.esnek} />;
  return (
    <View style={s.ekran}>
      <UstBar baslik={mesgul ? "Fiş okunuyor" : hata ? "Fiş okunamadı" : "Okunmayı bekliyor"} ikon="kapat" geri={geri} sag={<IkonDugme ad="cop" etiket="Fişi sil" bas={() => setSilinecek(id)} renk={RENK.hata} />} />
      <View style={s.foto} onLayout={(e) => setBoy(e.nativeEvent.layout.height)}>
        {foto?.pdf ? (
          <View style={s.pdf} accessible>
            <Ikon ad="liste" boy={56} renk={RENK.soluk} />
            <Yazi kalin="kalin" numberOfLines={2} style={s.ortala}>{foto.pdf}</Yazi>
          </View>
        ) : <Image source={{ uri: foto?.uri }} resizeMode="contain" style={StyleSheet.absoluteFill} accessibilityLabel="Fişin fotoğrafı" />}
        {mesgul && !azHareket && <Animated.View style={[s.cizgi, { transform: [{ translateY: cizgi }] }]} />}
      </View>
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Yazi boy={16} kalin="orta" style={s.ortala} accessibilityLiveRegion="polite">
          {mesgul ? "Birkaç saniye sürer. Beklemeden yeni fiş çekebilirsin." : hata ?? not ?? "Sırası gelince okunacak."}
        </Yazi>
        {hata ? (
          <>
            <Dugme metin="Yeniden dene" tur="vurgu" boy="buyuk" bas={() => yenidenOku(id)} />
            <View style={s.yanYana}>
              <Dugme metin="Yeni fiş çek" ikon="kamera" bas={yeniFis} style={s.esnek} />
              {elle}
            </View>
          </>
        ) : (
          <>
            <Dugme metin="Yeni fiş çek" ikon="kamera" tur="vurgu" boy="buyuk" bas={yeniFis} />
            {!mesgul && (
              <View style={s.yanYana}>
                <Dugme metin="Yeniden dene" bas={() => yenidenOku(id)} style={s.esnek} />
                {elle}
              </View>
            )}
          </>
        )}
        {cekim.onceki && <Dugme metin="Önceki okumaya dön" bas={() => oncekineDon(id)} />}
      </View>
      <CekimSilModal id={silinecek} kapat={() => setSilinecek(null)} />
      <FotoBilgisi kapat={geri} elle={() => router.replace({ pathname: "/elle-ekle", params: { cekim: id } })} />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  foto: { flex: 1, marginHorizontal: KENAR, borderRadius: 18, overflow: "hidden", backgroundColor: RENK.panel },
  pdf: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  cizgi: { position: "absolute", top: 0, left: 0, right: 0, height: 4, backgroundColor: RENK.vurgu },
  alt: { gap: 12, paddingHorizontal: KENAR, paddingTop: 16 },
  ortala: { textAlign: "center" },
  yanYana: { flexDirection: "row", gap: 12 },
  esnek: { flex: 1 },
});
