import type { AudioSettings, BlockZone } from '../types/taekwondo';

/**
 * Procedural Web Audio Engine for Kukkiwon Neo-Dojang (v2.0)
 * Zero external audio files — 100% synthesized Korean Buk drum, clapper,
 * kick whoosh, Hogu thud, Olympic PSS chimes (1-5pt), Gam-jeom buzz,
 * referee whistle, Kihap shockwave, promotion fanfare, footwork/feint/parry/combo SFX,
 * and reliable ko-KR Web Speech with subtle crystalline feedback chime.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private cachedKoVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerBound = false;
  private settings: AudioSettings = {
    muted: false,
    volume: 0.72,
    sfxEnabled: true,
    voiceEnabled: true,
  };

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.settings.muted || !this.settings.sfxEnabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private gainScale(multiplier = 1): number {
    return Math.max(0.0001, Math.min(1, this.settings.volume * multiplier));
  }

  private resolveKoreanVoice(
    synth: SpeechSynthesis
  ): SpeechSynthesisVoice | null {
    if (this.cachedKoVoice) return this.cachedKoVoice;
    const pick = () => {
      const voices = synth.getVoices();
      const preferred =
        voices.find(
          (v) =>
            v.lang.toLowerCase() === 'ko-kr' &&
            /yuna|sora|google|apple|heami/i.test(v.name)
        ) ??
        voices.find((v) => v.lang.toLowerCase() === 'ko-kr') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('ko')) ??
        null;
      this.cachedKoVoice = preferred;
      return preferred;
    };

    const found = pick();
    if (!found && !this.voicesListenerBound) {
      this.voicesListenerBound = true;
      try {
        synth.addEventListener?.('voiceschanged', () => {
          this.cachedKoVoice = null;
          pick();
        });
      } catch {
        // Ignore browsers without EventTarget on speechSynthesis
      }
    }
    return found;
  }

  public unlockAudio(): void {
    this.getContext();
  }

  public setSettings(next: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...next };
    if (
      this.settings.muted &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel restrictions
      }
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /** Subtle crystalline chime played on Korean pronunciation clicks */
  public playVoiceCueChime(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.12), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  /** Deep traditional Korean Buk drum beat */
  public playBukDrum(intensity = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.3, Math.min(1.4, intensity));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118 * (0.95 + clamped * 0.08), now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.42);

    gain.gain.setValueAtTime(this.gainScale(0.75 * clamped), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);

    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(185, now);
    overtone.frequency.exponentialRampToValueAtTime(92, now + 0.12);
    overtoneGain.gain.setValueAtTime(this.gainScale(0.24 * clamped), now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    overtone.connect(overtoneGain);
    overtoneGain.connect(ctx.destination);
    overtone.start(now);
    overtone.stop(now + 0.22);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(2.2, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(this.gainScale(0.25 * clamped), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  /** Crisp Korean wooden ceremonial clapper (Bak) */
  public playClapper(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.014].forEach((offset, idx) => {
      const t = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 0 ? 1850 : 2400, t);
      filter.Q.setValueAtTime(4.5, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.gainScale(idx === 0 ? 0.55 : 0.4), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.075);

      const wood = ctx.createOscillator();
      const wGain = ctx.createGain();
      wood.type = 'triangle';
      wood.frequency.setValueAtTime(idx === 0 ? 920 : 1240, t);
      wood.frequency.exponentialRampToValueAtTime(580, t + 0.04);
      wGain.gain.setValueAtTime(this.gainScale(0.22), t);
      wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      wood.connect(wGain);
      wGain.connect(ctx.destination);
      wood.start(t);
      wood.stop(t + 0.05);
    });
  }

  /** Crisp Dobok snap & kick air whoosh */
  public playKickWhoosh(power = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.5, Math.min(1.5, power));

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1900 * p, now + 0.09);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.22);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.gainScale(0.38 * p), now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.25);
  }

  /** v3.0 Soft cushioned EVA competition mat footstep landing thud */
  public playFootPlant(intensity = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.35, Math.min(1.4, intensity));

    // Warm cushioned EVA mat bass thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98 * (0.92 + p * 0.1), now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.085);

    gain.gain.setValueAtTime(this.gainScale(0.26 * p), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);

    // Subtle bare-foot mat touch brush
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(this.gainScale(0.14 * p), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.06);
  }

  /** v3.0 Crisp heavy cotton Dobok martial-arts uniform snap on explosive Kime/block */
  public playDobokSnap(intensity = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.4, Math.min(1.4, intensity));

    // Tight high-energy cotton whip crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.frequency.exponentialRampToValueAtTime(2900, now + 0.022);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.075);
    bp.Q.setValueAtTime(2.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(this.gainScale(0.48 * p), now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.095);

    // Secondary cloth air-pop body
    const pop = ctx.createOscillator();
    const pGain = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(340, now);
    pop.frequency.exponentialRampToValueAtTime(110, now + 0.045);
    pGain.gain.setValueAtTime(this.gainScale(0.2 * p), now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    pop.connect(pGain);
    pGain.connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.06);
  }

  /** v2.0 Mat friction footwork slide (1x/2x forward/back/diagonal slide) */
  public playFootworkSlide(doubleSlide = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const hits = doubleSlide ? [0, 0.11] : [0];

    hits.forEach((offset, idx) => {
      const t = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 0 ? 780 : 1020, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.11);
      filter.Q.setValueAtTime(2.6, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.24), t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.13);
    });
  }

  /** v2.0 Explosive switch-stance hop (발바꾸기) */
  public playSwitchHop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two crisp mat taps (lift + rapid stance swap landing)
    [0, 0.09].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 190 : 145, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.06);

      gain.gain.setValueAtTime(this.gainScale(idx === 0 ? 0.22 : 0.34), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  }

  /** v2.0 Subtle crisp feint whoosh (knee chamber / shoulder bait) */
  public playFeintWhoosh(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(550, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.06);
    filter.frequency.exponentialRampToValueAtTime(720, now + 0.13);
    filter.Q.setValueAtTime(3.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.gainScale(0.24), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.15);
  }

  /** v2.0 3-Zone Active Block / Just-Block Parry (High / Mid / Low) */
  public playBlockParry(zone: BlockZone = 'mid', perfect = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const baseFreq = zone === 'high' ? 680 : zone === 'low' ? 320 : 480;

    // Forearm pad deflection thwack
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.08);

    gain.gain.setValueAtTime(this.gainScale(perfect ? 0.42 : 0.3), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);

    // Metallic ring shimmer for JUST BLOCK (完美格挡)!
    if (perfect) {
      [1046.5, 1567.98].forEach((freq, i) => {
        const t = now + i * 0.03;
        const ring = ctx.createOscillator();
        const rGain = ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(freq, t);
        rGain.gain.setValueAtTime(this.gainScale(0.25), t);
        rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        ring.connect(rGain);
        rGain.connect(ctx.destination);
        ring.start(t);
        ring.stop(t + 0.3);
      });
    }
  }

  /** v2.0 Ascending combo chain confirmation cue */
  public playComboChain(stepIdx = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, stepIdx))];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.08);

    gain.gain.setValueAtTime(this.gainScale(0.22), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Heavy Hogu chest-protector impact thud */
  public playHoguThud(power = 1): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.5, Math.min(1.5, power));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155 * p, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(this.gainScale(0.68 * p), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(this.gainScale(0.42 * p), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.075);
  }

  /** Olympic PSS Electronic Scoring Chimes — distinct signatures for 1/2/3/4/5 pts */
  public playPssScore(points: 1 | 2 | 3 | 4 | 5): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const patterns: Record<1 | 2 | 3 | 4 | 5, number[]> = {
      1: [659.25],
      2: [659.25, 880],
      3: [783.99, 987.77, 1318.51],
      4: [587.33, 880, 1174.66, 1479.98],
      5: [659.25, 880, 1174.66, 1318.51, 1760],
    };

    const notes = patterns[points] ?? patterns[2];
    const spacing = points >= 4 ? 0.052 : 0.062;

    notes.forEach((freq, i) => {
      const t = now + i * spacing;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      harmonic.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      harmonic.frequency.setValueAtTime(freq * 2, t);

      const peak = this.gainScale(points >= 4 ? 0.34 : 0.28);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        t + (i === notes.length - 1 ? 0.34 : 0.16)
      );

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.18, t);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.36);
      harmonic.stop(t + 0.36);
    });
  }

  /** WT Gam-jeom Penalty Buzzer */
  public playGamJeom(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.14].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.linearRampToValueAtTime(140, t + 0.1);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(720, t);

      gain.gain.setValueAtTime(this.gainScale(0.28), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  /** Referee Pea-Whistle (Si-jak / Kal-yeo / Geuman) */
  public playWhistle(style: 'short' | 'long' | 'double' = 'short'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bursts =
      style === 'double'
        ? [
            { start: 0, dur: 0.14 },
            { start: 0.2, dur: 0.2 },
          ]
        : style === 'long'
          ? [{ start: 0, dur: 0.42 }]
          : [{ start: 0, dur: 0.18 }];

    bursts.forEach(({ start, dur }) => {
      const t = now + start;
      const carrier = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(2880, t);
      carrier.frequency.linearRampToValueAtTime(2980, t + dur * 0.4);
      carrier.frequency.linearRampToValueAtTime(2820, t + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, t);
      lfoGain.gain.setValueAtTime(115, t);

      lfo.connect(lfoGain);
      lfoGain.connect(carrier.frequency);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.22), t + 0.02);
      gain.gain.setValueAtTime(
        this.gainScale(0.22),
        t + Math.max(0.03, dur - 0.04)
      );
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      carrier.connect(gain);
      gain.connect(ctx.destination);

      carrier.start(t);
      lfo.start(t);
      carrier.stop(t + dur + 0.02);
      lfo.stop(t + dur + 0.02);
    });
  }

  /** Dramatic Kihap Martial Resonance Shockwave */
  public playKihap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playBukDrum(1.25);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(950, now);
    formant.frequency.exponentialRampToValueAtTime(2100, now + 0.08);
    formant.frequency.exponentialRampToValueAtTime(750, now + 0.34);
    formant.Q.setValueAtTime(3.2, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(this.gainScale(0.45), now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    noise.connect(formant);
    formant.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.4);

    [220, 330, 440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.09);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);

      gain.gain.setValueAtTime(this.gainScale(0.11), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  /** v5.0 Warm uplifting Olympic Medal Podium Fanfare */
  public playMedalFanfare(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Ceremonial stadium Buk cadence
    this.playBukDrum(1.0);
    setTimeout(() => this.playBukDrum(0.85), 240);
    setTimeout(() => this.playBukDrum(1.15), 520);

    // Warm Olympic brass & crystalline bell triumphant triad fanfare (G4-C5-E5-G5-C6)
    const phrases = [
      { freq: 392.0, offset: 0.05, dur: 0.24 },
      { freq: 523.25, offset: 0.22, dur: 0.26 },
      { freq: 659.25, offset: 0.4, dur: 0.26 },
      { freq: 783.99, offset: 0.58, dur: 0.4 },
      { freq: 659.25, offset: 0.86, dur: 0.22 },
      { freq: 1046.5, offset: 1.04, dur: 1.15 },
    ];

    phrases.forEach(({ freq, offset, dur }, idx) => {
      const t = now + offset;
      const brass = ctx.createOscillator();
      const bell = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      brass.type = 'sawtooth';
      bell.type = 'sine';
      brass.frequency.setValueAtTime(freq, t);
      bell.frequency.setValueAtTime(freq * 2, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(idx === phrases.length - 1 ? 2600 : 1900, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(
        this.gainScale(idx === phrases.length - 1 ? 0.28 : 0.2),
        t + 0.025
      );
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0.32, t);

      brass.connect(filter);
      filter.connect(gain);
      bell.connect(bellGain);
      bellGain.connect(gain);
      gain.connect(ctx.destination);

      brass.start(t);
      bell.start(t);
      brass.stop(t + dur + 0.05);
      bell.stop(t + dur + 0.05);
    });

    // Final rich C-major podium shimmer chord
    [523.25, 659.25, 783.99].forEach((freq) => {
      const t = now + 1.04;
      const pad = ctx.createOscillator();
      const pGain = ctx.createGain();
      pad.type = 'triangle';
      pad.frequency.setValueAtTime(freq, t);
      pGain.gain.setValueAtTime(0.001, t);
      pGain.gain.linearRampToValueAtTime(this.gainScale(0.11), t + 0.06);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      pad.connect(pGain);
      pGain.connect(ctx.destination);
      pad.start(t);
      pad.stop(t + 1.15);
    });
  }

  /** Ceremonial Korean Pentatonic Belt Promotion Fanfare */
  public playPromotionFanfare(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playBukDrum(1.1);
    setTimeout(() => this.playBukDrum(0.9), 220);

    const melody = [
      { freq: 523.25, offset: 0.08, dur: 0.26 },
      { freq: 587.33, offset: 0.22, dur: 0.26 },
      { freq: 659.25, offset: 0.36, dur: 0.26 },
      { freq: 783.99, offset: 0.52, dur: 0.32 },
      { freq: 880.0, offset: 0.7, dur: 0.34 },
      { freq: 1046.5, offset: 0.9, dur: 0.85 },
    ];

    melody.forEach(({ freq, offset, dur }) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const chime = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      chime.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      chime.frequency.setValueAtTime(freq * 2, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.28), t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.22, t);

      osc.connect(gain);
      chime.connect(cGain);
      cGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      chime.start(t);
      osc.stop(t + dur + 0.04);
      chime.stop(t + dur + 0.04);
    });
  }

  /** Subtle rhythm pulse tick for Poomsae tempo ring */
  public playTick(accent = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1180 : 760, now);
    gain.gain.setValueAtTime(this.gainScale(accent ? 0.16 : 0.09), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Crisp UI confirmation / feedback */
  public playUiClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.03);
    gain.gain.setValueAtTime(this.gainScale(0.1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playSuccess(): void {
    this.playPssScore(2);
  }

  public playError(): void {
    this.playGamJeom();
  }

  /**
   * Reliable Korean pronunciation (ko-KR) via Web Speech API + subtle crystalline
   * feedback chime so clicks always give crisp audible feedback even on headless/
   * voice-less browsers.
   */
  public speakKorean(
    text: string,
    opts?: { rate?: number; pitch?: number; playChime?: boolean }
  ): boolean {
    if (this.settings.muted || !text.trim()) return false;

    if (opts?.playChime !== false) {
      this.playVoiceCueChime();
    }

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      !this.settings.voiceEnabled
    ) {
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text.trim());
      utterance.lang = 'ko-KR';
      utterance.rate = opts?.rate ?? 0.9;
      utterance.pitch = opts?.pitch ?? 1.0;
      utterance.volume = Math.max(0, Math.min(1, this.settings.volume));

      const koVoice = this.resolveKoreanVoice(synth);
      if (koVoice) {
        utterance.voice = koVoice;
      }
      synth.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }
}

export const soundEngine = new SoundEngine();
export default soundEngine;
