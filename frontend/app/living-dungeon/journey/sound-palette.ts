/** Locally generated foley. No network assets, musical notes or gameplay RNG. */
export const JOURNEY_SOUND_CUES = [
  "stone-step", "bell", "key-lock", "chain-fall", "door-open", "door-close",
  "handover", "sword-swing", "sword-impact", "material-throw", "body-impact", "wood-break", "splash",
  "fire-ignite", "fire-extinguish", "machine-start", "machine-stop",
] as const;
export type JourneySoundCue = typeof JOURNEY_SOUND_CUES[number];
export type JourneyAmbience = "room" | "fire" | "water" | "machine";

const durations: Record<JourneySoundCue, number> = {
  "stone-step": .28, bell: .82, "key-lock": .46, "chain-fall": .92,
  "door-open": .95, "door-close": .6, handover: .48, "sword-swing": .32,
  "sword-impact": .68, "material-throw": .28, "body-impact": .25, "wood-break": .62, splash: .85,
  "fire-ignite": .68, "fire-extinguish": .72, "machine-start": 1, "machine-stop": .85,
};

function random(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 0x100000000; };
}

type Mode = readonly [frequency: number, decay: number, strength: number];
type Material = "stone" | "metal" | "wood" | "bell";
const modes: Record<Material, readonly Mode[]> = {
  stone: [[94, .025, .7], [217, .019, .33], [563, .012, .12]],
  metal: [[761, .12, .5], [1247, .09, .31], [2183, .055, .2], [3511, .03, .12]],
  wood: [[127, .055, .65], [301, .035, .35], [719, .018, .18]],
  bell: [[487, .24, .6], [782, .2, .36], [1321, .15, .22], [1973, .11, .14], [2794, .07, .09]],
};

/** Pure PCM renderer is also the source for offline, audible comparison files. */
export function renderJourneyCue(cue: JourneySoundCue, sampleRate: number, variant = 0): Float32Array {
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError("Unsupported sample rate");
  const index = JOURNEY_SOUND_CUES.indexOf(cue);
  if (index < 0) throw new RangeError("Unknown journey sound");
  const rng = random(0x496f1a + index * 1789 + Math.trunc(variant) * 961);
  const data = new Float32Array(Math.ceil(durations[cue] * sampleRate));
  const pitch = .96 + rng() * .08;
  // Each impact starts with broadband contact noise and inharmonic, decaying
  // modes. Resonance is material response, never an oscillator-based UI beep.
  const impact = (at: number, material: Material, strength = 1, scale = 1) => {
    const start = Math.floor(at * sampleRate);
    const length = Math.min(data.length - start, Math.ceil((material === "bell" ? 1.85 : .48) * sampleRate));
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      let value = (rng() * 2 - 1) * Math.exp(-t / .004) * .5;
      for (const [frequency, decay, weight] of modes[material]) {
        if (frequency * scale * pitch < sampleRate * .46) value += Math.sin(2 * Math.PI * frequency * scale * pitch * t) * Math.exp(-t / decay) * weight;
      }
      data[start + i] += value * strength * Math.min(1, t / .0008);
    }
  };
  const rub = (at: number, length: number, strength: number, cutoff: number, shape: "scrape" | "air" | "hiss" = "scrape") => {
    const start = Math.floor(at * sampleRate);
    const samples = Math.min(data.length - start, Math.ceil(length * sampleRate));
    const coefficient = 1 - Math.exp(-2 * Math.PI * cutoff / sampleRate);
    let low = 0, rough = 0;
    for (let i = 0; i < samples; i++) {
      const position = i / samples, t = i / sampleRate;
      const white = rng() * 2 - 1;
      low += coefficient * (white - low);
      rough += .018 * (rng() - rough);
      const noise = shape === "hiss" ? white - low : low;
      const envelope = Math.sin(Math.PI * position) ** (shape === "air" ? 1.8 : .7);
      const grain = shape === "scrape" ? .4 + .6 * Math.abs(Math.sin(t * 183 + rough * 23)) : 1;
      data[start + i] += noise * strength * envelope * grain;
    }
  };
  switch (cue) {
    case "stone-step":
      impact(.012, "stone", .9); rub(.025, .18, .28, 2500); impact(.08, "stone", .2, 1.3); break;
    case "bell": impact(.008, "bell", .7); break;
    case "key-lock":
      impact(.015, "metal", .32, 1.4); rub(.04, .19, .2, 1900);
      impact(.2, "metal", .23, .83); impact(.28, "stone", .23); impact(.3, "metal", .35, 1.2); break;
    case "chain-fall":
      for (let i = 0; i < 11; i++) impact(.015 + i * .055 + rng() * .017, "metal", .16 + i * .014, .68 + rng() * .8);
      impact(.66, "stone", .35); rub(.65, .2, .22, 2400); break;
    case "door-open":
      rub(.01, .75, .38, 540); rub(.08, .63, .22, 2700);
      for (let i = 0; i < 7; i++) impact(.06 + i * .105, "wood", .11 + rng() * .1, .75 + rng() * .3);
      impact(.78, "wood", .28); break;
    case "door-close":
      rub(.01, .25, .25, 600); impact(.24, "wood", 1); impact(.28, "metal", .16, .63); break;
    case "handover":
      rub(.015, .33, .7, 1100); rub(.12, .3, .23, 3600); impact(.3, "wood", .14, 1.65); break;
    case "sword-swing": rub(.005, .305, 1.3, 3700, "air"); break;
    case "material-throw": rub(.005, .265, .95, 1750, "air"); break;
    case "body-impact": impact(.008, "stone", .44, .65); rub(.008, .15, .5, 550); break;
    case "sword-impact":
      impact(.008, "metal", .66, .81); impact(.01, "stone", .48); rub(.035, .19, .18, 4800); break;
    case "wood-break":
      impact(.008, "wood", .8); rub(.01, .095, .85, 4700);
      for (let i = 0; i < 7; i++) { const at = .08 + i * .055; impact(at, "wood", .2 - i * .018, 1 + rng()); rub(at, .05, .25, 3400); } break;
    case "splash":
      rub(.005, .3, .8, 1700); rub(.12, .52, .3, 4200, "hiss");
      for (let i = 0; i < 9; i++) rub(.25 + rng() * .47, .05, .45, 800 + rng() * 2300, "air"); break;
    case "fire-ignite":
      rub(.005, .09, .7, 6500); rub(.05, .59, .65, 1400, "air"); break;
    case "fire-extinguish": rub(.008, .64, .7, 2800, "hiss"); rub(.04, .25, .28, 700); break;
    case "machine-start":
      for (let i = 0; i < 9; i++) impact(.015 + .88 * (1 - (1 - i / 9) ** 1.7), i % 3 ? "metal" : "wood", .24, .42 + i * .045);
      rub(.1, .86, .44, 410); break;
    case "machine-stop":
      rub(.005, .62, .43, 320);
      for (let i = 0; i < 6; i++) impact(.015 + (i / 6) ** 1.65 * .69, "metal", .27 - i * .025, .75 - i * .065);
      impact(.62, "wood", .38); break;
  }
  // Remove residual DC and taper the final edge, then keep independent variants
  // below the same ceiling. Mixing headroom is reserved by the controller.
  const mean = data.reduce((sum, value) => sum + value, 0) / data.length;
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    data[i] = (data[i] - mean) * Math.min(1, i / (sampleRate * .002), (data.length - 1 - i) / (sampleRate * .035));
    peak = Math.max(peak, Math.abs(data[i]));
  }
  const gain = .7 / Math.max(.7, peak);
  for (let i = 0; i < data.length; i++) data[i] *= gain;
  return data;
}

/** A quiet eight-second seamless texture. No dramatic cue or hidden danger. */
export function renderJourneyAmbience(kind: JourneyAmbience, sampleRate: number): Float32Array {
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError("Unsupported sample rate");
  const kinds: JourneyAmbience[] = ["room", "fire", "water", "machine"];
  const index = kinds.indexOf(kind);
  if (index < 0) throw new RangeError("Unknown journey ambience");
  const rng = random(0x264caf + index * 113);
  const length = Math.round(sampleRate * 8), overlap = Math.round(sampleRate * .35);
  const raw = new Float32Array(length + overlap);
  let low = 0, mid = 0, crackle = 0;
  const bass = 1 - Math.exp(-2 * Math.PI * (kind === "water" ? 310 : 115) / sampleRate);
  const treble = 1 - Math.exp(-2 * Math.PI * 2200 / sampleRate);
  for (let i = 0; i < raw.length; i++) {
    const white = rng() * 2 - 1, t = i / sampleRate;
    low += bass * (white - low); mid += treble * (white - mid);
    if (kind === "fire" && rng() < 3 / sampleRate) crackle = .04 + rng() * .09;
    crackle *= Math.exp(-1 / (sampleRate * .009));
    let value = low * .18;
    if (kind === "fire") value += mid * .055 + white * crackle;
    if (kind === "water") value = low * .3 + mid * .08 * (.7 + .3 * Math.sin(t * 1.8));
    if (kind === "machine") value = low * .35 * (.7 + .3 * Math.sin(t * 27) ** 2) + mid * .015;
    raw[i] = value;
  }
  const result = raw.slice(overlap);
  // Replace the end with a crossfade into the prefix that precedes result[0].
  for (let i = 0; i < overlap; i++) {
    const mix = .5 - .5 * Math.cos(Math.PI * i / (overlap - 1));
    const at = length - overlap + i;
    result[at] = result[at] * (1 - mix) + raw[i] * mix;
  }
  return result;
}
