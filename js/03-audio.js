// audio.js: AU: WebAudio music (112 BPM loop) and sound effects, plus positional sfxAt().
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const AU = {
  c: null,
  init() {
    if (this.c) {
      if (this.c.state === 'suspended') this.c.resume();
      return;
    }
    try {
      const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
      this.m = c.createGain();
      this.m.connect(c.destination);
      this.mu = c.createGain();
      this.fx = c.createGain();
      this.en = c.createGain();
      [this.mu, this.fx, this.en].forEach((g) => {
        g.gain.value = 0;
        g.connect(this.m);
      });
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate),
        d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.nb = n;
      const o = (this.eo = c.createOscillator()),
        f = (this.ef = c.createBiquadFilter());
      o.type = 'sawtooth';
      f.type = 'lowpass';
      o.connect(f);
      f.connect(this.en);
      o.start();
      this.vol();
      this.seq();
    } catch (e) {
      this.c = null;
    }
  },
  vol() {
    if (!this.c) return;
    const t = this.c.currentTime;
    this.m.gain.setTargetAtTime(SET.mute ? 0 : 1, t, 0.05);
    this.mu.gain.setTargetAtTime(SET.music * 0.32, t, 0.05);
    this.fx.gain.setTargetAtTime(SET.sfx * 0.6, t, 0.05);
  },
  env(g, t, d, v) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  },
  tone(f, ty, d, v, out, t0, f2) {
    const c = this.c;
    if (!c) return;
    const t = t0 || c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    o.connect(g);
    g.connect(out || this.fx);
    this.env(g, t, d, v);
    o.start(t);
    o.stop(t + d + 0.05);
  },
  noise(d, v, ft, f, out, t0, f2) {
    const c = this.c;
    if (!c) return;
    const t = t0 || c.currentTime,
      s = c.createBufferSource(),
      q = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    q.type = ft;
    q.frequency.setValueAtTime(f, t);
    if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d);
    s.connect(q);
    q.connect(g);
    g.connect(out || this.fx);
    this.env(g, t, d, v);
    s.start(t, Math.random() * 0.4);
    s.stop(t + d + 0.05);
  },
  sfx(n, v = 1) {
    if (!this.c || v <= 0) return;
    const t = this.c.currentTime;
    if (n === 'boom') {
      this.noise(0.9, v, 'lowpass', 1400, 0, 0, 110);
      this.tone(95, 'sine', 0.5, 0.9 * v, 0, 0, 35);
    } else if (n === 'rocket') {
      this.noise(0.35, 0.5 * v, 'bandpass', 800, 0, 0, 3000);
      this.tone(520, 'sawtooth', 0.25, 0.12 * v, 0, 0, 140);
    } else if (n === 'gun') this.tone(650 + Math.random() * 120, 'square', 0.05, 0.07 * v);
    else if (n === 'pick') {
      this.tone(880, 'triangle', 0.12, 0.25, 0, t);
      this.tone(1320, 'triangle', 0.2, 0.25, 0, t + 0.08);
    } else if (n === 'nitro') {
      this.noise(0.9, 0.55 * v, 'bandpass', 250, 0, 0, 2600);
      this.tone(180, 'sawtooth', 0.6, 0.1 * v, 0, 0, 600);
    } else if (n === 'zap') {
      this.tone(1900, 'sawtooth', 0.3, 0.18 * v, 0, 0, 180);
      this.noise(0.25, 0.35 * v, 'highpass', 3000);
    } else if (n === 'bump') this.tone(130, 'sine', 0.15, 0.4 * v, 0, 0, 60);
    else if (n === 'click') this.tone(1050, 'sine', 0.05, 0.12);
    else if (n === 'whoosh') this.noise(0.55, 0.5 * v, 'bandpass', 700, 0, 0, 180);
  },
  seq() {
    const c = this.c,
      st = 60 / 112 / 4,
      sc = [0, 2, 4, 7, 9],
      root = [0, -3, 5, -5],
      mel = [0, 2, 4, 2, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, 4, -1],
      hz = (m) => 220 * Math.pow(2, m / 12),
      deg = (n) => {
        const o = Math.floor(n / 5);
        return sc[((n % 5) + 5) % 5] + 12 * o;
      };
    let nt = c.currentTime + 0.1,
      i = 0;
    setInterval(() => {
      if (!this.c || SET.music <= 0 || SET.mute) {
        nt = c.currentTime + 0.1;
        return;
      }
      while (nt < c.currentTime + 0.25) {
        const b = Math.floor(i / 16) % 4,
          s = i % 16,
          r = root[b];
        if (s % 4 === 0) this.tone(150, 'sine', 0.22, 0.8, this.mu, nt, 45);
        if (s % 4 === 0 || s === 6 || s === 14)
          this.tone(hz(r - 12), 'triangle', 0.22, 0.5, this.mu, nt);
        if (s % 2 === 1) this.noise(0.04, 0.22, 'highpass', 7000, this.mu, nt);
        if (s === 4 || s === 12) this.noise(0.15, 0.4, 'bandpass', 1800, this.mu, nt);
        if (s % 8 === 0)
          [0, 4, 7].forEach((x) => this.tone(hz(r + x), 'square', 0.5, 0.04, this.mu, nt));
        if (s % 2 === 0 && (s + b) % 3 !== 2)
          this.tone(
            hz(12 + r + deg(mel[(s + b * 3) % 16] + 2)),
            'triangle',
            0.18,
            0.2,
            this.mu,
            nt,
          );
        nt += st;
        i++;
      }
    }, 50);
  },
  eng(sp, on) {
    if (!this.c) return;
    const t = this.c.currentTime;
    this.eo.frequency.setTargetAtTime(45 + Math.abs(sp) * 5, t, 0.05);
    this.ef.frequency.setTargetAtTime(380 + Math.abs(sp) * 60, t, 0.05);
    this.en.gain.setTargetAtTime(on ? SET.engine * 0.12 : 0, t, 0.1);
  },
};
function sfxAt(n, x, z) {
  const d = Math.hypot(x - K[0].x, z - K[0].z);
  AU.sfx(n, cl(1 - d / 45, 0, 1));
}
