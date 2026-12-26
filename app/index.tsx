import { Redirect } from "expo-router";

import { useStore } from "../store/useStore";

export default function Giris() {
  const kuruldu = useStore((s) => s.kuruldu);
  return <Redirect href={kuruldu ? "/(tabs)" : "/ilkgiris"} />;
}
