import type { EmotionId } from '../types/bot';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.45;
  private onPlayCallback: ((freq: number, durationMs: number) => void) | null = null;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public setOnPlayListener(cb: ((freq: number, durationMs: number) => void) | null) {
    this.onPlayCallback = cb;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    delaySec = 0,
    type: OscillatorType = 'triangle',
    gainScale = 1
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + durationSec);
    }

    const peakGain = 0.14 * this.volume * gainScale;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);

    if (this.onPlayCallback && delaySec === 0) {
      this.onPlayCallback(freqStart, Math.round(durationSec * 1000));
    }
  }

  public playEmotionSound(emotion: EmotionId) {
    switch (emotion) {
      case 'happy':
        // Double upward chirp
        this.playTone(680, 960, 0.09, 0, 'triangle', 1.0);
        this.playTone(880, 1280, 0.12, 0.1, 'triangle', 1.0);
        break;
      case 'curious':
        // Questioning rising inflection
        this.playTone(440, 740, 0.16, 0, 'sine', 0.9);
        break;
      case 'purring':
        // Soft low rhythmic rumble trill
        this.playTone(135, 165, 0.1, 0, 'sine', 0.7);
        this.playTone(145, 175, 0.1, 0.11, 'sine', 0.75);
        this.playTone(135, 160, 0.11, 0.22, 'sine', 0.65);
        break;
      case 'startled':
        // Sharp high double-pip
        this.playTone(1180, 1520, 0.06, 0, 'square', 0.45);
        this.playTone(1420, 920, 0.09, 0.07, 'square', 0.4);
        break;
      case 'sleepy':
        // Gentle descending sigh
        this.playTone(460, 230, 0.28, 0, 'sine', 0.65);
        break;
      case 'annoyed':
        // Short flat low buzz
        this.playTone(210, 170, 0.14, 0, 'sawtooth', 0.35);
        this.playTone(190, 155, 0.14, 0.16, 'sawtooth', 0.35);
        break;
      case 'low_battery':
        // Two-step descending warning chime
        this.playTone(520, 480, 0.1, 0, 'triangle', 0.6);
        this.playTone(340, 290, 0.18, 0.13, 'triangle', 0.6);
        break;
      case 'neutral':
      default:
        this.playTone(520, 560, 0.07, 0, 'sine', 0.5);
        break;
    }
  }

  public playTouchTick(kind: 'head' | 'chin' | 'poke') {
    if (kind === 'head') {
      this.playTone(740, 980, 0.08, 0, 'triangle', 0.7);
    } else if (kind === 'chin') {
      this.playTone(580, 780, 0.09, 0, 'sine', 0.75);
      this.playTone(780, 920, 0.09, 0.08, 'sine', 0.65);
    } else {
      this.playTone(920, 620, 0.07, 0, 'square', 0.35);
    }
  }

  public playChargerPlug(plugged: boolean) {
    if (plugged) {
      this.playTone(440, 660, 0.08, 0, 'triangle', 0.6);
      this.playTone(660, 880, 0.11, 0.09, 'triangle', 0.65);
    } else {
      this.playTone(660, 440, 0.09, 0, 'triangle', 0.5);
    }
  }
}

export const soundEngine = new SoundEngine();
