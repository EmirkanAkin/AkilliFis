import { Redirect } from "expo-router";

import { useStore } from "@/lib/veri/useStore";

export default function Giris() {
  const kuruldu = useStore((s) => s.kuruldu);
  return <Redirect href={kuruldu ? "/(tabs)" : "/ilk-giris"} />;
}
