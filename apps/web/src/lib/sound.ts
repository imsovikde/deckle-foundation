/**
 * Procedural Web Audio engine.
 *
 * Ported 1:1 from the target bundle (module 67510 + the AudioContext patch in 40444).
 * There are no audio files anywhere in this app — every sound is synthesised on demand.
 */

type ToneLayer = {
  kind: "tone";
  waveform: OscillatorType;
  frequency: number;
  offset?: number;
  detune?: number;
  glideTo?: number;
  glideTime?: number;
  attack: number;
  decay: number;
  peak: number;
};

type NoiseLayer = {
  kind: "noise";
  filterType: BiquadFilterType;
  filterFrequency: number;
  filterQ?: number;
  offset?: number;
  attack: number;
  decay: number;
  peak: number;
};

type Layer = ToneLayer | NoiseLayer;

type Shimmer = { delay: number; feedback: number; wet: number; lowpass: number };

type Preset = {
  masterGain: number;
  layers: Layer[];
  shimmer?: Shimmer;
  /** Fractional pitch/level jitter applied per play, so repeats never sound identical. */
  jitter?: number;
};

const PRESETS = {
  chime: {
    masterGain: 0.5,
    layers: [
      { kind: "tone", waveform: "sine", frequency: 1046.5, attack: 0.006, decay: 0.22, peak: 0.09 },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 1568,
        offset: 0.09,
        attack: 0.006,
        decay: 0.26,
        peak: 0.08,
      },
    ],
    shimmer: { delay: 0.12, feedback: 0.25, wet: 0.18, lowpass: 4000 },
  },
  sparkle: {
    masterGain: 0.5,
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: 1760,
        offset: 0,
        attack: 0.003,
        decay: 0.09,
        peak: 0.045,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 2217,
        offset: 0.045,
        attack: 0.003,
        decay: 0.09,
        peak: 0.04,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 2637,
        offset: 0.09,
        attack: 0.003,
        decay: 0.1,
        peak: 0.038,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 3520,
        offset: 0.135,
        attack: 0.003,
        decay: 0.12,
        peak: 0.032,
      },
    ],
    shimmer: { delay: 0.07, feedback: 0.35, wet: 0.22, lowpass: 6000 },
  },
  droplet: {
    masterGain: 0.55,
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: 1200,
        glideTo: 550,
        glideTime: 0.14,
        attack: 0.004,
        decay: 0.2,
        peak: 0.075,
      },
    ],
    shimmer: { delay: 0.09, feedback: 0.2, wet: 0.15, lowpass: 3000 },
  },
  bloom: {
    masterGain: 0.5,
    layers: [
      { kind: "tone", waveform: "sine", frequency: 528, attack: 0.06, decay: 0.32, peak: 0.06 },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 528,
        detune: 12,
        attack: 0.06,
        decay: 0.34,
        peak: 0.05,
      },
    ],
    shimmer: { delay: 0.15, feedback: 0.2, wet: 0.12, lowpass: 2500 },
  },
  whisper: {
    masterGain: 0.5,
    layers: [
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 1200,
        filterQ: 0.7,
        attack: 0.04,
        decay: 0.16,
        peak: 0.05,
      },
    ],
  },
  tick: {
    masterGain: 0.4,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 5400,
        filterQ: 1.8,
        attack: 0.001,
        decay: 0.018,
        peak: 0.14,
      },
      { kind: "tone", waveform: "sine", frequency: 2600, attack: 0.001, decay: 0.012, peak: 0.018 },
    ],
  },
  press: {
    masterGain: 0.4,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 1700,
        filterQ: 1.4,
        attack: 0.001,
        decay: 0.02,
        peak: 0.13,
      },
    ],
  },
  release: {
    masterGain: 0.4,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 4600,
        filterQ: 1.8,
        attack: 0.001,
        decay: 0.016,
        peak: 0.12,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 3200,
        offset: 0.006,
        attack: 0.001,
        decay: 0.05,
        peak: 0.02,
      },
    ],
  },
  toggle: {
    masterGain: 0.4,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 2200,
        filterQ: 1.6,
        attack: 0.001,
        decay: 0.016,
        peak: 0.12,
      },
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 3800,
        filterQ: 1.6,
        offset: 0.024,
        attack: 0.001,
        decay: 0.02,
        peak: 0.1,
      },
    ],
  },
  success: {
    masterGain: 0.5,
    layers: [
      { kind: "tone", waveform: "sine", frequency: 880, attack: 0.004, decay: 0.09, peak: 0.06 },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 1108.73,
        offset: 0.06,
        attack: 0.004,
        decay: 0.1,
        peak: 0.06,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: 1318.51,
        offset: 0.12,
        attack: 0.004,
        decay: 0.18,
        peak: 0.07,
      },
    ],
    shimmer: { delay: 0.1, feedback: 0.22, wet: 0.16, lowpass: 4500 },
  },

  /* ---------------------------------------------------------------- */
  /* Mechanical keyboard switches                                      */
  /*                                                                   */
  /* A real switch is two events layered: a bright, near-instant click  */
  /* transient from the leaf/stem, and a lower resonant "thock" as the  */
  /* keycap bottoms out. Downstroke is heavier than the upstroke.       */
  /* ---------------------------------------------------------------- */

  /** Downstroke — bottoming out. The heavier of the pair. */
  keyDown: {
    masterGain: 0.42,
    jitter: 0.06,
    layers: [
      // stem click: very short, bright
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 3100,
        filterQ: 2.2,
        attack: 0.0008,
        decay: 0.011,
        peak: 0.17,
      },
      // case thock: low body under the click
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 420,
        filterQ: 0.9,
        attack: 0.001,
        decay: 0.042,
        peak: 0.1,
      },
      // resonant tail so it reads as plastic, not paper
      { kind: "tone", waveform: "sine", frequency: 168, attack: 0.001, decay: 0.052, peak: 0.036 },
    ],
  },

  /** Upstroke — lighter and brighter, no body. */
  keyUp: {
    masterGain: 0.32,
    jitter: 0.07,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 4900,
        filterQ: 2,
        attack: 0.0006,
        decay: 0.008,
        peak: 0.11,
      },
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 760,
        filterQ: 0.8,
        attack: 0.001,
        decay: 0.02,
        peak: 0.045,
      },
    ],
  },

  /** A deeper switch for primary/committing actions. */
  keyThock: {
    masterGain: 0.46,
    jitter: 0.05,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 2400,
        filterQ: 1.9,
        attack: 0.0008,
        decay: 0.014,
        peak: 0.16,
      },
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 300,
        filterQ: 1,
        attack: 0.0012,
        decay: 0.06,
        peak: 0.13,
      },
      { kind: "tone", waveform: "sine", frequency: 124, attack: 0.0012, decay: 0.075, peak: 0.05 },
    ],
  },
  /* ---------------------------------------------------------------- */
  /* The knob — docs/P2.md §5.1                                        */
  /*                                                                   */
  /* A knob that turns silently is a slider wearing a costume. The     */
  /* detent IS the control: it is what tells a thumb it has moved one  */
  /* step without the eye having to check.                             */
  /*                                                                   */
  /* WHY THESE ARE NOT THE KEYBOARD SWITCHES, WHICH ARE ALSO CLICKS:   */
  /* a switch is a plastic stem in a plastic case, so it has a         */
  /* resonant tail and a low "thock" of body — `keyDown` models that   */
  /* with a 168 Hz sine. A detent is a sprung ball dropping into a     */
  /* machined notch: tiny mass, tight coupling, almost no ring. It is  */
  /* DRIER and HIGHER, and the difference between the two is the whole */
  /* difference between "plastic" and "metal" to an ear. So: high-Q    */
  /* bandpass for focus, a very short decay, no resonant sine at all.  */
  /* ---------------------------------------------------------------- */

  /** The thumb catches the rim. Felt more than heard. */
  knobGrip: {
    masterGain: 0.34,
    jitter: 0.05,
    layers: [
      // skin on knurling: broadband, damped, no brightness
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 320,
        filterQ: 0.8,
        attack: 0.002,
        decay: 0.05,
        peak: 0.09,
      },
      // the body of the control taking the load
      { kind: "tone", waveform: "sine", frequency: 90, attack: 0.002, decay: 0.06, peak: 0.03 },
    ],
  },

  /**
   * One 5-minute step crossed.
   *
   * `jitter` is high on purpose. A detent is fired dozens of times in a single
   * drag, and identical repeats are exactly what make a synthesised sound read
   * as fake — a real knob's notches are never quite the same twice.
   */
  knobDetent: {
    masterGain: 0.3,
    jitter: 0.09,
    layers: [
      // the ball dropping: high Q so it is focused rather than splashy
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 4200,
        filterQ: 3.4,
        attack: 0.0005,
        decay: 0.009,
        peak: 0.16,
      },
      // a little housing under it, or the click floats free of the object
      {
        kind: "noise",
        filterType: "lowpass",
        filterFrequency: 700,
        filterQ: 0.9,
        attack: 0.0008,
        decay: 0.016,
        peak: 0.05,
      },
    ],
  },

  /** The thumb lets go. Lighter than the grip, with a touch of air. */
  knobRelease: {
    masterGain: 0.26,
    jitter: 0.07,
    layers: [
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 5600,
        filterQ: 1.6,
        attack: 0.0008,
        decay: 0.012,
        peak: 0.08,
      },
      {
        kind: "noise",
        filterType: "bandpass",
        filterFrequency: 2800,
        filterQ: 0.8,
        attack: 0.003,
        decay: 0.03,
        peak: 0.035,
      },
    ],
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

/** Semantic names used by components, mapped onto the synth presets. */
export const SOUND_MAP = {
  click: "keyDown",
  back: "keyUp",
  flip: "keyUp",
  grade: "droplet",
  success: "success",
  poof: "whisper",
  pop: "sparkle",
  /** Global tactile layer — fired by the pointer/keyboard binder. */
  keyDown: "keyDown",
  keyUp: "keyUp",
  commit: "keyThock",
  knobGrip: "knobGrip",
  knobDetent: "knobDetent",
  knobRelease: "knobRelease",
} as const;

export type SoundName = keyof typeof SOUND_MAP;

/* ------------------------------------------------------------------ */
/* AudioContext loudness patch                                         */
/* ------------------------------------------------------------------ */

let patched = false;

/**
 * Routes every context's `destination` through gain(4.5) -> compressor.
 * The patch un-installs itself the first time a context is constructed so we
 * never wrap a context twice.
 */
export function primeAudio() {
  if (patched || typeof window === "undefined") return;
  patched = true;

  const w = window as unknown as {
    AudioContext?: typeof AudioContext | undefined;
    webkitAudioContext?: typeof AudioContext | undefined;
  };
  const Native = w.AudioContext;
  const NativeWebkit = w.webkitAudioContext;

  const wrap = (Base?: typeof AudioContext) => {
    if (!Base) return Base;
    const Wrapped = function (this: unknown, ...args: unknown[]) {
      const ctx = new (Base as unknown as new (...a: unknown[]) => AudioContext)(...args);
      w.AudioContext = Native;
      w.webkitAudioContext = NativeWebkit;
      try {
        const real = ctx.destination;
        const gain = ctx.createGain();
        gain.gain.value = 4.5;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -1;
        comp.knee.value = 0;
        comp.ratio.value = 20;
        comp.attack.value = 0.003;
        comp.release.value = 0.08;
        gain.connect(comp).connect(real);
        Object.defineProperty(ctx, "destination", { configurable: true, get: () => gain });
      } catch {
        /* a locked-down context just plays dry */
      }
      return ctx;
    } as unknown as typeof AudioContext;
    Wrapped.prototype = Base.prototype;
    return Wrapped;
  };

  if (Native) w.AudioContext = wrap(Native);
  if (NativeWebkit) w.webkitAudioContext = wrap(NativeWebkit);
}

/* ------------------------------------------------------------------ */
/* Voice rendering                                                     */
/* ------------------------------------------------------------------ */

function buildShimmer(ctx: AudioContext, input: AudioNode, out: AudioNode, cfg: Shimmer) {
  const delay = ctx.createDelay(1);
  delay.delayTime.value = cfg.delay;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = cfg.lowpass;
  const fb = ctx.createGain();
  fb.gain.value = cfg.feedback;
  const wet = ctx.createGain();
  wet.gain.value = cfg.wet;

  input.connect(delay);
  delay.connect(lp);
  lp.connect(fb);
  fb.connect(delay);
  lp.connect(wet);
  wet.connect(out);

  return [delay, lp, fb, wet];
}

function renderNoise(ctx: AudioContext, out: AudioNode, layer: NoiseLayer, at: number) {
  const span = layer.attack + layer.decay + 0.05;
  const frames = Math.max(1, Math.floor(span * ctx.sampleRate));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = 2 * Math.random() - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = layer.filterType;
  filter.frequency.value = layer.filterFrequency;
  if (layer.filterQ !== undefined) filter.Q.value = layer.filterQ;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(1e-4, at);
  gain.gain.exponentialRampToValueAtTime(layer.peak, at + layer.attack);
  gain.gain.exponentialRampToValueAtTime(1e-4, at + layer.attack + layer.decay);

  src.connect(filter).connect(gain).connect(out);
  src.start(at);
  src.stop(at + span);
}

function renderTone(ctx: AudioContext, out: AudioNode, layer: ToneLayer, at: number) {
  const osc = ctx.createOscillator();
  osc.type = layer.waveform;
  osc.frequency.setValueAtTime(layer.frequency, at);
  if (layer.detune) osc.detune.value = layer.detune;
  if (layer.glideTo !== undefined) {
    const glide = layer.glideTime ?? layer.attack + layer.decay;
    osc.frequency.exponentialRampToValueAtTime(layer.glideTo, at + glide);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(1e-4, at);
  gain.gain.exponentialRampToValueAtTime(layer.peak, at + layer.attack);
  gain.gain.exponentialRampToValueAtTime(1e-4, at + layer.attack + layer.decay);

  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + layer.attack + layer.decay + 0.05);
}

function shimmerTail(cfg?: Shimmer) {
  if (!cfg || cfg.feedback <= 0) return 0;
  if (cfg.feedback >= 1) return cfg.delay;
  return cfg.delay * (1 + Math.ceil(Math.log(0.001) / Math.log(cfg.feedback)));
}

/** ±amount, centred on 1. */
const wobble = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;

/**
 * @param pitch Multiplies every layer's frequency. 1 is the preset as authored.
 *   The knob uses it to raise the detent slightly as the value rises, so a long
 *   turn has an audible DIRECTION rather than being a flat run of identical
 *   clicks — the same cue a real detented control gives through its own
 *   mechanism. Everything else calls with the default and is unaffected.
 */
function renderPreset(ctx: AudioContext, preset: Preset, pitch = 1) {
  const now = ctx.currentTime;
  const j = preset.jitter ?? 0;
  const bus = ctx.createGain();
  bus.gain.value = preset.masterGain * (j ? wobble(j * 0.5) : 1);
  bus.connect(ctx.destination);

  const extra = preset.shimmer ? buildShimmer(ctx, bus, ctx.destination, preset.shimmer) : [];

  for (const raw of preset.layers) {
    // Detune each strike slightly so a burst of clicks sounds like a real board.
    const scale = pitch * (j ? wobble(j) : 1);
    const layer: Layer =
      scale === 1
        ? raw
        : raw.kind === "tone"
          ? { ...raw, frequency: raw.frequency * scale }
          : { ...raw, filterFrequency: raw.filterFrequency * scale };

    const at = now + (layer.offset ?? 0);
    if (layer.kind === "tone") renderTone(ctx, bus, layer, at);
    else renderNoise(ctx, bus, layer, at);
  }

  const longest = Math.max(
    ...preset.layers.map((l) => (l.offset ?? 0) + l.attack + l.decay + 0.05),
  );
  const lifetime = (longest + shimmerTail(preset.shimmer) + 0.05) * 1000;
  setTimeout(() => {
    bus.disconnect();
    for (const node of extra) node.disconnect();
  }, lifetime);
}

/* ------------------------------------------------------------------ */
/* Public surface                                                      */
/* ------------------------------------------------------------------ */

let ctxSingleton: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function getContext(): AudioContext | null {
  if (ctxSingleton) return ctxSingleton;
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctxSingleton = new Ctor();
  } catch {
    return null;
  }
  return ctxSingleton;
}

/** Play a raw synth preset. */
export function playPreset(name: PresetName = "chime", pitch = 1) {
  if (!enabled || !Object.prototype.hasOwnProperty.call(PRESETS, name)) return;
  const ctx = getContext();
  if (!ctx) return;
  const preset = PRESETS[name];

  if (ctx.state === "running") {
    renderPreset(ctx, preset, pitch);
    return;
  }
  try {
    ctx.resume().then(
      () => {
        if (enabled && ctx.state === "running") renderPreset(ctx, preset, pitch);
      },
      () => {},
    );
  } catch {
    /* autoplay policy — the next gesture will unlock it */
  }
}

/** Play a semantic sound (`click`, `flip`, `grade`, …). */
export function playSound(name: SoundName, pitch = 1) {
  if (!enabled) return;
  primeAudio();
  playPreset(SOUND_MAP[name], pitch);
}

/* ------------------------------------------------------------------ */
/* The knob's detent — rate limited, because a drag is not a click     */
/* ------------------------------------------------------------------ */

/** Minimum gap between two detents. Below this a human hears one texture. */
const DETENT_MIN_GAP_MS = 26;
let lastDetentAt = 0;

/**
 * One detent, at a pitch derived from where the value sits in its range.
 *
 * THE RATE LIMIT IS NOT A PERFORMANCE GUARD, IT IS THE SOUND DESIGN. A fast
 * flick across the dial crosses dozens of steps in a few frames, and firing all
 * of them produces a machine-gun buzz that reads as a broken interface rather
 * than a control being turned quickly. A real knob has the same limit imposed
 * by physics: past a certain speed the notches blur into a rasp instead of
 * getting louder. Dropping the intermediate clicks reproduces that, and the
 * ones that survive still rise in pitch, so the direction of travel stays
 * audible.
 *
 * @param fraction 0..1, position within the range, driving pitch.
 */
export function playDetent(fraction: number) {
  if (!enabled) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastDetentAt < DETENT_MIN_GAP_MS) return;
  lastDetentAt = now;
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  // A twelfth over the full sweep: present as direction, far short of a melody.
  playSound("knobDetent", 0.94 + f * 0.12);
}
