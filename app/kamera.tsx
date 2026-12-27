import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dugme, IkonDugme, UstBar, Yazi, Yukleniyor, titret } from "../components/ortak/arayuz";
import { Ikon } from "../components/ortak/Ikon";
import { UyariModal } from "../components/ortak/UyariModal";
import { fisiOku, gorseliHazirla, OkumaHatasi } from "../lib/veri/fisOku";
import { KENAR, RENK } from "../lib/tema";
import { useStore } from "../lib/veri/useStore";

export default function Kamera() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [taramaCizgisi] = useState(() => new Animated.Value(0));
  const [izin, izinIste] = useCameraPermissions();
  const [isik, setIsik] = useState(false);
  const kamera = useRef<CameraView>(null);
  const iptal = useRef<AbortController | null>(null);
  const [durum, setDurum] = useState("");
  const [hata, setHata] = useState("");
  const mesgul = durum !== "";
  const vizorBoyu = height * 0.54;

  useEffect(() => {
    if (!mesgul) return;
    taramaCizgisi.setValue(0);
    const git = (toValue: number) => Animated.timing(taramaCizgisi, { toValue, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([git(vizorBoyu - 44), git(0)]));
    dongu.start();
    return () => dongu.stop();
  }, [mesgul, taramaCizgisi, vizorBoyu]);

  // Ekrandan çıkılırsa süren okumayı bırak.
  useEffect(() => () => iptal.current?.abort(), []);

  /** Çekim ya da seçimle başlar. Vazgeçilirse ya da ekrandan çıkılırsa fotoğraf sunucuya hiç gitmez. */
  const baslat = () => {
    iptal.current?.abort();
    return (iptal.current = new AbortController());
  };
  const bitir = (denetim: AbortController) => {
    if (iptal.current !== denetim) return;
    iptal.current = null;
    setDurum("");
  };

  const isle = async (denetim: AbortController, uri: string, en: number, boy: number) => {
    if (denetim.signal.aborted) return;
    try {
      setDurum("Fotoğraf hazırlanıyor");
      const gorsel = await gorseliHazirla(uri, en, boy);
      if (denetim.signal.aborted) return;
      setDurum("Fiş okunuyor");
      const taslak = await fisiOku(gorsel, denetim.signal);
      if (denetim.signal.aborted) return;
      useStore.getState().setTempFis(taslak);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/fisdogrulama");
    } catch (e) {
      if (denetim.signal.aborted) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setHata(e instanceof OkumaHatasi ? e.message : "Fotoğraf işlenemedi. Yeniden dene.");
    }
  };

  const vazgec = () => {
    iptal.current?.abort();
    iptal.current = null;
    setDurum("");
  };

  const galeridenSec = async () => {
    const denetim = baslat();
    try {
      // Kırpma istemeyiz: uzun fişin üstü altı kesilmesin.
      const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      const secilen = sonuc.assets?.[0];
      if (secilen) await isle(denetim, secilen.uri, secilen.width, secilen.height);
    } catch {
      if (!denetim.signal.aborted) setHata("Fotoğraf açılamadı. Başka bir fotoğraf dene.");
    } finally {
      bitir(denetim);
    }
  };

  const fotografCek = async () => {
    if (!kamera.current || mesgul) return;
    const denetim = baslat();
    setDurum("Fotoğraf çekiliyor");
    try {
      const foto = await kamera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
      await isle(denetim, foto.uri, foto.width, foto.height);
    } catch {
      if (!denetim.signal.aborted) setHata("Fotoğraf çekilemedi. Yeniden dene.");
    } finally {
      bitir(denetim);
    }
  };

  const elleEkle = () => {
    setHata("");
    router.replace("/manuelfis");
  };

  if (!izin) return <View style={s.ekran} />;

  const hataPenceresi = (
    <UyariModal
      acik={hata !== ""}
      baslik="Fiş okunamadı"
      mesaj={hata}
      kapat={() => setHata("")}
      butonlar={[{ metin: "Elle ekle", bas: elleEkle }, { metin: "Yeniden dene", bas: () => setHata(""), ana: true }]}
    />
  );

  if (!izin.granted) {
    return (
      <View style={s.ekran}>
        <UstBar baslik="Fiş tara" ikon="kapat" geri={() => (mesgul ? vazgec() : router.back())} />
        {mesgul ? (
          <View style={s.izin} accessibilityLiveRegion="polite">
            <View style={s.bekle}><Yukleniyor /></View>
            <Yazi boy={18} kalin="kalin" style={s.ortala}>{durum}</Yazi>
            <Dugme metin="Vazgeç" boy="buyuk" bas={vazgec} />
          </View>
        ) : (
          <View style={s.izin}>
            <Yazi boy={24} kalin="baslik" style={s.ortala}>Kamera izni gerekiyor</Yazi>
            <Yazi boy={16} renk={RENK.soluk} style={s.izinMetni}>Fişi çekmek için izin ver ya da galerindeki bir fotoğrafı kullan.</Yazi>
            <Dugme metin={izin.canAskAgain ? "İzin ver" : "Ayarları aç"} tur="vurgu" boy="buyuk" bas={() => { if (izin.canAskAgain) izinIste(); else Linking.openSettings(); }} />
            <Dugme metin="Galeriden seç" ikon="galeri" boy="buyuk" bas={galeridenSec} />
            <Dugme metin="Elle ekle" ikon="kalem" boy="buyuk" bas={elleEkle} />
          </View>
        )}
        {hataPenceresi}
      </View>
    );
  }

  return (
    <View style={s.ekran}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={isik} ref={kamera} />
      <LinearGradient colors={["rgba(10,11,10,0.85)", "rgba(10,11,10,0)"]} style={[s.ust, { paddingTop: top + 12 }]}>
        <IkonDugme ad="kapat" etiket="Kapat" bas={() => router.back()} zemin={KAPLAMA} />
        <Yazi boy={16} kalin="kalin" style={s.yonerge}>Fişin tamamı görünsün</Yazi>
        <IkonDugme ad="isik" etiket={isik ? "Işığı kapat" : "Işığı aç"} bas={() => setIsik((x) => !x)} pasif={mesgul} renk={isik ? RENK.vurguUstu : RENK.yazi} zemin={isik ? RENK.vurgu : KAPLAMA} />
      </LinearGradient>

      <View style={s.orta} pointerEvents="none">
        <View style={[s.vizor, { height: vizorBoyu }]}>
          {KOSELER.map((kose, i) => <View key={i} style={[s.kose, kose]} />)}
          {mesgul && <Animated.View style={[s.cizgi, { transform: [{ translateY: taramaCizgisi }] }]} />}
        </View>
        <View style={s.durumYeri} accessibilityLiveRegion="polite">
          {mesgul && <View style={s.durum}><Yazi boy={16} kalin="kalin" renk={RENK.vurguUstu}>{durum}</Yazi></View>}
        </View>
      </View>

      <LinearGradient colors={["rgba(10,11,10,0)", "rgba(10,11,10,0.92)"]} style={[s.alt, { paddingBottom: bottom + 22 }]}>
        <AltDugme ad="galeri" metin="Galeri" bas={galeridenSec} pasif={mesgul} />
        <Pressable accessibilityRole="button" accessibilityLabel={mesgul ? "Okumayı durdur" : "Fotoğraf çek"} onPress={() => { titret(); if (mesgul) vazgec(); else fotografCek(); }} style={({ pressed }) => [s.deklansor, pressed && s.basili]}>
          <View style={s.deklansorIc}>{mesgul && <Ikon ad="dur" boy={34} renk={RENK.vurguUstu} kalinlik={2.4} />}</View>
        </Pressable>
        <AltDugme ad="kalem" metin="Elle ekle" bas={elleEkle} pasif={mesgul} />
      </LinearGradient>
      {hataPenceresi}
    </View>
  );
}

const AltDugme = ({ ad, metin, bas, pasif }: { ad: "galeri" | "kalem"; metin: string; bas: () => void; pasif: boolean }) => (
  <View style={s.altDugme}>
    <IkonDugme ad={ad} etiket={metin} bas={bas} pasif={pasif} zemin={RENK.cizgi} style={s.altIkon} />
    <Yazi boy={13} kalin="kalin" numberOfLines={1} importantForAccessibility="no">{metin}</Yazi>
  </View>
);

const KAPLAMA = "rgba(16,17,16,0.7)";
const KALIN = 5;
const YAY = 26;
const KOSELER = [
  { top: 0, left: 0, borderTopWidth: KALIN, borderLeftWidth: KALIN, borderTopLeftRadius: YAY },
  { top: 0, right: 0, borderTopWidth: KALIN, borderRightWidth: KALIN, borderTopRightRadius: YAY },
  { bottom: 0, left: 0, borderBottomWidth: KALIN, borderLeftWidth: KALIN, borderBottomLeftRadius: YAY },
  { bottom: 0, right: 0, borderBottomWidth: KALIN, borderRightWidth: KALIN, borderBottomRightRadius: YAY },
];

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  ortala: { textAlign: "center" },
  izin: { flex: 1, justifyContent: "center", gap: 12, paddingHorizontal: KENAR, paddingBottom: 60 },
  izinMetni: { textAlign: "center", marginBottom: 12 },
  bekle: { height: 60 },
  ust: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: KENAR, paddingBottom: 32 },
  yonerge: { flex: 1, textAlign: "center" },
  orta: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 60 },
  vizor: { width: "78%", maxWidth: 420 },
  kose: { position: "absolute", width: 52, height: 52, borderColor: RENK.vurgu },
  cizgi: { position: "absolute", top: 20, left: 14, right: 14, height: 4, borderRadius: 2, backgroundColor: RENK.vurgu },
  durumYeri: { height: 60, justifyContent: "flex-end" },
  durum: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 14, backgroundColor: RENK.vurgu },
  alt: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 32, paddingTop: 48 },
  altDugme: { width: 72, alignItems: "center", gap: 6 },
  altIkon: { width: 56, height: 56, borderRadius: 18 },
  deklansor: { width: 88, height: 88, padding: 5, borderRadius: 30, borderWidth: 4, borderColor: RENK.yazi },
  deklansorIc: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: RENK.vurgu },
  basili: { transform: [{ scale: 0.95 }] },
});
