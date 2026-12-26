import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BaglantiNotu } from "../../components/BaglantiNotu";
import { FisSilModal } from "../../components/FisSilModal";
import { kategoriAdi } from "../../lib/kategoriler";
import { magazaHarfi, magazaRengi } from "../../lib/magaza";
import { paraOku, paraYaz } from "../../lib/para";
import { ayBasligi, gunAyYil } from "../../lib/tarih";
import { useStore, type Fis } from "../../store/useStore";

const kucult = (m: string) => m.toLocaleLowerCase("tr-TR");

export default function HarcamalarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);

  const [secilenFiltre, setSecilenFiltre] = useState("Tümü");
  const [aramaMetni, setAramaMetni] = useState("");
  const [silinecekFisId, setSilinecekFisId] = useState<string | null>(null);

  const kategoriSayilari = useMemo(() => {
    const sayilar: Record<string, number> = {};
    for (const f of tumFisler) sayilar[kategoriAdi(f.kategori)] = (sayilar[kategoriAdi(f.kategori)] ?? 0) + 1;
    return sayilar;
  }, [tumFisler]);
  const filtreListesi = ["Tümü", ...Object.keys(kategoriSayilari).sort((a, b) => a.localeCompare(b, "tr"))];
  // Seçili kategorinin son fişi silinirse "Tümü"ne döner.
  const aktifFiltre = kategoriSayilari[secilenFiltre] ? secilenFiltre : "Tümü";

  const sectionData = useMemo(() => {
    const aranan = kucult(aramaMetni.trim());
    const aylar = new Map<string, { title: string; toplam: number; data: Fis[] }>();
    for (const f of tumFisler) {
      const kategori = kategoriAdi(f.kategori);
      if (aktifFiltre !== "Tümü" && kategori !== aktifFiltre) continue;
      if (aranan && !kucult(`${f.magaza_adi} ${kategori}`).includes(aranan)) continue;
      const title = ayBasligi(f.tarih);
      const ay = aylar.get(title) ?? { title, toplam: 0, data: [] };
      ay.data.push(f);
      ay.toplam += paraOku(f.toplam_tutar) ?? 0;
      aylar.set(title, ay);
    }
    return [...aylar.values()];
  }, [tumFisler, aktifFiltre, aramaMetni]);

  if (!isFislerLoaded && tumFisler.length === 0) {
    return (
      <View
        style={[
          styles.anaEkranBos,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  if (tumFisler.length === 0) {
    return (
      <View style={[styles.anaEkranBos, { paddingTop: insets.top + 20 }]}>
        <View style={styles.baslikAlaniBos}>
          <Text style={styles.ustBaslikBos}>KAYITLAR</Text>
          <Text style={styles.anaBaslikBos}>Tüm Harcamalar</Text>
        </View>
        <View style={styles.ortaIcerikKapsayiciBos}>
          <View style={styles.devIkonDisHalkaBos}>
            <View style={styles.devIkonOrtaHalkaBos}>
              <View style={styles.devIkonIcDaireBos}>
                <Ionicons name="wallet-outline" size={32} color="#1DB954" />
              </View>
            </View>
          </View>
          <View style={styles.metinKapsayiciBos}>
            <Text style={styles.baslikMetniBos}>Henüz hiç fiş taranmamış</Text>
            <Text style={styles.aciklamaMetniBos}>
              Harcamalarını takip etmek için ilk fişini tara veya manuel ekle.
            </Text>
          </View>
          <View style={styles.butonlarKapsayiciBos}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push("/kamera")}
            >
              <LinearGradient
                colors={["#1DB954", "#15A043"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.anaButonBos}
              >
                <Ionicons name="scan-outline" size={20} color="white" />
                <Text style={styles.anaButonMetniBos}>Fiş Tara</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const renderItem = ({ item }: { item: Fis }) => {
    const markaRengi = magazaRengi(item.magaza_adi);

    return (
      <TouchableOpacity
        style={styles.harcamaOgesi}
        activeOpacity={0.7}
        onPress={() =>
          router.push({
            pathname: "/urundetay",
            params: { id: item.id },
          })
        }
        onLongPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          setSilinecekFisId(item.id);
        }}
      >
        <View style={[styles.ikonZemini, { backgroundColor: markaRengi }]}>
          <Text style={styles.ikonHarf}>
            {magazaHarfi(item.magaza_adi)}
          </Text>
        </View>
        <View style={styles.harcamaBilgi}>
          <Text style={styles.harcamaAd} numberOfLines={1}>
            {item.magaza_adi}
          </Text>
          <View style={styles.kategoriVeTarihKutusu}>
            <View style={styles.kategoriKutucuk}>
              <Text style={styles.kategoriKutucukMetin}>
                {kategoriAdi(item.kategori)}
              </Text>
            </View>
            <Text style={styles.harcamaTarihMetni}>{gunAyYil(item.tarih)}</Text>
          </View>
        </View>
        <View style={styles.fiyatVeOkKapsayici}>
          <Text style={styles.harcamaTutar}>
            -
            {paraYaz(item.toplam_tutar)} TL
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color="rgba(255,255,255,0.20)"
          />
        </View>
      </TouchableOpacity>
    );
  };

  const renderSectionHeader = ({ section: { title, toplam } }: any) => (
    <View style={styles.tarihSatiri}>
      <View style={styles.tarihSolGrup}>
        <View style={styles.tarihCizgisi} />
        <Text style={styles.tarihBaslik}>{title}</Text>
      </View>
      <View style={styles.tarihSagGrup}>
        <Ionicons
          name="trending-down-outline"
          size={12}
          color="rgba(255, 107, 107, 0.6)"
        />
        <Text style={styles.tarihToplamTutar}>
          {paraYaz(toplam)} TL
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.anaEkran, { paddingTop: insets.top + 20 }]}>
        {/* ÜST BİLGİLER */}
        <View style={{ paddingHorizontal: 20, marginBottom: 15 }}>
          <Text style={styles.ustBaslikBos}>KAYITLAR</Text>
          <View style={styles.headerKutusu}>
            <Text style={styles.sayfaBaslik}>Tüm Harcamalar</Text>
          </View>
        </View>

        <View style={styles.aramaKutusuKapsayici}>
          <Ionicons
            name="search-outline"
            size={18}
            color="rgba(255, 255, 255, 0.4)"
            style={styles.aramaIkoni}
          />
          <TextInput
            style={styles.aramaGirdisi}
            placeholder="Mağaza veya kategori ara..."
            placeholderTextColor="rgba(255, 255, 255, 0.3)"
            selectionColor="#1DB954"
            cursorColor="#1DB954"
            value={aramaMetni}
            onChangeText={setAramaMetni}
          />
          {aramaMetni.length > 0 && (
            <TouchableOpacity onPress={() => setAramaMetni("")}>
              <Ionicons
                name="close-circle"
                size={16}
                color="rgba(255, 255, 255, 0.3)"
              />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.kategoriKapsayici}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
          >
            {filtreListesi.map((kat) => {
              const isAktif = aktifFiltre === kat;
              const adet =
                kat === "Tümü" ? tumFisler.length : kategoriSayilari[kat];
              return (
                <TouchableOpacity
                  key={kat}
                  style={[styles.filtreHap, isAktif && styles.filtreHapAktif]}
                  activeOpacity={0.8}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSecilenFiltre(kat);
                  }}
                >
                  <Text
                    style={[
                      styles.filtreMetin,
                      isAktif && styles.filtreMetinAktif,
                    ]}
                  >
                    {kat}
                  </Text>
                  <View
                    style={[
                      styles.filtreRozet,
                      isAktif && styles.filtreRozetAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filtreRozetMetin,
                        isAktif && styles.filtreRozetMetinAktif,
                      ]}
                    >
                      {adet}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <BaglantiNotu />
        {sectionData.length === 0 ? (
          <Text
            style={{
              color: "rgba(255,255,255,0.4)",
              textAlign: "center",
              marginTop: 40,
            }}
          >
            Bu aramaya uygun kayıt bulunamadı.
          </Text>
        ) : (
          <SectionList
            sections={sectionData}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            contentContainerStyle={styles.listeAlani}
            showsVerticalScrollIndicator={false}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>

      <FisSilModal fisId={silinecekFisId} kapat={() => setSilinecekFisId(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  anaEkranBos: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
  },
  baslikAlaniBos: { gap: 4, marginBottom: 80 },
  ustBaslikBos: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: 4,
  },
  anaBaslikBos: { color: "white", fontSize: 24, fontWeight: "800" },
  ortaIcerikKapsayiciBos: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    marginTop: 20,
  },
  devIkonDisHalkaBos: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(29, 185, 84, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
  },
  devIkonOrtaHalkaBos: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(29, 185, 84, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  devIkonIcDaireBos: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  metinKapsayiciBos: { alignItems: "center", gap: 12, marginBottom: 40 },
  baslikMetniBos: { color: "white", fontSize: 20, fontWeight: "700" },
  aciklamaMetniBos: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
    maxWidth: 260,
    lineHeight: 22,
  },
  butonlarKapsayiciBos: {
    width: "100%",
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 16,
  },
  anaButonBos: {
    width: 280,
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  anaButonMetniBos: { color: "white", fontSize: 15, fontWeight: "700" },

  anaEkran: { flex: 1, backgroundColor: "#121212" },
  headerKutusu: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sayfaBaslik: { color: "white", fontSize: 22, fontWeight: "800" },

  aramaKutusuKapsayici: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  aramaIkoni: { marginRight: 8 },
  aramaGirdisi: { flex: 1, color: "white", fontSize: 14, fontWeight: "500" },

  kategoriKapsayici: { marginBottom: 20, height: 32 },
  filtreHap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  filtreHapAktif: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderColor: "rgba(29, 185, 84, 0.35)",
  },
  filtreMetin: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    fontWeight: "500",
  },
  filtreMetinAktif: { color: "#1DB954", fontWeight: "700" },
  filtreRozet: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  filtreRozetAktif: { backgroundColor: "rgba(29, 185, 84, 0.20)" },
  filtreRozetMetin: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 10,
    fontWeight: "600",
  },
  filtreRozetMetinAktif: { color: "#1DB954" },

  listeAlani: { paddingHorizontal: 20, paddingBottom: 40 },
  tarihSatiri: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  tarihSolGrup: { flexDirection: "row", alignItems: "center" },
  tarihCizgisi: {
    width: 4,
    height: 16,
    backgroundColor: "#1DB954",
    borderRadius: 2,
    marginRight: 8,
  },
  tarihBaslik: {
    color: "rgba(255, 255, 255, 0.50)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  tarihSagGrup: { flexDirection: "row", alignItems: "center", gap: 4 },
  tarihToplamTutar: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 12,
    fontWeight: "600",
  },

  harcamaOgesi: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    marginBottom: 10,
    minHeight: 68,
  },
  ikonZemini: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  ikonHarf: { color: "white", fontSize: 16, fontWeight: "800" },
  harcamaBilgi: { flex: 1, marginLeft: 12, justifyContent: "center" },
  harcamaAd: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  kategoriVeTarihKutusu: { flexDirection: "row", alignItems: "center", gap: 8 },
  kategoriKutucuk: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  kategoriKutucukMetin: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 10,
    fontWeight: "600",
  },
  harcamaTarihMetni: {
    color: "rgba(255, 255, 255, 0.3)",
    fontSize: 11,
    fontWeight: "500",
  },
  fiyatVeOkKapsayici: { flexDirection: "row", alignItems: "center", gap: 6 },
  harcamaTutar: {
    color: "rgba(255, 107, 107, 0.90)",
    fontSize: 14,
    fontWeight: "700",
  },

});
