import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KategoriSecici } from "../components/KategoriSecici";
import { TakvimModal } from "../components/TakvimModal";
import { UyariModal } from "../components/UyariModal";
import { fisKaydet } from "../lib/fisler";
import { mukerrerBul } from "../lib/istatistik";
import { kategoriStili } from "../lib/kategoriler";
import { kurusla, paraGirdi, paraOku, paraYaz } from "../lib/para";
import { gunAyYil, tarihYaz } from "../lib/tarih";
import { useStore } from "../store/useStore";

export default function ManuelEkleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const magazaRef = useRef<TextInput>(null);
  const miktarRef = useRef<TextInput>(null);

  const [yukleniyor, setYukleniyor] = useState(false);
  const [magaza, setMagaza] = useState("");
  const [miktar, setMiktar] = useState("");
  const [odaklananKutu, setOdaklananKutu] = useState<
    "magaza" | "miktar" | null
  >(null);

  const [takvimAcik, setTakvimAcik] = useState(false);
  const [tarih, setTarih] = useState(() => tarihYaz(new Date()));
  const [uyari, setUyari] = useState<"mukerrer" | "hata" | "sirada" | null>(null);

  const [kategori, setKategori] = useState("");
  const [aktifKategoriSecimi, setAktifKategoriSecimi] = useState<
    "fis" | "yeniUrun" | number | null
  >(null);

  const [urunler, setUrunler] = useState<
    { isim: string; fiyat: number; kategori: string }[]
  >([]);
  const [yeniUrunIsim, setYeniUrunIsim] = useState("");
  const [yeniUrunFiyat, setYeniUrunFiyat] = useState("");
  const [secilenUrunKategorisi, setYeniUrunKategori] = useState("");
  // Seçilmediyse ürün, fişin kategorisiyle başlar.
  const yeniUrunKategori = secilenUrunKategorisi || kategori || "Diğer";

  const kategoriSec = (secilen: string) => {
    if (aktifKategoriSecimi === "fis") setKategori(secilen);
    else if (aktifKategoriSecimi === "yeniUrun") setYeniUrunKategori(secilen);
    else setUrunler((l) => l.map((u, i) => (i === aktifKategoriSecimi ? { ...u, kategori: secilen } : u)));
  };
  const seciliKategori =
    aktifKategoriSecimi === "fis" ? kategori
      : aktifKategoriSecimi === "yeniUrun" ? yeniUrunKategori
        : aktifKategoriSecimi !== null ? urunler[aktifKategoriSecimi]?.kategori : undefined;

  /** Ürün listesi değişince toplamı ürünlerden yeniden hesaplar. */
  const urunleriYaz = (liste: typeof urunler) => {
    setUrunler(liste);
    setMiktar(liste.length ? paraYaz(liste.reduce((t, u) => t + u.fiyat, 0)) : "");
  };
  const yeniFiyat = paraOku(yeniUrunFiyat) ?? 0;
  const urunEklenir = yeniUrunIsim.trim() !== "" && yeniFiyat > 0;
  const yaziliUrunuKat = () => [...urunler, { isim: yeniUrunIsim.trim(), fiyat: yeniFiyat, kategori: yeniUrunKategori }];

  const urunEkle = () => {
    if (!urunEklenir) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    urunleriYaz(yaziliUrunuKat());
    setYeniUrunIsim("");
    setYeniUrunFiyat("");
    setYeniUrunKategori("");
  };
  const urunSil = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    urunleriYaz(urunler.filter((_, i) => i !== index));
  };

  const toplam = paraOku(miktar) ?? 0;
  const formDolu = magaza.trim() !== "" && toplam > 0 && tarih !== "" && kategori !== "";

  const kaydet = async (mukerrereRagmen = false) => {
    if (!formDolu || yukleniyor) return;
    if (!mukerrereRagmen && mukerrerBul(useStore.getState().tumFisler, { magaza, tarih, toplam })) {
      setUyari("mukerrer");
      return;
    }
    setUyari(null);
    setYukleniyor(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    try {
      const sonuc = await fisKaydet(
        { magaza, tarih, kategori, toplam: kurusla(toplam) },
        // Artıya basılmadan yazılı kalan ürün de kaybolmasın.
        (urunEklenir ? yaziliUrunuKat() : urunler).map((u) => ({ ad: u.isim, fiyat: u.fiyat, kategori: u.kategori })),
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (sonuc === "sirada") setUyari("sirada");
      else router.dismissTo("/(tabs)");
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setUyari("hata");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <View style={styles.anaEkran}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.ustBar, { paddingTop: insets.top + 16 }]}>
          <View style={styles.ikonBosluk} />
          <Text style={styles.sayfaBaslik}>Harcama Ekle</Text>
          <TouchableOpacity
            style={[styles.ikonButon, yukleniyor && { opacity: 0.4 }]}
            disabled={yukleniyor}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
          >
            <Ionicons
              name="close"
              size={24}
              color="rgba(255, 255, 255, 0.45)"
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.formKaydirmaAlani}
          contentContainerStyle={styles.formKapsayici}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.girdiGrubu}>
            <View style={styles.etiketSatir}>
              <Ionicons
                name="storefront-outline"
                size={14}
                color={
                  odaklananKutu === "magaza"
                    ? "#1DB954"
                    : "rgba(255, 255, 255, 0.45)"
                }
              />
              <Text
                style={[
                  styles.etiketMetin,
                  odaklananKutu === "magaza" && { color: "#1DB954" },
                ]}
              >
                Mağaza Adı
              </Text>
            </View>
            <Pressable
              style={[
                styles.standartInputZemin,
                odaklananKutu === "magaza" && styles.inputOdakli,
              ]}
              onPress={() => {
                magazaRef.current?.focus();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <TextInput
                ref={magazaRef}
                style={styles.standartInput}
                placeholder="Örn: Starbucks"
                placeholderTextColor="rgba(255, 255, 255, 0.30)"
                value={magaza}
                onChangeText={setMagaza}
                maxLength={80}
                onFocus={() => setOdaklananKutu("magaza")}
                onBlur={() => setOdaklananKutu(null)}
                selectionColor="#1DB954"
                autoCapitalize="words"
              />
            </Pressable>
          </View>

          <View style={styles.girdiGrubu}>
            <View style={styles.etiketSatir}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color="rgba(255, 255, 255, 0.45)"
              />
              <Text style={styles.etiketMetin}>Tarih</Text>
            </View>
            <TouchableOpacity
              style={styles.standartInputZemin}
              activeOpacity={0.7}
              onPress={() => {
                Keyboard.dismiss();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTakvimAcik(true);
              }}
            >
              <Text style={styles.standartInputMetni}>{gunAyYil(tarih)}</Text>
              <Ionicons
                name="calendar"
                size={16}
                color="rgba(255, 255, 255, 0.45)"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.girdiGrubu}>
            <View style={styles.etiketSatir}>
              <Ionicons
                name="pricetag-outline"
                size={14}
                color="rgba(255, 255, 255, 0.45)"
              />
              <Text style={styles.etiketMetin}>Fişin Genel Kategorisi</Text>
            </View>
            <TouchableOpacity
              style={styles.standartInputZemin}
              activeOpacity={0.7}
              onPress={() => {
                Keyboard.dismiss();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAktifKategoriSecimi("fis");
              }}
            >
              {kategori ? (
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Ionicons
                    name={kategoriStili(kategori).ikon}
                    size={16}
                    color={kategoriStili(kategori).renk}
                  />
                  <Text style={styles.standartInputMetni}>{kategori}</Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.standartInputMetni,
                    { color: "rgba(255, 255, 255, 0.30)" },
                  ]}
                >
                  Kategori seçin
                </Text>
              )}
              <Ionicons
                name="chevron-down"
                size={16}
                color="rgba(255, 255, 255, 0.45)"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.girdiGrubu}>
            <View style={styles.etiketSatir}>
              <Ionicons
                name="list-outline"
                size={14}
                color="rgba(255, 255, 255, 0.45)"
              />
              <Text style={styles.etiketMetin}>
                Ürün Kalemleri (İsteğe Bağlı)
              </Text>
            </View>

            {urunler.map((u, i) => (
              <View key={i} style={styles.urunKalemSatiri}>
                <TouchableOpacity
                  onPress={() => {
                    Keyboard.dismiss();
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setAktifKategoriSecimi(i);
                  }}
                  style={[
                    styles.kucukKategoriButon,
                    {
                      backgroundColor: `${kategoriStili(u.kategori).renk}26`,
                    },
                  ]}
                >
                  <Ionicons
                    name={kategoriStili(u.kategori).ikon}
                    size={16}
                    color={kategoriStili(u.kategori).renk}
                  />
                </TouchableOpacity>
                <View style={styles.urunKalemSol}>
                  <Text style={styles.urunKalemIsim}>{u.isim}</Text>
                </View>
                <Text style={styles.urunKalemFiyat}>{paraYaz(u.fiyat)} TL</Text>
                <TouchableOpacity
                  onPress={() => urunSil(i)}
                  style={styles.urunKalemSil}
                >
                  <Ionicons name="close" size={16} color="#FF6B6B" />
                </TouchableOpacity>
              </View>
            ))}

            <View style={styles.yeniUrunSatiri}>
              <TextInput
                style={[styles.standartInput, styles.yeniUrunInputIsim]}
                placeholder="Ürün adı"
                placeholderTextColor="rgba(255,255,255,0.2)"
                value={yeniUrunIsim}
                onChangeText={setYeniUrunIsim}
                maxLength={120}
                cursorColor="#1DB954"
              />
              <TextInput
                style={[styles.standartInput, styles.yeniUrunInputFiyat]}
                placeholder="Tutar"
                placeholderTextColor="rgba(255,255,255,0.2)"
                keyboardType="decimal-pad"
                value={yeniUrunFiyat}
                onChangeText={(t) => setYeniUrunFiyat((eski) => paraGirdi(t, eski))}
                onSubmitEditing={urunEkle}
                cursorColor="#1DB954"
              />
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setAktifKategoriSecimi("yeniUrun");
                }}
                style={[
                  styles.yeniUrunKategoriBtn,
                  {
                    borderColor:
                      kategoriStili(yeniUrunKategori).renk,
                    backgroundColor: `${kategoriStili(yeniUrunKategori).renk}15`,
                  },
                ]}
              >
                <Ionicons
                  name={
                    kategoriStili(yeniUrunKategori).ikon
                  }
                  size={20}
                  color={kategoriStili(yeniUrunKategori).renk}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.yeniUrunEkleBtn, !urunEklenir && { opacity: 0.4 }]}
                disabled={!urunEklenir}
                accessibilityRole="button"
                accessibilityLabel="Ürünü ekle"
                onPress={urunEkle}
              >
                <Ionicons name="add" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.girdiGrubu, { marginTop: 10 }]}>
            <View style={styles.etiketSatir}>
              <Ionicons
                name="wallet-outline"
                size={14}
                color={
                  odaklananKutu === "miktar"
                    ? "#1DB954"
                    : "rgba(255, 255, 255, 0.45)"
                }
              />
              <Text
                style={[
                  styles.etiketMetin,
                  odaklananKutu === "miktar" && { color: "#1DB954" },
                ]}
              >
                Toplam Tutar
              </Text>
            </View>
            <Pressable
              style={[
                styles.neonInputZemin,
                odaklananKutu === "miktar" && styles.inputOdakli,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                miktarRef.current?.focus();
              }}
            >
              <TextInput
                ref={miktarRef}
                style={styles.neonInput}
                placeholder="0,00"
                placeholderTextColor="rgba(255, 255, 255, 0.30)"
                keyboardType="decimal-pad"
                value={miktar}
                onChangeText={(t) => setMiktar((eski) => paraGirdi(t, eski))}
                onFocus={() => setOdaklananKutu("miktar")}
                onBlur={() => setOdaklananKutu(null)}
                selectionColor="#1DB954"
                maxLength={14}
              />
              <Text
                style={[
                  styles.paraBirimi,
                  odaklananKutu === "miktar" && { color: "#1DB954" },
                ]}
              >
                TL
              </Text>
            </Pressable>
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>

        <View
          style={[
            styles.altButonlarKapsayici,
            { paddingBottom: Math.max(20, insets.bottom + 10) },
          ]}
        >
          <TouchableOpacity
            style={[styles.kaydetButon, !formDolu && styles.kaydetButonPasif]}
            activeOpacity={0.8}
            onPress={() => kaydet()}
            disabled={!formDolu || yukleniyor}
          >
            {yukleniyor ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text
                style={[
                  styles.kaydetButonMetin,
                  !formDolu && styles.kaydetButonMetinPasif,
                ]}
              >
                Harcamayı Kaydet
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <TakvimModal acik={takvimAcik} tarih={tarih} sec={setTarih} kapat={() => setTakvimAcik(false)} />
      <KategoriSecici
        acik={aktifKategoriSecimi !== null}
        baslik={aktifKategoriSecimi === "fis" ? "Fişin Kategorisi" : "Ürün Kategorisi"}
        secili={seciliKategori}
        sec={kategoriSec}
        kapat={() => setAktifKategoriSecimi(null)}
      />
      <UyariModal
        acik={uyari === "mukerrer"}
        ikon="copy-outline"
        renk="#F59E0B"
        baslik="Bu fiş kayıtlı olabilir"
        mesaj="Aynı mağaza, tarih ve tutarda bir fişin var. Yine de eklensin mi?"
        kapat={() => setUyari(null)}
        butonlar={[{ metin: "Vazgeç", bas: () => setUyari(null) }, { metin: "Yine de Ekle", bas: () => kaydet(true), tur: "ana" }]}
      />
      <UyariModal
        acik={uyari === "hata"}
        baslik="Kaydedilemedi"
        mesaj="Harcama kaydedilemedi; yazdıkların duruyor. Bağlantını kontrol edip yeniden dene."
        kapat={() => setUyari(null)}
        butonlar={[{ metin: "Tamam", bas: () => setUyari(null) }]}
      />
      <UyariModal
        acik={uyari === "sirada"}
        ikon="cloud-offline-outline"
        renk="#F59E0B"
        baslik="Bağlantı bekleniyor"
        mesaj="Harcama internet gelince gönderilecek. O zamana kadar uygulamayı kapatma."
        kapat={() => router.dismissTo("/(tabs)")}
        butonlar={[{ metin: "Tamam", bas: () => router.dismissTo("/(tabs)"), tur: "ana" }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ikonBosluk: { width: 40 },
  anaEkran: { flex: 1, backgroundColor: "#0A0A0A" },
  ustBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  ikonButon: {
    width: 40,
    height: 40,
    backgroundColor: "#18181B",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  sayfaBaslik: { color: "white", fontSize: 18, fontWeight: "700" },
  formKaydirmaAlani: { flex: 1 },
  formKapsayici: { paddingHorizontal: 20, paddingTop: 24, gap: 24 },
  girdiGrubu: { gap: 10 },
  etiketSatir: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 4,
  },
  etiketMetin: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  standartInputZemin: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 18,
    height: 58,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  standartInput: {
    minWidth: 0, flex: 1, color: "white", fontSize: 15, fontWeight: "500" },
  standartInputMetni: {
    flex: 1,
    color: "white",
    fontSize: 15,
    fontWeight: "500",
  },
  inputOdakli: {
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.05)",
  },
  urunKalemSatiri: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    marginBottom: 8,
  },
  kucukKategoriButon: { padding: 6, borderRadius: 8, marginRight: 10 },
  urunKalemSol: { flex: 1 },
  urunKalemIsim: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    fontWeight: "500",
  },
  urunKalemFiyat: {
    color: "#1DB954",
    fontSize: 14,
    fontWeight: "700",
    marginHorizontal: 12,
  },
  urunKalemSil: {
    width: 28,
    height: 28,
    backgroundColor: "rgba(255,107,107,0.1)",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  yeniUrunSatiri: { flexDirection: "row", gap: 8, alignItems: "center" },
  yeniUrunInputIsim: {
    flex: 1,
    backgroundColor: "#18181B",
    height: 50,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  yeniUrunInputFiyat: {
    width: 80,
    backgroundColor: "#18181B",
    height: 50,
    paddingHorizontal: 10,
    borderRadius: 12,
    textAlign: "right",
  },
  yeniUrunKategoriBtn: {
    width: 44,
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  yeniUrunEkleBtn: {
    width: 44,
    height: 50,
    backgroundColor: "rgba(29, 185, 84, 0.2)",
    borderWidth: 1,
    borderColor: "#1DB954",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  neonInputZemin: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 18,
    height: 70,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  neonInput: {
    minWidth: 0, flex: 1, color: "white", fontSize: 24, fontWeight: "700" },
  paraBirimi: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 10,
  },
  altButonlarKapsayici: {
    paddingHorizontal: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  kaydetButon: {
    backgroundColor: "#1DB954",
    borderRadius: 16,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  kaydetButonMetin: { color: "white", fontSize: 16, fontWeight: "700" },
  kaydetButonPasif: { backgroundColor: "rgba(29, 185, 84, 0.15)" },
  kaydetButonMetinPasif: { color: "rgba(255, 255, 255, 0.3)" },
});
