import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UyariModal } from "../../components/UyariModal";
import { herSeyiSil } from "../../lib/fisler";
import { GOOGLE_VAR, googleIleGir } from "../../lib/google";
import { ayOzeti } from "../../lib/istatistik";
import { geriBildirimGonder, hesabiKapat } from "../../lib/oturum";
import { paraKisa, paraYaz } from "../../lib/para";
import { useStore } from "../../store/useStore";

export default function ProfilScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isim = useStore((d) => d.isim);
  const butce = useStore((d) => d.butce);
  const tumFisler = useStore((d) => d.tumFisler);
  const googleBagli = useStore((d) => d.googleBagli);
  const [baglaniyor, setBaglaniyor] = useState(false);
  const ozet = ayOzeti(tumFisler);

  const [sifirlaniyor, setSifirlaniyor] = useState(false);
  const [sifirlaModalAcik, setSifirlaModalAcik] = useState(false);
  const [feedbackModalAcik, setFeedbackModalAcik] = useState(false);
  const [feedbackBaslik, setFeedbackBaslik] = useState("");
  const [feedbackMesaj, setFeedbackMesaj] = useState("");
  const [feedbackGonderiliyor, setFeedbackGonderiliyor] = useState(false);
  const [bilgi, setBilgi] = useState<{ baslik: string; mesaj: string; iyi?: boolean } | null>(null);

  const sifirla = async () => {
    setSifirlaniyor(true);
    try {
      await herSeyiSil();
      await hesabiKapat();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSifirlaModalAcik(false);
      router.replace("/ilkgiris");
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setSifirlaModalAcik(false);
      setBilgi({ baslik: "Silinemedi", mesaj: "Verilerin tamamı silinemedi. Bağlantını kontrol edip yeniden dene." });
    } finally {
      setSifirlaniyor(false);
    }
  };

  const googleBagla = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBaglaniyor(true);
    try {
      if (await googleIleGir()) setBilgi({ baslik: "Hesabın bağlandı", mesaj: "Uygulamayı silsen ya da telefon değiştirsen de aynı Google hesabıyla girince fişlerin geri gelir.", iyi: true });
    } catch {
      setBilgi({ baslik: "Bağlanamadı", mesaj: "Google hesabına bağlanılamadı. İnternet bağlantını kontrol edip yeniden dene." });
    } finally {
      setBaglaniyor(false);
    }
  };

  const feedbackGonder = async () => {
    setFeedbackGonderiliyor(true);
    try {
      await geriBildirimGonder(feedbackBaslik, feedbackMesaj);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFeedbackBaslik("");
      setFeedbackMesaj("");
      setBilgi({ baslik: "Teşekkürler!", mesaj: "Geri bildirimin bize ulaştı.", iyi: true });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setBilgi({ baslik: "Gönderilemedi", mesaj: "Mesajın duruyor. Bağlantını kontrol edip yeniden gönder." });
    } finally {
      setFeedbackModalAcik(false);
      setFeedbackGonderiliyor(false);
    }
  };

  return (
    <View style={styles.anaEkran}>
      <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        >
          <View style={[styles.headerKapsayici, { paddingTop: insets.top + 20 }]}>
            <Text style={styles.ustBaslik}>HESABIM</Text>
            <Text style={styles.sayfaBaslik}>Profil</Text>
          </View>

          <TouchableOpacity
            style={styles.isimKartiZemin}
            activeOpacity={0.8}
            onPress={() => router.push("/isimmodal")}
          >
            <LinearGradient
              colors={["rgba(29, 185, 84, 0.10)", "rgba(29, 185, 84, 0.04)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.isimKartiIc}
            >
              <LinearGradient
                colors={["#1DB954", "#15A344"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarKutu}
              >
                <Text style={styles.avatarHarf}>
                  {([...isim][0] ?? "?").toLocaleUpperCase("tr-TR")}
                </Text>
              </LinearGradient>
              <View style={styles.isimBilgiAlani}>
                <Text style={styles.kullaniciIsmi}>{isim}</Text>
                <Ionicons
                  name="create-outline"
                  size={20}
                  color="rgba(255, 255, 255, 0.45)"
                />
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.butceKartiZemin}
            activeOpacity={0.8}
            onPress={() => router.push("/butcemodal")}
          >
            <View style={styles.butceBilgiAlani}>
              <Text style={styles.butceBaslik}>AYLIK BÜTÇE</Text>
              <Text style={styles.butceDeger}>
                {paraKisa(butce)} <Text style={styles.butceParaBirimi}>TL</Text>
              </Text>
            </View>
            <Ionicons name="create-outline" size={24} color="#1DB954" />
          </TouchableOpacity>

          <View style={styles.istatistikKapsayici}>
            <View style={styles.istatistikKutusu}>
              <Text style={styles.istatistikDeger}>{tumFisler.length}</Text>
              <Text style={styles.istatistikEtiket}>Toplam Fiş</Text>
            </View>
            <View style={styles.istatistikKutusu}>
              <Text style={styles.istatistikDeger}>{ozet.fisSayisi}</Text>
              <Text style={styles.istatistikEtiket}>Bu Ay</Text>
            </View>
            <View style={styles.istatistikKutusu}>
              <Text style={styles.istatistikDeger}>{ozet.durum === "az" ? paraYaz(-ozet.fark, 0) : "0"} TL</Text>
              <Text style={styles.istatistikEtiket}>Tasarruf</Text>
            </View>
          </View>

          <View style={styles.menuKapsayici}>
            <Text style={styles.menuBaslik}>AYARLAR</Text>
            <View style={styles.menuListeKutu}>
              {GOOGLE_VAR && (
                <TouchableOpacity
                  style={[styles.menuOgesi, { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }]}
                  activeOpacity={0.7}
                  disabled={googleBagli || baglaniyor}
                  accessibilityRole="button"
                  onPress={googleBagla}
                >
                  <View style={[styles.menuIkonZemin, { backgroundColor: "rgba(59, 130, 246, 0.12)", borderColor: "rgba(59, 130, 246, 0.20)" }]}>
                    <Ionicons name="logo-google" size={16} color="#3B82F6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuOgeMetin}>{googleBagli ? "Google hesabına bağlı" : "Google hesabına bağla"}</Text>
                    <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2 }}>
                      {googleBagli ? "Telefon değiştirsen de fişlerin geri gelir." : "Bağlamazsan uygulamayı silince fişlerin de gider."}
                    </Text>
                  </View>
                  {baglaniyor ? <ActivityIndicator color="#3B82F6" /> : <Ionicons name={googleBagli ? "checkmark" : "chevron-forward"} size={16} color={googleBagli ? "#1DB954" : "rgba(255,255,255,0.3)"} />}
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.menuOgesi,
                  {
                    borderBottomWidth: 1,
                    borderBottomColor: "rgba(255,255,255,0.05)",
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setFeedbackModalAcik(true);
                }}
              >
                <View
                  style={[
                    styles.menuIkonZemin,
                    {
                      backgroundColor: "rgba(29, 185, 84, 0.12)",
                      borderColor: "rgba(29, 185, 84, 0.20)",
                    },
                  ]}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={16}
                    color="#1DB954"
                  />
                </View>
                <Text style={styles.menuOgeMetin}>
                  Bize Ulaşın / Geri Bildirim
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255,255,255,0.3)"
                />
              </TouchableOpacity>

              <View style={styles.menuOgesi}>
                <View
                  style={[
                    styles.menuIkonZemin,
                    {
                      backgroundColor: "rgba(236, 72, 153, 0.12)",
                      borderColor: "rgba(236, 72, 153, 0.20)",
                    },
                  ]}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={16}
                    color="#EC4899"
                  />
                </View>
                <Text style={styles.menuOgeMetin}>Uygulama Versiyonu</Text>
                <Text style={styles.menuSagBilgi}>{Constants.expoConfig?.version}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.sifirlaButon}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Warning,
              );
              setSifirlaModalAcik(true);
            }}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color="rgba(239, 68, 68, 0.80)"
            />
            <Text style={styles.sifirlaMetin}>Tüm Verileri Sıfırla</Text>
          </TouchableOpacity>
        </ScrollView>

      <UyariModal
        acik={sifirlaModalAcik}
        ikon="warning"
        baslik="Emin misin?"
        mesaj="Bütün fişlerin, ürünlerin ve profilin silinecek. Bu işlem geri alınamaz."
        mesgul={sifirlaniyor}
        kapat={() => setSifirlaModalAcik(false)}
        butonlar={[{ metin: "Vazgeç", bas: () => setSifirlaModalAcik(false) }, { metin: "Evet, Sil", bas: sifirla, tur: "sil" }]}
      />
      <UyariModal
        acik={bilgi !== null}
        ikon={bilgi?.iyi ? "checkmark-circle" : "alert-circle"}
        renk={bilgi?.iyi ? "#1DB954" : "#FF6B6B"}
        baslik={bilgi?.baslik ?? ""}
        mesaj={bilgi?.mesaj ?? ""}
        kapat={() => setBilgi(null)}
        butonlar={[{ metin: "Tamam", bas: () => setBilgi(null) }]}
      />

      <Modal
        visible={feedbackModalAcik}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setFeedbackModalAcik(false)}
      >
        <KeyboardAvoidingView
          style={styles.feedbackModalArkaPlan}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          {/* Boşluğa basınca kapat */}
          <TouchableWithoutFeedback
            onPress={() => {
              Keyboard.dismiss();
              setFeedbackModalAcik(false);
            }}
          >
            <View style={StyleSheet.absoluteFillObject} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.feedbackModalKutu,
              { paddingBottom: Math.max(25, insets.bottom + 15) },
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <Ionicons
                name="chatbubbles"
                size={24}
                color="#1DB954"
                style={{ marginRight: 10 }}
              />
              <Text style={styles.feedbackBaslik}>Bize Ulaşın</Text>
            </View>

            <Text style={styles.feedbackBilgi}>
              Önerileriniz, şikayetleriniz veya bulduğunuz hatalar bizim için
              çok değerli. Bize her şeyi yazabilirsiniz!
            </Text>

            <Text style={styles.inputEtiket}>KONU BAŞLIĞI</Text>
            <TextInput
              style={styles.feedbackInput}
              placeholder="Örn: Uygulama Harika!"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={feedbackBaslik}
              onChangeText={setFeedbackBaslik}
              maxLength={40}
              cursorColor="#1DB954"
            />

            <Text style={styles.inputEtiket}>MESAJINIZ</Text>
            <TextInput
              style={[styles.feedbackInput, styles.feedbackInputCoklu]}
              placeholder="Mesajınızı buraya yazın..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={feedbackMesaj}
              onChangeText={setFeedbackMesaj}
              multiline
              maxLength={2000}
              numberOfLines={4}
              textAlignVertical="top"
              cursorColor="#1DB954"
            />

            <View style={styles.feedbackButonKapsayici}>
              <TouchableOpacity
                style={styles.feedbackIptalButon}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setFeedbackModalAcik(false);
                }}
                disabled={feedbackGonderiliyor}
              >
                <Text style={styles.feedbackIptalMetin}>Vazgeç</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.feedbackGonderButon,
                  (!feedbackBaslik.trim() || !feedbackMesaj.trim()) && {
                    opacity: 0.5,
                  },
                ]}
                onPress={feedbackGonder}
                disabled={
                  feedbackGonderiliyor ||
                  !feedbackBaslik.trim() ||
                  !feedbackMesaj.trim()
                }
              >
                {feedbackGonderiliyor ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.feedbackGonderMetin}>Gönder</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  anaEkran: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    paddingHorizontal: 20,
  },
  headerKapsayici: { marginBottom: 24 },
  ustBaslik: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 11,
    fontWeight: "400",
    letterSpacing: 1,
    marginBottom: 4,
  },
  sayfaBaslik: {
    color: "white",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 33,
  },
  isimKartiZemin: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.20)",
  },
  isimKartiIc: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 16,
  },
  avatarKutu: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarHarf: { color: "white", fontSize: 24, fontWeight: "900" },
  isimBilgiAlani: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  kullaniciIsmi: { color: "white", fontSize: 22, fontWeight: "900" },
  butceKartiZemin: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  butceBilgiAlani: { gap: 6 },
  butceBaslik: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  butceDeger: { color: "white", fontSize: 24, fontWeight: "900" },
  butceParaBirimi: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 16,
    fontWeight: "600",
  },
  istatistikKapsayici: { flexDirection: "row", gap: 12, marginBottom: 30 },
  istatistikKutusu: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  istatistikDeger: {
    color: "white",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  istatistikEtiket: {
    color: "rgba(255, 255, 255, 0.40)",
    fontSize: 10,
    fontWeight: "400",
  },
  menuKapsayici: { marginBottom: 30 },
  menuBaslik: {
    color: "rgba(255, 255, 255, 0.35)",
    fontSize: 11,
    fontWeight: "400",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  menuListeKutu: {
    backgroundColor: "rgba(39, 39, 42, 0.70)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
    overflow: "hidden",
  },
  menuOgesi: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuIkonZemin: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  menuOgeMetin: { flex: 1, color: "white", fontSize: 14, fontWeight: "500" },
  menuSagBilgi: {
    color: "rgba(255, 255, 255, 0.35)",
    fontSize: 12,
    fontWeight: "500",
  },
  sifirlaButon: {
    flexDirection: "row",
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.20)",
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  sifirlaMetin: {
    color: "rgba(239, 68, 68, 0.80)",
    fontSize: 14,
    fontWeight: "600",
  },
  feedbackModalArkaPlan: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  feedbackModalKutu: {
    backgroundColor: "#18181B",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 25,
    paddingTop: 20,
    elevation: 20,
  },
  feedbackBaslik: { color: "white", fontSize: 22, fontWeight: "800" },
  feedbackBilgi: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 24,
  },
  inputEtiket: {
    color: "rgba(255, 255, 255, 0.45)",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: 8,
  },
  feedbackInput: {
    backgroundColor: "#0A0A0A",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "white",
    fontSize: 15,
    marginBottom: 20,
  },
  feedbackInputCoklu: { height: 120, paddingTop: 14 },
  feedbackButonKapsayici: { flexDirection: "row", gap: 12, marginTop: 10 },
  feedbackIptalButon: {
    flex: 1,
    height: 52,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  feedbackIptalMetin: { color: "white", fontSize: 15, fontWeight: "600" },
  feedbackGonderButon: {
    flex: 2,
    height: 52,
    backgroundColor: "#1DB954",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  feedbackGonderMetin: { color: "white", fontSize: 15, fontWeight: "700" },
});
