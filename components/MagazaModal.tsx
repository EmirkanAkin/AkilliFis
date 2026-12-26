import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Ozellikler { ad: string; kaydet: (ad: string) => void; kapat: () => void }

/** Mağaza adı düzenleme. Açıkken çizilir, bu yüzden metin her açılışta güncel adla başlar. */
export function MagazaModal({ ad, kaydet, kapat }: Ozellikler) {
  const insets = useSafeAreaInsets();
  const [metin, setMetin] = useState(ad);
  const gecerli = metin.trim() !== "";
  const onayla = () => { if (gecerli) { kaydet(metin.trim()); kapat(); } };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={kapat}>
      <KeyboardAvoidingView style={s.zemin} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={StyleSheet.absoluteFill} onPress={kapat} accessibilityLabel="Kapat" />
        <View style={[s.kart, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
          <Text style={s.baslik}>Mağaza Adı</Text>
          <View style={s.girdiZemin}>
            <Ionicons name="storefront-outline" size={18} color="#1DB954" />
            <TextInput
              style={s.girdi}
              value={metin}
              onChangeText={setMetin}
              autoFocus
              maxLength={80}
              placeholder="Mağaza adını girin"
              placeholderTextColor="rgba(255,255,255,0.5)"
              cursorColor="#1DB954"
              returnKeyType="done"
              onSubmitEditing={onayla}
            />
          </View>
          <TouchableOpacity style={[s.buton, !gecerli && s.pasif]} onPress={onayla} disabled={!gecerli} accessibilityRole="button">
            <Text style={s.butonMetin}>Güncelle</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  kart: { backgroundColor: "#18181B", borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: "rgba(255,255,255,0.08)", padding: 24, gap: 18 },
  baslik: { color: "white", fontSize: 20, fontWeight: "800" },
  girdiZemin: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#0A0A0A", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", height: 58, paddingHorizontal: 18 },
  girdi: { flex: 1, color: "white", fontSize: 16, fontWeight: "600", height: "100%" },
  buton: { backgroundColor: "#15803D", height: 54, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  pasif: { backgroundColor: "rgba(255,255,255,0.1)" },
  butonMetin: { color: "white", fontSize: 16, fontWeight: "700" },
});
