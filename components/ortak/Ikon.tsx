import Svg, { Path } from "react-native-svg";

import { IKONLAR, type IkonAdi } from "@/lib/arayuz/ikonlar";

export function Ikon({ ad, boy = 20, renk, kalinlik = 1.9 }: { ad: IkonAdi; boy?: number; renk: string; kalinlik?: number }) {
  return (
    <Svg width={boy} height={boy} viewBox="0 0 24 24" fill="none">
      <Path d={IKONLAR[ad]} stroke={renk} strokeWidth={kalinlik} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
