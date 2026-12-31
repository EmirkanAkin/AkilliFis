// Tarayıcıda dosya klasörü yoktur; geliştirirken fotoğraflar adresin içinde ve localStorage'da durur.
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { OkumaHatasi } from "./hata";
import type { Foto } from "./kuyruk";

const ON = "fis-foto:";
const anahtarlar = () => Object.keys(localStorage).filter((k) => k.startsWith(ON));

export async function fotografiAl(_id: string, uri: string): Promise<Foto> {
  const { base64 } = await (await ImageManipulator.manipulate(uri).renderAsync()).saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  return { uri: `data:image/jpeg;base64,${base64?.replace(/^data:[^,]*,/, "")}` };
}
export async function pdfAl(): Promise<Foto> { throw new OkumaHatasi("PDF yalnız telefonda okunur."); }
export async function base64Oku({ uri }: Foto): Promise<string> {
  if (!uri.startsWith("data:")) throw new Error("dosya yok");
  return uri.slice(uri.indexOf(",") + 1);
}
export const fotoVar = (_foto: Foto) => true;
export const fotoSil = (_foto: Foto) => {};
export const bekleyenDosyalar = (): { id: string; foto: Foto }[] => [];
export const bekleyenleriTemizle = (_idler: Set<string>) => {};

export const fotoSakla = (foto: Foto, fisId: string) => localStorage.setItem(ON + fisId, JSON.stringify(foto));
export const saklananFoto = (fisId: string): Foto | null => JSON.parse(localStorage.getItem(ON + fisId) ?? "null");
export const saklananAdet = () => anahtarlar().length;
export const saklananlariTemizle = (idler: Set<string>) => anahtarlar().filter((k) => !idler.has(k.slice(ON.length))).forEach((k) => localStorage.removeItem(k));
export function saklananlariTasi(yeniId: Map<string, string>) {
  for (const k of anahtarlar()) {
    const yeni = yeniId.get(k.slice(ON.length));
    if (yeni) { localStorage.setItem(ON + yeni, localStorage.getItem(k)!); localStorage.removeItem(k); }
  }
}

function indir(href: string, ad: string) {
  Object.assign(document.createElement("a"), { href, download: ad }).click();
}
export const fotoPaylas = async (foto: Foto) => indir(foto.uri, "fis.jpg");
export const pdfAc = async (_foto: Foto) => { throw new Error("yalnız telefonda"); };
export const tabloPaylas = async (ad: string, veri: Uint8Array<ArrayBuffer>) => indir(URL.createObjectURL(new Blob([veri])), ad);
