import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { ARPABET_VOWELS, toIpa, transcribeArpabet } from "../../src/core/ipa.ts";

const IPA_INDEX = new URL("../../src/data/ipa-transcriptions.json", import.meta.url);
const WORD_INDEX = new URL("../../src/data/reference-words.json", import.meta.url);

function json<T>(url: URL): T {
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

const MAPPINGS: Readonly<Record<string, string>> = {
  AA: "ɑ", AE: "æ", AH: "ʌ", AO: "ɔ", AW: "aʊ", AY: "aɪ",
  B: "b", CH: "tʃ", D: "d", DH: "ð", EH: "ɛ", ER: "ɝ", EY: "eɪ",
  F: "f", G: "ɡ", HH: "h", IH: "ɪ", IY: "i", JH: "dʒ", K: "k",
  L: "l", M: "m", N: "n", NG: "ŋ", OW: "oʊ", OY: "ɔɪ", P: "p",
  R: "ɹ", S: "s", SH: "ʃ", T: "t", TH: "θ", UH: "ʊ", UW: "u",
  V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};

describe("toIpa", () => {
  it("maps every ARPAbet label to an IPA symbol", () => {
    for (const [label, ipa] of Object.entries(MAPPINGS)) {
      assert.equal(toIpa(label), ipa, label);
    }
  });

  it("has 15 vowel nuclei", () => {
    assert.equal(ARPABET_VOWELS.size, 15);
    assert.ok(ARPABET_VOWELS.has("AY") && ARPABET_VOWELS.has("ER"));
    assert.ok(!ARPABET_VOWELS.has("Y") && !ARPABET_VOWELS.has("R"));
  });

  it("lowercases unknown labels instead of leaking uppercase ARPAbet", () => {
    assert.equal(toIpa("AX"), "ax");
  });
});

describe("transcribeArpabet", () => {
  it("attaches onsets to the following vowel and separates syllables", () => {
    assert.equal(transcribeArpabet(["TH", "IH", "NG", "K"]), "θɪŋk");
    assert.equal(transcribeArpabet(["B", "Y", "UW", "T", "AH", "F", "AH", "L"]), "bju.tʌ.fʌl");
  });

  it("returns an empty string for no phonemes", () => {
    assert.equal(transcribeArpabet([]), "");
  });
});

describe("Wiktionary IPA index", () => {
  const ipa = json<{ words: { word: string; ipa: string }[] }>(IPA_INDEX);
  const words = json<{ words: { word: string }[] }>(WORD_INDEX);

  it("covers at least 85% of the practice vocabulary", () => {
    assert.ok(ipa.words.length / words.words.length >= 0.85);
  });

  it("only contains words present in the reference index, without duplicates", () => {
    const vocabulary = new Set(words.words.map((entry) => entry.word));
    assert.equal(new Set(ipa.words.map((entry) => entry.word)).size, ipa.words.length);
    assert.ok(ipa.words.every((entry) => vocabulary.has(entry.word)));
  });

  it("stores IPA with stress marks and syllable boundaries", () => {
    const byWord = new Map(ipa.words.map((entry) => [entry.word, entry.ipa]));
    assert.equal(byWord.get("beautiful"), "ˈbju.tɪ.fəl");
    assert.equal(byWord.get("world"), "wɜːld");
    assert.ok(ipa.words.every((entry) => !entry.ipa.includes("\r")));
    assert.ok(ipa.words.some((entry) => entry.ipa.includes("ˈ")));
    assert.ok(ipa.words.some((entry) => entry.ipa.includes(".")));
  });
});
