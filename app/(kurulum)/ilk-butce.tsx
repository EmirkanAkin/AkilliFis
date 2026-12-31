import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Dugme, Girdi } from "@/components/ortak/arayuz";
import { Kurulum } from "@/components/giris/Kurulum";
import { UyariModal } from "@/components/ortak/UyariModal";
import { hesapKur } from "@/lib/veri/oturum";
import { paraGirdi, paraKisa, paraOku } from "@/lib/hesap/para";

const HAZIR = [10_000, 20_000, 40_000].map(paraKisa);

export default function IlkGirisButce() {
  const router = useRouter();
  const { isim } = useLocalSearchParams<{ isim: string }>();
  const [butce, setButce] = useState(HAZIR[1]);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");

  const basla = async () => {
    setKaydediliyor(true);
    try {
      await hesapKur(isim?.trim() || "Kullanıcı", butce);
      router.dismissAll();
      router.replace("/(tabs)");
    } catch {
      setHata("Hesabın oluşturulamadı. İnternet bağlantını kontrol edip yeniden dene.");
    } finally {
      setKaydediliyor(false);
    }
  };

  return (
    <Kurulum
      adim={2}
      baslik="Ayda ne kadar harcamak istersin?"
      metin="Ne kadar kaldığını ana sayfada görürsün. İstediğin zaman değiştirebilirsin."
      alt={<Dugme metin="Başla" tur="vurgu" boy="buyuk" pasif={(paraOku(butce) ?? 0) <= 0} mesgul={kaydediliyor} bas={basla} />}
    >
      <Girdi etiket="Aylık bütçe" value={butce} onChangeText={(t) => setButce((eski) => paraGirdi(t, eski))} keyboardType="decimal-pad" maxLength={14} placeholder="0" birim="TL" style={s.buyuk} />
      <View style={s.hazir}>
        {HAZIR.map((tutar) => <Dugme key={tutar} metin={`${tutar} TL`} tur={butce === tutar ? "vurgu" : "panel"} bas={() => setButce(tutar)} style={s.secenek} />)}
      </View>
      <UyariModal acik={hata !== ""} baslik="Bağlantı yok" mesaj={hata} kapat={() => setHata("")} butonlar={[{ metin: "Tamam", bas: () => setHata("") }]} />
    </Kurulum>
  );
}

const s = StyleSheet.create({
  buyuk: { minHeight: 72, fontSize: 34 },
  hazir: { flexDirection: "row", gap: 8, marginTop: -12 },
  secenek: { flex: 1, paddingHorizontal: 4 },
});
