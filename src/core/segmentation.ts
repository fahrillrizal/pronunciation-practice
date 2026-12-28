import type { DtwResult } from "./dtw.ts";
import { FRAME_MS, frameCenterMs } from "./time.ts";
import type { PhonemeMeasurement, PhonemeSegment, TimeSpan } from "./types.ts";

function referenceFrameOwners(phonemes: readonly PhonemeSegment[], frameCount: number): number[] {
  const owners: number[] = [];
  let p = 0;
  for (let f = 0; f < frameCount; f++) {
    while (p < phonemes.length - 1 && frameCenterMs(f) >= phonemes[p].endMs) p++;
    owners.push(p);
  }
  return owners;
}

export function segmentByPath(
  phonemes: readonly PhonemeSegment[],
  referenceFrameCount: number,
  userTotalMs: number,
  alignment: DtwResult,
): { measurements: PhonemeMeasurement[]; userSpans: TimeSpan[] } {
  const owners = referenceFrameOwners(phonemes, referenceFrameCount);
  const frames = new Uint32Array(phonemes.length);
  const sum = new Float64Array(phonemes.length);
  const count = new Uint32Array(phonemes.length);
  let userFrameCount = 0;
  alignment.path.forEach(([refFrame, userFrame], k) => {
    const p = owners[refFrame];
    sum[p] += alignment.pathCosts[k];
    count[p]++;
    // Only the first pairing owns the user frame, even when DTW repeats it.
    if (userFrame === userFrameCount) {
      frames[p]++;
      userFrameCount++;
    }
  });

  const userSpans: TimeSpan[] = [];
  let cursor = 0;
  let endMs = 0;
  const measurements = phonemes.map((ph, index): PhonemeMeasurement => {
    const startMs = endMs;
    cursor += frames[index];
    // Split adjacent frame centers halfway and include both edges of the clip.
    if (frames[index]) endMs = cursor === userFrameCount ? userTotalMs : frameCenterMs(cursor) - FRAME_MS / 2;
    userSpans.push({ startMs, endMs });
    return {
      index,
      phoneme: ph.phoneme,
      referenceDurationMs: ph.endMs - ph.startMs,
      userDurationMs: endMs - startMs,
      mappedFrames: frames[index],
      distance: count[index] ? sum[index] / count[index] : 0,
    };
  });

  return { measurements, userSpans };
}
