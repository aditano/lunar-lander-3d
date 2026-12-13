export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private rumble: OscillatorNode | null = null;
  private rumbleGain: GainNode | null = null;
  private noise: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }

  startEngine(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.rumble) return;
    this.rumble = ctx.createOscillator();
    this.rumble.type = "sawtooth";
    this.rumble.frequency.value = 48;
    this.rumbleGain = ctx.createGain();
    this.rumbleGain.gain.value = 0;
    this.rumble.connect(this.rumbleGain);
    this.rumbleGain.connect(this.master);

    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = ctx.createBufferSource();
    this.noise.buffer = buffer;
    this.noise.loop = true;
    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = "lowpass";
    this.noiseFilter.frequency.value = 400;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noise.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    this.rumble.start();
    this.noise.start();
  }

  setEngine(throttle: number, nearGround: number): void {
    if (!this.rumble || !this.rumbleGain || !this.noiseGain || !this.noiseFilter) return;
    const t = Math.max(0, throttle);
    this.rumble.frequency.setTargetAtTime(42 + t * 70, this.ctx!.currentTime, 0.05);
    this.rumbleGain.gain.setTargetAtTime(t * 0.18, this.ctx!.currentTime, 0.04);
    this.noiseGain.gain.setTargetAtTime(t * (0.08 + nearGround * 0.12), this.ctx!.currentTime, 0.05);
    this.noiseFilter.frequency.setTargetAtTime(280 + t * 900, this.ctx!.currentTime, 0.05);
  }

  stopEngine(): void {
    try {
      this.rumble?.stop();
      this.noise?.stop();
    } catch {
      /* already stopped */
    }
    this.rumble = null;
    this.noise = null;
    this.rumbleGain = null;
    this.noiseGain = null;
    this.noiseFilter = null;
  }

  puff(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.value = 180 + Math.random() * 90;
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(this.master);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    o.stop(ctx.currentTime + 0.1);
  }

  land(): void {
    const ctx = this.ensure();
    const dest = this.master;
    if (!ctx || !dest) return;
    [220, 330, 440].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.value = 0.08;
      o.connect(g);
      g.connect(dest);
      const t = ctx.currentTime + i * 0.12;
      o.start(t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.stop(t + 0.36);
    });
  }

  crash(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.value = 0.4;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
  }
}
