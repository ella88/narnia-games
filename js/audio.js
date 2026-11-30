// Synthesized storybook Web Audio engine — zero external files needed

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.musicEnabled && !this.musicTimer) {
      this.startAmbientMusic();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.init();
      this.startAmbientMusic();
    } else if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicEnabled;
  }

  playNote(freq, duration = 0.25, type = 'triangle', volume = 0.12, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration = 0.08, volume = 0.04, filterFreq = 900) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  playStep(biome) {
    if (biome === 'snow' || biome === 'ice') {
      this.playNoise(0.055, 0.032, 1600);
    } else if (biome === 'sand') {
      this.playNoise(0.06, 0.028, 1200);
    } else if (biome === 'bridge') {
      this.playNote(130 + Math.random() * 25, 0.05, 'triangle', 0.045);
    } else {
      this.playNoise(0.045, 0.022, 800);
    }
  }

  playMapOpen() {
    this.playNoise(0.14, 0.055, 1900);
    this.playNote(392, 0.14, 'sine', 0.06, 0.02);
    this.playNote(523.25, 0.18, 'sine', 0.06, 0.08);
  }

  playMapClose() {
    this.playNoise(0.12, 0.045, 1400);
    this.playNote(440, 0.12, 'sine', 0.05, 0.02);
  }

  playPinDrop() {
    this.playNote(587.33, 0.12, 'triangle', 0.1);
    this.playNote(880, 0.2, 'sine', 0.09, 0.07);
  }

  playCoin() {
    this.playNote(783.99, 0.12, 'triangle', 0.1);
    this.playNote(1046.5, 0.22, 'sine', 0.11, 0.07);
  }

  playDig() {
    this.playNoise(0.12, 0.07, 500);
    this.playNote(180, 0.08, 'triangle', 0.07, 0.02);
  }

  playChime(pitchIndex = 0) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const freq = notes[pitchIndex % notes.length];
    this.playNote(freq, 0.55, 'sine', 0.13);
    this.playNote(freq * 2, 0.35, 'triangle', 0.05, 0.02);
  }

  playThaw() {
    this.playNote(440, 0.2, 'sine', 0.09);
    this.playNote(554.37, 0.25, 'sine', 0.09, 0.08);
    this.playNote(659.25, 0.35, 'triangle', 0.1, 0.16);
  }

  playWindBump() {
    this.playNoise(0.22, 0.06, 650);
    this.playNote(260, 0.15, 'sine', 0.07);
    this.playNote(210, 0.18, 'sine', 0.06, 0.08);
  }

  playDiscoverLandmark() {
    const arp = [392, 493.88, 587.33, 783.99];
    arp.forEach((f, i) => this.playNote(f, 0.38, 'triangle', 0.1, i * 0.09));
  }

  playTreasureFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.11, 0.22, 0.35, 0.52, 0.65];
    notes.forEach((f, i) => {
      this.playNote(f, 0.45, 'triangle', 0.13, times[i]);
      this.playNote(f * 0.5, 0.45, 'sine', 0.06, times[i]);
    });
  }

  playVictory() {
    const melody = [523.25, 587.33, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    melody.forEach((f, i) => {
      this.playNote(f, 0.5, 'triangle', 0.13, i * 0.14);
      this.playNote(f * 0.5, 0.55, 'sine', 0.06, i * 0.14);
    });
  }

  playTalk() {
    this.playNote(320 + Math.random() * 90, 0.09, 'sine', 0.055);
  }

  playCompassPulse() {
    this.playNote(659.25, 0.25, 'sine', 0.08);
    this.playNote(987.77, 0.4, 'sine', 0.07, 0.1);
  }

  playBoardShip() {
    this.playNoise(0.18, 0.055, 700);
    this.playNote(392, 0.18, 'triangle', 0.1);
    this.playNote(523.25, 0.22, 'triangle', 0.1, 0.09);
    this.playNote(659.25, 0.3, 'sine', 0.1, 0.18);
  }

  playAnchor() {
    this.playNoise(0.2, 0.06, 520);
    this.playNote(293.66, 0.18, 'triangle', 0.1);
    this.playNote(220, 0.25, 'sine', 0.09, 0.09);
  }

  playWave() {
    this.playNoise(0.11, 0.025, 1100);
  }

  playSwordSwing() {
    this.playNoise(0.09, 0.06, 1800);
    this.playNote(340, 0.08, 'triangle', 0.08);
    this.playNote(520, 0.09, 'sine', 0.06, 0.03);
  }

  playDragonHit() {
    this.playNoise(0.12, 0.08, 420);
    this.playNote(175, 0.14, 'sawtooth', 0.09);
    this.playNote(130, 0.16, 'triangle', 0.08, 0.05);
  }

  playDragonRoar() {
    this.playNoise(0.32, 0.09, 320);
    this.playNote(140, 0.25, 'sawtooth', 0.1);
    this.playNote(105, 0.35, 'sawtooth', 0.09, 0.12);
    this.playNote(82, 0.3, 'triangle', 0.09, 0.22);
  }

  playDragonDefeat() {
    const notes = [392, 493.88, 587.33, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playNote(f, 0.35, 'triangle', 0.12, i * 0.08);
      this.playNote(f * 0.5, 0.35, 'sine', 0.06, i * 0.08);
    });
  }

  playPlayerHurt() {
    this.playNote(220, 0.12, 'sawtooth', 0.09);
    this.playNote(155, 0.18, 'sawtooth', 0.09, 0.07);
  }

  playKeyPickup() {
    this.playNote(880, 0.12, 'sine', 0.1);
    this.playNote(1174.66, 0.16, 'sine', 0.1, 0.07);
    this.playNote(1567.98, 0.28, 'triangle', 0.11, 0.14);
  }

  playUnlockLair() {
    this.playNoise(0.16, 0.07, 600);
    this.playNote(261.63, 0.18, 'triangle', 0.11);
    this.playNote(329.63, 0.2, 'triangle', 0.11, 0.09);
    this.playNote(392, 0.25, 'triangle', 0.12, 0.18);
    this.playNote(523.25, 0.4, 'sine', 0.12, 0.28);
  }

  playSkillCast() {
    this.playNote(523.25, 0.16, 'sine', 0.11);
    this.playNote(783.99, 0.2, 'triangle', 0.11, 0.06);
    this.playNote(1046.5, 0.28, 'sine', 0.1, 0.12);
  }

  playShieldBlock() {
    this.playNote(660, 0.12, 'sine', 0.1);
    this.playNote(990, 0.18, 'triangle', 0.09, 0.04);
  }

  playHullCreak() {
    this.playNoise(0.2, 0.08, 340);
    this.playNote(120, 0.22, 'sawtooth', 0.09);
    this.playNote(92, 0.25, 'sawtooth', 0.08, 0.08);
  }

  playShipwreck() {
    this.playNoise(0.45, 0.13, 280);
    const notes = [261.63, 233.08, 196.0, 146.83];
    notes.forEach((f, i) => this.playNote(f, 0.42, 'sawtooth', 0.09, i * 0.14));
  }

  playBarrierBounce() {
    this.playNote(330, 0.16, 'sine', 0.09);
    this.playNote(247, 0.22, 'triangle', 0.09, 0.08);
  }

  playSaveChime() {
    this.playNote(587.33, 0.14, 'sine', 0.08);
    this.playNote(880, 0.24, 'triangle', 0.09, 0.08);
  }

  playPortalWarp() {
    const notes = [440, 587.33, 880, 1174.66];
    notes.forEach((f, i) => this.playNote(f, 0.22, 'sine', 0.1, i * 0.045));
  }

  playGeyserBlast() {
    this.playNoise(0.28, 0.08, 480);
    this.playNote(150, 0.25, 'sawtooth', 0.08);
  }

  playMeteorStrike() {
    this.playNoise(0.32, 0.11, 350);
    this.playNote(320, 0.22, 'sawtooth', 0.1);
    this.playNote(140, 0.35, 'triangle', 0.11, 0.1);
  }

  playHealChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playNote(f, 0.3, 'sine', 0.1, i * 0.07));
  }

  startAmbientMusic() {
    if (this.musicTimer) return;
    // Gentle Celtic / Narnia-inspired lullaby harp arpeggio in D Dorian
    const scale = [293.66, 329.63, 349.23, 440.0, 493.88, 523.25, 587.33, 659.25];
    const pattern = [0, 3, 5, 6, 3, 2, 4, 3, 0, 2, 3, 7, 6, 5, 3, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const note = scale[pattern[this.musicStep % pattern.length]];
      this.playNote(note, 0.85, 'sine', 0.028);
      if (this.musicStep % 4 === 0) {
        this.playNote(note * 0.5, 1.3, 'triangle', 0.018);
      }
      this.musicStep++;
    }, 680);
  }
}
