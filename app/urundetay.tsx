import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FisSilModal } from "../components/FisSilModal";
import { KategoriSecici } from "../components/KategoriSecici";
import { MagazaModal } from "../components/MagazaModal";
import { UyariModal } from "../components/UyariModal";
import { magazaAdiGuncelle, urunleriGuncelle } from "../lib/fisler";
import { kategoriAdi, kategoriStili } from "../lib/kategoriler";
import { magazaHarfi, magazaRengi } from "../lib/magaza";
import { kurusla, paraGirdi, paraOku, paraYaz } from "../lib/para";
import { gunAyYil } from "../lib/tarih";
import { useStore } from "../store/useStore";

interface Satir { id: string; isim: string; fiyat: string; kategori: string }

export default function UrunDetayiScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  // Fiş ve ürünler canlı dinleyiciden gelir; ekran için ayrıca sorgu yapılmaz.
  const fis = useStore((d) => d.tumFisler.find((f) => f.id === id));
  const tumUrunler = useStore((d) => d.tumUrunler);
  const urunler = useMemo(() => tumUrunler.filter((u) => u.fis_id === id), [tumUrunler, id]);

  const [duzenlenenUrunler, setDuzenlenenUrunler] = useState<Satir[]>([]);
  const [duzenleModalAcik, setDuzenleModalAcik] = useState(false);
  const [kategoriSatiri, setKategoriSatiri] = useState<string | null>(null);
  const [magazaModalAcik, setMagazaModalAcik] = useState(false);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [uyari, setUyari] = useState("");

  const gruplar = useMemo(() => {
    const harita = new Map<string, { ad: string; urunler: typeof urunler; toplam: number }>();
    for (const u of urunler) {
      const ad = kategoriAdi(u.kategori);
      const g = harita.get(ad) ?? { ad, urunler: [], toplam: 0 };
      g.urunler.push(u);
      g.toplam += paraOku(u.fiyat) ?? 0;
      harita.set(ad, g);
    }
    return [...harita.values()].sort((a, b) => b.toplam - a.toplam);
  }, [urunler]);

  const fisToplami = paraOku(fis?.toplam_tutar) ?? 0;
  const urunToplami = kurusla(urunler.reduce((t, u) => t + (paraOku(u.fiyat) ?? 0), 0));
  const fark = kurusla(fisToplami - urunToplami);

  const duzenlemeyiAc = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDuzenlenenUrunler(urunler.map((u) => ({ id: u.id, isim: u.urun_adi, fiyat: paraYaz(u.fiyat), kategori: kategoriAdi(u.kategori) })));
    setDuzenleModalAcik(true);
  };
  const satirYaz = (satirId: string, degisen: Partial<Satir>) =>
    setDuzenlenenUrunler((l) => l.map((u) => (u.id === satirId ? { ...u, ...degisen } : u)));
  const urunSil = (satirId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDuzenlenenUrunler((l) => l.filter((u) => u.id !== satirId));
  };
  const yeniUrunEkle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDuzenlenenUrunler((l) => [...l, { id: `yeni-${Date.now()}`, isim: "", fiyat: "", kategori: "Diğer" }]);
  };

  const formDolu = duzenlenenUrunler.length > 0 && duzenlenenUrunler.every((u) => u.isim.trim() !== "" && paraOku(u.fiyat) !== null);
  const yeniUrunToplami = kurusla(duzenlenenUrunler.reduce((t, u) => t + (paraOku(u.fiyat) ?? 0), 0));
  // Fişte indirim varsa (toplam, ürünlerden farklıysa) o fark korunur.
  const yeniToplam = Math.max(0, kurusla(yeniUrunToplami + fark));

  const degisiklikleriKaydet = async () => {
    if (!formDolu || !id) return;
    setKaydediliyor(true);
    try {
      const sonuc = await urunleriGuncelle(id, urunler, duzenlenenUrunler.map((u) => ({ id: u.id, ad: u.isim, fiyat: paraOku(u.fiyat) ?? 0, kategori: u.kategori })), yeniToplam);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDuzenleModalAcik(false);
      if (sonuc === "sirada") setUyari("Değişiklikler internet gelince gönderilecek. O zamana kadar uygulamayı kapatma.");
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setDuzenleModalAcik(false);
      setUyari("Değişiklikler kaydedilemedi, fiş eski haliyle duruyor. Bağlantını kontrol edip yeniden dene.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const magazaKaydet = (ad: string) => {
    if (id) magazaAdiGuncelle(id, ad).catch(() => setUyari("Mağaza adı kaydedilemedi. Bağlantını kontrol edip yeniden dene."));
  };

  if (!fis) {
    return (
      <View style={[styles.anaEkran, { justifyContent: "center", alignItems: "center", gap: 16 }]}>
        <Text style={{ color: "rgba(255,255,255,0.6)" }}>Bu fiş artık yok.</Text>
        <TouchableOpacity onPress={() => router.dismissTo("/(tabs)")} accessibilityRole="button" hitSlop={12}>
          <Text style={{ color: "#1DB954", fontWeight: "700" }}>Ana sayfaya dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.anaEkran}>
        <View style={[styles.ustBar, { paddingTop: insets.top + 16 }]}>
          <TouchableOpacity
            style={styles.geriButon}
            accessibilityRole="button"
            accessibilityLabel="Geri"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.sayfaBaslik}>Ürün Detayları</Text>
          <TouchableOpacity
            style={styles.silButonUst}
            accessibilityRole="button"
            accessibilityLabel="Fişi sil"
            onPress={() => setSilinecek(fis.id)}
          >
            <Ionicons name="trash-outline" size={22} color="#FF6B6B" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <LinearGradient
            colors={["rgba(39, 39, 42, 0.90)", "rgba(30, 30, 35, 0.90)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ozetKarti}
          >
            <View style={styles.ozetSolKisim}>
              <View style={styles.ozetHeader}>
                <View style={[styles.ikonZemini, { backgroundColor: magazaRengi(fis.magaza_adi) }]}>
                  <Text style={styles.ikonHarf}>
                    {magazaHarfi(fis.magaza_adi)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <TouchableOpacity
                    onPress={() => setMagazaModalAcik(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Mağaza adını düzenle"
                    style={{ flexDirection: "row", alignItems: "center" }}
                  >
                    <Text style={styles.magazaAd}>
                      {(fis.magaza_adi || "Mağaza").toLocaleUpperCase("tr-TR")}
                    </Text>
                    <Ionicons
                      name="pencil"
                      size={12}
                      color="rgba(255,255,255,0.4)"
                      style={{ marginLeft: 6 }}
                    />
                  </TouchableOpacity>
                  <Text style={styles.tarihMetin}>
                    {gunAyYil(fis.tarih)}
                  </Text>
                </View>
              </View>
              <View style={styles.bilgiSatiri}>
                <Ionicons
                  name="pricetag-outline"
                  size={14}
                  color="rgba(255,255,255,0.35)"
                />
                <Text style={styles.bilgiMetin}>
                  {kategoriAdi(fis.kategori)} · {urunler.length} ürün
                </Text>
              </View>
              <View style={styles.tutarRozeti}>
                <Text style={styles.tutarMetinGoster}>
                  {paraYaz(fisToplami)}
                </Text>
                <Text style={styles.tutarMetinTL}> TL</Text>
              </View>
            </View>
            <View style={styles.miniFisKutu}>
              <View style={styles.fisUstCizgi} />
              <View style={styles.fisNoktaliAyrac} />
              <View style={styles.fisSatirCizgi} />
              <View style={[styles.fisSatirCizgi, { width: "50%" }]} />
              <View style={styles.fisSatirCizgi} />
              <View style={[styles.fisSatirCizgi, { width: "70%" }]} />
              <View style={styles.fisToplamCizgi} />
            </View>
          </LinearGradient>

          <View style={styles.kategorilerBaslikSatiri}>
            <Text style={styles.altBaslik}>KATEGORİ DETAYLARI</Text>
            <Text style={styles.urunSayisi}>
              {urunler.length} ürün
            </Text>
          </View>

          {fark !== 0 && urunler.length > 0 && (
            <Text style={styles.farkNotu}>
              Ürünlerin toplamı {paraYaz(urunToplami)} TL. {fark < 0 ? "Fişte indirim var." : "Fişte listelenmemiş ürün olabilir."}
            </Text>
          )}

          {gruplar.map((kat) => (
            <View key={kat.ad} style={styles.kategoriKarti}>
              <View style={styles.kategoriHeader}>
                <View
                  style={[
                    styles.kategoriIkonZemin,
                    {
                      backgroundColor: `${kategoriStili(kat.ad).renk}26`,
                    },
                  ]}
                >
                  <Ionicons
                    name={kategoriStili(kat.ad).ikon}
                    size={18}
                    color={kategoriStili(kat.ad).renk}
                  />
                </View>
                <View style={styles.kategoriBaslikBilgi}>
                  <Text style={styles.kategoriAd}>{kat.ad}</Text>
                  <Text style={styles.kategoriKalem}>
                    {kat.urunler.length} kalem
                  </Text>
                </View>
                <Text style={styles.kategoriToplamTutar}>
                  {paraYaz(kat.toplam)} TL
                </Text>
              </View>
              <View style={styles.urunlerListesi}>
                {kat.urunler.map((urun) => (
                  <View key={urun.id} style={styles.urunSatiri}>
                    <Text
                      style={{
                        color: "rgba(255,255,255,0.3)",
                        marginRight: 6,
                        fontSize: 14,
                      }}
                    >
                      •
                    </Text>
                    <Text style={styles.urunAd} numberOfLines={1}>
                      {urun.urun_adi}
                    </Text>
                    <Text style={styles.urunFiyatiSag}>{paraYaz(urun.fiyat)} TL</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        <View
          style={[
            styles.altButonlarKapsayici,
            { bottom: Math.max(20, insets.bottom + 10) },
          ]}
        >
          <TouchableOpacity
            style={styles.altButonTekli}
            activeOpacity={0.7}
            onPress={duzenlemeyiAc}
            accessibilityRole="button"
          >
            <Ionicons
              name="pencil-outline"
              size={16}
              color="rgba(255, 255, 255, 0.80)"
            />
            <Text style={styles.altButonMetin}>Harcamayı Düzenle</Text>
          </TouchableOpacity>
        </View>

        <Modal
          visible={duzenleModalAcik}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setDuzenleModalAcik(false)}
        >
          <KeyboardAvoidingView
            style={styles.kategoriModalArkaPlan}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View
              style={[
                styles.kategoriModalKutu,
                { paddingBottom: Math.max(20, insets.bottom + 10) },
              ]}
            >
              <View style={styles.tutuamacKapsayici}>
                <View style={styles.tutuamac} />
              </View>
              <View style={styles.modalUstBar}>
                <Text style={styles.modalBaslik}>Ürünleri Düzenle</Text>
                <TouchableOpacity
                  style={styles.kapatIkonZemini}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setDuzenleModalAcik(false);
                  }}
                >
                  <Ionicons
                    name="close"
                    size={18}
                    color="rgba(255,255,255,0.7)"
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.duzenleListe}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {duzenlenenUrunler.map((urun) => (
                  <View key={urun.id} style={styles.duzenleSatiri}>
                    <View
                      style={[
                        styles.urunIsimInputZemini,
                        urun.isim.trim() === "" && styles.inputHatali,
                      ]}
                    >
                      <TextInput
                        style={styles.urunIsimInput}
                        value={urun.isim}
                        onChangeText={(isim) => satirYaz(urun.id, { isim })}
                        maxLength={120}
                        selectionColor="#1DB954"
                        cursorColor="#1DB954"
                        placeholder="Ürün adı"
                        placeholderTextColor="rgba(255,255,255,0.2)"
                      />
                    </View>
                    <View
                      style={[
                        styles.urunFiyatInputZemini,
                        urun.fiyat.trim() === "" && styles.inputHatali,
                      ]}
                    >
                      <TextInput
                        style={styles.urunFiyatInput}
                        value={urun.fiyat}
                        onChangeText={(t) => satirYaz(urun.id, { fiyat: paraGirdi(t, urun.fiyat) })}
                        keyboardType="decimal-pad"
                        selectionColor="#1DB954"
                        cursorColor="#1DB954"
                        placeholder="0,00"
                        placeholderTextColor="rgba(29, 185, 84, 0.3)"
                      />
                      <Text style={styles.urunFiyatParaBirimi}>TL</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        Keyboard.dismiss();
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setKategoriSatiri(urun.id);
                      }}
                      style={{
                        marginLeft: 6,
                        padding: 10,
                        backgroundColor: `${kategoriStili(urun.kategori).renk}26`,
                        borderRadius: 10,
                      }}
                    >
                      <Ionicons
                        name={
                          kategoriStili(urun.kategori).ikon
                        }
                        size={18}
                        color={
                          kategoriStili(urun.kategori).renk
                        }
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.urunSilButonu}
                      onPress={() => urunSil(urun.id)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color="#FF6B6B"
                      />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity
                  style={styles.yeniUrunEkleZemini}
                  activeOpacity={0.7}
                  onPress={yeniUrunEkle}
                >
                  <Ionicons name="add" size={18} color="#1DB954" />
                  <Text style={styles.yeniUrunEkleMetni}>Yeni Ürün Ekle</Text>
                </TouchableOpacity>
                <View style={{ height: 20 }} />
              </ScrollView>

              <View style={styles.modalAltButonKapsayici}>
                <TouchableOpacity
                  style={[
                    styles.degisiklikleriKaydetButonu,
                    !formDolu && styles.degisiklikleriKaydetButonPasif,
                  ]}
                  activeOpacity={0.8}
                  onPress={degisiklikleriKaydet}
                  disabled={!formDolu || kaydediliyor}
                  accessibilityRole="button"
                >
                  {kaydediliyor ? <ActivityIndicator color="white" /> : <Text
                    style={[
                      styles.degisiklikleriKaydetMetni,
                      !formDolu && styles.degisiklikleriKaydetMetinPasif,
                    ]}
                  >
                    Kaydet · {paraYaz(yeniToplam)} TL
                  </Text>}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <KategoriSecici
          acik={kategoriSatiri !== null}
          baslik="Ürün Kategorisi"
          secili={duzenlenenUrunler.find((u) => u.id === kategoriSatiri)?.kategori}
          sec={(kategori) => kategoriSatiri && satirYaz(kategoriSatiri, { kategori })}
          kapat={() => setKategoriSatiri(null)}
        />
        {magazaModalAcik && <MagazaModal ad={fis.magaza_adi} kaydet={magazaKaydet} kapat={() => setMagazaModalAcik(false)} />}
        <FisSilModal fisId={silinecek} kapat={() => setSilinecek(null)} silindi={() => router.dismissTo("/(tabs)")} />
        <UyariModal acik={uyari !== ""} baslik="Bilgi" ikon="cloud-offline-outline" renk="#F59E0B" mesaj={uyari} kapat={() => setUyari("")} butonlar={[{ metin: "Tamam", bas: () => setUyari("") }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  farkNotu: { color: "#F5B84B", fontSize: 13, marginHorizontal: 20, marginBottom: 14 },
  anaEkran: { flex: 1, backgroundColor: "#0A0A0A" },
  ustBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  geriButon: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  sayfaBaslik: { color: "white", fontSize: 18, fontWeight: "700" },
  silButonUst: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  ozetKarti: {
    flexDirection: "row",
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginBottom: 30,
    ...Platform.select({
      ios: {
        shadowColor: "black",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
      },
      android: { elevation: 10 },
    }),
  },
  ozetSolKisim: { flex: 1 },
  ozetHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  ikonZemini: {
    width: 34,
    height: 34,
    backgroundColor: "#1DB954",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    ...Platform.select({
      ios: {
        shadowColor: "#1DB954",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
      },
      android: { elevation: 6, shadowColor: "#1DB954" },
    }),
  },
  ikonHarf: { color: "white", fontSize: 15, fontWeight: "800" },
  magazaAd: { color: "white", fontSize: 15, fontWeight: "700" },
  tarihMetin: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 10,
    fontWeight: "400",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  bilgiSatiri: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 6,
  },
  bilgiMetin: {
    color: "rgba(255, 255, 255, 0.35)",
    fontSize: 11,
    fontWeight: "400",
  },
  tutarRozeti: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(29, 185, 84, 0.10)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.25)",
  },
  tutarMetinGoster: { color: "white", fontSize: 18, fontWeight: "800" },
  tutarMetinTL: {
    color: "#1DB954",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
  },
  miniFisKutu: {
    width: 80,
    height: 110,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  fisUstCizgi: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 3,
    marginBottom: 8,
  },
  fisNoktaliAyrac: {
    width: "100%",
    height: 1,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginBottom: 8,
  },
  fisSatirCizgi: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 2,
    marginBottom: 6,
  },
  fisToplamCizgi: {
    width: "80%",
    height: 6,
    backgroundColor: "#1DB954",
    borderRadius: 3,
    marginTop: "auto",
    alignSelf: "flex-end",
  },
  kategorilerBaslikSatiri: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  altBaslik: {
    color: "rgba(255, 255, 255, 0.50)",
    fontSize: 13,
    fontWeight: "400",
    letterSpacing: 1,
  },
  urunSayisi: { color: "#1DB954", fontSize: 11, fontWeight: "600" },
  kategoriKarti: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  kategoriHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  kategoriIkonZemin: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  kategoriBaslikBilgi: { flex: 1 },
  kategoriAd: { color: "white", fontSize: 14, fontWeight: "600" },
  kategoriKalem: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 11,
    marginTop: 2,
  },
  kategoriToplamTutar: { color: "white", fontSize: 14, fontWeight: "700" },
  urunlerListesi: { paddingLeft: 52 },
  urunSatiri: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  urunAd: {
    flex: 1,
    color: "rgba(255, 255, 255, 0.55)",
    fontSize: 12,
    fontWeight: "400",
  },
  urunFiyatiSag: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 12,
    fontWeight: "600",
  },
  altButonlarKapsayici: {
    position: "absolute",
    left: 20,
    right: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  altButonTekli: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    backgroundColor: "rgba(0,0,0,0.85)",
    gap: 10,
  },
  altButonMetin: {
    color: "rgba(255, 255, 255, 0.80)",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  kategoriModalArkaPlan: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  kategoriModalKutu: {
    backgroundColor: "#18181B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  tutuamacKapsayici: { alignItems: "center", paddingTop: 12, marginBottom: 16 },
  tutuamac: {
    width: 36,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.20)",
    borderRadius: 10,
  },
  modalUstBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalBaslik: { color: "white", fontSize: 18, fontWeight: "700" },
  kapatIkonZemini: {
    width: 32,
    height: 32,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  duzenleListe: { flexGrow: 0, maxHeight: 400 },
  duzenleSatiri: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  urunIsimInputZemini: {
    flex: 1,
    height: 52,
    backgroundColor: "#0A0A0A",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  urunIsimInput: {
    minWidth: 0,
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    fontWeight: "500",
    padding: 0,
  },
  urunFiyatInputZemini: {
    width: 100,
    height: 52,
    backgroundColor: "#0A0A0A",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.20)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 6,
  },
  urunFiyatInput: {
    minWidth: 0,
    flex: 1,
    color: "rgba(29, 185, 84, 0.70)",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    padding: 0,
  },
  urunFiyatParaBirimi: { color: "#1DB954", fontSize: 12, fontWeight: "600" },
  urunSilButonu: {
    width: 40,
    height: 40,
    backgroundColor: "rgba(255, 107, 107, 0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  yeniUrunEkleZemini: {
    height: 52,
    backgroundColor: "rgba(29, 185, 84, 0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.30)",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    gap: 6,
  },
  yeniUrunEkleMetni: {
    color: "#1DB954",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  modalAltButonKapsayici: {
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    marginTop: 10,
  },
  inputHatali: {
    borderColor: "rgba(255, 107, 107, 0.5)",
    backgroundColor: "rgba(255, 107, 107, 0.05)",
  },
  degisiklikleriKaydetButonu: {
    width: "100%",
    height: 60,
    borderRadius: 16,
    backgroundColor: "#1DB954",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  degisiklikleriKaydetMetni: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  degisiklikleriKaydetButonPasif: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    shadowOpacity: 0,
    elevation: 0,
  },
  degisiklikleriKaydetMetinPasif: { color: "rgba(255, 255, 255, 0.3)" },
});
