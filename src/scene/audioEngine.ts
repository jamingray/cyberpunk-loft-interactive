class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private isPlaying = false;

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  private start() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
      this.buildRainBed();
      this.startLoFiSynth();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.38, now + 0.65);
    }
    this.isPlaying = true;
  }

  private stop() {
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
    this.isPlaying = false;
  }

  private buildRainBed() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.06) * 0.35;
      }
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.55;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.42;

    noise.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.masterGain);
    noise.start();
  }

  private startLoFiSynth() {
    if (!this.ctx || !this.masterGain) return;
    // Cm9 -> Abmaj7 -> Fm9 -> G7sus4
    const chords = [
      [130.81, 155.56, 196.0, 233.08, 293.66],
      [103.83, 155.56, 196.0, 246.94, 311.13],
      [87.31, 130.81, 174.61, 207.65, 261.63],
      [98.0, 146.83, 196.0, 261.63, 293.66],
    ];
    let step = 0;

    const playChord = () => {
      if (!this.ctx || !this.masterGain || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const notes = chords[step % chords.length];
      step++;

      const padFilter = this.ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(620, now);
      padFilter.frequency.linearRampToValueAtTime(920, now + 2.2);
      padFilter.frequency.linearRampToValueAtTime(480, now + 4.8);

      const chordGain = this.ctx.createGain();
      chordGain.gain.setValueAtTime(0.0001, now);
      chordGain.gain.exponentialRampToValueAtTime(0.08, now + 1.2);
      chordGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

      padFilter.connect(chordGain);
      chordGain.connect(this.masterGain);

      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.value = freq;
        osc.detune.value = (idx - 2) * 4.5;
        osc.connect(padFilter);
        osc.start(now);
        osc.stop(now + 5.3);
      });
    };

    playChord();
    this.chordTimer = window.setInterval(() => {
      if (this.isPlaying) playChord();
    }, 4800);
  }

  public dispose() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
