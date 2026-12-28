import raw from "./ipa-transcriptions.json";

export const IPA_SOURCE = `${raw.source} (${raw.license})`;
export const IPA_TRANSCRIPTIONS: Readonly<Record<string, string>> = Object.fromEntries(
  raw.words.map((entry) => [entry.word, entry.ipa]),
);
