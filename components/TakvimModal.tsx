import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";

import { AYLAR, AYLAR_KISA, isodanTarih, isoYaz, tarihOku } from "../lib/tarih";

LocaleConfig.locales.tr = {
  monthNames: AYLAR,
  monthNamesShort: AYLAR_KISA,
  dayNames: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"],
  dayNamesShort: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  today: "Bugün",
};
LocaleConfig.defaultLocale = "tr";

const TEMA = {
  backgroundColor: "#18181B",
  calendarBackground: "#18181B",
  textSectionTitleColor: "#1DB954",
  selectedDayBackgroundColor: "#1DB954",
  selectedDayTextColor: "#ffffff",
  todayTextColor: "#1DB954",
  dayTextColor: "#ffffff",
  textDisabledColor: "rgba(255,255,255,0.25)",
  arrowColor: "#1DB954",
  monthTextColor: "white",
};

/** Tarihleri "GG.AA.YYYY" olarak alır ve verir. Bugünden sonrası seçilemez. */
export function TakvimModal({ acik, tarih, sec, kapat }: { acik: boolean; tarih: string; sec: (tarih: string) => void; kapat: () => void }) {
  const d = tarihOku(tarih);
  const secili = d ? isoYaz(d) : undefined;
  return (
    <Modal visible={acik} transparent animationType="fade" onRequestClose={kapat}>
      <View style={s.zemin}>
        <View style={s.kutu}>
          <View style={s.ust}>
            <Text style={s.baslik}>Tarih Seç</Text>
            <TouchableOpacity onPress={kapat} hitSlop={10} accessibilityRole="button" accessibilityLabel="Kapat">
              <Ionicons name="close-circle" size={28} color="rgba(255,255,255,0.4)" />
            </TouchableOpacity>
          </View>
          <Calendar
            initialDate={secili}
            firstDay={1}
            maxDate={isoYaz(new Date())}
            markedDates={secili ? { [secili]: { selected: true } } : {}}
            onDayPress={(gun) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              sec(isodanTarih(gun.dateString));
              kapat();
            }}
            theme={TEMA}
          />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", paddingHorizontal: 20 },
  kutu: { backgroundColor: "#18181B", borderRadius: 24, padding: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  baslik: { color: "white", fontSize: 18, fontWeight: "800" },
});
