export function base64ToWavData(base64: string): {
  blob: Blob;
  bytes: Uint8Array;
} {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return {
    blob: new Blob([bytes], { type: "audio/wav" }),
    bytes,
  };
}

/**
 * Computes normalized RMS/peak envelope bars directly from 16-bit PCM WAV data
 * for real audio-reactive waveform rendering without modifying the underlying WAV.
 */
export function extractWaveformPeaks(
  wavBytes: Uint8Array,
  barCount = 56,
): number[] {
  const fallback = Array.from({ length: barCount }, () => 0.25);
  if (wavBytes.length < 48) return fallback;

  const view = new DataView(
    wavBytes.buffer,
    wavBytes.byteOffset,
    wavBytes.byteLength,
  );

  let dataStart = 44;
  let dataLength = wavBytes.length - 44;

  // Locate 'data' subchunk safely
  let offset = 12;
  while (offset + 8 <= wavBytes.length) {
    const id =
      String.fromCharCode(wavBytes[offset]) +
      String.fromCharCode(wavBytes[offset + 1]) +
      String.fromCharCode(wavBytes[offset + 2]) +
      String.fromCharCode(wavBytes[offset + 3]);
    const size = view.getUint32(offset + 4, true);
    if (id === "data") {
      dataStart = offset + 8;
      dataLength = Math.min(size, wavBytes.length - dataStart);
      break;
    }
    offset += 8 + size + (size % 2);
  }

  const totalSamples = Math.floor(dataLength / 2);
  if (totalSamples < barCount) return fallback;

  const samplesPerBar = Math.floor(totalSamples / barCount);
  const rawBars: number[] = [];
  let maxPeak = 0.001;

  for (let b = 0; b < barCount; b += 1) {
    const startSample = b * samplesPerBar;
    const endSample =
      b === barCount - 1 ? totalSamples : startSample + samplesPerBar;
    const step = Math.max(1, Math.floor((endSample - startSample) / 64));

    let sumSquares = 0;
    let count = 0;
    for (let s = startSample; s < endSample; s += step) {
      const byteIndex = dataStart + s * 2;
      if (byteIndex + 1 >= wavBytes.length) break;
      const sample = view.getInt16(byteIndex, true) / 32768;
      sumSquares += sample * sample;
      count += 1;
    }

    const rms = count > 0 ? Math.sqrt(sumSquares / count) : 0;
    rawBars.push(rms);
    if (rms > maxPeak) maxPeak = rms;
  }

  return rawBars.map((val) => {
    const normalized = Math.pow(val / maxPeak, 0.72);
    return Math.max(0.14, Math.min(1, normalized));
  });
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
