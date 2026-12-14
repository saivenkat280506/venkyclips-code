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
export const LIGHTS: Record<"day" | "golden", LightPreset> = {
  day: { // planes short: warm late-afternoon sun (reference: golden-warm highlights, violet-blue shade)
    az: 62, el: 32,
    lit: [1.72, 1.46, 1.12], shade: [0.31, 0.28, 0.42], lift: [0.06, 0.06, 0.13], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.93, 0.86], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.9, 0.88, 0.98],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3a78cc", hor: "#e2dccb", skyCurve: [0.0, 0.5, 0.6], fog: "#ddd6c4", fogNear: 140, fogFar: 1100, sunDisc: "#fff0d0",
    sunCol: "#fff0d6", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: { // planes short: the purple dusk runway (low warm sun ahead-left, violet shade, lantern + runway lights bloom)
    az: -28, el: 6,
    lit: [1.18, 0.84, 0.64], shade: [0.25, 0.21, 0.33], lift: [0.07, 0.06, 0.11], lambert: 0.35, sideK: 0.82, term: 0.1,
    charTint: [0.98, 0.87, 0.8], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.82, 0.8, 0.98],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#454d9e", hor: "#f4b48c", skyCurve: [0.05, 0.6, 1.0], fog: "#d8ac9e", fogNear: 40, fogFar: 360, sunDisc: "#ffc89a",
    sunCol: "#ffb08a", sunI: 4.5, sky: "#d4b0a8", ground: "#7a6452", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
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
export const LOOK: Record<"day" | "golden", WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#e6dcc6", "#c4d4e4", "#86b2e4", "#4f8cdb", "#2f6cc8"], e: [0, 3, 9, 18, 42] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#f6b88e", "#e59c9c", "#ad8cc2", "#7470ba", "#474fa0"], e: [0, 4, 11, 22, 45] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffc6a6", mid: "#dc94ae", shade: "#8079bc" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};
