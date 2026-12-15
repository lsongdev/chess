export class BoardSound {
  constructor(enabled = true) { this.enabled = enabled; }
  unlock() {
    if (!this.enabled) return;
    try {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      if (!this.ctx) {
        this.ctx = new Context();
        this.master = this.ctx.createGain();
        this.master.gain.value = .42;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ready = this.ctx.resume().catch(() => {});
    } catch {}
  }
  setEnabled(value) {
    this.enabled = value;
    if (value) this.unlock();
    if (this.master) this.master.gain.setTargetAtTime(value ? .42 : 0, this.ctx.currentTime, .012);
  }
  tone(start, end, at, duration, level, type = 'triangle') {
    const { ctx, master } = this;
    const note = ctx.createOscillator(), envelope = ctx.createGain();
    note.type = type;
    note.frequency.setValueAtTime(start, at);
    note.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + .004);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    note.connect(envelope).connect(master);
    note.start(at); note.stop(at + duration);
  }
  move(flipped, finished) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'running') this.play(flipped, finished);
    else this.ready?.then(() => { if (this.enabled && this.ctx?.state === 'running') this.play(flipped, finished); });
  }
  play(flipped, finished) {
    const now = this.ctx.currentTime + .009;
    // Low, short wooden tap; lighter ticks follow the flip animation.
    this.tone(430, 146, now, .073, .23);
    for (let i = 0; i < Math.min(flipped, 5); i++) {
      this.tone(1050 - i * 71, 520, now + .075 + i * .030, .031, .054, 'sine');
    }
    if (finished) [392, 466.16, 587.33].forEach((n, i) => this.tone(n, n, now + .28 + i * .075, .23, .084, 'sine'));
  }
}
