import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface UyariButonu { metin: string; bas: () => void; tur?: "ana" | "sil" | "sade" }
interface Ozellikler {
  acik: boolean;
  ikon?: ComponentProps<typeof Ionicons>["name"];
  renk?: string;
  baslik: string;
  mesaj: string;
  butonlar: UyariButonu[];
  mesgul?: boolean;
  /** İki düğmeyi yan yana değil alt alta dizer. */
  altAlta?: boolean;
  children?: ReactNode;
  kapat: () => void;
}

/** Onay, hata ve bilgi pencerelerinin tek görünümü. */
export function UyariModal({ acik, ikon = "alert-circle", renk = "#FF6B6B", baslik, mesaj, butonlar, mesgul, altAlta, children, kapat }: Ozellikler) {
  const yanYana = butonlar.length === 2 && !altAlta;
  return (
    <Modal visible={acik} transparent animationType="fade" onRequestClose={() => !mesgul && kapat()}>
      <View style={s.zemin}>
        <View style={[s.kutu, { borderColor: `${renk}40` }]} accessibilityRole="alert">
          <View style={[s.ikon, { backgroundColor: `${renk}1A`, borderColor: `${renk}4D` }]}>
            <Ionicons name={ikon} size={34} color={renk} />
          </View>
          <Text style={s.baslik}>{baslik}</Text>
          <Text style={s.mesaj}>{mesaj}</Text>
          {children}
          <View style={[s.butonlar, yanYana && { flexDirection: "row" }]}>
            {butonlar.map(({ metin, bas, tur = "sade" }) => (
              <TouchableOpacity
                key={metin}
                style={[s.buton, s[tur], yanYana && { flex: 1 }, mesgul && tur === "sade" && { opacity: 0.5 }]}
                disabled={mesgul}
                accessibilityRole="button"
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); bas(); }}
              >
                {mesgul && tur !== "sade" ? <ActivityIndicator size="small" color="white" /> : <Text style={s.butonMetin}>{metin}</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", paddingHorizontal: 24 },
  kutu: { width: "100%", maxWidth: 420, backgroundColor: "#18181B", borderRadius: 24, padding: 24, alignItems: "center", borderWidth: 1 },
  ikon: { width: 64, height: 64, borderRadius: 32, justifyContent: "center", alignItems: "center", marginBottom: 16, borderWidth: 1 },
  baslik: { color: "white", fontSize: 20, fontWeight: "800", marginBottom: 8, textAlign: "center" },
  mesaj: { color: "rgba(255,255,255,0.65)", fontSize: 14, textAlign: "center", lineHeight: 21, marginBottom: 24 },
  butonlar: { width: "100%", gap: 12 },
  buton: { minHeight: 50, borderRadius: 14, justifyContent: "center", alignItems: "center", paddingHorizontal: 12 },
  sade: { backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  ana: { backgroundColor: "#15803D" },
  sil: { backgroundColor: "#DC2626" },
  butonMetin: { color: "white", fontSize: 15, fontWeight: "700" },
});
