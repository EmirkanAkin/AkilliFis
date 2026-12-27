import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FotoEkrani } from "../components/fis/FotoEkrani";
import { Dugme, IkonDugme, UstBar, Yazi, titret } from "../components/ortak/arayuz";
import { Ikon } from "../components/ortak/Ikon";
import { UyariModal } from "../components/ortak/UyariModal";
import { useGeri } from "../lib/geri";
import { fisiOku, fotoyuHazirla } from "../lib/veri/fisOku";
import { OkumaHatasi } from "../lib/veri/hata";
import { KENAR, RENK } from "../lib/tema";
import { taslakVar, type Foto } from "../lib/veri/taslak";
import { useStore } from "../lib/veri/useStore";

export default function Kamera() {
  const router = useRouter();
  const geri = useGeri();
  const { oku: hemenOku } = useLocalSearchParams<{ oku?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [izin, izinIste] = useCameraPermissions();
  const [isik, setIsik] = useState(false);
  const kamera = useRef<CameraView>(null);
  const iptal = useRef<AbortController | null>(null);
  const foto = useStore((d) => d.foto);
  const fotoBilgisi = useStore((d) => d.fotoBilgisi);
  const { setFoto, setTempFis, taslagiTemizle, profilYaz } = useStore.getState();
  const [taslakSor, setTaslakSor] = useState(() => taslakVar(useStore.getState().tempFis));
  const [durum, setDurum] = useState("");
  const [hata, setHata] = useState("");
  const mesgul = durum !== "";
  const vizorBoyu = height * 0.54;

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

  const oku = async (denetim: AbortController, okunacak: Foto) => {
    setHata("");
    try {
      setDurum(okunacak.pdf ? "PDF hazırlanıyor" : "Fotoğraf hazırlanıyor");
      const gorsel = await fotoyuHazirla(okunacak);
      if (denetim.signal.aborted) return;
      setDurum("Birkaç saniye sürebilir");
      const taslak = await fisiOku(gorsel, denetim.signal);
      if (denetim.signal.aborted) return;
      setTempFis(taslak);
      setFoto(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/fisdogrulama");
    } catch (e) {
      if (denetim.signal.aborted) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setHata(e instanceof OkumaHatasi ? e.message : `${okunacak.pdf ? "PDF" : "Fotoğraf"} açılamadı. Yeni bir fotoğraf çek.`);
    }
  };
  /** Fotoğraf okunana kadar telefonda durur; internet yoksa sonra yeniden okutulur. */
  const isle = async (denetim: AbortController, uri: string, en: number, boy: number) => {
    if (denetim.signal.aborted) return;
    const yeni = { uri, en, boy };
    setFoto(yeni);
    await oku(denetim, yeni);
  };
  const yenidenOku = async () => {
    if (!foto || mesgul) return;
    const denetim = baslat();
    await oku(denetim, foto);
    bitir(denetim);
  };

  // Paylaşılan fiş, sorulacak bir şey kalmayınca kendiliğinden okunur.
  const basladi = useRef(false);
  const paylasimiOku = useEffectEvent(yenidenOku);
  useEffect(() => {
    if (!hemenOku || basladi.current || !fotoBilgisi || taslakSor) return;
    basladi.current = true;
    paylasimiOku();
  }, [hemenOku, fotoBilgisi, taslakSor]);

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

  // Fotoğraf, harcama elle kaydedilince silinir; vazgeçilirse durur.
  const elleEkle = () => router.replace({ pathname: "/manuelfis", params: foto ? { fotodan: "1" } : {} });

  const pencereler = (
    <>
      <UyariModal
        acik={!fotoBilgisi}
        baslik="Fotoğraf nereye gidiyor?"
        mesaj={"Fişini okuması için fotoğrafı ya da PDF'i Google'ın yapay zekâ servisine yolluyoruz. Biz saklamıyoruz, ama Google hizmetini geliştirmek için inceleyebilir. Üstünde kimlik ya da kart bilgisi olan fişi çekme.\n\nAyrıntısı Profil'deki Gizlilik sayfasında."}
        kapat={geri}
        butonlar={[{ metin: "Elle ekle", bas: elleEkle }, { metin: "Anladım", bas: () => profilYaz({ fotoBilgisi: true }), ana: true }]}
      />
      <UyariModal
        acik={fotoBilgisi && taslakSor}
        baslik="Kaydetmediğin bir fiş var"
        mesaj="Yeni fiş çekmeden önce onu kontrol edip kaydedebilirsin."
        altAlta
        kapat={geri}
        butonlar={[{ metin: "Kontrol et", bas: () => router.replace("/fisdogrulama"), ana: true }, { metin: "Onu sil, yenisini çek", bas: () => { taslagiTemizle(); setTaslakSor(false); } }]}
      />
      <UyariModal acik={hata !== "" && !foto} baslik="Fotoğraf alınamadı" mesaj={hata} kapat={() => setHata("")} butonlar={[{ metin: "Tamam", bas: () => setHata("") }]} />
    </>
  );

  if (foto) {
    return (
      <>
        <FotoEkrani foto={foto} durum={durum} hata={hata} kapat={geri} durdur={vazgec} oku={yenidenOku} yeni={() => { setHata(""); setFoto(null); }} elle={elleEkle} />
        {pencereler}
      </>
    );
  }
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
        <IkonDugme ad="kapat" etiket="Kapat" bas={geri} zemin={KAPLAMA} />
        <Yazi boy={16} kalin="kalin" style={s.yonerge}>Fişin tamamı görünsün</Yazi>
        <IkonDugme ad="isik" etiket={isik ? "Işığı kapat" : "Işığı aç"} bas={() => setIsik((x) => !x)} pasif={mesgul} renk={isik ? RENK.vurguUstu : RENK.yazi} zemin={isik ? RENK.vurgu : KAPLAMA} />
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
        <Pressable accessibilityRole="button" accessibilityLabel={mesgul ? "Okumayı durdur" : "Fotoğraf çek"} onPress={() => { titret(); if (mesgul) vazgec(); else fotografCek(); }} style={({ pressed }) => [s.deklansor, pressed && s.basili]}>
          <View style={s.deklansorIc}>{mesgul && <Ikon ad="dur" boy={34} renk={RENK.vurguUstu} kalinlik={2.4} />}</View>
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
  ust: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: KENAR, paddingBottom: 32 },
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
  deklansorIc: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: RENK.vurgu },
  basili: { transform: [{ scale: 0.95 }] },
});
