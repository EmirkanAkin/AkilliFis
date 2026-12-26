import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, Linking, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UyariModal } from "../components/UyariModal";
import { fisiOku, gorseliHazirla, OkumaHatasi } from "../lib/fisOku";
import { useStore } from "../store/useStore";

export default function KameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const vizorBoyu = Math.min(420, height * 0.45);
  const [taramaCizgisi] = useState(() => new Animated.Value(0));
  const [izin, izinIste] = useCameraPermissions();
  const [flas, setFlas] = useState(false);
  const kamera = useRef<CameraView>(null);
  const iptal = useRef<AbortController | null>(null);
  const [durum, setDurum] = useState("");
  const [hata, setHata] = useState("");
  const mesgul = durum !== "";

  useEffect(() => {
    const git = (toValue: number) => Animated.timing(taramaCizgisi, { toValue, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([git(vizorBoyu - 50), git(0)]));
    dongu.start();
    return () => dongu.stop();
  }, [taramaCizgisi, vizorBoyu]);

  // Ekrandan çıkılırsa süren okumayı bırak.
  useEffect(() => () => iptal.current?.abort(), []);

  const isle = async (uri: string, en: number, boy: number) => {
    const denetim = new AbortController();
    iptal.current = denetim;
    try {
      setDurum("Fotoğraf hazırlanıyor…");
      const gorsel = await gorseliHazirla(uri, en, boy);
      if (denetim.signal.aborted) return;
      setDurum("Fiş okunuyor…");
      const taslak = await fisiOku(gorsel, denetim.signal);
      if (denetim.signal.aborted) return;
      useStore.getState().setTempFis(taslak);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/fisdogrulama");
    } catch (e) {
      if (denetim.signal.aborted) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setHata(e instanceof OkumaHatasi ? e.message : "Fotoğraf işlenemedi. Yeniden dene.");
    } finally {
      if (iptal.current === denetim) {
        iptal.current = null;
        setDurum("");
      }
    }
  };

  const vazgec = () => {
    iptal.current?.abort();
    iptal.current = null;
    setDurum("");
  };

  const galeridenSec = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Kırpma istemeyiz: uzun fişin üstü altı kesilmesin.
    const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    const secilen = sonuc.assets?.[0];
    if (secilen) await isle(secilen.uri, secilen.width, secilen.height);
  };

  const fotografCek = async () => {
    if (!kamera.current || mesgul) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDurum("Fotoğraf çekiliyor…");
    try {
      const foto = await kamera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
      await isle(foto.uri, foto.width, foto.height);
    } catch {
      setDurum("");
      setHata("Fotoğraf çekilemedi. Yeniden dene.");
    }
  };

  const elleEkle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHata("");
    router.replace("/manuelfis");
  };

  if (!izin) return <View style={styles.anaEkran} />;

  const hataPenceresi = (
    <UyariModal
      acik={hata !== ""}
      baslik="Fiş Okunamadı"
      mesaj={hata}
      kapat={() => setHata("")}
      butonlar={[{ metin: "Yeniden Dene", bas: () => setHata("") }, { metin: "Elle Ekle", bas: elleEkle, tur: "ana" }]}
    />
  );

  if (!izin.granted) {
    return (
      <View style={[styles.anaEkran, styles.izinEkrani]}>
        <Ionicons name="camera-outline" size={48} color="#1DB954" />
        <Text style={styles.izinBaslik}>Kamera izni gerekiyor</Text>
        <Text style={styles.izinMetin}>Fişi çekmek için izin ver ya da galerindeki bir fotoğrafı kullan.</Text>
        {mesgul ? (
          <>
            <ActivityIndicator color="#1DB954" size="large" />
            <Text style={styles.izinMetin}>{durum}</Text>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.izinButon} accessibilityRole="button" onPress={() => (izin.canAskAgain ? izinIste() : Linking.openSettings())}>
              <Text style={styles.izinButonMetin}>{izin.canAskAgain ? "İzin Ver" : "Ayarları Aç"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.izinButon, styles.izinButonSade]} accessibilityRole="button" onPress={galeridenSec}>
              <Text style={styles.izinButonMetin}>Galeriden Seç</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.izinButon, styles.izinButonSade]} accessibilityRole="button" onPress={elleEkle}>
              <Text style={styles.izinButonMetin}>Elle Ekle</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity accessibilityRole="button" onPress={() => (mesgul ? vazgec() : router.back())} hitSlop={12}>
          <Text style={styles.izinMetin}>Vazgeç</Text>
        </TouchableOpacity>
        {hataPenceresi}
      </View>
    );
  }

  return (
    <View style={styles.anaEkran}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={flas} ref={kamera} />

      <View style={[styles.ustBar, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity style={styles.ikonButon} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Kapat">
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.baslikKutu}>
          <Text style={styles.baslikMetin}>Fiş Tarayıcı</Text>
        </View>
        <TouchableOpacity style={styles.ikonButon} onPress={() => setFlas((f) => !f)} disabled={mesgul} accessibilityRole="switch" aria-checked={flas} accessibilityLabel="Işık">
          <Ionicons name={flas ? "flash" : "flash-off-outline"} size={22} color={flas ? "#1DB954" : "rgba(255, 255, 255, 0.7)"} />
        </TouchableOpacity>
      </View>

      <Text style={styles.bilgiMetin}>Fişin tamamı görünsün, yazılar net olsun</Text>

      <View style={[styles.vizorKapsayici, { width: width * 0.8, height: vizorBoyu }]}>
        <View style={[styles.kose, styles.koseSolUst]} />
        <View style={[styles.kose, styles.koseSagUst]} />
        <View style={[styles.kose, styles.koseSolAlt]} />
        <View style={[styles.kose, styles.koseSagAlt]} />
        {mesgul && <Animated.View style={[styles.lazerCizgi, { transform: [{ translateY: taramaCizgisi }] }]} />}
        {mesgul && (
          <View style={styles.rozetKapsayici} accessibilityLiveRegion="polite">
            <Text style={styles.rozetMetin}>{durum}</Text>
          </View>
        )}
      </View>

      <LinearGradient colors={["transparent", "rgba(0,0,0,0.8)", "#000000"]} style={[styles.altKontrolBari, { height: 130 + insets.bottom, paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity style={styles.yanButon} onPress={galeridenSec} disabled={mesgul} accessibilityRole="button" accessibilityLabel="Galeriden seç">
          <Ionicons name="image-outline" size={24} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.cekimButonu} activeOpacity={0.8} onPress={mesgul ? vazgec : fotografCek} accessibilityRole="button" accessibilityLabel={mesgul ? "Okumayı durdur" : "Fotoğraf çek"}>
          <View style={styles.cekimButonuIc}>
            {mesgul ? <Ionicons name="stop" size={28} color="#DC2626" /> : <Ionicons name="camera" size={28} color="#121212" />}
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.manuelButon} onPress={elleEkle} disabled={mesgul} accessibilityRole="button" accessibilityLabel="Elle ekle">
          <Ionicons name="create-outline" size={22} color="#1DB954" />
        </TouchableOpacity>
      </LinearGradient>
      {hataPenceresi}
    </View>
  );
}

const styles = StyleSheet.create({
  anaEkran: { flex: 1, backgroundColor: "#0A0A0A" },
  izinEkrani: { justifyContent: "center", alignItems: "center", padding: 28, gap: 14 },
  izinBaslik: { color: "white", fontSize: 20, fontWeight: "800" },
  izinMetin: { color: "rgba(255,255,255,0.65)", fontSize: 14, textAlign: "center", lineHeight: 21, marginBottom: 6 },
  izinButon: { backgroundColor: "#15803D", width: "100%", maxWidth: 320, minHeight: 50, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  izinButonSade: { backgroundColor: "rgba(255,255,255,0.1)" },
  izinButonMetin: { color: "white", fontSize: 15, fontWeight: "700" },
  ustBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    zIndex: 10,
  },
  ikonButon: {
    width: 44,
    height: 44,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  baslikKutu: {
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  baslikMetin: {
    color: "white",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  bilgiMetin: {
    color: "white",
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
    fontWeight: "500",
    textShadowColor: "black",
    textShadowRadius: 4,
  },
  vizorKapsayici: {
    alignSelf: "center",
    position: "relative",
    marginTop: 40,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 24,
  },
  kose: { position: "absolute", width: 30, height: 30, borderColor: "#1DB954" },
  koseSolUst: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 24,
  },
  koseSagUst: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 24,
  },
  koseSolAlt: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 24,
  },
  koseSagAlt: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 24,
  },
  lazerCizgi: {
    width: "90%",
    height: 3,
    backgroundColor: "#1DB954",
    alignSelf: "center",
    position: "absolute",
    top: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 10,
  },
  rozetKapsayici: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.5)",
  },
  rozetMetin: { color: "#1DB954", fontSize: 11, fontWeight: "700" },
  altKontrolBari: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  yanButon: {
    width: 52,
    height: 52,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  cekimButonu: {
    width: 84,
    height: 84,
    backgroundColor: "white",
    borderRadius: 42,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 6,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  cekimButonuIc: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  manuelButon: {
    width: 52,
    height: 52,
    backgroundColor: "rgba(29, 185, 84, 0.2)",
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.4)",
  },
});
