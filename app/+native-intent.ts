/** Başka uygulamadan paylaşılan fiş kendi ekranını açar; öteki bağlantılar olduğu gibi kalır. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return new URL(path).hostname === "expo-sharing" ? "/paylas" : path;
  } catch {
    return path;
  }
}
