// 奶蛙大笑原声音轨播放器 —— 纯 WebAudio 实现，遵循四层架构隔离（不直接依赖 adapters 或 @tauri-apps/*）
// AudioBuffer 解码按 audioUrl 懒加载缓存，rev 序号防异步回调覆盖。

import { LAUGH_TIMELINE } from "./laugh";

export class NaiwaLaughVoice {
  enabled = true;
  volume = 0.8; // 0..1
  private readonly audioUrl: string;
  private context: AudioContext | null = null;
  private recording: Promise<AudioBuffer> | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private cue: number | null = null;
  private revision = 0;

  constructor(audioUrl = "/assets/laugh.wav") {
    this.audioUrl = audioUrl || "/assets/laugh.wav";
  }

  /** laughStart:音频起始时刻(ms);now:当前时刻。非窗口期或静音时传 null 立即停播。 */
  sync(laughStart: number | null, now: number): void {
    const active = laughStart !== null && now < laughStart + LAUGH_TIMELINE.audioDur ? laughStart : null;
    if (active === this.cue) {
      if (this.gain && this.enabled) {
        this.gain.gain.value = Math.max(0, Math.min(1.5, this.volume));
      }
      return;
    }
    this.cue = active;
    const rev = ++this.revision;
    this.stopSource();
    if (active !== null && this.enabled && this.volume > 0) {
      void this.play(active, now, rev).catch((err: unknown) => {
        console.warn("奶蛙大笑音效播放失败", err);
      });
    }
  }

  private stopSource(): void {
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        // 忽略已停止音轨
      }
      this.source.disconnect();
      this.source = null;
    }
    if (this.gain) {
      this.gain.disconnect();
      this.gain = null;
    }
  }

  private async play(startAt: number, now: number, rev: number): Promise<void> {
    if (typeof AudioContext === "undefined" || typeof fetch !== "function") return;
    const ctx = (this.context ??= new AudioContext());
    this.recording ??= fetch(this.audioUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`无法读取大笑音效 ${this.audioUrl}`);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .catch((err: unknown) => {
        this.recording = null;
        throw err;
      });

    const [buf] = await Promise.all([
      this.recording,
      ctx.state === "running" ? Promise.resolve() : ctx.resume(),
    ]);
    if (rev !== this.revision) return;

    const deltaSec = (startAt - now) / 1000;
    const offsetSec = Math.max(0, -deltaSec);
    const maxDur = LAUGH_TIMELINE.audioDur / 1000;
    const durationSec = Math.min(maxDur, buf.duration) - offsetSec;
    if (durationSec <= 0) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.5, this.volume));
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime + Math.max(0, deltaSec), offsetSec, durationSec);
    this.source = src;
    this.gain = gain;
  }

  stop(): void {
    this.cue = null;
    this.revision += 1;
    this.stopSource();
  }

  dispose(): void {
    this.stop();
    if (this.context) {
      void this.context.close().catch(() => {});
      this.context = null;
    }
    this.recording = null;
  }
}
