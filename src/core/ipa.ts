const ARPABET_TO_IPA: Readonly<Record<string, string>> = {
  AA: "ɑ",
  AE: "æ",
  AH: "ʌ",
  AO: "ɔ",
  AW: "aʊ",
  AY: "aɪ",
  B: "b",
  CH: "tʃ",
  D: "d",
  DH: "ð",
  EH: "ɛ",
  ER: "ɝ",
  EY: "eɪ",
  F: "f",
  G: "ɡ",
  HH: "h",
  IH: "ɪ",
  IY: "i",
  JH: "dʒ",
  K: "k",
  L: "l",
  M: "m",
  N: "n",
  NG: "ŋ",
  OW: "oʊ",
  OY: "ɔɪ",
  P: "p",
  R: "ɹ",
  S: "s",
  SH: "ʃ",
  T: "t",
  TH: "θ",
  UH: "ʊ",
  UW: "u",
  V: "v",
  W: "w",
  Y: "j",
  Z: "z",
  ZH: "ʒ",
};

export const ARPABET_VOWELS: ReadonlySet<string> = new Set([
  "AA",
  "AE",
  "AH",
  "AO",
  "AW",
  "AY",
  "EH",
  "ER",
  "EY",
  "IH",
  "IY",
  "OW",
  "OY",
  "UH",
  "UW",
]);

export function toIpa(phoneme: string): string {
  return ARPABET_TO_IPA[phoneme] ?? phoneme.toLowerCase();
}

export function transcribeArpabet(phonemes: readonly string[]): string {
  const syllables: string[] = [];
  let onset = "";
  for (const phoneme of phonemes) {
    if (ARPABET_VOWELS.has(phoneme)) {
      syllables.push(`${onset}${toIpa(phoneme)}`);
      onset = "";
    } else {
      onset += toIpa(phoneme);
    }
  }
  if (onset) {
    if (syllables.length > 0) syllables[syllables.length - 1] += onset;
    else syllables.push(onset);
  }
  return syllables.join(".");
}
