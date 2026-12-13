// Sound effects, synthesised with Web Audio: no files to load, nothing to license.
// Every haptic plays a matching sound; big moments (like, nope, super, match,
// switching worlds, send) have their own. Quiet by design, and on iOS they follow
// the silent switch ("ambient" audio session) and mix with music instead of stopping it.
// Users can turn sounds off in Settings (stored on this device).

export type Sfx =
  | "tick" | "tab" | "tap" | "success" | "warning" | "heavy"
  | "like" | "nope" | "super" | "match" | "send" | "toDating" | "toFriends" | "open";

const KEY = "spot:sound";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let lastTick = 0;

export function soundEnabled(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(KEY) !== "off";
}

export function setSoundEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(KEY));
}

export function subscribeSound(cb: () => void) {
  window.addEventListener(KEY, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(KEY, cb);
    window.removeEventListener("storage", cb);
  };
}

function audio() {
  if (!ctx) {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "ambient";
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return { c: ctx, out: master! };
}

/** One enveloped oscillator note. f1 bends the pitch over the note. */
function note(f0: number, at: number, len: number, o: { type?: OscillatorType; vol?: number; f1?: number; attack?: number } = {}) {
  const { c, out } = audio();
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + len);
  const vol = o.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (o.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

/** A bell: a sine with a quiet inharmonic partial, long tail. */
function bell(f: number, at: number, len = 0.9, vol = 0.22) {
  note(f, at, len, { vol, attack: 0.004 });
  note(f * 2.76, at, len * 0.35, { vol: vol * 0.25, attack: 0.002 });
}

/** Band-passed noise sweeping between two frequencies: swishes and whooshes. */
function swish(from: number, to: number, at: number, len: number, vol = 0.25, q = 1.2) {
  const { c, out } = audio();
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t);
  bp.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + len * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp).connect(g).connect(out);
  src.start(t);
}

const PLAY: Record<Sfx, () => void> = {
  // a dry click, like a picker detent
  tick: () => note(2200, 0, 0.03, { type: "triangle", vol: 0.08, f1: 1600, attack: 0.002 }),
  // switching tabs: a soft, short wooden click, quieter than a tap
  tab: () => {
    note(1500, 0, 0.035, { vol: 0.07, f1: 900, attack: 0.002 });
    note(300, 0, 0.04, { type: "triangle", vol: 0.05, f1: 180, attack: 0.002 });
  },
  // a soft rounded pop
  tap: () => note(520, 0, 0.09, { vol: 0.22, f1: 880, attack: 0.004 }),
  // two notes up: done
  success: () => {
    note(784, 0, 0.16, { type: "triangle", vol: 0.2 });
    note(1175, 0.09, 0.3, { type: "triangle", vol: 0.2 });
  },
  // two notes down, muffled: did not work
  warning: () => {
    note(330, 0, 0.14, { type: "triangle", vol: 0.22 });
    note(247, 0.13, 0.22, { type: "triangle", vol: 0.22 });
  },
  heavy: () => {
    note(110, 0, 0.22, { vol: 0.35, f1: 70 });
    swish(300, 2400, 0, 0.35, 0.18);
  },
  // a warm double "bloop", rising, then the card sails off
  like: () => {
    note(587, 0, 0.14, { vol: 0.26, f1: 700 });
    note(880, 0.1, 0.22, { vol: 0.24, f1: 1046 });
    swish(700, 3000, 0.05, 0.38, 0.12);
  },
  // a low muted thud dropping away, with a short swish
  nope: () => {
    note(196, 0, 0.18, { type: "triangle", vol: 0.3, f1: 98 });
    swish(1800, 400, 0.02, 0.3, 0.14);
  },
  // a sparkling arpeggio that keeps climbing
  super: () => {
    [1047, 1319, 1568, 2093, 2637].forEach((f, k) => bell(f, k * 0.055, 0.55, 0.13));
    note(262, 0, 0.5, { type: "triangle", vol: 0.18, f1: 523 });
    swish(500, 6000, 0, 0.6, 0.1);
  },
  // a bright chord that blooms, then a high answer
  match: () => {
    [523, 659, 784, 988].forEach((f, k) => bell(f, k * 0.07, 1.4, 0.16));
    bell(1568, 0.42, 1.1, 0.12);
    bell(2093, 0.52, 1.0, 0.09);
  },
  // a quick bubble leaving
  send: () => {
    note(420, 0, 0.11, { vol: 0.22, f1: 1300, attack: 0.003 });
    swish(1200, 4000, 0, 0.15, 0.06);
  },
  // into the night: a slow falling whoosh over a low warm minor third
  toDating: () => {
    swish(3000, 250, 0, 0.75, 0.22, 0.8);
    note(220, 0.15, 0.9, { type: "triangle", vol: 0.16, attack: 0.08 });
    note(262, 0.25, 0.85, { type: "triangle", vol: 0.12, attack: 0.08 });
  },
  // into the day: a rising whoosh and a bright major chirp
  toFriends: () => {
    swish(300, 3500, 0, 0.6, 0.2, 0.8);
    note(659, 0.25, 0.25, { type: "triangle", vol: 0.16 });
    note(988, 0.34, 0.4, { type: "triangle", vol: 0.16 });
  },
  // a short airy rise, for opening a sheet or a new screen
  open: () => swish(400, 2600, 0, 0.3, 0.12),
};

export function sfx(name: Sfx) {
  if (!soundEnabled()) return;
  if (name === "tick" || name === "tab") {
    const now = performance.now();
    if (now - lastTick < 45) return; // dragging a slider should purr, not buzz
    lastTick = now;
  }
  try {
    PLAY[name]();
  } catch {}
}
