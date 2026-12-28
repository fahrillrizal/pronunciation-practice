import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { ROOT } from "./paths.ts";

const ARCHIVE_URL =
  "https://github.com/lggruspe/word2ipa/releases/download/v2023.09.05/word2ipa-2023.09.05.tar.gz";
const ENTRY_NAME = "word2ipa-2023.09.05/broad.tsv";
const OUTPUT_FILE = join(ROOT, "src", "data", "ipa-transcriptions.json");
const INDEX_FILE = join(ROOT, "src", "data", "reference-words.json");

function tarEntry(archive: Buffer, name: string): string {
  let offset = 0;
  while (offset + 512 <= archive.length) {
    const header = archive.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const entryName = header.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
    const rawSize = header.subarray(124, 136).toString("utf8").replace(/\0.*$/, "").trim();
    const size = Number.parseInt(rawSize, 8) || 0;
    const type = String.fromCharCode(header[156]);
    const start = offset + 512;
    if (entryName === name && (type === "0" || type === "\0")) {
      return archive.subarray(start, start + size).toString("utf8");
    }
    offset = start + Math.ceil(size / 512) * 512;
  }
  throw new Error(`Tar entry ${name} not found`);
}

async function main(): Promise<void> {
  const response = await fetch(ARCHIVE_URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status} ${response.statusText}`);
  const archive = gunzipSync(Buffer.from(await response.arrayBuffer()));
  const table = tarEntry(archive, ENTRY_NAME);

  const index = JSON.parse(readFileSync(INDEX_FILE, "utf8")) as { words: { word: string }[] };
  const vocabulary = new Set(index.words.map((entry) => entry.word));
  const transcriptions = new Map<string, string>();
  for (const rawLine of table.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    if (!line) continue;
    const [language, word, ipa] = line.split("\t");
    if (language === "en" && vocabulary.has(word) && ipa && !transcriptions.has(word)) {
      transcriptions.set(word, ipa);
    }
  }

  const words = [...vocabulary]
    .filter((word) => transcriptions.has(word))
    .sort()
    .map((word) => ({ word, ipa: transcriptions.get(word)! }));
  const header = JSON.stringify(
    {
      source: "Wiktionary via word2ipa broad.tsv (2023-09-05)",
      license: "CC BY-SA 3.0",
      url: ARCHIVE_URL,
      words: [],
    },
    null,
    2,
  );
  const body = words.map((entry) => `    ${JSON.stringify(entry)}`).join(",\n");
  writeFileSync(OUTPUT_FILE, `${header.replace('"words": []', `"words": [\n${body}\n  ]`)}\n`);
  console.log(`${words.length}/${vocabulary.size} words have Wiktionary IPA`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
