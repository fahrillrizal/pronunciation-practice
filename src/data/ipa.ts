import { transcribeArpabet } from "@/core/ipa";
import type { WordIpa } from "@/types";
import { IPA_TRANSCRIPTIONS } from "./ipa-transcriptions";
import { REFERENCE_WORDS } from "./reference-words";

export function wordIpa(word: string): WordIpa {
  const curated = IPA_TRANSCRIPTIONS[word];
  if (curated) return { text: curated, origin: "wiktionary" };

  const entry = REFERENCE_WORDS.find((candidate) => candidate.word === word);
  return { text: entry ? transcribeArpabet(entry.phonemes) : "", origin: "auto" };
}
