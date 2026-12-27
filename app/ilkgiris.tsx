import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard } from "react-native";

import { Dugme, Girdi } from "../components/ortak/arayuz";
import { GooglesizModal } from "../components/giris/GooglesizModal";
import { Kurulum } from "../components/giris/Kurulum";
import { UyariModal } from "../components/ortak/UyariModal";
import { GOOGLE_VAR, googleIleGir } from "../lib/veri/google";
import { profiliGetir } from "../lib/veri/oturum";
import { useStore } from "../lib/veri/useStore";

export default function IlkGiris() {
  const router = useRouter();
  const [isim, setIsim] = useState("");
  const googleBagli = useStore((d) => d.googleBagli);
  const [googlesizAcik, setGooglesizAcik] = useState(false);
  const [giriyor, setGiriyor] = useState(false);
  // Bütün veriler silindi ama Google bağlantısı silinemediyse kullanıcı bunu burada öğrenir.
  const { kaldi } = useLocalSearchParams<{ kaldi?: string }>();
  const [bilgi, setBilgi] = useState(kaldi ? "Fişlerin ve profilin silindi ama Google bağlantın silinemedi. Tamamen kaldırmak için aynı hesapla girip Profil'den bir kez daha sil." : "");

  const butceyeGec = () => {
    setGooglesizAcik(false);
    useStore.getState().profilYaz({ googlesizBilgi: true });
    router.push({ pathname: "/ilkgiris-butce", params: { isim: isim.trim() } });
  };
  const devamEt = () => {
    if (!isim.trim()) return;
    Keyboard.dismiss();
    if (GOOGLE_VAR && !googleBagli) setGooglesizAcik(true);
    else butceyeGec();
  };

  const googleBagla = async () => {
    setGiriyor(true);
    try {
      if (!(await googleIleGir())) return;
      setGooglesizAcik(false);
      // Hesapta eski kayıt varsa kuruluma gerek yok, doğrudan onlar açılır.
      if (await profiliGetir()) router.replace("/(tabs)");
      else butceyeGec();
    } catch {
      setGooglesizAcik(false);
      setBilgi("Google hesabına bağlanılamadı. Yeniden deneyebilir ya da Google'sız devam edebilirsin.");
    } finally {
      setGiriyor(false);
    }
  };
  const kayitlariGetir = async () => {
    setGiriyor(true);
    try {
      if (!(await googleIleGir())) return;
      if (await profiliGetir()) router.replace("/(tabs)");
      else setBilgi("Bu Google hesabında kayıt bulunamadı. Adını yazıp devam edersen yeni kayıtların bu hesaba eklenir.");
    } catch {
      setBilgi("Google hesabına girilemedi. İnternet bağlantını kontrol edip yeniden dene.");
    } finally {
      setGiriyor(false);
    }
  };

  return (
    <Kurulum
      adim={1}
      baslik="AkıllıFiş'e hoş geldin"
      metin="Fişinin fotoğrafını çek, paranın nereye gittiğini gör."
      alt={
        <>
          <Dugme metin="Devam et" tur="vurgu" boy="buyuk" pasif={!isim.trim()} bas={devamEt} />
          {GOOGLE_VAR && <Dugme metin="Kayıtlarım var, Google ile gir" boy="buyuk" mesgul={giriyor && !googlesizAcik} bas={kayitlariGetir} />}
        </>
      }
    >
      <Girdi etiket="Sana nasıl seslenelim?" value={isim} onChangeText={setIsim} placeholder="Adın" autoCapitalize="words" autoComplete="given-name" returnKeyType="done" maxLength={40} onSubmitEditing={devamEt} />
      <GooglesizModal acik={googlesizAcik} mesgul={giriyor} bagla={googleBagla} gec={butceyeGec} kapat={() => setGooglesizAcik(false)} />
      <UyariModal acik={bilgi !== ""} baslik="Google ile giriş" mesaj={bilgi} kapat={() => setBilgi("")} butonlar={[{ metin: "Tamam", bas: () => setBilgi("") }]} />
    </Kurulum>
  );
}
