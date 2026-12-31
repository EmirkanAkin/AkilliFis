import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KENAR, RENK } from "@/lib/arayuz/tema";
import { Yazi } from "@/components/ortak/arayuz";

/** İlk açılıştaki iki adımın ortak düzeni; klavye açılınca düğmeler görünür kalır. */
export function Kurulum({ adim, baslik, metin, children, alt }: { adim: 1 | 2; baslik: string; metin: string; children: ReactNode; alt: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.ekran} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={[s.icerik, { paddingTop: top + 20 }]}>
        <View style={s.adimlar} accessible accessibilityLabel={`Adım ${adim} / 2`}>
          {[1, 2].map((n) => <View key={n} style={[s.adim, n <= adim && s.dolu]} />)}
        </View>
        <View style={s.baslik}>
          <Yazi boy={34} kalin="baslik" accessibilityRole="header">{baslik}</Yazi>
          <Yazi boy={17} renk={RENK.soluk}>{metin}</Yazi>
        </View>
        {children}
      </ScrollView>
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 12) }]}>{alt}</View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { flexGrow: 1, gap: 28, paddingHorizontal: KENAR, paddingBottom: 24 },
  adimlar: { flexDirection: "row", gap: 6 },
  adim: { flex: 1, height: 5, borderRadius: 3, backgroundColor: RENK.cizgi },
  dolu: { backgroundColor: RENK.vurgu },
  baslik: { gap: 10, marginTop: 24 },
  alt: { gap: 10, paddingHorizontal: KENAR, paddingTop: 12 },
});
