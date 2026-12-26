import { StyleSheet, Text } from "react-native";

import { useStore } from "../store/useStore";

/** Dinleyiciler hata verdiğinde görünen tek satırlık uyarı. */
export function BaglantiNotu() {
  const not = useStore((d) => d.baglantiNotu);
  return not ? <Text style={s.not} accessibilityRole="alert">{not}</Text> : null;
}

const s = StyleSheet.create({
  not: { color: "#F5B84B", backgroundColor: "rgba(245,158,11,0.12)", fontSize: 13, padding: 12, borderRadius: 12, marginHorizontal: 20, marginBottom: 14, overflow: "hidden" },
});
