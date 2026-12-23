// Synthesized 1930s Fleischer / Cuphead Ragtime, Jazz Blues & Big-Band Swing Music + Cartoon SFX (Web Audio API)

export type MusicIntensity = 'studio' | 'catacombs' | 'miniboss' | 'boss' | 'climax';

interface BrassStabOptions {
  duration: number;
  volume: number;
  brightness?: number;
  detuneCents?: number;
  attack?: number;
}

interface PianoChordOptions {
  duration: number;
  volume: number;
  brightness?: number;
  staccato?: boolean;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// -----------------------------------------------------------------------------
// 1930s 64-step (8-bar x 8 swung eighth notes) Musical Charts
// 0 = rest, positive number = MIDI note
// -----------------------------------------------------------------------------

// 1. STUDIO: Playful 1930s Animator Workshop Ragtime (F Major, stride oom-pah)
const STUDIO_BASS: readonly number[] = [
  // Bar 0: F6        Bar 1: D7         Bar 2: G7         Bar 3: C7
  41, 0, 0, 0, 48, 0, 0, 0,
  38, 0, 0, 0, 45, 0, 0, 0,
  43, 0, 0, 0, 50, 0, 0, 0,
  36, 0, 0, 0, 43, 0, 40, 0,
  // Bar 4: F6->F7    Bar 5: Bb6->Bdim  Bar 6: F6/C->D7   Bar 7: G7->C7
  41, 0, 0, 0, 45, 0, 0, 0,
  46, 0, 0, 0, 47, 0, 0, 0,
  48, 0, 0, 0, 38, 0, 0, 0,
  43, 0, 0, 0, 36, 0, 40, 0,
];

const STUDIO_STRIDE_CHORDS: Readonly<Record<number, readonly number[]>> = {
  2: [57, 60, 62], 6: [57, 60, 62],
  10: [54, 57, 60], 14: [54, 57, 60],
  18: [53, 57, 59], 22: [53, 57, 59],
  26: [52, 55, 58], 29: [52, 55, 58],
  34: [57, 60, 62], 38: [57, 60, 63],
  42: [58, 62, 65], 46: [59, 62, 65],
  50: [57, 60, 65], 54: [54, 57, 60],
  58: [53, 59, 62], 62: [52, 58, 62],
};

const STUDIO_LEAD: readonly number[] = [
  // Playful syncopated ragtime clarinet/piano melody
  69, 0, 72, 74, 0, 72, 69, 65,
  66, 0, 69, 72, 0, 69, 0, 0,
  67, 0, 71, 74, 0, 77, 74, 71,
  72, 0, 70, 67, 64, 0, 67, 0,
  69, 0, 72, 74, 0, 77, 76, 75,
  74, 0, 70, 67, 74, 0, 71, 68,
  69, 72, 77, 0, 74, 0, 72, 69,
  71, 0, 74, 72, 0, 70, 67, 0,
];

// 2. CATACOMBS: Nocturnal 1930s Speakeasy Jazz Blues in D Minor
const CATACOMBS_BASS: readonly number[] = [
  // Bar 0: Dm6       Bar 1: A7b9       Bar 2: Dm6->D7    Bar 3: Gm6
  38, 0, 41, 0, 45, 0, 47, 0,
  45, 0, 43, 0, 41, 0, 40, 0,
  38, 0, 41, 0, 45, 0, 48, 0,
  43, 0, 46, 0, 50, 0, 46, 0,
  // Bar 4: Dm6       Bar 5: Bb7        Bar 6: A7alt      Bar 7: Dm6->Eb7(sub)
  38, 0, 45, 0, 41, 0, 38, 0,
  34, 0, 38, 0, 41, 0, 44, 0,
  33, 0, 37, 0, 40, 0, 43, 0,
  38, 0, 41, 0, 40, 0, 39, 0,
];

const CATACOMBS_COMP_CHORDS: Readonly<Record<number, readonly number[]>> = {
  3: [53, 57, 59, 62],
  10: [55, 58, 61, 64],
  19: [53, 57, 60, 62],
  26: [55, 58, 62, 64],
  35: [53, 57, 59, 62],
  42: [56, 58, 62, 65],
  51: [55, 58, 61, 64],
  58: [53, 57, 59, 62],
  62: [55, 58, 61, 63],
};

// Bars 0-3: smoky muted trumpet; Bars 4-7: woody blues clarinet answer
const CATACOMBS_LEAD: readonly number[] = [
  // Smoky blue-note phrases (Ab = 68, F = 65, D = 62, C# = 61)
  0, 65, 68, 67, 65, 0, 62, 0,
  0, 64, 67, 65, 61, 0, 0, 0,
  62, 0, 65, 68, 69, 0, 72, 0,
  70, 0, 67, 64, 62, 0, 0, 0,
  0, 69, 72, 74, 0, 72, 69, 68,
  65, 0, 62, 65, 68, 0, 65, 0,
  64, 0, 61, 64, 67, 65, 64, 0,
  62, 0, 0, 68, 67, 65, 61, 0,
];

// 3. MINIBOSS: Brassy Stomping Dixieland Swing (Baron Trombone, Bb7 stomp)
const MINIBOSS_BASS: readonly number[] = [
  // Bar 0: Bb7       Bar 1: Bb7->Bdim  Bar 2: Eb7        Bar 3: Edim7
  34, 0, 38, 0, 41, 0, 43, 0,
  44, 0, 41, 0, 38, 0, 35, 0,
  39, 0, 43, 0, 46, 0, 48, 0,
  40, 0, 43, 0, 46, 0, 49, 0,
  // Bar 4: Bb/F->G7  Bar 5: C7         Bar 6: F7         Bar 7: Bb7->F7#5
  41, 0, 38, 0, 43, 0, 47, 0,
  36, 0, 40, 0, 43, 0, 46, 0,
  41, 0, 45, 0, 48, 0, 51, 0,
  34, 0, 38, 0, 41, 0, 36, 41,
];

const MINIBOSS_HORN_STABS: Readonly<Record<number, readonly number[]>> = {
  0: [58, 62, 68], 3: [58, 62, 68], 6: [60, 65, 70],
  10: [58, 62, 68], 14: [59, 62, 68],
  16: [61, 63, 67], 19: [61, 63, 67], 22: [63, 67, 70],
  26: [61, 64, 67], 30: [61, 64, 70],
  32: [58, 62, 65], 36: [59, 62, 65], 39: [59, 65, 71],
  42: [58, 60, 64], 46: [58, 64, 67],
  48: [57, 63, 65], 51: [57, 63, 69], 54: [60, 63, 69],
  56: [58, 62, 65], 60: [57, 61, 63, 69], 63: [57, 61, 63, 69],
};

const MINIBOSS_LEAD: readonly number[] = [
  70, 0, 73, 74, 0, 77, 74, 70,
  68, 0, 70, 74, 0, 71, 0, 0,
  75, 0, 73, 70, 75, 0, 79, 0,
  76, 0, 73, 70, 67, 0, 70, 0,
  74, 0, 70, 65, 71, 0, 74, 77,
  76, 0, 72, 70, 67, 0, 72, 0,
  75, 77, 75, 72, 69, 0, 72, 75,
  74, 0, 70, 0, 73, 77, 0, 0,
];

// 4. BOSS: Cuphead-Style Fast Big-Band Showdown (D Minor, 172 BPM)
const BOSS_BASS: readonly number[] = [
  // Bar 0: Dm        Bar 1: Dm/A->A7   Bar 2: Gm7        Bar 3: C7->A7
  38, 0, 41, 0, 43, 0, 44, 0,
  45, 0, 48, 0, 47, 0, 46, 45,
  43, 0, 46, 0, 50, 0, 49, 0,
  48, 0, 46, 0, 45, 0, 43, 40,
  // Bar 4: Dm        Bar 5: Bb7->E7    Bar 6: A7         Bar 7: Dm->A7#5
  38, 0, 41, 0, 45, 0, 48, 0,
  46, 0, 44, 0, 40, 0, 44, 0,
  45, 0, 43, 0, 41, 0, 40, 37,
  38, 0, 41, 0, 44, 0, 45, 40,
];

const BOSS_HORN_STABS: Readonly<Record<number, readonly number[]>> = {
  0: [62, 65, 69], 3: [62, 65, 71], 6: [62, 65, 69],
  10: [61, 64, 67], 13: [61, 67, 70],
  16: [62, 65, 67, 70], 19: [62, 67, 70], 22: [65, 67, 70],
  24: [64, 67, 70], 28: [61, 64, 67, 70], 31: [61, 67, 73],
  32: [62, 65, 69, 74], 35: [62, 65, 71],
  40: [62, 65, 68, 70], 44: [62, 64, 68, 71], 47: [62, 68, 74],
  48: [61, 64, 67, 73], 51: [61, 67, 70], 54: [61, 67, 73],
  56: [62, 65, 69], 59: [62, 65, 71], 62: [61, 65, 67, 73],
};

const BOSS_LEAD: readonly number[] = [
  74, 0, 77, 76, 74, 73, 74, 0,
  77, 79, 81, 0, 80, 77, 76, 74,
  79, 0, 77, 74, 70, 74, 77, 79,
  76, 74, 72, 70, 69, 73, 76, 79,
  81, 0, 77, 74, 77, 81, 84, 81,
  80, 77, 74, 70, 71, 74, 76, 80,
  81, 79, 77, 76, 74, 73, 74, 76,
  74, 0, 77, 80, 81, 0, 85, 0,
];

// 5. CLIMAX: Double-Time Frantic Phase 3 Big-Band Finale (Modulated up to E Minor, 208 BPM)
const CLIMAX_BASS: readonly number[] = [
  // Bar 0: Em        Bar 1: Em/B->B7   Bar 2: Am7        Bar 3: D7->B7
  40, 0, 43, 45, 46, 0, 47, 46,
  47, 0, 50, 49, 48, 0, 47, 45,
  45, 0, 48, 50, 52, 0, 51, 50,
  50, 0, 48, 47, 47, 0, 45, 42,
  // Bar 4: Em        Bar 5: C7->F#7    Bar 6: B7alt      Bar 7: Em->B7#5
  40, 0, 43, 47, 50, 0, 48, 47,
  48, 0, 46, 45, 42, 0, 46, 48,
  47, 0, 45, 43, 42, 0, 41, 39,
  40, 43, 46, 47, 47, 0, 51, 47,
];

// Soaring octave big-band brass stabs!
const CLIMAX_OCTAVE_STABS: Readonly<Record<number, readonly number[]>> = {
  0: [64, 67, 71, 76], 3: [64, 71, 76], 5: [67, 74, 79], 7: [66, 73, 78],
  8: [67, 71, 76, 79], 11: [63, 69, 75], 14: [63, 69, 75, 81],
  16: [64, 69, 72, 76], 19: [67, 72, 79], 22: [69, 76, 81],
  24: [66, 72, 78], 27: [63, 69, 75], 30: [63, 69, 75, 83],
  32: [64, 67, 71, 76, 83], 35: [67, 71, 79], 38: [70, 76, 82],
  40: [64, 70, 76], 43: [66, 70, 78], 46: [66, 73, 78, 82],
  48: [63, 69, 75, 83], 51: [63, 69, 75], 54: [63, 71, 75, 83],
  56: [64, 67, 71, 76], 58: [67, 71, 79], 60: [70, 76, 82], 62: [71, 75, 83],
};

const CLIMAX_LEAD: readonly number[] = [
  76, 79, 82, 83, 82, 79, 76, 75,
  76, 79, 83, 86, 85, 83, 81, 79,
  81, 79, 76, 72, 76, 79, 81, 84,
  83, 81, 78, 75, 71, 75, 78, 83,
  88, 86, 83, 82, 79, 76, 79, 83,
  84, 82, 79, 76, 78, 81, 82, 84,
  83, 81, 79, 78, 76, 75, 78, 81,
  83, 86, 87, 88, 0, 83, 87, 88,
];

interface ModeTiming {
  bpm: number;
  swingRatio: number; // fraction of a quarter-note beat occupied by the downbeat 8th (0.5 = straight, 0.63 = classic swing)
}

const MODE_TIMINGS: Record<MusicIntensity, ModeTiming> = {
  studio: { bpm: 124, swingRatio: 0.61 },
  catacombs: { bpm: 96, swingRatio: 0.65 },
  miniboss: { bpm: 138, swingRatio: 0.63 },
  boss: { bpm: 172, swingRatio: 0.62 },
  climax: { bpm: 208, swingRatio: 0.58 },
};

export class CartoonAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBusIn: GainNode | null = null;
  private musicSubBus: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicTimer: number | null = null;
  private isPlayingMusic = false;
  private nextNoteTime = 0;
  private step = 0;
  private intensity: MusicIntensity = 'studio';

  private readonly scheduleAheadSec = 0.11;
  private readonly schedulerIntervalMs = 25;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Gentle master limiter so layered big-band horns + SFX stay punchy without harsh clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;
      compressor.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(compressor);

      // Vintage 1930s optical soundtrack / shellac warmth chain for music
      this.musicBusIn = ctx.createGain();
      this.musicBusIn.gain.value = 0.36;

      const musicHp = ctx.createBiquadFilter();
      musicHp.type = 'highpass';
      musicHp.frequency.value = 52;
      musicHp.Q.value = 0.7;

      const musicWarmMid = ctx.createBiquadFilter();
      musicWarmMid.type = 'peaking';
      musicWarmMid.frequency.value = 460;
      musicWarmMid.Q.value = 0.85;
      musicWarmMid.gain.value = 2.4;

      const musicVintageLp = ctx.createBiquadFilter();
      musicVintageLp.type = 'lowpass';
      musicVintageLp.frequency.value = 4600;
      musicVintageLp.Q.value = 0.75;

      const warmSaturation = ctx.createWaveShaper();
      warmSaturation.curve = this.createWarmCurve(512);
      warmSaturation.oversample = 'none';

      this.musicBusIn.connect(musicHp);
      musicHp.connect(musicWarmMid);
      musicWarmMid.connect(warmSaturation);
      warmSaturation.connect(musicVintageLp);
      musicVintageLp.connect(this.masterGain);

      // SFX bus with gentle cinema-horn top roll-off so SFX sit inside the 1930s world
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.68;

      const sfxLp = ctx.createBiquadFilter();
      sfxLp.type = 'lowpass';
      sfxLp.frequency.value = 7400;
      sfxLp.Q.value = 0.6;

      this.sfxGain.connect(sfxLp);
      sfxLp.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(ctx, 1.6);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.78, now, 0.02);
    }
    return this.muted;
  }

  public setIntensity(mode: MusicIntensity): void {
    if (this.intensity === mode) return;
    this.intensity = mode;
    if (this.isPlayingMusic) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public startMusic(): void {
    this.unlock();
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.step = 0;

    if (this.ctx && this.musicBusIn) {
      this.createFreshMusicSubBus();
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    this.musicTimer = window.setInterval(() => this.scheduleMusic(), this.schedulerIntervalMs);
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    // Smooth click-free fade-out and isolation of any lookahead-scheduled notes
    if (this.musicSubBus && this.ctx) {
      const oldSub = this.musicSubBus;
      this.musicSubBus = null;
      const now = this.ctx.currentTime;
      try {
        oldSub.gain.cancelScheduledValues(now);
        oldSub.gain.setValueAtTime(Math.max(0.0001, oldSub.gain.value), now);
        oldSub.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      } catch {
        // Ignore if context is closing
      }
      window.setTimeout(() => {
        try {
          oldSub.disconnect();
        } catch {
          // Already disconnected
        }
      }, 90);
    }
  }

  // ---------------------------------------------------------------------------
  // Internal Setup & Lookahead Swing Scheduler
  // ---------------------------------------------------------------------------

  private createFreshMusicSubBus(): void {
    if (!this.ctx || !this.musicBusIn) return;
    const sub = this.ctx.createGain();
    const now = this.ctx.currentTime;
    sub.gain.setValueAtTime(0.0001, now);
    sub.gain.linearRampToValueAtTime(1.0, now + 0.035);
    sub.connect(this.musicBusIn);
    this.musicSubBus = sub;
  }

  private createWarmCurve(samples: number): Float32Array<ArrayBuffer> {
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.18) / Math.tanh(1.18);
    }
    return curve;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private scheduleMusic(): void {
    if (!this.isPlayingMusic || !this.ctx || !this.musicBusIn) return;
    if (this.ctx.state !== 'running') {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
      return;
    }
    if (!this.musicSubBus) {
      this.createFreshMusicSubBus();
      this.nextNoteTime = this.ctx.currentTime + 0.03;
    }

    // Prevent catch-up burst if tab was backgrounded
    if (this.nextNoteTime < this.ctx.currentTime - 0.18) {
      this.nextNoteTime = this.ctx.currentTime + 0.03;
    }

    const timing = MODE_TIMINGS[this.intensity];
    const beatSec = 60 / timing.bpm;

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec) {
      const s = this.step % 64;
      const isDownbeatEighth = s % 2 === 0;
      const stepDur = isDownbeatEighth
        ? beatSec * timing.swingRatio
        : beatSec * (1 - timing.swingRatio);

      if (!this.muted && this.musicSubBus) {
        this.scheduleArrangementStep(s, this.nextNoteTime, stepDur, beatSec, this.musicSubBus);
      }

      this.nextNoteTime += stepDur;
      this.step = (this.step + 1) % 64;
    }
  }

  private scheduleArrangementStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    switch (this.intensity) {
      case 'studio':
        this.scheduleStudioStep(s, time, stepDur, beatSec, dest);
        break;
      case 'catacombs':
        this.scheduleCatacombsStep(s, time, stepDur, beatSec, dest);
        break;
      case 'miniboss':
        this.scheduleMinibossStep(s, time, stepDur, beatSec, dest);
        break;
      case 'boss':
        this.scheduleBossStep(s, time, stepDur, beatSec, dest);
        break;
      case 'climax':
        this.scheduleClimaxStep(s, time, stepDur, beatSec, dest);
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // 5 Distinct 1930s Musical Arrangements
  // ---------------------------------------------------------------------------

  private scheduleStudioStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    const barStep = s % 8;

    // Bouncy upright bass + stride left-hand low note
    const bassMidi = STUDIO_BASS[s];
    if (bassMidi > 0) {
      this.playUprightBass(midiToHz(bassMidi), time, beatSec * 0.78, 0.36, dest);
      this.playPianoChord([bassMidi + 12], time, { duration: beatSec * 0.42, volume: 0.14, brightness: 1350, staccato: true }, dest);
    }

    // Classic ragtime stride right-hand chord ("pah!")
    const chord = STUDIO_STRIDE_CHORDS[s];
    if (chord) {
      this.playPianoChord(chord, time, { duration: beatSec * 0.46, volume: 0.18, brightness: 2150, staccato: true }, dest);
    }

    // Playful workshop clarinet & ragtime twinkle lead
    const leadMidi = STUDIO_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = STUDIO_LEAD[(s + 1) % 64] === 0;
      const dur = nextRest ? stepDur * 1.55 : stepDur * 0.88;
      if (s < 32) {
        this.playClarinet(midiToHz(leadMidi), time, dur, 0.15, dest);
      } else {
        this.playPianoChord([leadMidi], time, { duration: dur * 1.1, volume: 0.16, brightness: 2600 }, dest);
        this.playClarinet(midiToHz(leadMidi - 12), time, dur, 0.08, dest);
      }
    }

    // Light woodblock + brush snare + feathered jazz kick
    if (barStep === 0 || barStep === 4) {
      this.playKick(time, 0.17, dest);
    }
    if (barStep === 2 || barStep === 6) {
      this.playBrushSnare(time, 0.11, 0.12, dest);
    }
    if (barStep === 3 || (barStep === 7 && s % 16 >= 8)) {
      this.playWoodblock(time, barStep === 3 ? 860 : 1080, 0.14, dest);
    }
    if (barStep === 0 || barStep === 2 || barStep === 4 || barStep === 6) {
      this.playRide(time, 0.045, false, dest);
    }
  }

  private scheduleCatacombsStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    const barStep = s % 8;

    // Deep walking D-minor blues upright bass
    const bassMidi = CATACOMBS_BASS[s];
    if (bassMidi > 0) {
      this.playUprightBass(midiToHz(bassMidi), time, beatSec * 0.96, 0.42, dest);
    }

    // Sparse smoky dark piano comping
    const comp = CATACOMBS_COMP_CHORDS[s];
    if (comp) {
      this.playPianoChord(comp, time, { duration: beatSec * 0.72, volume: 0.13, brightness: 1250 }, dest);
    }

    // Smoky muted trumpet (first 4 bars) & woody clarinet (last 4 bars) blue-note phrases
    const leadMidi = CATACOMBS_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = CATACOMBS_LEAD[(s + 1) % 64] === 0;
      const dur = nextRest ? stepDur * 1.85 : stepDur * 0.94;
      if (s < 32) {
        this.playMutedTrumpet(midiToHz(leadMidi), time, dur, 0.18, dest);
      } else {
        this.playClarinet(midiToHz(leadMidi), time, dur, 0.17, dest);
      }
    }

    // Classic smoky speakeasy "spang-a-lang" ride + whisper brush snare + hi-hat chick
    if (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 4 || barStep === 6 || barStep === 7) {
      const accented = barStep === 2 || barStep === 6;
      this.playRide(time, accented ? 0.085 : 0.055, accented, dest);
    }
    if (barStep === 2 || barStep === 6) {
      this.playBrushSnare(time, 0.15, 0.1, dest);
      this.playHiHat(time, 0.06, dest);
    }
    if (barStep === 0) {
      this.playKick(time, 0.16, dest);
    }
  }

  private scheduleMinibossStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    const barStep = s % 8;

    // Punchy stomping trombone bass stabs (Baron Trombone!)
    const bassMidi = MINIBOSS_BASS[s];
    if (bassMidi > 0) {
      const isSlideBreak = s === 60;
      this.playTromboneNote(
        midiToHz(bassMidi),
        isSlideBreak ? midiToHz(bassMidi - 5) : midiToHz(bassMidi),
        time,
        isSlideBreak ? beatSec * 0.95 : beatSec * 0.62,
        0.34,
        dest
      );
      this.playUprightBass(midiToHz(bassMidi), time, beatSec * 0.65, 0.22, dest);
    }

    // Syncopated Dixieland horn stabs
    const stabs = MINIBOSS_HORN_STABS[s];
    if (stabs) {
      const accent = barStep === 3 || barStep === 7 || s >= 60;
      this.playBrassStab(
        stabs,
        time,
        {
          duration: accent ? stepDur * 1.15 : stepDur * 0.82,
          volume: accent ? 0.2 : 0.15,
          brightness: accent ? 2250 : 1800,
        },
        dest
      );
    }

    // Swaggering clarinet / cornet counter-melody
    const leadMidi = MINIBOSS_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = MINIBOSS_LEAD[(s + 1) % 64] === 0;
      this.playMutedTrumpet(midiToHz(leadMidi), time, nextRest ? stepDur * 1.45 : stepDur * 0.85, 0.15, dest);
    }

    // Stomping Dixieland drums
    if (barStep === 0 || barStep === 4) {
      this.playKick(time, 0.28, dest);
    }
    if (barStep === 2 || barStep === 6) {
      this.playSnare(time, 0.2, dest);
      this.playHiHat(time, 0.08, dest);
    } else if (barStep === 7 && s % 16 === 15) {
      this.playSnare(time, 0.15, dest);
    }
    if (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 4 || barStep === 6 || barStep === 7) {
      this.playRide(time, 0.075, barStep === 2 || barStep === 6, dest);
    }
    if (barStep === 3) {
      this.playWoodblock(time, 940, 0.09, dest);
    }
  }

  private scheduleBossStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    const barStep = s % 8;

    // Driving Cuphead chromatic walking bass
    const bassMidi = BOSS_BASS[s];
    if (bassMidi > 0) {
      this.playUprightBass(midiToHz(bassMidi), time, beatSec * 0.72, 0.38, dest);
    }

    // Punchy big-band brass stabs
    const stabs = BOSS_HORN_STABS[s];
    if (stabs) {
      const isShout = barStep === 0 || barStep === 3 || s === 62;
      this.playBrassStab(
        stabs,
        time,
        {
          duration: isShout ? stepDur * 1.25 : stepDur * 0.8,
          volume: isShout ? 0.22 : 0.16,
          brightness: isShout ? 2600 : 2050,
        },
        dest
      );
    }

    // Fast athletic swing lead (clarinet / trumpet alternation)
    const leadMidi = BOSS_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = BOSS_LEAD[(s + 1) % 64] === 0;
      const dur = nextRest ? stepDur * 1.45 : stepDur * 0.85;
      if (s % 32 < 16) {
        this.playMutedTrumpet(midiToHz(leadMidi), time, dur, 0.17, dest);
      } else {
        this.playClarinet(midiToHz(leadMidi), time, dur, 0.17, dest);
      }
    }

    // Crisp driving big-band snare & swing ride
    if (barStep === 0 || barStep === 4 || (barStep === 7 && s % 16 === 7)) {
      this.playKick(time, 0.27, dest);
    }
    if (barStep === 2 || barStep === 6) {
      this.playSnare(time, 0.22, dest);
      this.playHiHat(time, 0.09, dest);
    } else if (barStep === 3 && s % 16 === 11) {
      this.playSnare(time, 0.14, dest);
    }
    if (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 4 || barStep === 6 || barStep === 7) {
      this.playRide(time, 0.09, barStep === 2 || barStep === 6, dest);
    }
    if (s === 0 || s === 32) {
      this.playCrash(time, 0.11, dest);
    }
  }

  private scheduleClimaxStep(
    s: number,
    time: number,
    stepDur: number,
    beatSec: number,
    dest: AudioNode
  ): void {
    const barStep = s % 8;

    // Relentless double-time chromatic walking bass
    const bassMidi = CLIMAX_BASS[s];
    if (bassMidi > 0) {
      this.playUprightBass(midiToHz(bassMidi), time, beatSec * 0.62, 0.4, dest);
      if (barStep === 0 || barStep === 4) {
        this.playTromboneNote(midiToHz(bassMidi), midiToHz(bassMidi), time, beatSec * 0.45, 0.22, dest);
      }
    }

    // Soaring octave big-band brass stabs
    const stabs = CLIMAX_OCTAVE_STABS[s];
    if (stabs) {
      this.playBrassStab(
        stabs,
        time,
        {
          duration: stepDur * 1.15,
          volume: 0.22,
          brightness: 3100,
          detuneCents: 9,
          attack: 0.008,
        },
        dest
      );
    }

    // Frantic screaming trumpet/clarinet runs
    const leadMidi = CLIMAX_LEAD[s];
    if (leadMidi > 0) {
      this.playMutedTrumpet(midiToHz(leadMidi), time, stepDur * 0.88, 0.16, dest);
    }

    // Frantic double-time cymbal pulse + driving snare & crash accents
    this.playRide(time, barStep % 2 === 0 ? 0.105 : 0.075, barStep === 0 || barStep === 4, dest);

    if (barStep === 0 || barStep === 4 || barStep === 7) {
      this.playKick(time, 0.3, dest);
    }
    if (barStep === 2 || barStep === 6) {
      this.playSnare(time, 0.24, dest);
      this.playHiHat(time, 0.1, dest);
    } else if (s >= 28 && s <= 31) {
      // Bar 3 frantic snare fill
      this.playSnare(time, 0.17, dest);
    } else if (s >= 60) {
      // Bar 7 climax snare burst
      this.playSnare(time, 0.2, dest);
    }

    if (s === 0 || s === 32) {
      this.playCrash(time, 0.16, dest);
    }
  }

  // ---------------------------------------------------------------------------
  // Synthesized 1930s Instruments (Click-Free Envelopes)
  // ---------------------------------------------------------------------------

  private playUprightBass(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const end = time + Math.max(0.06, duration);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    // Subtle woody finger-pluck pitch drop
    osc.frequency.setValueAtTime(freq * 1.035, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.028);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(Math.min(900, freq * 6.5), time);
    filt.frequency.exponentialRampToValueAtTime(Math.max(170, freq * 2.1), time + 0.12);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.007);
    gain.gain.exponentialRampToValueAtTime(volume * 0.45, time + Math.min(0.09, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;

    osc.connect(filt);
    sub.connect(subGain);
    subGain.connect(filt);
    filt.connect(gain);
    gain.connect(dest);

    osc.start(time);
    sub.start(time);
    osc.stop(end + 0.015);
    sub.stop(end + 0.015);
  }

  private playPianoChord(
    midiNotes: readonly number[],
    time: number,
    opts: PianoChordOptions,
    dest: AudioNode
  ): void {
    if (!this.ctx || midiNotes.length === 0) return;
    const ctx = this.ctx;
    const dur = Math.max(0.06, opts.duration);
    const end = time + dur;
    const perNoteVol = opts.volume / Math.sqrt(midiNotes.length);

    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    const bright = opts.brightness ?? 2000;
    chordFilter.frequency.setValueAtTime(bright, time);
    chordFilter.frequency.exponentialRampToValueAtTime(Math.max(480, bright * 0.36), end);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(perNoteVol, time + 0.006);
    if (opts.staccato) {
      chordGain.gain.exponentialRampToValueAtTime(perNoteVol * 0.25, time + dur * 0.45);
    }
    chordGain.gain.exponentialRampToValueAtTime(0.0001, end);

    chordFilter.connect(chordGain);
    chordGain.connect(dest);

    for (let i = 0; i < midiNotes.length; i++) {
      const hz = midiToHz(midiNotes[i]);
      // Slight vintage upright honky-tonk detune pair
      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(hz, time);
      oscA.detune.value = -4.5;

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(hz, time);
      oscB.detune.value = 5.0;

      const sawMix = ctx.createGain();
      sawMix.gain.value = 0.28;

      oscA.connect(chordFilter);
      oscB.connect(sawMix);
      sawMix.connect(chordFilter);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(end + 0.015);
      oscB.stop(end + 0.015);
    }
  }

  private playClarinet(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const dur = Math.max(0.06, duration);
    const end = time + dur;

    // Clarinet relies strongly on odd harmonics -> filtered square wave
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.022);

    // Subtle vintage reed vibrato on sustained notes
    let lfo: OscillatorNode | null = null;
    if (dur > 0.16) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.6;
      lfoGain.gain.setValueAtTime(0.0001, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.009, time + 0.12);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(end + 0.015);
    }

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(2200, Math.max(850, freq * 2.1)), time);
    bp.Q.value = 1.35;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2500;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.014);
    gain.gain.setValueAtTime(volume * 0.85, Math.max(time + 0.02, end - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(end + 0.015);
  }

  private playMutedTrumpet(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const dur = Math.max(0.06, duration);
    const end = time + dur;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    // Jazzy blue-note lip scoop into pitch
    osc.frequency.setValueAtTime(freq * 0.965, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.032);

    if (dur > 0.15) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 6.0;
      lfoGain.gain.setValueAtTime(0.0001, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.012, time + 0.1);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(end + 0.015);
    }

    // Harmon-mute nasal resonance bandpass
    const muteFilter = ctx.createBiquadFilter();
    muteFilter.type = 'bandpass';
    muteFilter.frequency.setValueAtTime(1150, time);
    muteFilter.frequency.exponentialRampToValueAtTime(1950, time + Math.min(0.06, dur * 0.4));
    muteFilter.frequency.exponentialRampToValueAtTime(1300, end);
    muteFilter.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.016);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, Math.max(time + 0.03, end - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(muteFilter);
    muteFilter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(end + 0.015);
  }

  private playBrassStab(
    midiNotes: readonly number[],
    time: number,
    opts: BrassStabOptions,
    dest: AudioNode
  ): void {
    if (!this.ctx || midiNotes.length === 0) return;
    const ctx = this.ctx;
    const dur = Math.max(0.06, opts.duration);
    const end = time + dur;
    const attack = opts.attack ?? 0.012;
    const brightness = opts.brightness ?? 2200;
    const detune = opts.detuneCents ?? 7;
    const perVoice = opts.volume / Math.sqrt(midiNotes.length);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(brightness, time + Math.min(0.028, dur * 0.3));
    filter.frequency.exponentialRampToValueAtTime(Math.max(680, brightness * 0.5), end);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(perVoice, time + attack);
    gain.gain.exponentialRampToValueAtTime(perVoice * 0.7, Math.max(time + attack + 0.01, end - 0.035));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    filter.connect(gain);
    gain.connect(dest);

    for (let i = 0; i < midiNotes.length; i++) {
      const hz = midiToHz(midiNotes[i]);
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(hz, time);
      osc1.detune.value = -detune;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(hz, time);
      osc2.detune.value = detune;

      const pairGain = ctx.createGain();
      pairGain.gain.value = 0.55;

      osc1.connect(pairGain);
      osc2.connect(pairGain);
      pairGain.connect(filter);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(end + 0.015);
      osc2.stop(end + 0.015);
    }
  }

  private playTromboneNote(
    startHz: number,
    endHz: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const dur = Math.max(0.07, duration);
    const end = time + dur;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startHz, time);
    if (startHz !== endHz) {
      osc.frequency.exponentialRampToValueAtTime(endHz, end - 0.01);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(240, time);
    filter.frequency.exponentialRampToValueAtTime(1350, time + 0.03);
    filter.frequency.exponentialRampToValueAtTime(480, end);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(volume * 0.65, Math.max(time + 0.025, end - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(end + 0.015);
  }

  // ---------------------------------------------------------------------------
  // 1930s Jazz Drum Kit & Percussion
  // ---------------------------------------------------------------------------

  private playNoise(
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    volume: number,
    dest: AudioNode,
    attack = 0.003
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const dur = Math.max(0.015, duration);
    const end = startTime + dur;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const maxOffset = Math.max(0, this.noiseBuffer.duration - dur - 0.02);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, volume), startTime + Math.min(attack, dur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(startTime, offset, dur + 0.02);
  }

  private playKick(time: number, volume: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const end = time + 0.14;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.085);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(end + 0.01);
  }

  private playBrushSnare(time: number, duration: number, volume: number, dest: AudioNode): void {
    this.playNoise(time, duration, 'bandpass', 2700, 0.9, volume, dest, 0.012);
  }

  private playSnare(time: number, volume: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const end = time + 0.095;

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(118, time + 0.055);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(volume * 0.55, time + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, end);

    body.connect(bodyGain);
    bodyGain.connect(dest);
    body.start(time);
    body.stop(end + 0.01);

    this.playNoise(time, 0.09, 'highpass', 2100, 0.7, volume * 0.78, dest, 0.002);
  }

  private playRide(time: number, volume: number, bellAccent: boolean, dest: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.playNoise(time, bellAccent ? 0.085 : 0.055, 'highpass', 5600, 0.8, volume, dest, 0.002);

    if (bellAccent) {
      const ping = ctx.createOscillator();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(3420, time);
      const pingGain = ctx.createGain();
      pingGain.gain.setValueAtTime(0.0001, time);
      pingGain.gain.linearRampToValueAtTime(volume * 0.28, time + 0.002);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
      ping.connect(pingGain);
      pingGain.connect(dest);
      ping.start(time);
      ping.stop(time + 0.085);
    }
  }

  private playHiHat(time: number, volume: number, dest: AudioNode): void {
    this.playNoise(time, 0.032, 'highpass', 7200, 0.9, volume, dest, 0.002);
  }

  private playCrash(time: number, volume: number, dest: AudioNode): void {
    this.playNoise(time, 0.42, 'highpass', 3600, 0.65, volume, dest, 0.004);
  }

  private playWoodblock(time: number, freq: number, volume: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const end = time + 0.055;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.76, end);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 1.48, time);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(dest);

    osc.start(time);
    overtone.start(time);
    osc.stop(end + 0.01);
    overtone.stop(end + 0.01);
  }

  // ---------------------------------------------------------------------------
  // Upgraded 1930s Cartoon SFX
  // ---------------------------------------------------------------------------

  public playSlash(comboStep: 1 | 2 | 3): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    const base = comboStep === 3 ? 540 : comboStep === 2 ? 430 : 340;
    const dur = comboStep === 3 ? 0.13 : 0.095;

    // Crisp brush/cane whoosh
    this.playNoise(now, dur, 'bandpass', comboStep === 3 ? 1900 : 1400, 1.2, comboStep === 3 ? 0.34 : 0.24, dest, 0.004);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.38, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(comboStep === 3 ? 0.28 : 0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.01);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Finisher 3rd-combo flourish: crisp jazz whip-snap + brass accent
    if (comboStep === 3) {
      this.playBrassStab([62, 69], now + 0.01, { duration: 0.1, volume: 0.16, brightness: 2400, attack: 0.005 }, dest);
    }
  }

  public playHit(heavy = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;
    const dur = heavy ? 0.16 : 0.1;

    // Punchy cartoon thwack body
    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 235 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 1400 : 950, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.42 : 0.28, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.01);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Woody cartoon slap transient
    this.playNoise(now, heavy ? 0.085 : 0.055, 'bandpass', heavy ? 1300 : 1050, 0.9, heavy ? 0.34 : 0.24, dest, 0.002);
    if (heavy) {
      this.playWoodblock(now, 640, 0.16, dest);
    }
  }

  public playParry(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // 1. Iconic super-juicy vintage boxing / jazz brass bell (inharmonic metallic bell partials)
    const bellPartials: ReadonlyArray<readonly [number, number, number]> = [
      [880, 0.26, 0.38],
      [1760, 0.16, 0.3],
      [2428, 0.12, 0.22], // ~2.76x bell overtone shimmer
      [3520, 0.07, 0.16],
    ];
    for (const [hz, vol, dur] of bellPartials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    }

    // 2. Sparkling upward D-major-9 arpeggio
    const sparkleNotes = [74, 78, 81, 85, 88, 93]; // D5, F#5, A5, C#6, E6, A6
    sparkleNotes.forEach((midi, i) => {
      const t = now + i * 0.022;
      const dur = 0.2 + i * 0.025;
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    });

    // 3. Crisp cymbal splash
    this.playNoise(now, 0.24, 'highpass', 4200, 0.7, 0.28, dest, 0.002);
  }

  public playJump(isDouble = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Rubber-hose upward slide-whistle chirp
    const osc = ctx.createOscillator();
    osc.type = isDouble ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isDouble ? 360 : 230, now);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 820 : 540, now + 0.115);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.14);

    if (isDouble) {
      this.playNoise(now, 0.07, 'highpass', 3000, 0.8, 0.1, dest, 0.003);
    }
  }

  public playPogo(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Bouncy cartoon boing spring
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.16);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);

    this.playWoodblock(now, 740, 0.14, dest);
  }

  public playDash(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Vintage cartoon zip whoosh
    this.playNoise(now, 0.15, 'bandpass', 1200, 0.85, 0.28, dest, 0.005);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.135);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playInkBlast(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Punchy brass-infused ink blast
    const freqs = [146.83, 220, 293.66];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.42, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(f * 0.68, now + 0.27);

      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 2.0;
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(2200, now + 0.06);
      filt.frequency.exponentialRampToValueAtTime(380, now + 0.28);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.17, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.31);
    }

    // Wet ink-splat burst + low thump
    this.playNoise(now, 0.22, 'bandpass', 780, 0.9, 0.28, dest, 0.004);
    this.playKick(now, 0.26, dest);
  }

  public playHeal(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Warm 1930s vibraphone/harp G6 glissando
    const notes = [67, 71, 74, 76, 79, 83]; // G4, B4, D5, E5, G5, B5
    notes.forEach((midi, i) => {
      const t = now + i * 0.048;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.setValueAtTime(midiToHz(midi + 12), t);
      const overGain = ctx.createGain();
      overGain.gain.value = 0.18;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      over.connect(overGain);
      overGain.connect(gain);
      gain.connect(dest);

      osc.start(t);
      over.start(t);
      osc.stop(t + 0.3);
      over.stop(t + 0.3);
    });
  }

  public playHurt(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Classic sour cartoon descending muted-horn groan + thud
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(235, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.25);

    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(780, now);
    filt.frequency.exponentialRampToValueAtTime(320, now + 0.24);
    filt.Q.value = 1.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.29);

    this.playKick(now, 0.25, dest);
  }

  public playBossFanfare(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Snappy theater snare pickup
    this.playSnare(now, 0.16, dest);
    this.playSnare(now + 0.06, 0.2, dest);

    // Big-band brass fanfare chords ascending in D minor -> heroic D power-6th
    const chords: ReadonlyArray<readonly [number, readonly number[], number]> = [
      [0.1, [50, 57, 62], 0.14],
      [0.2, [53, 57, 65], 0.14],
      [0.3, [57, 62, 69], 0.16],
      [0.42, [50, 57, 62, 69, 74], 0.56],
    ];
    for (const [offset, chord, dur] of chords) {
      this.playBrassStab(
        chord,
        now + offset,
        { duration: dur, volume: offset >= 0.4 ? 0.34 : 0.24, brightness: 2500, detuneCents: 8 },
        dest
      );
    }

    this.playCrash(now + 0.42, 0.22, dest);
  }

  public playBossStagger(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // 1. Classic 1930s cartoon dizzy slide-whistle wobble!
    const whistle = ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(1020, now);
    whistle.frequency.exponentialRampToValueAtTime(660, now + 0.18);
    whistle.frequency.exponentialRampToValueAtTime(860, now + 0.32);
    whistle.frequency.exponentialRampToValueAtTime(420, now + 0.62);

    const wobbleLfo = ctx.createOscillator();
    wobbleLfo.frequency.value = 11.5;
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.setValueAtTime(65, now);
    wobbleDepth.gain.linearRampToValueAtTime(32, now + 0.62);
    wobbleLfo.connect(wobbleDepth);
    wobbleDepth.connect(whistle.frequency);

    const whistleGain = ctx.createGain();
    whistleGain.gain.setValueAtTime(0.0001, now);
    whistleGain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    whistleGain.gain.setValueAtTime(0.21, now + 0.44);
    whistleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    whistle.connect(whistleGain);
    whistleGain.connect(dest);

    whistle.start(now);
    wobbleLfo.start(now);
    whistle.stop(now + 0.67);
    wobbleLfo.stop(now + 0.67);

    // 2. Descending dizzy brass/chime "circling stars" (diminished spiral!)
    const dizzyStars = [84, 81, 78, 75, 72, 69]; // C6 -> A5 -> F#5 -> D#5 -> C5 -> A4
    dizzyStars.forEach((midi, i) => {
      const t = now + 0.04 + i * 0.082;
      const starOsc = ctx.createOscillator();
      starOsc.type = 'triangle';
      starOsc.frequency.setValueAtTime(midiToHz(midi), t);

      const starBell = ctx.createOscillator();
      starBell.type = 'sine';
      starBell.frequency.setValueAtTime(midiToHz(midi + 12), t);
      const bellMix = ctx.createGain();
      bellMix.gain.value = 0.35;

      const starGain = ctx.createGain();
      starGain.gain.setValueAtTime(0.0001, t);
      starGain.gain.linearRampToValueAtTime(0.17, t + 0.005);
      starGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

      starOsc.connect(starGain);
      starBell.connect(bellMix);
      bellMix.connect(starGain);
      starGain.connect(dest);

      starOsc.start(t);
      starBell.start(t);
      starOsc.stop(t + 0.18);
      starBell.stop(t + 0.18);
    });

    // 3. Comedic descending brass puff underneath
    this.playTromboneNote(220, 123.47, now + 0.12, 0.42, 0.18, dest);
  }

  public playTromboneBlast(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;
    const dur = 0.56;
    const end = now + dur;

    // Bold, comedic, brassy low trombone "BWAAAMP!" dual-sawtooth + sub + resonant filter glide
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.detune.value = -9;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.detune.value = 9;

    const sub = ctx.createOscillator();
    sub.type = 'triangle';

    // Scoop up briefly on attack, then heavy comedic downward brass slide ("BWAAAMP!")
    const schedulePitch = (param: AudioParam, mult: number) => {
      param.setValueAtTime(104 * mult, now);
      param.exponentialRampToValueAtTime(146.83 * mult, now + 0.045); // sharp blat up to D3/D2
      param.setValueAtTime(146.83 * mult, now + 0.13);
      param.exponentialRampToValueAtTime(87.31 * mult, now + 0.38);   // brassy slide down to F2
      param.exponentialRampToValueAtTime(73.42 * mult, end);          // settle low D2 growl
    };
    schedulePitch(osc1.frequency, 1);
    schedulePitch(osc2.frequency, 1);
    schedulePitch(sub.frequency, 0.5);

    // Subtle brass lip-flutter growl LFO
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 26;
    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 3.2;
    flutter.connect(flutterGain);
    flutterGain.connect(osc1.frequency);

    // Aggressive brassy lowpass filter flare
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(2350, now + 0.055);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(360, end);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.02);
    gain.gain.setValueAtTime(0.38, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    const subMix = ctx.createGain();
    subMix.gain.value = 0.5;

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(subMix);
    subMix.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    sub.start(now);
    flutter.start(now);

    osc1.stop(end + 0.02);
    osc2.stop(end + 0.02);
    sub.stop(end + 0.02);
    flutter.stop(end + 0.02);

    // Quick air-blast puff at the brass bell attack
    this.playNoise(now, 0.08, 'bandpass', 950, 1.3, 0.16, dest, 0.003);
  }

  public playCoin(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Crisp antique brass token double-chime (B5 -> E6 with metallic overtone)
    const chimes: ReadonlyArray<readonly [number, number, number]> = [
      [0, 987.77, 0.14],     // B5
      [0.068, 1318.51, 0.26], // E6
    ];

    for (const [offset, hz, dur] of chimes) {
      const t = now + offset;
      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.setValueAtTime(hz, t);

      // Antique brass coin shimmer overtone
      const chime = ctx.createOscillator();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(hz * 2.41, t);
      const chimeMix = ctx.createGain();
      chimeMix.gain.value = 0.24;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      body.connect(gain);
      chime.connect(chimeMix);
      chimeMix.connect(gain);
      gain.connect(dest);

      body.start(t);
      chime.start(t);
      body.stop(t + dur + 0.015);
      chime.stop(t + dur + 0.015);
    }

    // Tiny brass clink transient
    this.playNoise(now, 0.022, 'highpass', 5800, 1.0, 0.12, dest, 0.001);
  }

  public playKnockout(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // 1. Opening dramatic big-band sting
    this.playBrassStab([57, 61, 64, 67, 73], now, { duration: 0.18, volume: 0.34, brightness: 2600 }, dest);
    this.playKick(now, 0.36, dest);

    // 2. Rapid building timpani + snare drum roll into the finale hit
    const rollSteps = 6;
    for (let i = 0; i < rollSteps; i++) {
      const t = now + 0.08 + i * 0.044;
      const crescendo = 0.1 + (i / rollSteps) * 0.16;
      this.playSnare(t, crescendo, dest);

      // Timpani roll pulse (A2 -> D3)
      const timp = ctx.createOscillator();
      timp.type = 'triangle';
      timp.frequency.setValueAtTime(i % 2 === 0 ? 110 : 146.83, t);
      timp.frequency.exponentialRampToValueAtTime(i % 2 === 0 ? 98 : 130, t + 0.09);
      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.0001, t);
      tGain.gain.linearRampToValueAtTime(crescendo * 0.9, t + 0.005);
      tGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      timp.connect(tGain);
      tGain.connect(dest);
      timp.start(t);
      timp.stop(t + 0.11);
    }

    // 3. Grand triumphant 1930s Big-Band D Major 6/9 Resolution Chord!
    const finaleTime = now + 0.36;
    const finaleDur = 1.25;
    // D2, A2, D3, F#3, A3, B3 (maj 6th!), E4 (9th), F#4, A4, D5
    const resolutionMidi = [38, 45, 50, 54, 57, 59, 64, 66, 69, 74];

    const masterFilt = ctx.createBiquadFilter();
    masterFilt.type = 'lowpass';
    masterFilt.Q.value = 1.3;
    masterFilt.frequency.setValueAtTime(520, finaleTime);
    masterFilt.frequency.exponentialRampToValueAtTime(3400, finaleTime + 0.07);
    masterFilt.frequency.exponentialRampToValueAtTime(1400, finaleTime + finaleDur);

    const finaleGain = ctx.createGain();
    finaleGain.gain.setValueAtTime(0.0001, finaleTime);
    finaleGain.gain.linearRampToValueAtTime(0.42, finaleTime + 0.025);
    finaleGain.gain.setValueAtTime(0.36, finaleTime + 0.45);
    finaleGain.gain.exponentialRampToValueAtTime(0.0001, finaleTime + finaleDur);

    masterFilt.connect(finaleGain);
    finaleGain.connect(dest);

    // Lush big-band shimmer vibrato
    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.frequency.value = 5.5;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, finaleTime);
    shimmerGain.gain.linearRampToValueAtTime(9, finaleTime + 0.35);
    shimmerLfo.connect(shimmerGain);
    shimmerLfo.start(finaleTime);
    shimmerLfo.stop(finaleTime + finaleDur + 0.02);

    for (let i = 0; i < resolutionMidi.length; i++) {
      const hz = midiToHz(resolutionMidi[i]);
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(hz, finaleTime);
      osc.detune.value = (i % 2 === 0 ? -1 : 1) * 6;
      if (i >= 3) {
        shimmerGain.connect(osc.detune);
      }

      const vGain = ctx.createGain();
      vGain.gain.value = i < 2 ? 0.22 : 0.14;
      osc.connect(vGain);
      vGain.connect(masterFilt);
      osc.start(finaleTime);
      osc.stop(finaleTime + finaleDur + 0.02);
    }

    // Celebratory crash cymbal + booming finale timpani
    this.playCrash(finaleTime, 0.34, dest);
    this.playKick(finaleTime, 0.4, dest);
  }

  public playPickup(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    // Cheerful ragtime xylophone / major-6th sparkle arpeggio
    const notes = [74, 78, 81, 83, 86]; // D5, F#5, A5, B5, D6
    notes.forEach((midi, i) => {
      const t = now + i * 0.058;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}
