import { Tabs } from "expo-router";

import { Menu } from "../../components/ortak/Menu";
import { RENK } from "../../lib/tema";

export default function TabLayout() {
  return (
    <Tabs tabBar={(ozellikler) => <Menu {...ozellikler} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: RENK.zemin } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="harcamalar" />
      <Tabs.Screen name="analiz" />
      <Tabs.Screen name="profil" />
    </Tabs>
  );
}
