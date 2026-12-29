export class Sound {
  ctx?: AudioContext;
  master?: GainNode;
  noise?: AudioBuffer;
  next = 0;
  step = 0;
  foot = 0;
  start(volume: number) {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      const master = (this.master = c.createGain()),
        limit = c.createDynamicsCompressor();
      master.connect(limit).connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const b = this.noise.getChannelData(0);
      for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    }
    this.ctx.resume().catch(() => {});
    this.volume(volume);
  }
  volume(v: number) {
    if (this.master)
      this.master.gain.setTargetAtTime(v * 0.57, this.ctx!.currentTime, 0.02);
  }
  tone(
    a: number,
    b: number,
    d: number,
    v: number,
    w: OscillatorType | "noise" = "sine",
    delay = 0,
  ) {
    const c = this.ctx;
    if (!c || !this.master || this.master.gain.value < 0.001) return;
    const t = c.currentTime + delay,
      g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(this.master);
    if (w === "noise") {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter();
      s.buffer = this.noise!;
      f.type = "bandpass";
      f.frequency.setValueAtTime(a, t);
      f.frequency.exponentialRampToValueAtTime(b, t + d);
      s.connect(f).connect(g);
      s.start(t);
      s.stop(t + d);
    } else {
      const s = c.createOscillator();
      s.type = w;
      s.frequency.setValueAtTime(a, t);
      s.frequency.exponentialRampToValueAtTime(b, t + d);
      s.connect(g);
      s.start(t);
      s.stop(t + d);
    }
  }
  play(k: string, n = 0) {
    const t = this.tone.bind(this);
    if (k === "jump") t(210, 729, 0.21, 0.34, "triangle");
    if (k === "land" || k === "foot") {
      t(161, 43, 0.137, k === "land" ? 0.43 : 0.14);
      t(1200, 220, 0.102, 0.24, "noise");
    }
    if (k === "dash") {
      t(3700, 140, 0.41, 0.65, "noise");
      t(461, 65, 0.27, 0.28);
    }
    if (k === "fail") {
      for (let i = 0; i < 4; i++)
        t(430 - i * 84, 320 - i * 77, 0.14, 0.3, "triangle", i * 0.072);
      t(840, 90, 0.37, 0.64, "noise");
    }
    if (k === "check" || k === "coin" || k === "finish")
      for (let i = 0; i < (k === "finish" ? 6 : 3); i++)
        t(442 * 1.2599 ** i, 445 * 1.2599 ** i, 0.35, 0.23, "sine", i * 0.068);
    if (k === "rule" || k === "chamber") {
      t(1840, 98, 0.38, 0.47, "noise");
      if (n === 3) t(820, 32, 0.96, 0.52, "sine");
      for (let i = 0; i < 4; i++)
        t(
          170 + ((n * 131 + i * 93) % 546),
          97 + n * 34,
          0.133,
          0.19,
          n % 2 ? "sawtooth" : "triangle",
          0.067 * i,
        );
    }
    if (k === "talk" || k === "trick")
      for (let i = 0; i < 6; i++)
        t(
          270 + ((i * 67) % 180),
          510 - i * 43,
          0.084,
          0.146,
          "square",
          i * 0.076,
        );
  }
  update(level: number, run: boolean) {
    const c = this.ctx;
    if (!c) return;
    const now = c.currentTime,
      t = this.tone.bind(this);
    if (run && now > this.foot) {
      this.play("foot");
      this.foot = now + 0.22;
    }
    if (now < this.next) return;
    const final = level === 5,
      i = this.step++,
      b = i % 16;
    this.next = now + (final ? 0.113 : 0.178);
    const root = [55, 65.41, 49, 73.42][Math.floor(i / 16) % 4];
    if (b % 4 === 0) {
      t(145, 35, 0.26, final ? 0.76 : 0.41);
      t(1850, 80, 0.18, 0.27, "noise");
    }
    if (b % 4 === 2) t(6900, 3200, 0.085, 0.11, "noise");
    if (b % 2 === 0) t(root, root, 0.44, 0.24, "triangle");
    if (final || b % 4 === 3) {
      const f = root * [4, 6, 8, 9.51, 6, 8, 4, 5.99][i % 8];
      t(f, f * 0.994, 0.2, final ? 0.149 : 0.076, "triangle");
    }
    if (final) {
      if (b === 0) {
        t(370, 766, 0.88, 0.19, "sawtooth");
        t(775, 364, 0.87, 0.13, "triangle", 0.89);
      }
      if (b % 4 === 0) t(455, 45, 0.54, 0.8, "noise");
      if (b % 8 === 4) t(1500, 270, 0.31, 0.49, "noise");
      if (b % 8 === 0)
        for (let m of [2, 3, 4.756])
          t(root * m, root * m * 1.006, 0.95, 0.084, "sawtooth");
    }
  }
}
