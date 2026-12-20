/**
 * WAV (RIFF, integer PCM) reading and writing for the recording room: the
 * browser encodes each take as 48 kHz / 24-bit / mono, the dev server joins
 * takes into the master. Pure, no Node or DOM APIs.
 */

export const RECORDING_SAMPLE_RATE = 48000;
export const RECORDING_BITS = 24;

export type WavInfo = {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  /** The PCM bytes (a view into the input) */
  data: Uint8Array;
  frames: number;
  duration: number;
};

/** A canonical 44-byte header for `dataBytes` bytes of integer PCM */
export function wavHeader(dataBytes: number, sampleRate = RECORDING_SAMPLE_RATE, channels = 1, bits = RECORDING_BITS) {
  const header = new Uint8Array(44);
  const view = new DataView(header.buffer);
  const ascii = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  const blockAlign = channels * (bits / 8);
  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // integer PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bits, true);
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);
  return header;
}

/** Float samples (-1..1) -> a 24-bit mono WAV file */
export function encodeWav24(samples: Float32Array, sampleRate = RECORDING_SAMPLE_RATE): Uint8Array {
  const out = new Uint8Array(44 + samples.length * 3);
  out.set(wavHeader(samples.length * 3, sampleRate, 1, 24), 0);
  let o = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const v = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
    out[o++] = v & 0xff;
    out[o++] = (v >> 8) & 0xff;
    out[o++] = (v >> 16) & 0xff;
  }
  return out;
}

/** Reads the fmt and data chunks of a PCM WAV. Throws on anything else. */
export function parseWav(bytes: Uint8Array): WavInfo {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (bytes.byteLength < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Not a WAV file");
  let fmt: { channels: number; sampleRate: number; bitsPerSample: number } | null = null;
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const id = tag(offset);
    let size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      const format = view.getUint16(body, true);
      // 1 = PCM, 0xFFFE = extensible (PCM in practice for our files)
      if (format !== 1 && format !== 0xfffe) throw new Error("WAV is not integer PCM");
      fmt = {
        channels: view.getUint16(body + 2, true),
        sampleRate: view.getUint32(body + 4, true),
        bitsPerSample: view.getUint16(body + 14, true)
      };
    } else if (id === "data") {
      if (!fmt) throw new Error("WAV data before fmt");
      // Streams written without a final size carry 0 or 0xFFFFFFFF
      if (size === 0 || body + size > bytes.byteLength) size = bytes.byteLength - body;
      const blockAlign = fmt.channels * (fmt.bitsPerSample / 8);
      const frames = Math.floor(size / blockAlign);
      return {
        ...fmt,
        data: bytes.subarray(body, body + frames * blockAlign),
        frames,
        duration: frames / fmt.sampleRate
      };
    }
    offset = body + size + (size % 2);
  }
  throw new Error("WAV has no data");
}
