import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";

import { AYLAR, AYLAR_KISA, GUNLER_KISA, isodanTarih, isoYaz, tarihOku } from "@/lib/hesap/tarih";
import { PERDE, RENK, YAZI } from "@/lib/arayuz/tema";
import { IkonDugme, Yazi, titret } from "./arayuz";
import { Ikon } from "./Ikon";

LocaleConfig.locales.tr = {
  monthNames: AYLAR,
  monthNamesShort: AYLAR_KISA,
  dayNames: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"],
  dayNamesShort: GUNLER_KISA,
  today: "Bugün",
};
LocaleConfig.defaultLocale = "tr";

const TEMA = {
  backgroundColor: RENK.panel, calendarBackground: RENK.panel, textSectionTitleColor: RENK.soluk,
  selectedDayBackgroundColor: RENK.vurgu, selectedDayTextColor: RENK.vurguUstu, todayTextColor: RENK.vurgu,
  dayTextColor: RENK.yazi, textDisabledColor: RENK.cubuk, arrowColor: RENK.vurgu, monthTextColor: RENK.yazi,
  textDayFontFamily: YAZI.orta, textMonthFontFamily: YAZI.kalin, textDayHeaderFontFamily: YAZI.duz, textMonthFontSize: 17,
};

/** Tarihleri "GG.AA.YYYY" olarak alır ve verir. `ileri` verilmezse bugünden sonrası seçilemez. */
export function TakvimModal({ acik, tarih, sec, kapat, ileri }: { acik: boolean; tarih: string; sec: (tarih: string) => void; kapat: () => void; ileri?: boolean }) {
  const d = tarihOku(tarih);
  const secili = d ? isoYaz(d) : undefined;
  return (
    <Modal visible={acik} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={kapat}>
      <View style={s.zemin}>
        <Pressable style={StyleSheet.absoluteFill} onPress={kapat} accessibilityLabel="Kapat" />
        <View style={s.kutu}>
          <View style={s.ust}>
            <Yazi boy={22} kalin="baslik" accessibilityRole="header">Tarih seç</Yazi>
            <IkonDugme ad="kapat" etiket="Kapat" bas={kapat} style={s.kapat} />
          </View>
          <Calendar
            initialDate={secili}
            firstDay={1}
            maxDate={ileri ? undefined : isoYaz(new Date())}
            markedDates={secili ? { [secili]: { selected: true } } : {}}
            onDayPress={(gun) => { titret(); sec(isodanTarih(gun.dateString)); kapat(); }}
            renderArrow={(yon: string) => <Ikon ad={yon === "left" ? "sol" : "sag"} boy={20} renk={RENK.yazi} />}
            theme={TEMA}
          />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, justifyContent: "center", paddingHorizontal: 20, backgroundColor: PERDE.pencere },
  kutu: { borderRadius: 24, borderWidth: 1, borderColor: RENK.cizgi, padding: 16, backgroundColor: RENK.panel },
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingLeft: 6 },
  kapat: { marginRight: -6 },
});
