// Pure numbers of the hero pagoda (no imports, so story.ts and pagoda.ts can both use them without an import cycle).
// Local frame: base centre at the origin, +y up, front = +z. Storey k is a group sitting on top of storey k-1;
// each storey leans by theta_k = sway * TH[k] about its own base, so the lean adds up into a bend at the top.
export const PL = 0.55;                 // stone plinth height
export const SH = 3.2;                  // storey height
export const HW = [3.0, 2.7, 2.4];      // half width of storey k
export const TH = [0.012, 0.018, 0.026]; // lean per storey for sway = 1 (radians)
export const NJ = 9;                    // joists per floor (along z), at x = -w + i * 2w / (NJ - 1)
export const NB = 14;                   // floorboards per floor (along x), laid back (z = -w) to front
export type P3 = [number, number, number];

/** storey-k local point -> pagoda-root local point, and the summed lean (roll) of that storey, for a given sway */
export const onStorey = (k: number, x: number, y: number, z: number, sway: number): { p: P3; roll: number } => {
  let px = x, py = y, roll = 0;
  for (let j = k; j >= 0; j--) {
    const a = sway * TH[j], c = Math.cos(a), s = Math.sin(a);
    const nx = px * c - py * s, ny = px * s + py * c;
    px = nx; py = ny + (j === 0 ? PL : SH);
    roll += a;
  }
  return { p: [px, py, z], roll };
};
/** joist x positions of storey k (floor of storey k >= 1) */
export const joistX = (k: number, i: number) => -HW[k] + (i * 2 * HW[k]) / (NJ - 1);
