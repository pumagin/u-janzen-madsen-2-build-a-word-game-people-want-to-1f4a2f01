// Vowel Burglar — every sound is synthesized with WebAudio: no audio files,
// no network, just short oscillator notes. Sound starts only after the
// player first interacts, so browsers never block it.
let context = null;
let muted = false;

function ensureContext() {
  if (context === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function note(frequency, seconds, type, gain, when = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const oscillator = ctx.createOscillator();
  const amplifier = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  amplifier.gain.setValueAtTime(gain, ctx.currentTime + when);
  amplifier.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
  oscillator.connect(amplifier);
  amplifier.connect(ctx.destination);
  oscillator.start(ctx.currentTime + when);
  oscillator.stop(ctx.currentTime + when + seconds + 0.05);
}

export function unlockAudio() {
  ensureContext();
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function playClick() {
  note(660, 0.06, 'triangle', 0.12);
}

export function playCorrect() {
  note(523.25, 0.09, 'sine', 0.18);
  note(783.99, 0.14, 'sine', 0.18, 0.08);
}

export function playWrong() {
  note(160, 0.16, 'sawtooth', 0.1);
  note(110, 0.2, 'sawtooth', 0.1, 0.1);
}

export function playHint() {
  note(392, 0.1, 'triangle', 0.14);
  note(493.88, 0.12, 'triangle', 0.14, 0.09);
}

export function playSolved() {
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    note(frequency, 0.16, 'sine', 0.18, i * 0.09);
  });
}

export function playEscaped() {
  [392, 311.13, 233.08].forEach((frequency, i) => {
    note(frequency, 0.2, 'triangle', 0.14, i * 0.12);
  });
}

export function playTick() {
  note(880, 0.04, 'square', 0.05);
}

export function playWin() {
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, i) => {
    note(frequency, 0.22, 'sine', 0.18, i * 0.11);
  });
}
