import { LinearGradient } from "expo-linear-gradient";
import type { Tabs } from "expo-router";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { IkonAdi } from "@/lib/arayuz/ikonlar";
import { MENU_YERI, RENK } from "@/lib/arayuz/tema";
import { Yazi, titret } from "./arayuz";
import { Ikon } from "./Ikon";

type Ozellikler = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
const SEKMELER: Record<string, { ad: string; ikon: IkonAdi }> = {
  index: { ad: "Ana sayfa", ikon: "ev" },
  harcamalar: { ad: "Harcamalar", ikon: "liste" },
  analiz: { ad: "Analiz", ikon: "cubuk" },
  profil: { ad: "Profil", ikon: "kisi" },
};

/** Alttaki menü; ortasındaki düğme her sekmeden fiş taratır. */
export function Menu({ state, emitter, navigateToTab }: Ozellikler) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const sekme = (sayfa: string) => {
    const yol = state.routes.find(({ name }) => name === sayfa);
    if (!yol) return null;
    const { ad, ikon } = SEKMELER[sayfa];
    const secili = state.routes[state.index].key === yol.key;
    const renk = secili ? RENK.vurguUstu : RENK.yazi;
    return (
      <Pressable
        key={yol.key}
        accessibilityRole="tab"
        aria-selected={secili}
        accessibilityLabel={ad}
        onPress={() => {
          titret();
          const olay = emitter.emit({ type: "tabPress", target: yol.key, canPreventDefault: true });
          if (!secili && !olay.defaultPrevented) navigateToTab(yol.key);
        }}
        style={({ pressed }) => [s.sekme, ad === "Harcamalar" && s.genis, secili && s.secili, pressed && s.basili]}
      >
        <Ikon ad={ikon} boy={22} renk={renk} kalinlik={2} />
        <Yazi boy={12} kalin="kalin" renk={renk} numberOfLines={1} maxFontSizeMultiplier={1.05}>{ad}</Yazi>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={[s.alan, { height: bottom + MENU_YERI }]}>
      <LinearGradient pointerEvents="none" colors={[`${RENK.zemin}00`, RENK.zemin]} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />
      <View accessibilityRole="tablist" style={[s.menu, { bottom: bottom + 12 }]}>
        {sekme("index")}
        {sekme("harcamalar")}
        <Pressable accessibilityRole="button" accessibilityLabel="Fiş tara" onPress={() => { titret(); router.push("/kamera"); }} style={({ pressed }) => [s.kamera, pressed && s.kameraBasili]}>
          <Ikon ad="kamera" boy={30} renk={RENK.vurguUstu} kalinlik={2} />
        </Pressable>
        {sekme("analiz")}
        {sekme("profil")}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  alan: { position: "absolute", left: 0, right: 0, bottom: 0 },
  menu: { position: "absolute", left: 10, right: 10, flexDirection: "row", alignItems: "center", padding: 6, borderRadius: 23, backgroundColor: RENK.cizgi },
  sekme: { flex: 1, height: 56, alignItems: "center", justifyContent: "center", gap: 2, borderRadius: 17 },
  genis: { flex: 1.16 },
  secili: { backgroundColor: RENK.yazi },
  basili: { opacity: 0.75 },
  kamera: { width: 68, height: 68, marginTop: -26, alignItems: "center", justifyContent: "center", borderRadius: 23, borderWidth: 4, borderColor: RENK.zemin, backgroundColor: RENK.vurgu },
  kameraBasili: { transform: [{ scale: 0.95 }] },
});
