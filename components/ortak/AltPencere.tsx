import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KENAR, RENK } from "../../lib/tema";
import { IkonDugme, Yazi } from "./arayuz";

/** Pencerenin içi; ayrı sayfa olarak açılan düzenleme ekranları da bunu kullanır. */
export function AltPencereIci({ baslik, kapat, children }: { baslik: string; kapat: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.zemin} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Pressable style={StyleSheet.absoluteFill} onPress={kapat} accessibilityLabel="Kapat" />
      <View style={[s.kutu, { paddingBottom: Math.max(20, bottom + 12) }]}>
        <View style={s.ust}>
          <Yazi boy={22} kalin="baslik" accessibilityRole="header" style={s.baslik}>{baslik}</Yazi>
          <IkonDugme ad="kapat" etiket="Kapat" bas={kapat} style={s.kapat} />
        </View>
        {children}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Ekranın altından açılan pencere. */
export const AltPencere = ({ acik, ...ic }: { acik: boolean; baslik: string; kapat: () => void; children: ReactNode }) => (
  <Modal visible={acik} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={ic.kapat}>
    <AltPencereIci {...ic} />
  </Modal>
);

const s = StyleSheet.create({
  zemin: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(6,7,6,0.72)" },
  kutu: { maxHeight: "88%", gap: 16, paddingHorizontal: KENAR, paddingTop: 14, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: RENK.cizgi, backgroundColor: RENK.zemin },
  ust: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  baslik: { flex: 1 },
  kapat: { marginRight: -12 },
});
