/** Shared tuning: one semitone brighter, about 8% quicker in total. */
export const VOICE_SAMPLE_RATE = 24_000;
export const VOICE_PITCH_RATE = 2 ** (1 / 12);
export const VOICE_SYNTHESIS_SPEED = 1.08 / VOICE_PITCH_RATE;

/** Incremental mono s16le decoder. Keeps quiet word edges; never clips voiced samples.
 * Ten-millisecond RMS windows prevent zero-crossings being mistaken for pauses.
 * Retained silence is bounded even if the provider streams seconds of silence.
 */
export class TillyPcmProcessor {
  private byte: number | undefined;
  private frame: number[] = [];
  private quietHead: number[][] = [];
  private quietTail: number[][] = [];
  private quietFrames = 0;
  private output: number[] = [];
  private emitFrame(frame: number[]) {
    const rms = Math.sqrt(frame.reduce((sum, x) => sum + x * x, 0) / frame.length);
    if (rms < 10 ** (-42 / 20)) {
      this.quietFrames++;
      if (this.quietFrames <= 9) this.quietHead.push(frame);
      else { this.quietTail.push(frame); if (this.quietTail.length > 9) this.quietTail.shift(); }
    } else { this.flushQuiet(); this.output.push(...frame); }
  }
  private flushQuiet() {
    const count = this.quietFrames;
    const retained = count < 10 ? count : count < 30 ? 8 : 18;
    const all = [...this.quietHead, ...this.quietTail];
    const first = Math.ceil(retained / 2), last = Math.floor(retained / 2);
    const frames = count <= retained ? all : [...all.slice(0, first), ...all.slice(-last)];
    for (const frame of frames) this.output.push(...frame);
    this.quietHead = []; this.quietTail = []; this.quietFrames = 0;
  }
  push(bytes: Uint8Array): Float32Array {
    for (const value of bytes) {
      if (this.byte === undefined) this.byte = value;
      else {
        let sample = this.byte | value << 8; if (sample >= 32768) sample -= 65536;
        this.byte = undefined; this.frame.push(sample / 32768);
        if (this.frame.length === 240) { this.emitFrame(this.frame); this.frame = []; }
      }
    }
    const output = new Float32Array(this.output); this.output = []; return output;
  }
  finish(): Float32Array {
    if (this.byte !== undefined) throw new Error("Incomplete voice audio");
    if (this.frame.length) this.emitFrame(this.frame);
    this.frame = []; this.flushQuiet();
    const output = new Float32Array(this.output); this.output = []; return output;
  }
}
