import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KATEGORILER } from "../lib/kategoriler";

const ADLAR = Object.keys(KATEGORILER);

interface Ozellikler {
  acik: boolean;
  baslik: string;
  secili?: string;
  sec: (kategori: string) => void;
  kapat: () => void;
}

export function KategoriSecici({ acik, baslik, secili, sec, kapat }: Ozellikler) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="slide" onRequestClose={kapat}>
      <View style={s.zemin}>
        <Pressable style={StyleSheet.absoluteFill} onPress={kapat} accessibilityLabel="Kapat" />
        <View style={[s.kutu, { paddingBottom: Math.max(24, insets.bottom + 12) }]}>
          <View style={s.ust}>
            <Text style={s.baslik}>{baslik}</Text>
            <TouchableOpacity onPress={kapat} hitSlop={10} accessibilityRole="button" accessibilityLabel="Kapat">
              <Ionicons name="close-circle" size={28} color="rgba(255,255,255,0.4)" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={ADLAR}
            keyExtractor={(k) => k}
            initialNumToRender={ADLAR.length}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const aktif = item === secili;
              return (
                <TouchableOpacity
                  style={[s.secenek, aktif && s.secenekAktif]}
                  accessibilityRole="button"
                  accessibilityLabel={item}
                  aria-selected={aktif}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    sec(item);
                    kapat();
                  }}
                >
                  <Ionicons name={KATEGORILER[item].ikon} size={20} color={KATEGORILER[item].renk} />
                  <Text style={[s.metin, aktif && s.metinAktif]}>{item}</Text>
                  {aktif && <Ionicons name="checkmark" size={20} color="#1DB954" />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  kutu: { backgroundColor: "#18181B", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  baslik: { color: "white", fontSize: 18, fontWeight: "800" },
  secenek: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  secenekAktif: { backgroundColor: "rgba(29,185,84,0.08)", borderRadius: 12, paddingHorizontal: 12, borderBottomWidth: 0 },
  metin: { flex: 1, color: "rgba(255,255,255,0.7)", fontSize: 16 },
  metinAktif: { color: "#1DB954", fontWeight: "700" },
});
