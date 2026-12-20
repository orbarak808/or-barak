/**
 * The recording room's audio engine: one microphone stream, processing off,
 * into a 48 kHz AudioContext. An AudioWorklet copies the raw samples (no
 * MediaRecorder, which is lossy) and answers "mark" with the exact number of
 * samples recorded so far, so sentence marks come from the audio clock. An
 * AnalyserNode feeds the level meter. Nothing is ever connected to the
 * speakers: the worklet has no outputs.
 */
import { RECORDING_SAMPLE_RATE } from "@/lib/library/wav";

const WORKLET = `
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.state = "idle";
    this.frames = 0;
    this.buffer = new Float32Array(9600);
    this.used = 0;
    this.port.onmessage = (event) => {
      const message = event.data;
      if (message.type === "start") { this.state = "rec"; this.frames = 0; this.used = 0; }
      else if (message.type === "pause") { this.flush(); this.state = "paused"; }
      else if (message.type === "resume") { this.state = "rec"; }
      else if (message.type === "stop") { this.flush(); this.state = "idle"; this.port.postMessage({ type: "stopped", frames: this.frames }); }
      else if (message.type === "mark") { this.port.postMessage({ type: "mark", id: message.id, frame: this.frames }); }
    };
  }
  flush() {
    if (!this.used) return;
    const chunk = this.buffer.slice(0, this.used);
    this.used = 0;
    this.port.postMessage({ type: "chunk", data: chunk }, [chunk.buffer]);
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (this.state === "rec" && channel) {
      for (let i = 0; i < channel.length; i++) {
        this.buffer[this.used++] = channel[i];
        if (this.used === this.buffer.length) this.flush();
      }
      this.frames += channel.length;
    }
    return true;
  }
}
registerProcessor("recording-room-capture", Capture);
`;

export type MicInfo = {
  label: string;
  deviceId: string;
  /** What the device delivers (may be missing in some browsers) */
  trackSampleRate?: number;
  channels?: number;
  /** What the recording runs at */
  contextSampleRate: number;
  processingOff: boolean;
};

export const PROCESSING_OFF = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false
} as const;

/** Asks for permission once, then lists every audio input by name */
export async function listInputs(): Promise<MediaDeviceInfo[]> {
  const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
  probe.getTracks().forEach((track) => track.stop());
  return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput");
}

type Pending = { resolve: (frame: number) => void };

export class Microphone {
  readonly context: AudioContext;
  readonly analyser: AnalyserNode;
  readonly info: MicInfo;
  private stream: MediaStream;
  private node: AudioWorkletNode;
  private source: MediaStreamAudioSourceNode;
  private chunks: Float32Array[] = [];
  private onChunk: ((chunk: Float32Array) => void) | null = null;
  private marks = new Map<string, Pending>();
  private stopped: ((frames: number) => void) | null = null;
  private markId = 0;

  private constructor(context: AudioContext, stream: MediaStream, node: AudioWorkletNode, source: MediaStreamAudioSourceNode) {
    this.context = context;
    this.stream = stream;
    this.node = node;
    this.source = source;
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 2048;
    source.connect(this.analyser);
    source.connect(node);
    const track = stream.getAudioTracks()[0];
    const settings = track.getSettings();
    this.info = {
      label: track.label || "Microphone",
      deviceId: settings.deviceId ?? "",
      trackSampleRate: settings.sampleRate,
      channels: settings.channelCount,
      contextSampleRate: context.sampleRate,
      processingOff: !settings.echoCancellation && !settings.noiseSuppression && !settings.autoGainControl
    };
    node.port.onmessage = (event: MessageEvent) => {
      const message = event.data as { type: string; data?: Float32Array; id?: string; frame?: number; frames?: number };
      if (message.type === "chunk" && message.data) {
        this.chunks.push(message.data);
        this.onChunk?.(message.data);
      } else if (message.type === "mark" && message.id) {
        this.marks.get(message.id)?.resolve(message.frame ?? 0);
        this.marks.delete(message.id);
      } else if (message.type === "stopped") {
        this.stopped?.(message.frames ?? 0);
        this.stopped = null;
      }
    };
  }

  static async open(deviceId?: string) {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
        ...PROCESSING_OFF,
        channelCount: 1,
        sampleRate: RECORDING_SAMPLE_RATE
      }
    });
    const context = new AudioContext({ sampleRate: RECORDING_SAMPLE_RATE, latencyHint: "interactive" });
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    try {
      await context.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const source = context.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(context, "recording-room-capture", {
      numberOfInputs: 1,
      numberOfOutputs: 0,
      channelCount: 1,
      channelCountMode: "explicit",
      channelInterpretation: "speakers"
    });
    if (context.state === "suspended") await context.resume();
    return new Microphone(context, stream, node, source);
  }

  /** Starts a new capture. `onChunk` sees every block (for IndexedDB). */
  start(onChunk?: (chunk: Float32Array) => void) {
    this.chunks = [];
    this.onChunk = onChunk ?? null;
    void this.context.resume();
    this.node.port.postMessage({ type: "start" });
  }

  pause() {
    this.node.port.postMessage({ type: "pause" });
  }

  resume() {
    this.node.port.postMessage({ type: "resume" });
  }

  /** The number of samples recorded at this moment, from the worklet */
  mark(): Promise<number> {
    const id = String(++this.markId);
    return new Promise((resolve) => {
      this.marks.set(id, { resolve });
      this.node.port.postMessage({ type: "mark", id });
    });
  }

  /** Ends the capture and returns every sample */
  stop(): Promise<Float32Array> {
    return new Promise((resolve) => {
      this.stopped = (frames) => {
        const out = new Float32Array(frames);
        let at = 0;
        for (const chunk of this.chunks) {
          out.set(chunk.subarray(0, Math.max(0, frames - at)), at);
          at += chunk.length;
        }
        this.chunks = [];
        this.onChunk = null;
        resolve(out);
      };
      this.node.port.postMessage({ type: "stop" });
    });
  }

  close() {
    this.node.port.onmessage = null;
    this.source.disconnect();
    this.stream.getTracks().forEach((track) => track.stop());
    void this.context.close();
  }
}

/** Peak of the analyser's current window, in dBFS */
export function readPeakDb(analyser: AnalyserNode, buffer: Float32Array<ArrayBuffer>) {
  analyser.getFloatTimeDomainData(buffer);
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = Math.abs(buffer[i]);
    if (v > peak) peak = v;
  }
  return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
}
