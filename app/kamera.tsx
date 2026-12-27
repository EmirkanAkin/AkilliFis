import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FotoBilgisi } from "../components/fis/FotoBilgisi";
import { Dugme, IkonDugme, UstBar, Yazi, titret } from "../components/ortak/arayuz";
import { UyariModal } from "../components/ortak/UyariModal";
import { useGeri } from "../lib/geri";
import { TOPLU_EN_COK } from "../lib/paylasim";
import { KENAR, RENK } from "../lib/tema";
import { cekimleriEkle } from "../lib/veri/cekimler";
import { useStore } from "../lib/veri/useStore";

export default function Kamera() {
  const router = useRouter();
  const geri = useGeri();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [izin, izinIste] = useCameraPermissions();
  const [isik, setIsik] = useState(false);
  const kamera = useRef<CameraView>(null);
  const bekleyen = useStore((d) => d.kuyruk.length);
  const [durum, setDurum] = useState("");
  const [hata, setHata] = useState("");
  /** Hata olsa da sıraya giren fotoğraflar var; pencere kapanınca listeye gidilir. */
  const [alinan, setAlinan] = useState(0);
  const mesgul = durum !== "";
  const vizorBoyu = height * 0.54;

  // Fotoğraf hazırlanırken ekrandan çıkılırsa fiş sıraya girmez.
  const acik = useRef(true);
  useEffect(() => { acik.current = true; return () => { acik.current = false; }; }, []);

  /** Fotoğraflar telefonda sıraya girer ve arkada okunur. Tek fiş çekildiyse okunması izlenir. */
  const ekle = async (urilar: string[]) => {
    setDurum(urilar.length > 1 ? "Fotoğraflar hazırlanıyor" : "Fotoğraf hazırlanıyor");
    const { idler, hata } = await cekimleriEkle(urilar.map((uri) => ({ uri })), () => acik.current);
    if (!acik.current) return;
    setAlinan(idler.length);
    if (hata) setHata(hata);
    else if (idler.length === 1) router.replace({ pathname: "/cekim", params: { id: idler[0] } });
    else router.replace("/bekleyenler");
  };

  const galeridenSec = async () => {
    try {
      // Kırpma istemeyiz: uzun fişin üstü altı kesilmesin.
      const { assets } = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsMultipleSelection: true, selectionLimit: TOPLU_EN_COK });
      if (assets?.length) await ekle(assets.slice(0, TOPLU_EN_COK).map((a) => a.uri));
    } catch {
      setHata("Fotoğraf açılamadı. Başka bir fotoğraf dene.");
    } finally {
      setDurum("");
    }
  };

  const fotografCek = async () => {
    if (!kamera.current || mesgul) return;
    setDurum("Fotoğraf çekiliyor");
    try {
      const { uri } = await kamera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      if (acik.current) await ekle([uri]);
    } catch {
      setHata("Fotoğraf çekilemedi. Yeniden dene.");
    } finally {
      setDurum("");
    }
  };

  const elleEkle = () => router.replace("/manuelfis");
  const hatayiKapat = () => { setHata(""); if (alinan) router.replace("/bekleyenler"); };

  const pencereler = (
    <>
      <FotoBilgisi kapat={geri} elle={elleEkle} />
      <UyariModal acik={hata !== ""} baslik="Fotoğraf alınamadı" mesaj={hata} kapat={hatayiKapat} butonlar={[{ metin: "Tamam", bas: hatayiKapat }]} />
    </>
  );

  if (!izin) return <View style={s.ekran} />;

  if (!izin.granted) {
    return (
      <View style={s.ekran}>
        <UstBar baslik="Fiş tara" ikon="kapat" geri={geri} />
        <View style={s.izin}>
          <Yazi boy={24} kalin="baslik" style={s.ortala}>Kamera izni gerekiyor</Yazi>
          <Yazi boy={16} renk={RENK.soluk} style={s.izinMetni}>Fişi çekmek için izin ver ya da galerindeki bir fotoğrafı kullan.</Yazi>
          <Dugme metin={izin.canAskAgain ? "İzin ver" : "Ayarları aç"} tur="vurgu" boy="buyuk" bas={() => { if (izin.canAskAgain) izinIste(); else Linking.openSettings(); }} />
          <Dugme metin="Galeriden seç" ikon="galeri" boy="buyuk" bas={galeridenSec} />
          <Dugme metin="Elle ekle" ikon="kalem" boy="buyuk" bas={elleEkle} />
        </View>
        {pencereler}
      </View>
    );
  }

  return (
    <View style={s.ekran}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={isik} ref={kamera} />
      <LinearGradient colors={["rgba(10,11,10,0.85)", "rgba(10,11,10,0)"]} style={[s.ust, { paddingTop: top + 12 }]}>
        <View style={s.ustSatir}>
          <IkonDugme ad="kapat" etiket="Kapat" bas={geri} zemin={KAPLAMA} />
          <Yazi boy={16} kalin="kalin" style={s.yonerge}>Fişin tamamı görünsün</Yazi>
          <IkonDugme ad="isik" etiket={isik ? "Işığı kapat" : "Işığı aç"} bas={() => setIsik((x) => !x)} pasif={mesgul} renk={isik ? RENK.vurguUstu : RENK.yazi} zemin={isik ? RENK.vurgu : KAPLAMA} />
        </View>
        {bekleyen > 0 && <Dugme metin={`${bekleyen} fiş bekliyor`} ikon="liste" boy="kucuk" pasif={mesgul} bas={() => router.replace("/bekleyenler")} />}
      </LinearGradient>

      <View style={s.orta} pointerEvents="none">
        <View style={[s.vizor, { height: vizorBoyu }]}>
          {KOSELER.map((kose, i) => <View key={i} style={[s.kose, kose]} />)}
        </View>
        <View style={s.durumYeri} accessibilityLiveRegion="polite">
          {mesgul && <View style={s.durum}><Yazi boy={16} kalin="kalin" renk={RENK.vurguUstu}>{durum}</Yazi></View>}
        </View>
      </View>

      <LinearGradient colors={["rgba(10,11,10,0)", "rgba(10,11,10,0.92)"]} style={[s.alt, { paddingBottom: bottom + 22 }]}>
        <AltDugme ad="galeri" metin="Galeri" bas={galeridenSec} pasif={mesgul} />
        <Pressable accessibilityRole="button" accessibilityLabel="Fotoğraf çek" aria-disabled={mesgul} disabled={mesgul} onPress={() => { titret(); fotografCek(); }} style={({ pressed }) => [s.deklansor, mesgul && s.pasif, pressed && s.basili]}>
          <View style={s.deklansorIc} />
        </Pressable>
        <AltDugme ad="kalem" metin="Elle ekle" bas={elleEkle} pasif={mesgul} />
      </LinearGradient>
      {pencereler}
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
  ust: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 1, alignItems: "center", gap: 10, paddingHorizontal: KENAR, paddingBottom: 32 },
  ustSatir: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 12 },
  yonerge: { flex: 1, textAlign: "center" },
  orta: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 60 },
  vizor: { width: "78%", maxWidth: 420 },
  kose: { position: "absolute", width: 52, height: 52, borderColor: RENK.vurgu },
  durumYeri: { height: 60, justifyContent: "flex-end" },
  durum: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 14, backgroundColor: RENK.vurgu },
  alt: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 32, paddingTop: 48 },
  altDugme: { width: 72, alignItems: "center", gap: 6 },
  altIkon: { width: 56, height: 56, borderRadius: 18 },
  deklansor: { width: 88, height: 88, padding: 5, borderRadius: 30, borderWidth: 4, borderColor: RENK.yazi },
  pasif: { opacity: 0.5 },
  deklansorIc: { flex: 1, borderRadius: 21, backgroundColor: RENK.vurgu },
  basili: { transform: [{ scale: 0.95 }] },
});
