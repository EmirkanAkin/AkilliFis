import { useState, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Line, Path } from "react-native-svg";

import { RENK } from "@/lib/arayuz/tema";

/** Kâğıdın iki yanındaki iç boşluk. */
export const KAGIT_BOSLUK = 20;
const DIS = 16;
const BOY = 8;

/** Alt kenarı tırtıklı fiş kâğıdı. */
export function Kagit({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [en, setEn] = useState(0);
  const adet = Math.max(1, Math.round(en / DIS));
  const dis = en / adet;
  const yol = `M0 0${Array.from({ length: adet }, (_, i) => `L${(i + 0.5) * dis} ${BOY}L${(i + 1) * dis} 0`).join("")}Z`;
  return (
    <View onLayout={(e) => setEn(e.nativeEvent.layout.width)}>
      <View style={[s.kagit, style]}>{children}</View>
      {/* Bir piksel üst üste biner; arada çizgi görünmez. */}
      <Svg width="100%" height={BOY} style={s.dis}>{en > 0 && <Path d={yol} fill={RENK.kagit} />}</Svg>
    </View>
  );
}

/** Kâğıdın üstündeki kesik çizgi. */
export const Kesik = ({ style }: { style?: StyleProp<ViewStyle> }) => (
  <View style={style}>
    <Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke={RENK.kagitCizgi} strokeWidth={2} strokeDasharray="7 5" /></Svg>
  </View>
);

const s = StyleSheet.create({
  kagit: { backgroundColor: RENK.kagit, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: KAGIT_BOSLUK, paddingTop: 20, paddingBottom: 18 },
  dis: { marginTop: -0.5 },
});
