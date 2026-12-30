class RangeAudio {
  constructor(button) {
    this.button = button;
    this.Context = window.AudioContext || window.webkitAudioContext;
    this.clips = new Map();
    const device = window.navigator;
    const ios =
      /iPhone|iPad|iPod/.test(device?.userAgent) ||
      (device?.platform === "MacIntel" && device.maxTouchPoints > 1);
    if (ios && window.Audio) {
      this.player = new window.Audio();
      this.urls = new Map();
      this.session = device.audioSession;
    }
    this.key = "reduta:range:muted";
    button.hidden = !this.Context;
    this.enabled = Boolean(this.Context);
    try {
      if (localStorage.getItem(this.key) === "1") this.enabled = false;
    } catch {}
    this.reflect();
    button.addEventListener("click", () => {
      this.enabled = !this.enabled;
      this.reflect();
      try {
        localStorage.setItem(this.key, this.enabled ? "0" : "1");
      } catch {}
      if (this.enabled) {
        this.unlock();
        this.play("release");
      } else this.close();
    });
  }

  reflect() {
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.title = this.enabled ? "Wycisz dźwięki gry" : "Włącz dźwięki gry";
  }

  unlock() {
    if (!this.enabled || this.context?.state === "running") return;
    try {
      if (!this.context || this.context.state === "closed") {
        this.context = new this.Context();
        this.clips.clear();
      }
      const c = this.context;
      if (c.state !== "running") c.resume()?.catch(() => {});
      // Prime WebKit during the gesture, including after an interruption.
      const source = c.createBufferSource();
      source.buffer = c.createBuffer(1, 1, c.sampleRate);
      source.connect(c.destination);
      source.start();
    } catch {
      this.context = null;
    }
  }

  close() {
    this.stop();
    if (this.player) {
      this.player.removeAttribute("src");
      for (const url of this.urls.values()) URL.revokeObjectURL(url);
      this.urls.clear();
      if (this.previousType !== undefined) {
        try {
          this.session.type = this.previousType;
        } catch {}
        this.previousType = undefined;
      }
    }
  }

  stop() {
    this.pending = null;
    this.player?.pause();
    if (!this.current) return;
    this.current.stop();
    this.current = null;
  }

  play(name) {
    if (!this.context || !this.enabled || this.context.state === "closed") return;
    this.stop();
    if (!this.clips.has(name)) this.clips.set(name, this.render(name));
    const buffer = this.clips.get(name);
    if (this.player) {
      // Reuse the media element activated by the first menu tap on iOS.
      const ticket = (this.pending = {});
      try {
        if (this.session && this.previousType === undefined) {
          this.previousType = this.session.type;
          this.session.type = "playback";
        }
      } catch {}
      try {
        this.player.src = this.mediaUrl(name, buffer);
        this.player.play()?.catch(() => {
          if (this.pending === ticket && this.enabled) this.playBuffer(buffer);
        });
        return;
      } catch {}
    }
    this.playBuffer(buffer);
  }

  mediaUrl(name, buffer) {
    if (this.urls.has(name)) return this.urls.get(name);
    const samples = buffer.getChannelData(0);
    const pcm = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) pcm[i] = Math.round(samples[i] * 32767);
    const header = new DataView(new ArrayBuffer(44));
    for (const [offset, label] of [
      [0, "RIFF"],
      [8, "WAVEfmt "],
      [36, "data"],
    ]) {
      for (let i = 0; i < label.length; i++) header.setUint8(offset + i, label.charCodeAt(i));
    }
    const rate = this.context.sampleRate;
    header.setUint32(4, 36 + pcm.byteLength, true);
    header.setUint32(16, 16, true);
    header.setUint16(20, 1, true);
    header.setUint16(22, 1, true);
    header.setUint32(24, rate, true);
    header.setUint32(28, rate * 2, true);
    header.setUint16(32, 2, true);
    header.setUint16(34, 16, true);
    header.setUint32(40, pcm.byteLength, true);
    const url = URL.createObjectURL(new Blob([header, pcm], { type: "audio/wav" }));
    this.urls.set(name, url);
    return url;
  }

  playBuffer(buffer) {
    if (!this.context || this.context.state === "closed") return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.context.destination);
    source.onended = () => {
      if (this.current === source) this.current = null;
    };
    source.start();
    this.current = source;
  }

  render(name) {
    const c = this.context;
    const duration = { draw: 0.84, release: 0.42, hit: 0.38, center: 0.69, miss: 0.44 }[name];
    const buffer = c.createBuffer(1, Math.ceil(duration * c.sampleRate), c.sampleRate);
    const samples = buffer.getChannelData(0);
    const tau = 2 * Math.PI;
    let low = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / c.sampleRate;
      const noise = Math.random() * 2 - 1;
      low += 0.18 * (noise - low);
      let value;
      if (name === "draw") {
        const tension = Math.sin((Math.PI * t) / duration);
        const creak = Math.pow(0.5 + 0.5 * Math.sin(tau * t * (12 + 6 * t)), 5);
        value = tension * (0.12 * low + creak * (0.065 * Math.sin(tau * t * (315 + 113 * t)) + 0.24 * low));
      } else if (name === "release") {
        const snap = noise * 0.47 * Math.exp(-t * 136);
        const string = Math.sin(tau * (162 * t + 1.93 * (1 - Math.exp(-45 * t))));
        const ring = Math.sin(tau * t * 497) + 0.56 * Math.sin(tau * t * 845);
        const air = low * Math.sin((Math.PI * t) / duration) * Math.exp(-4 * t);
        value = snap + 0.34 * string * Math.exp(-t * 19) + 0.17 * ring * Math.exp(-t * 24) + 0.62 * air;
      } else if (name === "miss") {
        value = (0.44 * low + 0.13 * noise) * Math.exp(-t * 11) * (0.69 + 0.31 * Math.cos(t * 77));
      } else {
        const thud = Math.sin(tau * (101 * t + 0.85 * (1 - Math.exp(-88 * t))));
        value =
          (low * 0.72 + 0.24 * noise) * Math.exp(-t * 64) +
          0.51 * thud * Math.exp(-t * 27) +
          0.2 * Math.sin(tau * 364 * t) * Math.exp(-t * 43);
        if (name === "center")
          value += 0.12 * (Math.sin(tau * 1380 * t) + 0.43 * Math.sin(tau * 2647 * t)) * Math.exp(-t * 7);
      }
      samples[i] = Math.tanh(value) * Math.min(1, t * 1200, (duration - t) * 70);
    }
    return buffer;
  }
}
