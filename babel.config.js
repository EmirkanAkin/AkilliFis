module.exports = (api) => {
  api.cache(true);
  // zustand web'de import.meta kullanır; Metro paketi modül olmadığı için çevrilmesi gerekir.
  return { presets: [["babel-preset-expo", { unstable_transformImportMeta: true }]] };
};
