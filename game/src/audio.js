// Starlight Salvage — all sound is synthesised in WebAudio. No audio files.
// One job: bleeps, chimes, booms and a quiet ambient tune, with a mute switch.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let tuneTimer = null;
  const tuneNotes = [220, 261.63, 329.63, 392, 329.63, 261.63];
  let tuneStep = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noiseBurst(dur, vol) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    catchChime(comboMult) {
      const base = 520 * (comboMult === 1 ? 1 : comboMult === 2 ? 1.26 : 1.5);
      tone(base, 0.16, 'sine', 0.22);
      tone(base * 1.5, 0.2, 'sine', 0.14);
    },
    missThud() { tone(140, 0.18, 'triangle', 0.18, 70); },
    boltZap() { tone(880, 0.12, 'square', 0.1, 220); },
    meteorBoom() { noiseBurst(0.28, 0.3); tone(120, 0.25, 'sawtooth', 0.16, 45); },
    hitThud() { noiseBurst(0.35, 0.35); tone(90, 0.4, 'sawtooth', 0.22, 40); },
    powerChime() { tone(660, 0.12, 'sine', 0.2); tone(990, 0.2, 'sine', 0.2); },
    waveFanfare() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 110));
    },
    gameOverJingle() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.2), i * 170));
    },
    startAmbient() {
      if (tuneTimer) return;
      tuneTimer = setInterval(() => {
        if (muted) return;
        const f = tuneNotes[tuneStep % tuneNotes.length]; tuneStep++;
        tone(f, 0.9, 'sine', 0.045);
        tone(f / 2, 0.9, 'sine', 0.03);
      }, 620);
    },
    stopAmbient() { if (tuneTimer) { clearInterval(tuneTimer); tuneTimer = null; } },
  };
}
