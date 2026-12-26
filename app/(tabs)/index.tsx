import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BaglantiNotu } from "../../components/BaglantiNotu";
import { FisSilModal } from "../../components/FisSilModal";
import { GooglesizModal } from "../../components/GooglesizModal";
import { UyariModal } from "../../components/UyariModal";
import { GOOGLE_VAR, googleIleGir } from "../../lib/google";
import { ayOzeti } from "../../lib/istatistik";
import { kategoriAdi } from "../../lib/kategoriler";
import { magazaHarfi, magazaRengi } from "../../lib/magaza";
import { kurusla, paraKisa, paraOku, paraYaz } from "../../lib/para";
import { gunAy } from "../../lib/tarih";
import { useStore } from "../../store/useStore";

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  const insets = useSafeAreaInsets();
  const isim = useStore((d) => d.isim);
  const butce = useStore((d) => d.butce);
  const tumFisler = useStore((d) => d.tumFisler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);
  const [silinecekFisId, setSilinecekFisId] = useState<string | null>(null);

  // 2.2.0'dan önce kurulum yapanlar, Google bağlamamanın sonucunu bir kez burada görür.
  const googleSor = useStore((d) => GOOGLE_VAR && d.uid !== null && !d.googleBagli && !d.googlesizBilgi);
  const [baglaniyor, setBaglaniyor] = useState(false);
  const [googleHata, setGoogleHata] = useState(false);
  const googleGec = () => useStore.getState().profilYaz({ googlesizBilgi: true });
  const googleBagla = async () => {
    setBaglaniyor(true);
    try {
      if (await googleIleGir()) googleGec();
    } catch {
      googleGec();
      setGoogleHata(true);
    } finally {
      setBaglaniyor(false);
    }
  };

  const ozet = ayOzeti(tumFisler);
  const butceSayi = paraOku(butce) ?? 0;
  const dolulukYuzdesi = butceSayi > 0 ? (ozet.buAy / butceSayi) * 100 : 0;
  const kalanPara = kurusla(butceSayi - ozet.buAy);

  // Karşılaştırma geçen ayın aynı gününe kadardır.
  const [harcamaFarkiMetni, harcamaFarkiIkon, harcamaFarkiRenk] = (
    {
      yok: ["Geçen ay bu tarihte kayıt yok", "remove-outline", "rgba(255, 255, 255, 0.50)"],
      fazla: [`Geçen ayın aynı gününe göre ${paraYaz(ozet.fark)} TL fazla`, "trending-up", "#FF6B6B"],
      az: [`Geçen ayın aynı gününe göre ${paraYaz(-ozet.fark)} TL az`, "trending-down", "#1DB954"],
      esit: ["Geçen ay bugünle aynı", "remove-outline", "#1DB954"],
    } as const
  )[ozet.durum];

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  const navigasyonYap = (rota: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(rota);
  };

  if (!isFislerLoaded && tumFisler.length === 0) {
    return (
      <View
        style={[
          styles.doluAnaEkran,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={styles.doluAnaEkran}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.ustBilgiKutusu, { paddingTop: insets.top + 20 }]}>
          <View>
            <Text style={styles.merhabaYazisi}>MERHABA</Text>
            <Text style={styles.isimYazisi}>{isim} 👋</Text>
          </View>
        </View>

        <LinearGradient
          colors={["#1A2A1A", "#1E3A2E", "#1A2820"]}
          style={styles.butceKarti}
        >
          <Text style={styles.kartBaslik}>TOPLAM HARCAMA (BU AY)</Text>
          <View style={styles.paraKutusu}>
            <Text style={styles.paraMiktari}>
              {paraYaz(ozet.buAy)}
            </Text>
            <Text style={styles.paraBirimi}>TL</Text>
          </View>
          <Text style={styles.altAciklama}>Bu ay harcanan toplam tutar</Text>
          <View style={styles.progresMetinKutusu}>
            <Text
              style={[
                styles.progresYuzde,
                {
                  color:
                    dolulukYuzdesi > 100
                      ? "#FF4B4B"
                      : "rgba(255, 255, 255, 0.50)",
                },
              ]}
            >
              {dolulukYuzdesi > 100 ? "BÜTÇE AŞILDI" : "KULLANILAN BÜTÇE"} %
              {Math.round(dolulukYuzdesi)}
            </Text>
            <Text style={styles.progresLimit}>{paraKisa(butce)} TL bütçe</Text>
          </View>
          <View style={styles.cubukZemin}>
            <View
              style={[
                styles.cubukDolgu,
                {
                  width: `${dolulukYuzdesi > 100 ? 100 : dolulukYuzdesi}%`,
                  backgroundColor: dolulukYuzdesi > 100 ? "#FF4B4B" : "#1DB954",
                },
              ]}
            />
          </View>
          <View style={styles.istatistikKutusu}>
            <View style={styles.istatistikOgesi}>
              <Ionicons
                name={harcamaFarkiIkon}
                size={16}
                color={harcamaFarkiRenk}
              />
              <Text
                style={[styles.istatistikYazisi, { color: harcamaFarkiRenk }]}
              >
                {harcamaFarkiMetni}
              </Text>
            </View>
            <View style={styles.istatistikOgesi}>
              <Ionicons
                name={kalanPara >= 0 ? "wallet-outline" : "trending-down"}
                size={16}
                color={kalanPara >= 0 ? "rgba(255,255,255,0.5)" : "#FF4B4B"}
              />
              <Text
                style={[
                  styles.istatistikYazisi,
                  {
                    color: kalanPara >= 0 ? "rgba(255,255,255,0.5)" : "#FF4B4B",
                  },
                ]}
              >
                {kalanPara >= 0
                  ? `${paraYaz(kalanPara)} TL kaldı`
                  : `Bütçe ${paraYaz(-kalanPara)} TL aşıldı`}
              </Text>
            </View>
          </View>
        </LinearGradient>

        <BaglantiNotu />

        <View style={styles.butonlarSatiri}>
          <TouchableOpacity
            style={styles.butonGrup}
            activeOpacity={0.7}
            onPress={() => navigasyonYap("/kamera")}
          >
            <LinearGradient
              colors={["rgba(29, 185, 84, 0.25)", "rgba(29, 185, 84, 0.1)"]}
              style={styles.yuvarlakButon}
            >
              <Ionicons name="camera-outline" size={26} color="#1DB954" />
            </LinearGradient>
            <Text style={styles.butonMetni}>Harcama Ekle</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.butonGrup}
            activeOpacity={0.7}
            onPress={() => navigasyonYap("/harcamalar")}
          >
            <View style={styles.yuvarlakButonSiyah}>
              <Ionicons
                name="time-outline"
                size={24}
                color="rgba(255,255,255,0.8)"
              />
            </View>
            <Text style={styles.butonMetni}>Geçmişi Gör</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.butonGrup}
            activeOpacity={0.7}
            onPress={() => navigasyonYap("/analiz")}
          >
            <View style={styles.yuvarlakButonSiyah}>
              <Ionicons
                name="pie-chart-outline"
                size={24}
                color="rgba(255,255,255,0.8)"
              />
            </View>
            <Text style={styles.butonMetni}>Analiz</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listeBaslikSatiri}>
          <Text style={styles.listeBasligi}>Son Harcamalar</Text>
          {tumFisler.length > 0 && (
            <TouchableOpacity
              style={styles.tumuButonu}
              activeOpacity={0.6}
              onPress={() => navigasyonYap("/harcamalar")}
            >
              <Text style={styles.tumuMetin}>Tümü</Text>
              <Ionicons name="chevron-forward" size={14} color="#1DB954" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.listeKutusu}>
          {tumFisler.length === 0 ? (
            <View style={styles.anasayfaBosDurumKapsayici}>
              <View style={styles.devIkonDisHalkaBos}>
                <View style={styles.devIkonOrtaHalkaBos}>
                  <View style={styles.devIkonIcDaireBos}>
                    <Ionicons name="scan-outline" size={28} color="#1DB954" />
                  </View>
                </View>
              </View>
              <Text style={styles.baslikMetniBos}>
                Harika bir başlangıç yap!
              </Text>
              <Text style={styles.aciklamaMetniBos}>
                Henüz hiç harcama kaydın yok. İlk fişini tarayarak bütçeni
                kontrol altına al.
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigasyonYap("/kamera")}
              >
                <LinearGradient
                  colors={["#1DB954", "#15A043"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.anaButonBos}
                >
                  <Ionicons name="camera" size={20} color="white" />
                  <Text style={styles.anaButonMetniBos}>İlk Fişini Tara</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            tumFisler.slice(0, 5).map((item) => {
              const markaRengi = magazaRengi(item.magaza_adi);

              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.harcamaOgesi}
                  activeOpacity={0.7}
                  onPress={() =>
                    navigasyonYap({
                      pathname: "/urundetay",
                      params: { id: item.id },
                    })
                  }
                  onLongPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    setSilinecekFisId(item.id);
                  }}
                >
                  <View
                    style={[styles.ikonZemini, { backgroundColor: markaRengi }]}
                  >
                    <Text style={styles.ikonHarf}>
                      {magazaHarfi(item.magaza_adi)}
                    </Text>
                  </View>

                  <View style={styles.harcamaBilgi}>
                    <Text style={styles.harcamaAd} numberOfLines={1}>
                      {item.magaza_adi}
                    </Text>
                    <Text style={styles.harcamaKategori}>
                      {kategoriAdi(item.kategori)} · {gunAy(item.tarih)}
                    </Text>
                  </View>

                  <View style={styles.harcamaSagTaraf}>
                    <Text style={styles.harcamaTutar}>
                      -
                      {paraYaz(item.toplam_tutar)} TL
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color="rgba(255, 255, 255, 0.40)"
                    />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      <FisSilModal fisId={silinecekFisId} kapat={() => setSilinecekFisId(null)} />
      <GooglesizModal acik={googleSor} mesgul={baglaniyor} bagla={googleBagla} gec={googleGec} />
      <UyariModal acik={googleHata} ikon="information-circle" renk="#F59E0B" baslik="Google ile giriş" mesaj="Google hesabına bağlanılamadı. Profil sayfasından yeniden deneyebilirsin." kapat={() => setGoogleHata(false)} butonlar={[{ metin: "Tamam", bas: () => setGoogleHata(false) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  doluAnaEkran: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
  },
  ustBilgiKutusu: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  merhabaYazisi: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  isimYazisi: { color: "white", fontSize: 24, fontWeight: "700" },
  butceKarti: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.20)",
    padding: 24,
  },
  kartBaslik: {
    color: "rgba(255, 255, 255, 0.50)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  paraKutusu: { flexDirection: "row", alignItems: "baseline", marginBottom: 4 },
  paraMiktari: { color: "white", fontSize: 38, fontWeight: "800" },
  paraBirimi: {
    color: "rgba(255, 255, 255, 0.60)",
    fontSize: 20,
    marginLeft: 6,
  },
  altAciklama: {
    color: "rgba(255, 255, 255, 0.35)",
    fontSize: 12,
    marginBottom: 24,
  },
  progresMetinKutusu: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progresYuzde: {
    color: "rgba(255, 255, 255, 0.50)",
    fontSize: 11,
    letterSpacing: 1,
  },
  progresLimit: { color: "#1DB954", fontSize: 11, fontWeight: "600" },
  cubukZemin: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.10)",
    borderRadius: 3,
    overflow: "hidden",
  },
  cubukDolgu: { height: "100%", borderRadius: 3 },
  istatistikKutusu: { flexDirection: "row", flexWrap: "wrap", marginTop: 16, columnGap: 16, rowGap: 8 },
  istatistikOgesi: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  istatistikYazisi: {
    color: "rgba(255, 255, 255, 0.50)",
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },

  butonlarSatiri: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 30,
  },
  butonGrup: { alignItems: "center", gap: 8, flex: 1 },
  yuvarlakButon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.35)",
  },
  yuvarlakButonSiyah: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  butonMetni: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 11,
    fontWeight: "500",
  },

  listeBaslikSatiri: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  listeBasligi: { color: "white", fontSize: 18, fontWeight: "700" },
  tumuButonu: { flexDirection: "row", alignItems: "center", gap: 2 },
  tumuMetin: { color: "#1DB954", fontSize: 14, fontWeight: "500" },
  listeKutusu: { gap: 12 },

  anasayfaBosDurumKapsayici: {
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: "center",
    marginTop: 10,
  },
  devIkonDisHalkaBos: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(29, 185, 84, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  devIkonOrtaHalkaBos: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(29, 185, 84, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  devIkonIcDaireBos: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  baslikMetniBos: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  aciklamaMetniBos: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 13,
    fontWeight: "400",
    textAlign: "center",
    maxWidth: 240,
    lineHeight: 20,
    marginBottom: 24,
  },
  anaButonBos: {
    width: 200,
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  anaButonMetniBos: { color: "white", fontSize: 14, fontWeight: "700" },

  harcamaOgesi: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  ikonZemini: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  ikonHarf: { color: "white", fontSize: 16, fontWeight: "800" },
  harcamaBilgi: { flex: 1, marginLeft: 12, justifyContent: "center", gap: 2 },
  harcamaAd: { color: "white", fontSize: 14, fontWeight: "600" },
  harcamaKategori: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 12,
    fontWeight: "500",
  },
  harcamaSagTaraf: { alignItems: "flex-end", justifyContent: "center", gap: 2 },
  harcamaTutar: { color: "white", fontSize: 14, fontWeight: "700" },

});
