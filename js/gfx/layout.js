// The station's geography: paddock corners, creek, roads and the height of the land.
// The station's paddocks, as slots in the 3D world. The real paddocks are hundreds of square kilometres each, so
// this is a diagram of the run, not a map to scale: the homestead in the middle, the downs paddocks around it,
// scrub to the north-west, the creek down the west side, and the desert block and the outstation past the
// boundary track to the north.
export const PAD_GEO = {
  bullwaddy: [[-188, -168], [-60, -174], [-54, -50], [-180, -42]],
  seven: [[-46, -172], [64, -166], [60, -56], [-42, -52]],
  jumpup: [[76, -164], [196, -154], [190, -40], [72, -50]],
  coolibah: [[-180, -30], [-52, -38], [-48, 62], [-172, 70]],
  brolga: [[48, -36], [186, -26], [180, 74], [44, 64]],
  turkey: [[-172, 84], [-44, 76], [-40, 184], [-166, 192]],
  house: [[44, 80], [182, 88], [176, 198], [40, 192]],
  desert: [[-200, -336], [-88, -342], [-78, -218], [-190, -214]],
  outstation: [[30, -345], [215, -335], [208, -216], [26, -220]],
};
// Land type by paddock, for the look of the ground (data.js PADDOCKS holds the same for the rules).
export const PAD_LAND = { bullwaddy: 'scrub', seven: 'mitchell', jumpup: 'redsoil', coolibah: 'bluebush', brolga: 'mitchell', turkey: 'redsoil', house: 'mitchell', desert: 'spinifex', outstation: 'mitchell' };
// The turkey nest: a ring tank pushed up out of the red soil in Turkey Nest paddock.
export const TURKEY_NEST = [-118, 150];
// The airstrip, west of the road in.
export const AIRSTRIP = [[-25, 92], [-23, 192]];
// Where the waters (a bore with its tank and trough) stand in each paddock, as fractions across it. The first
// water in Turkey Nest is the turkey nest itself. Cattle camp near these.
export const WATER_SPOTS = [[0.3, 0.3], [0.72, 0.68], [0.68, 0.26]];
export const CREEK = [[-230, -330], [-212, -200], [-204, -90], [-198, 20], [-194, 120], [-178, 200], [-120, 228], [-40, 236], [40, 240], [140, 246], [260, 262], [400, 300]];
export const ROAD = [[6, 420], [4, 300], [2, 236], [2, 160], [0, 90], [-2, 46]];
export const TRACKS = [[[0, 40], [-30, 20], [-55, 10]], [[0, 40], [-20, 70], [-60, 120]], [[0, 40], [30, 30], [55, 20]], [[0, 40], [20, 78], [60, 130]], [[0, -10], [-6, -40], [0, -80]], [[0, -10], [-40, -44], [-110, -60]], [[0, -10], [50, -44], [120, -60]], [[-2, 46], [0, 40], [0, -10]]];
export const YARD = [6, 2, 44, 38];
export const DAM = [-24, -16];

export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function distPoly(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz); if (d < best) best = d;
  }
  return best;
}
// The edge country: past the northern boundary the farmland gives way to saltbush plains and low red sandhills.
// 0 on the farm, rising to 1 in the outback. OUTBACK_GLSL is the same function for shaders.
export function outbackAt(x, z) { const v = z - x * 0.15 + 80 * Math.sin(x * 0.004 + 1.7) + 50 * Math.sin(z * 0.006 - x * 0.003); return smooth(-250, -600, v); }
export const OUTBACK_GLSL = `float outbackAt(vec2 p){ float v = p.y - p.x * 0.15 + 80.0 * sin(p.x * 0.004 + 1.7) + 50.0 * sin(p.y * 0.006 - p.x * 0.003); return 1.0 - smoothstep(-600.0, -250.0, v); }`;
function lowNoise(x, z) { return Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009 - 0.7) + 0.4 * Math.sin(x * 0.019 + z * 0.016 + 2.1); }
function baseHeight(x, z) {
  let h = 1.1 * lowNoise(x, z) - z * 0.012;
  const r = Math.hypot(x / 1.2, (z + 20) / 1.0);
  const ob = outbackAt(x, z);
  // The Barkly is flat: a few low rises far out, and east-west sandhills in the desert country to the north.
  h += smooth(520, 1000, r) * (5 + 4 * Math.sin(x * 0.006 + 1) + 3 * Math.sin(z * 0.009 - x * 0.004) + 1 * Math.sin(x * 0.031 + z * 0.023)) * (1 - ob * 0.72);
  h += ob * (2.6 * Math.max(0, Math.sin(z * 0.034 + 2.2 * Math.sin(x * 0.009))) ** 2 + 1.2 * Math.sin(x * 0.013 - z * 0.004));
  return h;
}
// The creek: a sandy bed of varying width and depth with sloping banks, in a gentle valley.
const creekW = (x, z) => 1 + 0.28 * Math.sin(x * 0.061 + z * 0.047) + 0.16 * Math.sin(x * 0.19 - z * 0.23 + 1.3);
const creekD = (x, z) => 3.1 + 0.55 * Math.sin(x * 0.083 - z * 0.071 + 0.4) + 0.3 * Math.sin(x * 0.27 + z * 0.21);
function creekCut(x, z) { const d = distPoly(x, z, CREEK), dn = d / creekW(x, z); return creekD(x, z) * smooth(8.5, 3, dn) + 1.2 * Math.exp(-(d * d) / 900); }
export function heightAt(x, z) {
  let h = baseHeight(x, z) - creekCut(x, z);
  const yd = Math.hypot(x / 42, (z - 10) / 46); if (yd < 1) h = lerp(h, 0.3 - z * 0.012, (1 - yd * yd) * 0.85);
  // The dam: dug out with a flat floor, and the spoil pushed up into a bank on the low side.
  const dd = Math.hypot(x - DAM[0], z - DAM[1]); h -= 2.2 * smooth(11.5, 7, dd); h += 0.9 * Math.exp(-((dd - 13.5) ** 2) / 5) * (0.6 + 0.4 * Math.max(0, (z - DAM[1]) / Math.max(dd, 1)));
  return h;
}
// The creek's water surface: a steady depth below its banks, so shallows and sand bars show where the bed rises.
export const creekWater = (x, z) => baseHeight(x, z) - 1.2 - 2.45;
export function bilin(c, u, v) {
  const x = lerp(lerp(c[0][0], c[1][0], u), lerp(c[3][0], c[2][0], u), v);
  const z = lerp(lerp(c[0][1], c[1][1], u), lerp(c[3][1], c[2][1], u), v);
  return [x, z];
}
// Is (x, z) inside a convex quad (with an optional margin, positive = shrink)?
export function inQuad(c, x, z, margin = 0) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez);
    const cr = (ex * (z - az) - ez * (x - ax)) / L;
    if (!sign) sign = Math.sign(cr) || 1;
    if (cr * sign < margin) return false;
  }
  return true;
}
export const waterAt = (id, k) => (id === 'turkey' && k === 0 ? [TURKEY_NEST[0] + 17, TURKEY_NEST[1] - 5] : bilin(PAD_GEO[id], WATER_SPOTS[k][0], WATER_SPOTS[k][1]));
export const inAnyPad = (x, z, margin = 0) => Object.values(PAD_GEO).some(c => inQuad(c, x, z, margin));
// The story's two shared tracks: the fire trail along the northern boundary and the track west over the creek crossing.
export const FIRE_TRAIL = [[-232, -194], [-170, -196], [-120, -203], [-55, -201], [0, -199], [40, -203], [110, -206], [190, -200], [250, -196]];
export const CROSSING_TRACK = [[-30, 20], [-44, 73], [-100, 79], [-160, 78], [-184, 76], [-197, 76], [-214, 78], [-260, 86], [-330, 100]];
// The January fire's scar along the northern boundary, 0 (untouched) to 1 (burnt to the ground). It ran in on a
// northerly, so it reaches far north of the fire trail (past the Pappas shed) and only a little way south of it,
// with ragged edges and a few unburnt islands. The terrain shader (gfx/ground.js) draws the same shape.
export function trailZ(x) { const T = FIRE_TRAIL; if (x <= T[0][0]) return T[0][1]; for (let i = 0; i < T.length - 1; i++) if (x <= T[i + 1][0]) return lerp(T[i][1], T[i + 1][1], (x - T[i][0]) / (T[i + 1][0] - T[i][0])); return T[T.length - 1][1]; }
export function scarAt(x, z) {
  const dz = z - trailZ(x);
  const north = 215 + 30 * Math.sin(x * 0.021 + 1.3) + 16 * Math.sin(x * 0.057 + 0.4), south = 24 + 8 * Math.sin(x * 0.043 + 2.1);
  const band = smooth(-north, -north + 50, dz) * (1 - smooth(south - 12, south, dz));
  const ends = smooth(-340, -262, x) * (1 - smooth(268, 345, x));
  const islands = 1 - 0.85 * smooth(0.62, 0.86, Math.sin(x * 0.031 + 0.7) * Math.sin(z * 0.037 - 1.1) * 0.5 + 0.5);
  return band * ends * islands;
}
export function nearRoad(x, z, w = 6) { if (distPoly(x, z, ROAD) < w) return true; return TRACKS.some(t => distPoly(x, z, t) < w * 0.6) || distPoly(x, z, FIRE_TRAIL) < w * 0.75 || distPoly(x, z, CROSSING_TRACK) < w * 0.6; }
export function inYard(x, z, k = 1) { return Math.hypot((x - YARD[0]) / YARD[2], (z - YARD[1]) / YARD[3]) < k; }
// Footprints of buildings and yard clutter (x, z, radius), kept clear of grass, rocks and trees.
export const FOOTPRINTS = [[-8, 12, 18], [18, -12, 17], [-30, -34, 15], [-36, -44, 9], [-24, -48, 9], [30, 14, 18], [38, -9, 6], [7.5, -3, 4], [9, -43, 5], [2, -46, 4],
  [-4, -44, 5], [-2, -17, 3.5], [12, 1, 2], [-14, -6, 3.5], [-22, -2, 3], [-46, -24, 4], [28, -2, 2.5], [-32, 4, 6], [-14, -4, 5], [-20, 60, 13], [-52, 44, 14], [-40, 60, 7], [40, -22, 7], [-28, 24, 6], [-44, -8, 4], [-40, -5, 2], [-8, 22, 6], [4, 30, 4],
  [11, 66, 5], [11, 78, 5], [11, 90, 5], [11, 100, 5], [-24, 104, 8], [-24, 120, 8], [-24, 136, 8], [-24, 152, 8], [-24, 168, 8], [-24, 184, 8], [TURKEY_NEST[0], TURKEY_NEST[1], 16]];
export const inBuilding = (x, z, pad = 0) => FOOTPRINTS.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r + pad);
