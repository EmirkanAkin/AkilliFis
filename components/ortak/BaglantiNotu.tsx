import { useStore } from "../../lib/veri/useStore";
import { RENK } from "../../lib/tema";
import { Yazi } from "./arayuz";

/** Dinleyiciler hata verdiğinde görünen kısa uyarı. */
export function BaglantiNotu() {
  const not = useStore((d) => d.baglantiNotu);
  if (!not) return null;
  return <Yazi boy={14} kalin="orta" renk={RENK.vurgu} accessibilityRole="alert" style={{ backgroundColor: RENK.panel, padding: 14, borderRadius: 14, overflow: "hidden" }}>{not}</Yazi>;
}
