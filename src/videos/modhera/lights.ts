// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightName = "day" | "golden" | "night" | "lamp" | "storm" | "dawn";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: { // planes short: warm late-afternoon sun (reference: golden-warm highlights, violet-blue shade)
    az: 62, el: 32,
    lit: [1.72, 1.46, 1.12], shade: [0.31, 0.28, 0.42], lift: [0.06, 0.06, 0.13], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.93, 0.86], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.9, 0.88, 0.98],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3a78cc", hor: "#e2dccb", skyCurve: [0.0, 0.5, 0.6], fog: "#ddd6c4", fogNear: 140, fogFar: 1100, sunDisc: "#fff0d0",
    sunCol: "#fff0d6", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: { // modhera: warm golden-hour morning (sun ~15 deg), saturated greens + ochre sandstone, teal shade
    az: 0, el: 15,
    lit: [1.5, 1.32, 1.06], shade: [0.26, 0.38, 0.54], lift: [0.04, 0.09, 0.13], lambert: 0.4, sideK: 0.86, term: 0.3,
    charTint: [1.03, 0.95, 0.82], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.22, sideTint: [0.82, 0.9, 1.0],
    blob: [0.7, 0.66, 0.8], actorShadow: true,
    top: "#3a6ac0", hor: "#ffd8a0", skyCurve: [0.05, 0.6, 1.0], fog: "#cfd8dc", fogNear: 25, fogFar: 330, sunDisc: "#ffe6b8",
    sunCol: "#ffd8a0", sunI: 3.6, sky: "#c8d8f0", ground: "#8a7452", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  dawn: { // modhera: the equinox sunrise, a low saffron sun, teal-indigo shade, warm rim on the cast (PLAN.md style guide)
    az: 0, el: 5,
    lit: [2.0, 1.36, 0.84], shade: [0.27, 0.3, 0.44], lift: [0.06, 0.07, 0.11], lambert: 0.4, sideK: 0.86, term: 0.2,
    charTint: [1.05, 0.92, 0.76], charShade: 0.9, charGrad: 0.12, bodyGrad: 0.24, sideTint: [0.8, 0.88, 1.0],
    blob: [0.7, 0.66, 0.8], actorShadow: true,
    top: "#2c3a72", hor: "#ffb066", skyCurve: [0.05, 0.6, 1.0], fog: "#e8c0a4", fogNear: 25, fogFar: 330, sunDisc: "#ffd28a",
    sunCol: "#ffc08a", sunI: 4.0, sky: "#c8a8c0", ground: "#7a6452", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  night: { // eggnog: moonlit Hudson, a cool blue-white key, navy shade, snow reads bright; lanterns + windows bloom warm
    az: 70, el: 34,
    lit: [0.86, 1.0, 1.34], shade: [0.2, 0.24, 0.42], lift: [0.05, 0.06, 0.13], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.8, 0.86, 1.04], charShade: 0.84, charGrad: 0.1, bodyGrad: 0.22, sideTint: [0.78, 0.82, 1.0],
    blob: [0.62, 0.62, 0.72], actorShadow: false,
    top: "#101a3c", hor: "#46588e", skyCurve: [0.0, 0.5, 0.6], fog: "#3a4a7c", fogNear: 60, fogFar: 520, sunDisc: "#e8f0ff",
    sunCol: "#cfe0ff", sunI: 2.0, sky: "#8aa0d8", ground: "#3a3a5a", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  lamp: { // eggnog: the North Barracks at night by oil lamps and a fire: a warm amber key from behind the lens, plum shade
    az: 150, el: 38,
    lit: [1.62, 1.16, 0.72], shade: [0.3, 0.2, 0.3], lift: [0.07, 0.05, 0.09], lambert: 0.35, sideK: 0.82, term: 0.15,
    charTint: [1.0, 0.86, 0.72], charShade: 0.86, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.86, 0.76, 0.9],
    blob: [0.7, 0.62, 0.66], actorShadow: false,
    top: "#2a1e30", hor: "#6a4a48", skyCurve: [0.0, 0.5, 0.6], fog: "#4a3438", fogNear: 40, fogFar: 300, sunDisc: "#ffd8a0",
    sunCol: "#ffc890", sunI: 2.6, sky: "#e0b890", ground: "#5a4038", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  storm: { // island: the November storm, slate-grey daylight under black cloud, a cool flat key, blue-grey shade
    az: 60, el: 30,
    lit: [1.02, 1.06, 1.16], shade: [0.26, 0.29, 0.38], lift: [0.06, 0.07, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.14, 0.98, 0.83], charShade: 0.9, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.88, 0.84, 0.94], // warm key on the cast, cold world
    blob: [0.6, 0.62, 0.7], actorShadow: false,
    top: "#2a3040", hor: "#6a7484", skyCurve: [0.0, 0.5, 0.6], fog: "#5e6878", fogNear: 30, fogFar: 260, sunDisc: "#e8f0ff",
    sunCol: "#dfe6f0", sunI: 2.0, sky: "#9aa6b8", ground: "#3a3a44", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#e6dcc6", "#c4d4e4", "#86b2e4", "#4f8cdb", "#2f6cc8"], e: [0, 3, 9, 18, 42] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // PLAN.md day sky warmed: #FBE3B8 -> #9CC6EE -> #4C86D8 -> #24509E
    sky: { c: ["#f4e0c4", "#d6dcea", "#8cc0ea", "#4d8ad8", "#2456a8"], e: [0, 1.5, 5, 14, 40] },
    water: { near: "#12606b", mid: "#0e4a55", far: "#7ab0c8", crest: "#c8f0f0", trough: "#082a33", glint: "#fff6e0", shade: [0.42, 0.5, 0.7] },
    cloud: { lit: "#fff6ea", mid: "#e6dcdc", shade: "#9fb0d4" },
    bounce: [0.03, 0.03, 0.02],
    sat: 1.06,
  },
  dawn: {
    // PLAN.md: dawn horizon #FFB066 -> #F58E6A -> #8E7BB5 -> #23335F
    sky: { c: ["#ffbe66", "#f8a070", "#c88ca0", "#3a62b4", "#1a3a82"], e: [0, 1.2, 4, 9, 22] },
    water: { near: "#12606b", mid: "#0e4a55", far: "#e89a70", crest: "#ffd8a8", trough: "#082a33", glint: "#fff0c0", shade: [0.42, 0.5, 0.7] },
    cloud: { lit: "#ffc890", mid: "#f09a94", shade: "#6a70b0" },
    bounce: [0.2, 0.1, 0.02],
    sat: 1.3,
  },
  night: {
    sky: { c: ["#5a6aa0", "#3e4e88", "#28366c", "#18224e", "#0c1434"], e: [0, 3, 9, 18, 42] },
    water: { near: "#1e3a6e", mid: "#203660", far: "#4a5a8a", crest: "#a8c0ee", trough: "#101e40", glint: "#e8f0ff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#7a88b8", mid: "#56628e", shade: "#3a4470" },
    bounce: [0, 0, 0.02],
    sat: 1.05,
  },
  lamp: {
    sky: { c: ["#3a2a3a", "#2e2234", "#22182a", "#1a1222", "#120c18"], e: [0, 3, 9, 18, 42] },
    water: { near: "#1e3a6e", mid: "#203660", far: "#4a5a8a", crest: "#a8c0ee", trough: "#101e40", glint: "#e8f0ff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#7a6a78", mid: "#56485e", shade: "#3a3048" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.08,
  },
  storm: {
    sky: { c: ["#7a8494", "#5c6676", "#434c5c", "#2e3644", "#1e2430"], e: [0, 3, 9, 18, 42] },
    water: { near: "#2a4650", mid: "#28404c", far: "#56646e", crest: "#d8e4e6", trough: "#16262e", glint: "#e8f0ff", shade: [0.42, 0.46, 0.6] },
    cloud: { lit: "#6a7282", mid: "#4c5464", shade: "#323846" },
    bounce: [0, 0, 0.01],
    sat: 0.95,
  },
};
