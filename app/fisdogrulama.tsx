import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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

import { KategoriSecici } from "../components/KategoriSecici";
import { MagazaModal } from "../components/MagazaModal";
import { TakvimModal } from "../components/TakvimModal";
import { UyariModal } from "../components/UyariModal";
import { fisKaydet } from "../lib/fisler";
import { mukerrerBul } from "../lib/istatistik";
import { kategoriAdi, kategoriStili } from "../lib/kategoriler";
import { kurusla, paraGirdi, paraOku, paraYaz } from "../lib/para";
import { useStore } from "../store/useStore";

export default function FisDogrulamaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tempFis = useStore((d) => d.tempFis);
  const setTempFis = useStore((d) => d.setTempFis);

  const [yukleniyor, setYukleniyor] = useState(false);
  const [tarihModalAcik, setTarihModalAcik] = useState(false);
  const [magazaModalAcik, setMagazaModalAcik] = useState(false);
  const [kategoriHedefi, setKategoriHedefi] = useState<"fis" | "urun" | null>(null);
  const [uyari, setUyari] = useState<"mukerrer" | "hata" | "sirada" | "cik" | null>(null);

  const [urunModalAcik, setUrunModalAcik] = useState(false);
  const [secilenUrunIndex, setSecilenUrunIndex] = useState<number | null>(null);
  const [geciciAd, setGeciciAd] = useState("");
  const [geciciFiyat, setGeciciFiyat] = useState("");
  const [geciciKategori, setGeciciKategori] = useState("Diğer");
  const geciciTutar = paraOku(geciciFiyat);
  const urunGecerli = geciciAd.trim() !== "" && geciciTutar !== null;

  // Fişte yazan toplam ile ürünlerin toplamı farklıysa hangisinin kaydedileceğini kullanıcı seçer.
  const urunToplami = kurusla(tempFis.urunler.reduce((t, u) => t + u.fiyat, 0));
  const [fistekiniKullan, setFistekiniKullan] = useState(true);
  const toplamlarFarkli = tempFis.toplamTutar > 0 && tempFis.toplamTutar !== urunToplami;
  const toplam = toplamlarFarkli && fistekiniKullan ? tempFis.toplamTutar : urunToplami;

  const eksikler = [!tempFis.magazaAdi && "mağaza adı", !tempFis.tarih && "tarih", toplam <= 0 && "tutar"].filter(Boolean);
  const kategori = kategoriAdi(tempFis.kategori);

  const urunModaliniAc = (index: number | null) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const u = index === null ? null : tempFis.urunler[index];
    setSecilenUrunIndex(index);
    setGeciciAd(u?.ad ?? "");
    setGeciciFiyat(u ? paraYaz(u.fiyat) : "");
    setGeciciKategori(kategoriAdi(u?.kategori));
    setUrunModalAcik(true);
  };

  const urunKaydet = () => {
    if (!urunGecerli) return;
    const urun = { ad: geciciAd.trim(), fiyat: geciciTutar, kategori: geciciKategori };
    setTempFis({
      urunler: secilenUrunIndex === null ? [...tempFis.urunler, urun] : tempFis.urunler.map((u, i) => (i === secilenUrunIndex ? urun : u)),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setUrunModalAcik(false);
  };

  const urunSil = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setTempFis({ urunler: tempFis.urunler.filter((_, i) => i !== secilenUrunIndex) });
    setUrunModalAcik(false);
  };

  const bitir = () => {
    useStore.getState().taslagiTemizle();
    router.dismissTo("/(tabs)");
  };

  const kaydet = async (mukerrereRagmen = false) => {
    if (yukleniyor || eksikler.length) return;
    if (!mukerrereRagmen && mukerrerBul(useStore.getState().tumFisler, { magaza: tempFis.magazaAdi, tarih: tempFis.tarih, toplam })) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setUyari("mukerrer");
      return;
    }
    setUyari(null);
    setYukleniyor(true);
    try {
      const sonuc = await fisKaydet({ magaza: tempFis.magazaAdi, tarih: tempFis.tarih, kategori, toplam }, tempFis.urunler);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (sonuc === "sirada") setUyari("sirada");
      else bitir();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setUyari("hata");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <View style={styles.anaEkran}>
      <View style={[styles.ustBar, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          style={[styles.geriButon, yukleniyor && { opacity: 0.4 }]}
          disabled={yukleniyor}
          onPress={() => {
            setUyari("cik");
          }}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.sayfaBaslik}>Fiş Doğrulama</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollIcerik}
      >
        <View style={styles.basariKutusu}>
          <View style={styles.basariIkonZemin}>
            <Ionicons name="checkmark" size={16} color="#1DB954" />
          </View>
          <View style={styles.basariMetinKutu}>
            <Text style={styles.basariBaslik}>Fiş okundu, kaydetmeden önce kontrol et</Text>
            <Text style={styles.basariAciklama}>
              Yanlış okunan satırı düzeltmek için üzerine dokun.
            </Text>
          </View>
        </View>

        <View style={styles.anaKart}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setKategoriHedefi("fis");
            }}
          >
            <LinearGradient
              colors={["rgba(29, 185, 84, 0.08)", "rgba(0, 0, 0, 0)"]}
              style={styles.kartHeader}
            >
              <View
                style={[
                  styles.kartIkonZemin,
                  {
                    backgroundColor: `${kategoriStili(kategori).renk}20`,
                    borderColor: `${kategoriStili(kategori).renk}40`,
                  },
                ]}
              >
                <Ionicons
                  name={kategoriStili(kategori).ikon}
                  size={20}
                  color={kategoriStili(kategori).renk}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.kartBaslik}>Fiş Özeti</Text>
                <Text
                  style={[
                    styles.kartAciklama,
                    {
                      color:
                        kategoriStili(kategori).renk,
                    },
                  ]}
                >
                  {kategori}
                </Text>
              </View>
              <Ionicons
                name="create-outline"
                size={20}
                color="rgba(255,255,255,0.3)"
              />
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.kartIcerik}>
            <View style={styles.bilgiKutusu}>
              <Text style={styles.bilgiEtiket}>MAĞAZA</Text>
              <View style={styles.bilgiSatir}>
                <View style={styles.bilgiIcerik}>
                  <Ionicons
                    name="storefront-outline"
                    size={16}
                    color="#1DB954"
                  />
                  <Text style={styles.bilgiMetin}>
                    {tempFis.magazaAdi || "Mağaza adını gir"}
                  </Text>
                </View>

                <TouchableOpacity
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Mağaza adını düzenle"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setMagazaModalAcik(true);
                  }}
                >
                  <Ionicons name="create-outline" size={18} color="#1DB954" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.bilgiKutusu}>
              <Text style={styles.bilgiEtiket}>TARİH</Text>
              <View style={styles.bilgiSatir}>
                <View style={styles.bilgiIcerik}>
                  <Ionicons name="calendar-outline" size={16} color="#1DB954" />
                  <Text style={styles.bilgiMetin}>
                    {tempFis.tarih || "Okunamadı, tarih seç"}
                  </Text>
                </View>
                <TouchableOpacity
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel="Tarihi düzenle"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setTarihModalAcik(true);
                  }}
                >
                  <Ionicons name="create-outline" size={18} color="#1DB954" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.urunlerKutusu}>
              <Text style={styles.bilgiEtiket}>
                ÜRÜNLER ({tempFis.urunler.length} kalem)
              </Text>
              <View style={styles.urunListesi}>
                {tempFis.urunler.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.urunSatir}
                    activeOpacity={0.7}
                    onPress={() => urunModaliniAc(index)}
                  >
                    <View style={styles.urunSol}>
                      <Text style={styles.urunAd} numberOfLines={1}>
                        {item.ad}
                      </Text>
                      <Text
                        style={[
                          styles.urunKategoriMetin,
                          {
                            color:
                              kategoriStili(item.kategori).renk,
                          },
                        ]}
                      >
                        {item.kategori || "Diğer"}
                      </Text>
                    </View>
                    <View style={styles.urunSag}>
                      <Text style={styles.urunFiyat}>
                        {paraYaz(item.fiyat)} TL
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color="rgba(255,255,255,0.3)"
                        style={{ marginLeft: 4 }}
                      />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.yeniUrunButon}
                onPress={() => urunModaliniAc(null)}
              >
                <Ionicons name="add-circle-outline" size={18} color="#1DB954" />
                <Text style={styles.yeniUrunMetin}>Yeni Ürün Ekle</Text>
              </TouchableOpacity>
            </View>

            {toplamlarFarkli && (
              <View style={styles.farkKutusu}>
                <Text style={styles.farkMetin}>
                  Fişte yazan toplam ile ürünlerin toplamı farklı. İndirim olabilir ya da bir ürün eksik okunmuştur. Hangisi kaydedilsin?
                </Text>
                <View style={styles.farkSecenekler}>
                  {([[true, "Fişteki", tempFis.toplamTutar], [false, "Ürünler", urunToplami]] as const).map(([fisteki, ad, tutar]) => (
                    <TouchableOpacity
                      key={ad}
                      style={[styles.farkSecenek, fistekiniKullan === fisteki && styles.farkSecenekAktif]}
                      accessibilityRole="radio"
                      aria-checked={fistekiniKullan === fisteki}
                      onPress={() => setFistekiniKullan(fisteki)}
                    >
                      <Text style={styles.farkSecenekMetin}>{ad}: {paraYaz(tutar)} TL</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <LinearGradient
              colors={["rgba(29, 185, 84, 0.12)", "rgba(29, 185, 84, 0.06)"]}
              style={styles.toplamKutusu}
            >
              <Text style={styles.toplamEtiket}>TOPLAM</Text>
              <Text style={styles.toplamTutar}>
                {paraYaz(toplam)} TL
              </Text>
            </LinearGradient>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.kaydetButon, (yukleniyor || eksikler.length > 0) && styles.kaydetButonPasif]}
          activeOpacity={0.8}
          onPress={() => kaydet()}
          disabled={yukleniyor || eksikler.length > 0}
          accessibilityRole="button"
        >
          {yukleniyor ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.kaydetButonMetin}>{eksikler.length ? `Eksik: ${eksikler.join(", ")}` : "Harcamayı Onayla ve Kaydet"}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <TakvimModal acik={tarihModalAcik} tarih={tempFis.tarih} sec={(tarih) => setTempFis({ tarih })} kapat={() => setTarihModalAcik(false)} />

      {/* ÜRÜN DÜZENLEME / EKLEME MODALI */}
      <Modal visible={urunModalAcik} transparent animationType="slide" onRequestClose={() => setUrunModalAcik(false)}>
        <KeyboardAvoidingView
          style={styles.modalZemin}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalKutu}>
            <View style={styles.takvimUst}>
              <Text style={styles.takvimBaslik}>
                {secilenUrunIndex !== null ? "Ürün Düzenle" : "Yeni Ürün Ekle"}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setUrunModalAcik(false);
                }}
              >
                <Ionicons
                  name="close-circle"
                  size={28}
                  color="rgba(255,255,255,0.4)"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>ÜRÜN ADI</Text>
              <TextInput
                style={styles.textInput}
                value={geciciAd}
                onChangeText={setGeciciAd}
                maxLength={120}
                placeholder="Örn: Süt 1L"
                placeholderTextColor="rgba(255,255,255,0.3)"
                cursorColor="#1DB954"
                selectionColor="#1DB954"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>FİYAT (TL)</Text>
              <TextInput
                style={styles.textInput}
                value={geciciFiyat}
                onChangeText={(t) => setGeciciFiyat((eski) => paraGirdi(t, eski))}
                placeholder="Örn: 25,50"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="decimal-pad"
                cursorColor="#1DB954"
                selectionColor="#1DB954"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>KATEGORİ</Text>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setKategoriHedefi("urun");
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  backgroundColor: `${kategoriStili(geciciKategori).renk}26`,
                  padding: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: `${kategoriStili(geciciKategori).renk}50`,
                }}
              >
                <Ionicons
                  name={kategoriStili(geciciKategori).ikon}
                  size={20}
                  color={kategoriStili(geciciKategori).renk}
                />
                <Text
                  style={{
                    color: kategoriStili(geciciKategori).renk,
                    fontSize: 16,
                    fontWeight: "600",
                  }}
                >
                  {geciciKategori}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={kategoriStili(geciciKategori).renk}
                  style={{ marginLeft: "auto" }}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.modalButonlar}>
              {secilenUrunIndex !== null ? (
                <TouchableOpacity style={styles.silButon} onPress={urunSil}>
                  <Ionicons name="trash-outline" size={24} color="#FF6B6B" />
                </TouchableOpacity>
              ) : (
                <View style={{ width: 50 }} />
              )}
              <TouchableOpacity
                style={[styles.modalKaydetButon, !urunGecerli && styles.kaydetButonPasif]}
                onPress={urunKaydet}
                disabled={!urunGecerli}
                accessibilityRole="button"
              >
                <Text style={styles.modalKaydetMetin}>
                  Değişiklikleri Uygula
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <KategoriSecici
        acik={kategoriHedefi !== null}
        baslik={kategoriHedefi === "urun" ? "Ürün Kategorisi" : "Fişin Kategorisi"}
        secili={kategoriHedefi === "urun" ? geciciKategori : kategori}
        sec={(k) => (kategoriHedefi === "urun" ? setGeciciKategori(k) : setTempFis({ kategori: k }))}
        kapat={() => setKategoriHedefi(null)}
      />
      {magazaModalAcik && <MagazaModal ad={tempFis.magazaAdi} kaydet={(magazaAdi) => setTempFis({ magazaAdi })} kapat={() => setMagazaModalAcik(false)} />}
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
        mesaj="Fiş kaydedilemedi; düzenlemelerin duruyor. Bağlantını kontrol edip yeniden dene."
        kapat={() => setUyari(null)}
        butonlar={[{ metin: "Tamam", bas: () => setUyari(null) }]}
      />
      <UyariModal
        acik={uyari === "sirada"}
        ikon="cloud-offline-outline"
        renk="#F59E0B"
        baslik="Bağlantı bekleniyor"
        mesaj="Fiş internet gelince gönderilecek. O zamana kadar uygulamayı kapatma."
        kapat={bitir}
        butonlar={[{ metin: "Tamam", bas: bitir, tur: "ana" }]}
      />
      <UyariModal
        acik={uyari === "cik"}
        ikon="trash-outline"
        baslik="Fişten vazgeç?"
        mesaj="Okunan fiş kaydedilmeden silinecek."
        kapat={() => setUyari(null)}
        butonlar={[{ metin: "Düzenlemeye Dön", bas: () => setUyari(null) }, { metin: "Vazgeç", bas: bitir, tur: "sil" }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  farkKutusu: { backgroundColor: "rgba(245,158,11,0.10)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(245,158,11,0.35)", padding: 14, gap: 12 },
  farkMetin: { color: "rgba(255,255,255,0.8)", fontSize: 13, lineHeight: 19 },
  farkSecenekler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  farkSecenek: { flexGrow: 1, minHeight: 44, justifyContent: "center", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", paddingHorizontal: 10 },
  farkSecenekAktif: { borderColor: "#F59E0B", backgroundColor: "rgba(245,158,11,0.2)" },
  farkSecenekMetin: { color: "white", fontSize: 13, fontWeight: "700" },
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
  scrollIcerik: { paddingHorizontal: 20, paddingBottom: 40 },
  basariKutusu: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(29, 185, 84, 0.10)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.25)",
    marginBottom: 20,
  },
  basariIkonZemin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#1DB954",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  basariMetinKutu: { flex: 1 },
  basariBaslik: { color: "white", fontSize: 13, fontWeight: "600" },
  basariAciklama: { color: "rgba(255, 255, 255, 0.45)", fontSize: 11 },
  anaKart: {
    backgroundColor: "rgba(39, 39, 42, 0.80)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
    marginBottom: 24,
  },
  kartHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  kartIkonZemin: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  kartBaslik: { color: "white", fontSize: 18, fontWeight: "700" },
  kartAciklama: { fontSize: 12, fontWeight: "600" },
  kartIcerik: { padding: 20, gap: 12 },
  bilgiKutusu: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  bilgiEtiket: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 6,
  },
  bilgiSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bilgiIcerik: { flexDirection: "row", alignItems: "center", gap: 8 },
  bilgiMetin: { color: "white", fontSize: 14, fontWeight: "600" },
  urunlerKutusu: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  urunListesi: { gap: 8, marginBottom: 12 },
  urunSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.02)",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  urunSol: { flex: 1, paddingRight: 10, gap: 4 },
  urunSag: { flexDirection: "row", alignItems: "center" },
  urunAd: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 14,
    fontWeight: "500",
  },
  urunKategoriMetin: { fontSize: 11, fontWeight: "600", opacity: 0.8 },
  urunFiyat: { color: "white", fontSize: 14, fontWeight: "700" },
  yeniUrunButon: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.3)",
  },
  yeniUrunMetin: { color: "#1DB954", fontSize: 13, fontWeight: "600" },
  toplamKutusu: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.25)",
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  toplamEtiket: {
    color: "rgba(255, 255, 255, 0.70)",
    fontSize: 14,
    fontWeight: "600",
  },
  toplamTutar: { color: "white", fontSize: 22, fontWeight: "800" },
  kaydetButon: {
    backgroundColor: "#1DB954",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  kaydetButonMetin: { color: "white", fontSize: 15, fontWeight: "700" },
  kaydetButonPasif: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    elevation: 0,
    shadowOpacity: 0,
  },

  takvimUst: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  takvimBaslik: { color: "white", fontSize: 18, fontWeight: "800" },

  modalZemin: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalKutu: {
    backgroundColor: "#18181B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  inputContainer: { marginBottom: 16 },
  inputLabel: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 14,
    color: "white",
    fontSize: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalButonlar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    gap: 12,
  },
  silButon: {
    width: 50,
    height: 50,
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.3)",
  },
  modalKaydetButon: {
    flex: 1,
    height: 50,
    backgroundColor: "#1DB954",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  modalKaydetMetin: { color: "white", fontSize: 15, fontWeight: "700" },

});
