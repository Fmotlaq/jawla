// Every exercise: how the athlete moves (s = 0 start, s = 1 peak) and the machine that moves with him.
import { add, sub, mul, mad, dot, cross, len, norm, lerp, mix, clamp, smooth, RAD, frame, IDENT, mm, inv, pt, dir, T, rotX, rotY, rotZ, rotAxis, euler, chain, pivot } from './math3.js';
import { solve, B, J, L } from './body.js';
import { Geo, span, aim } from './geo.js';

export const MOVES = {};
const def = (id, m) => { MOVES[id] = m; };
const flipX = p => [-p[0], p[1], p[2]];
export const both = f => { f(1); f(-1); };
const rotAt = (p, k, deg) => pivot(p, k, deg * RAD);
const lift = y => T(0, y, 0);

/* ---- shared pieces of equipment ---- */
export function feet(g, w, z0, z1) { // floor runners
  g.mat('frame'); both(s => g.beam([s * w, 0.035, z0], [s * w, 0.035, z1], 0.07, 0.05, 0.012)); both(s => { g.mat('grip'); g.box([s * w, 0.012, z0 + 0.04], [0.09, 0.024, 0.09], 0.006); g.box([s * w, 0.012, z1 - 0.04], [0.09, 0.024, 0.09], 0.006); g.mat('frame'); });
}
export function seat(g, y, z = 0, w = 0.34, d = 0.40, post = true) {
  g.mat('pad').box([0, y - 0.035, z], [w, 0.07, d], 0.026); g.mat('dark').box([0, y - 0.078, z], [w * 0.72, 0.018, d * 0.78], 0.005);
  if (post) g.mat('frame').beam([0, 0.05, z - 0.02], [0, y - 0.08, z - 0.02], 0.075, 0.075, 0.010, [0, 0, 1]);
}
// Back pad leaning by `pitch` (same sign as the athlete's), its face touching his back.
export function back(g, root, pitch, { h = 0.66, w = 0.30, lo = 0.02, t = 0.07, off = 0.122 } = {}) {
  const R = rotX(pitch * RAD), at = (y, z) => add(root, dir(R, [0, y, z]));
  g.mat('pad').box(at(lo + h / 2, -off - t / 2), [w, h, t], 0.028, R); g.mat('dark').box(at(lo + h / 2, -off - t - 0.012), [w * 0.7, h * 0.86, 0.02], 0.005, R);
  return at;
}
export function tower(g, z, { x = 0, liftPart, h = 1.95, w = 0.42, R = IDENT, n = 13, up = 5 } = {}) { // weight stack in its frame
  const X = g.X; g.X = chain(T(x, 0, z), R);
  g.part(0).mat('frame'); both(s => g.beam([s * w / 2, 0.03, 0], [s * w / 2, h, 0], 0.055, 0.085, 0.012, [0, 0, 1])); g.beam([-w / 2, h - 0.03, 0], [w / 2, h - 0.03, 0], 0.085, 0.06, 0.012); g.beam([-w / 2, 0.05, 0], [w / 2, 0.05, 0], 0.085, 0.06, 0.012);
  g.stack([0, 0, 0], liftPart, { h: h - 0.05, w: w - 0.15, n, up });
  g.X = X; g.part(0);
}
const handles = (g, s, p, d, l = 0.13, r = 0.0165) => { g.mat('grip').tube(mad(p, d, -l / 2), mad(p, d, l / 2), r, 14); };

/* ================================================= PUSH */
const press = (root, pitch) => { const R = rotX(pitch * RAD); return v => add(root, dir(R, v)); };

def('chest_press', {
  cam: { yaw: 28, pitch: 10 }, hi: { chest: 1, upperChest: .62, triceps: .36, frontDelt: .36 },
  root: [0, 0.575, 0], pitch: -9, piv: [0, 1.74, 0.31], y: 0.93,
  grip(s) { const z = lerp(0.135, 0.538, s); const L0 = Math.hypot(this.piv[1] - this.y, this.piv[2] - 0.135), y = this.piv[1] - Math.sqrt(L0 * L0 - (z - this.piv[2]) ** 2); return [lerp(0.30, 0.235, s), y, z]; },
  build(g) {
    feet(g, 0.24, -0.78, 0.50); seat(g, 0.47, 0.06); const at = back(g, this.root, this.pitch, { h: 0.70 });
    g.mat('frame').beam([0, 0.05, -0.36], [0, 1.80, -0.36], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 1.78, -0.40], [0, 1.78, 0.34], 0.08, 0.08, 0.012);
    g.beam([-0.24, 0.05, -0.36], [0.24, 0.05, -0.36], 0.08, 0.05); g.beam([-0.24, 0.05, 0.06], [0.24, 0.05, 0.06], 0.07, 0.05);
    g.mat('dark').tube([-0.40, 1.74, 0.31], [0.40, 1.74, 0.31], 0.024);
    g.mat('frame').beam(at(0.52, -0.21), [0, at(0.52, 0)[1], -0.36], 0.05, 0.05);
    const p = this.piv, q = this.grip(0), l = len(sub([0, q[1], q[2]], [0, p[1], p[2]]));
    g.part(1); both(s => { const x = s * 0.375; g.mat('move'); g.beam([x, 0.02, 0], [x, -l + 0.02, 0], 0.045, 0.062, 0.012, [0, 0, 1]); g.mat('steel').tube([x, 0, 0], [x + s * 0.03, 0, 0], 0.045, 20); g.mat('grip').bar([[x, -l, 0], [s * 0.20, -l, 0]], 0.0165, 0.02); g.bar([[x, -l + 0.17, 0.0], [x - s * 0.045, -l + 0.17, 0.0], [x - s * 0.045, -l + 0.02, 0.0]], 0.014, 0.03); });
    tower(g, -0.66, { liftPart: 2 }); g.cable(3); g.part(0).wheel([0, 1.92, -0.66], [1, 0, 0]);
  },
  at(s) {
    const q = this.grip(s), p = this.piv, a = Math.atan2(q[2] - p[2], p[1] - q[1]) / RAD;
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: -3 }, neck: { flex: 6 }, legs: { sole: [0.17, 0, 0.44], toe: [0.22, 0, 1], pole: [0.15, 0.7, 1] }, arms: { grip: q, thumb: [-1, 0, 0], pole: [0.85, -0.75, -0.35], wrist: 38, prot: lerp(-6, 4, s) } },
      parts: [IDENT, chain(T(...p), rotX(-a * RAD)), lift(0.30 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.30 * s, -0.66], [0, 1.90, -0.66])], flex: { triceps: s, biceps: 1 - s }, trace: q };
  }
});

def('incline_press', {
  cam: { yaw: 34, pitch: 9 }, hi: { upperChest: 1, chest: .62, frontDelt: .36, triceps: .36 },
  root: [0, 0.53, 0.10], pitch: -34,
  k() { const R = rotX(this.pitch * RAD), S = add(this.root, dir(R, [0, 0.473, 0])); return { R, S, t: dir(R, [0, 1, 0]), n: dir(R, [0, 0, 1]) }; },
  line(s) { const { S, t, n } = this.k(); return add(S, add(mul(t, lerp(-0.085, 0.03, s)), mul(n, lerp(0.125, 0.635, s)))); },
  grip(s) { // the handle is on a rigid lever, so the hand follows its arc
    const c = this.piv(), o = this.line(0), q = this.line(s), l = Math.hypot(o[1] - c[1], o[2] - c[2]), y = q[1] - c[1], z = q[2] - c[2], h = Math.hypot(y, z); return [lerp(0.30, 0.225, s), c[1] + y / h * l, c[2] + z / h * l]; },
  piv() { const { t, S, n } = this.k(); return add(S, add(mul(t, 0.80), mul(n, 0.30))); },
  build(g) {
    feet(g, 0.26, -0.80, 0.58); seat(g, 0.43, 0.17, 0.34, 0.36); const at = back(g, this.root, this.pitch, { h: 0.78, lo: 0.04 });
    const p = this.piv(); g.mat('frame').beam([0, 0.05, -0.62], [0, p[1], p[2] - 0.12], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, p[1], p[2] - 0.14], [0, p[1], p[2] + 0.03], 0.08, 0.08); g.beam([-0.26, 0.05, -0.62], [0.26, 0.05, -0.62], 0.08, 0.05); g.beam([-0.26, 0.05, 0.17], [0.26, 0.05, 0.17], 0.07, 0.05);
    g.beam(at(0.45, -0.21), [0, at(0.45, 0)[1] - 0.10, -0.56], 0.06, 0.06);
    g.mat('dark').tube([-0.42, p[1], p[2]], [0.42, p[1], p[2]], 0.024);
    const q = this.grip(0), l = len(sub([0, q[1], q[2]], p));
    g.part(1); both(s => { const x = s * 0.385; g.mat('move').beam([x, 0, -0.02], [x, 0, l - 0.01], 0.045, 0.062); g.mat('steel').tube([x, 0, 0], [x + s * 0.03, 0, 0], 0.045, 20); g.mat('grip').bar([[x, 0, l], [s * 0.19, 0, l]], 0.0165, 0.02); g.mat('move').beam([x, 0, l * 0.55], [x + s * 0.10, 0, l * 0.55], 0.04, 0.04); g.mat('plate').disc([x + s * 0.10, 0, l * 0.55], [1, 0, 0], 0.20, 0.045); g.disc([x + s * 0.152, 0, l * 0.55], [1, 0, 0], 0.20, 0.045); });
  },
  at(s) {
    const q = this.grip(s), p = this.piv();
    return { pose: { root: { pos: this.root, pitch: this.pitch }, neck: { flex: 12 }, legs: { sole: [0.19, 0, 0.60], toe: [0.25, 0, 1], pole: [0.2, 0.8, 1] }, arms: { grip: q, thumb: [-1, 0, 0], pole: [0.85, -0.8, -0.35], wrist: 36, prot: lerp(-5, 4, s) } },
      parts: [IDENT, aim(p, [0, q[1], q[2]])], flex: { triceps: s }, trace: q };
  }
});

def('shoulder_press', {
  cam: { yaw: 42, pitch: 7 }, hi: { frontDelt: 1, sideDelt: .36, triceps: .36 },
  root: [0, 0.575, 0], pitch: -7, piv: [0, 1.235, -0.62],
  grip(s) { const y = lerp(1.115, 1.715, smooth(s) * 0.25 + s * 0.75), d = Math.hypot(1.115 - this.piv[1], 0.085 - this.piv[2]); return [lerp(0.305, 0.235, s), y, this.piv[2] + Math.sqrt(d * d - (y - this.piv[1]) ** 2)]; },
  build(g) {
    feet(g, 0.24, -0.96, 0.46); seat(g, 0.47, 0.06); const at = back(g, this.root, this.pitch, { h: 0.68, lo: 0.0 });
    g.mat('frame').beam([0, 0.05, -0.42], [0, 1.34, -0.42], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 1.235, -0.42], [0, 1.235, -0.64], 0.08, 0.08); g.beam([-0.24, 0.05, -0.42], [0.24, 0.05, -0.42], 0.08, 0.05); g.beam([-0.24, 0.05, 0.06], [0.24, 0.05, 0.06], 0.07, 0.05); g.beam(at(0.5, -0.21), [0, at(0.5, 0)[1], -0.42], 0.05, 0.05);
    g.mat('dark').tube([-0.42, 1.235, -0.62], [0.42, 1.235, -0.62], 0.024);
    const q = this.grip(0), l = len(sub([0, q[1], q[2]], this.piv));
    g.part(1); both(s => { const x = s * 0.40; g.mat('move').beam([x, 0, -0.03], [x, 0, l], 0.045, 0.062); g.mat('steel').tube([x, 0, 0], [x + s * 0.03, 0, 0], 0.045, 20); g.mat('grip').bar([[x, 0, l], [s * 0.20, 0, l]], 0.0165, 0.02); g.bar([[x, 0, l - 0.05], [x - s * 0.055, 0, l - 0.05], [x - s * 0.055, 0, l - 0.19], [x, 0, l - 0.19]], 0.013, 0.03); });
    tower(g, -0.88, { liftPart: 2, h: 1.70 }); g.cable(3);
  },
  at(s) {
    const q = this.grip(s);
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: -2 }, neck: { flex: 2 }, legs: { sole: [0.18, 0, 0.42], toe: [0.25, 0, 1], pole: [0.2, 0.7, 1] }, arms: { grip: q, thumb: [-1, 0, 0], pole: [0.7, -1, 0.25], wrist: 28 } },
      parts: [IDENT, aim(this.piv, [0, q[1], q[2]]), lift(0.36 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.36 * s, -0.88], [0, 1.66, -0.88])], flex: { triceps: s }, trace: q };
  }
});

const deck = (g, o) => { // two arms turning on upright posts above the shoulders
  const { px, pz, py, r, y, face } = o;
  g.part(0).mat('frame'); g.beam([-0.30, py + 0.05, pz], [0.30, py + 0.05, pz], 0.09, 0.07); 
  both(s => { g.mat('dark').lathe([[0, -0.05], [0.042, -0.05], [0.042, 0.055], [0, 0.055]], [s * px, py, pz], [0, 1, 0], 22); });
  both(s => { g.part(s > 0 ? 1 : 2).mat('move'); g.beam([0, -0.015, 0], [0, -0.015, r + 0.05], 0.05, 0.05); g.beam([0, 0, r + 0.045], [0, y - py - 0.13, r + 0.045], 0.042, 0.042, 0.01, [0, 0, 1]); g.mat('grip').bar([[0, y - py + 0.11, r + 0.045], [0, y - py + 0.11, r], [0, y - py - 0.11, r], [0, y - py - 0.11, r + 0.045]], 0.0165, 0.028); });
};
def('pec_deck', {
  cam: { yaw: 32, pitch: 13 }, hi: { chest: 1, upperChest: .62 },
  root: [0, 0.575, 0], pitch: -5, o: { px: 0.20, pz: 0.0, py: 1.70, r: 0.585, y: 0.985 },
  build(g) {
    feet(g, 0.24, -0.72, 0.42); seat(g, 0.47, 0.05); const at = back(g, this.root, this.pitch, { h: 0.74, w: 0.27 });
    g.mat('frame').beam([0, 0.05, -0.34], [0, 1.80, -0.34], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 1.75, -0.38], [0, 1.75, 0.0], 0.08, 0.07); g.beam([-0.24, 0.05, -0.34], [0.24, 0.05, -0.34], 0.08, 0.05); g.beam([-0.24, 0.05, 0.05], [0.24, 0.05, 0.05], 0.07, 0.05); g.beam(at(0.5, -0.21), [0, at(0.5, 0)[1], -0.34], 0.05, 0.05);
    deck(g, this.o); tower(g, -0.62, { liftPart: 3, h: 1.80 }); g.cable(4);
  },
  at(s) {
    const o = this.o, a = lerp(97, -12, s) * RAD, q = [o.px + o.r * Math.sin(a), o.y, o.pz + o.r * Math.cos(a)];
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: -4 }, neck: { flex: 4 }, legs: { sole: [0.18, 0, 0.42], toe: [0.25, 0, 1], pole: [0.2, 0.7, 1] }, arms: { grip: q, thumb: [0, 1, 0], pole: [0.75, -0.55, lerp(-0.8, -0.1, s)], wrist: lerp(18, 0, s), prot: lerp(-10, 6, s) } },
      parts: [IDENT, chain(T(o.px, o.py, o.pz), rotY(a)), chain(T(-o.px, o.py, o.pz), rotY(-a)), lift(0.34 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.34 * s, -0.62], [0, 1.76, -0.62])], flex: { biceps: 0.3 }, trace: q };
  }
});

const cableColumn = (g, x, z, R, { liftPart, h = 2.12, py = 0.16 }) => { tower(g, z, { x, R, liftPart, h, w: 0.36, n: 14, up: 4 }); };
def('lateral_cable', {
  cam: { yaw: 26, pitch: 14 }, hi: { sideDelt: 1 }, side: 1,
  build(g) {
    cableColumn(g, -0.84, 0.02, rotY(90 * RAD), { liftPart: 1 }); g.part(0).mat('frame').beam([-0.84, 0.035, -0.35], [-0.84, 0.035, 0.40], 0.10, 0.05); 
    g.mat('dark').box([-0.70, 0.15, 0.17], [0.06, 0.10, 0.06], 0.012); g.wheel([-0.67, 0.15, 0.17], [0, 0, 1], 0.045); g.mat('steel').tube([-0.70, 0.04, 0.17], [-0.70, 2.05, 0.17], 0.017); g.mat('frame').beam([-0.84, 0.05, 0.17], [-0.70, 0.05, 0.17], 0.06, 0.05); g.beam([-0.84, 2.06, 0.17], [-0.68, 2.06, 0.17], 0.06, 0.05);
    g.cable(2); g.part(3).mat('grip').tube([-0.062, 0, 0], [0.062, 0, 0], 0.0155); g.mat('steel').bar([[-0.066, 0, 0], [-0.066, -0.075, 0], [0, -0.115, 0], [0.066, -0.075, 0], [0.066, 0, 0]], 0.0045, 0.012, 8);
    g.cable(4);
  },
  at(s) {
    const th = lerp(9, 86, s) * RAD, fw = 26 * RAD, u = [Math.sin(th) * Math.cos(fw), -Math.cos(th), Math.sin(th) * Math.sin(fw)];
    const pose = { root: { pos: [0.02, 0.961, 0], roll: 0 }, spine: { side: lerp(0, -1.5, s) }, legs: { sole: [0.12, 0, 0], toe: [0.22, 0, 1], pole: [0.1, 0, 1] }, armL: { up: u, world: true, bend: 14, fold: [0.0, 0.25, 1], thumb: [-Math.cos(th) * 0.2, -0.1, 1], noAuto: false }, armR: { grip: [0.70, 1.12, 0.17], thumb: [0, 1, 0], pole: [0.4, -1, -0.5], prot: 4 } };
    const W = solve(pose), G = W.gripL, H = W[B.handL], ax = [H[0], H[4], H[8]], P = [-0.67, 0.195, 0.17], d = norm(sub(P, G)), y = mul(norm(sub(d, mul(ax, dot(d, ax)))), -1), M = frame(ax, y, cross(ax, y), G);
    return { pose, W, parts: [IDENT, lift(0.40 * s), span(P, pt(M, [0, -0.115, 0])), M, span([-0.84, 0.12 + 14 * 0.036 + 0.1 + 0.40 * s, 0.02], [-0.84, 2.06, 0.02])], flex: {}, trace: G };
  }
});

def('overhead_triceps', {
  cam: { yaw: 64, pitch: 7 }, hi: { triceps: 1 },
  build(g) {
    cableColumn(g, 0, -1.10, IDENT, { liftPart: 1 }); g.part(0).mat('frame'); both(s => g.beam([s * 0.18, 0.035, -1.35], [s * 0.18, 0.035, -0.80], 0.07, 0.05)); g.mat('steel').tube([0, 0.05, -0.98], [0, 2.05, -0.98], 0.016); g.mat('dark').box([0, 0.36, -0.97], [0.07, 0.11, 0.07], 0.012); g.wheel([0, 0.36, -0.92], [1, 0, 0], 0.045);
    g.cable(2); g.mat('grip'); g.cable(3, 0.011); g.m = 4; g.cable(4, 0.011); g.part(5).mat('grip').lathe([[0, -0.018], [0.018, -0.012], [0.02, 0.012], [0, 0.018]], [0, 0, 0], [0, 1, 0], 16); g.part(6).lathe([[0, -0.018], [0.018, -0.012], [0.02, 0.012], [0, 0.018]], [0, 0, 0], [0, 1, 0], 16); g.part(7).mat('steel').lathe([[0, -0.03], [0.012, -0.02], [0.012, 0.02], [0, 0.03]], [0, 0, 0], [0, 1, 0], 14); g.cable(8);
  },
  at(s) {
    const pose = { root: { pos: [0, 0.915, 0.02], pitch: 13 }, spine: { flex: 4 }, neck: { flex: -8 }, legL: { sole: [0.11, 0, 0.30], toe: [0.08, 0, 1], pole: [0.1, 0.2, 1] }, legR: { sole: [0.12, 0, -0.30], toe: [0.1, 0, 1], pole: [0.1, 0.1, 1] },
      arms: { up: [lerp(0.16, 0.15, s), 1, lerp(0.20, 0.28, s)], bend: lerp(134, 9, s), fold: [lerp(0.05, 0, s), -0.15, -1], thumb: [lerp(-0.25, -0.1, s), lerp(-0.7, -0.35, s), -1] } };
    const W = solve(pose), a = W.gripL, b = W.gripR, P = [0, 0.405, -0.92], m = mix(a, b, 0.5), J1 = mad(m, norm(sub(P, m)), 0.24);
    const hx = i => { const H = W[i ? B.handR : B.handL], s1 = i ? -1 : 1; return [H[0] * s1, H[4] * s1, H[8] * s1]; };
    const ea = mad(a, hx(0), -0.075), eb = mad(b, hx(1), -0.075), ta = mad(a, hx(0), 0.05), tb = mad(b, hx(1), 0.05);
    const cap = (p, d) => span(p, add(p, d));
    return { pose, W, parts: [IDENT, lift(0.42 * s), span(J1, P), span(ea, J1), span(eb, J1), cap(ea, hx(0)), cap(eb, hx(1)), cap(J1, norm(sub(P, J1))), span([0, 0.12 + 14 * 0.036 + 0.1 + 0.42 * s, -1.10], [0, 2.06, -1.10])], flex: { triceps: s }, trace: m };
  }
});

/* ================================================= PULL */
def('chest_row', {
  cam: { yaw: 122, pitch: 11 }, hi: { midBack: 1, lats: 1, rearDelt: .36, biceps: .36 },
  root: [0, 0.585, 0], pitch: 7, piv: [0, 0.16, 0.43],
  grip(s) { const a = lerp(23, -21, s) * RAD, l = 0.80; return [lerp(0.215, 0.27, s), this.piv[1] + l * Math.cos(a), this.piv[2] + l * Math.sin(a)]; },
  build(g) {
    feet(g, 0.24, -0.26, 1.05); seat(g, 0.48, 0.0, 0.32, 0.36); const R = rotX(this.pitch * RAD), at = (y, z) => add(this.root, dir(R, [0, y, z]));
    g.mat('pad').box(at(0.325, 0.150), [0.26, 0.36, 0.075], 0.028, R); g.mat('dark').box(at(0.325, 0.198), [0.18, 0.28, 0.02], 0.005, R);
    g.mat('frame').beam(at(0.30, 0.21), [0, 0.80, 0.46], 0.06, 0.06); g.beam([0, 0.05, 0.46], [0, 1.0, 0.46], 0.08, 0.09, 0.012, [0, 0, 1]); g.beam([-0.24, 0.05, 0.46], [0.24, 0.05, 0.46], 0.07, 0.05); g.beam([-0.24, 0.05, 0.0], [0.24, 0.05, 0.0], 0.07, 0.05); g.beam([0, 0.16, 0.46], [0, 0.16, 0.42], 0.08, 0.08);
    g.mat('dark').tube([-0.37, 0.16, 0.43], [0.37, 0.16, 0.43], 0.024); g.mat('frame').tube([-0.27, 0.21, 0.66], [0.27, 0.21, 0.66], 0.02); g.mat('grip'); both(s => g.box([s * 0.19, 0.205, 0.64], [0.13, 0.02, 0.26], 0.006, rotX(-28 * RAD)));
    g.part(1); both(s => { const x = s * 0.335; g.mat('move').beam([x, 0, 0], [x, 0, 0.72], 0.045, 0.062); g.mat('steel').tube([x, 0, 0], [x + s * 0.03, 0, 0], 0.045, 20); g.mat('grip').bar([[x, 0, 0.70], [s * 0.235, 0, 0.70], [s * 0.235, 0, 0.87], [x - s * 0.0, 0, 0.87]], 0.0165, 0.03); g.mat('move').beam([x, 0, 0.70], [x, 0, 0.89], 0.04, 0.05); });
    tower(g, 0.92, { liftPart: 2, h: 1.36 }); g.cable(3);
  },
  at(s) {
    const q = this.grip(s);
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: lerp(4, -5, s) }, neck: { flex: -4 }, legs: { sole: [0.19, 0.205, 0.60], toe: [0.1, 0.45, 1], up: [0, 0.9, -0.4], pole: [0.3, 0.8, 0.9] }, arms: { grip: q, thumb: [0, Math.cos(0.1), 0.12], pole: [0.35, -0.45, -1], prot: lerp(16, -14, s), wrist: 0 } },
      parts: [IDENT, aim(this.piv, [0, q[1], q[2]], [0, 0, -1]), lift(0.32 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.32 * s, 0.92], [0, 1.31, 0.92])], flex: { biceps: s }, trace: q };
  }
});

const pulldown = (wide) => ({
  cam: { yaw: wide ? 146 : 128, pitch: 6 }, hi: { lats: 1, midBack: .62, biceps: .36 },
  root: [0, 0.585, 0], top: [0, 2.20, 0.30],
  build(g) {
    feet(g, 0.25, -0.30, 0.98); seat(g, 0.48, 0.02, 0.34, 0.36);
    g.mat('frame').beam([0, 0.05, 0.62], [0, 2.24, 0.62], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 2.24, 0.90], [0, 2.24, 0.22], 0.08, 0.08); g.beam([-0.25, 0.05, 0.62], [0.25, 0.05, 0.62], 0.08, 0.05); g.beam([-0.25, 0.05, 0.02], [0.25, 0.05, 0.02], 0.07, 0.05); g.beam([0, 0.42, 0.10], [0, 0.42, 0.62], 0.06, 0.07); g.beam([0, 0.66, 0.60], [0, 0.712, 0.34], 0.05, 0.05);
    g.mat('pad').roller([-0.25, 0.712, 0.32], [0.25, 0.712, 0.32], 0.055); g.wheel([0, 2.17, 0.30], [1, 0, 0], 0.055); g.wheel([0, 2.17, 0.86], [1, 0, 0], 0.055);
    tower(g, 0.92, { liftPart: 2, h: 2.05 }); g.cable(3); g.cable(4);
    g.part(1).mat('steel'); g.bar([[0, 0.13, 0], [0, 0.045, 0]], 0.009, 0); 
    g.mat('move'); if (wide) { g.bar([[-0.50, -0.075, 0], [-0.36, 0, 0], [0.36, 0, 0], [0.50, -0.075, 0]], 0.0145, 0.06); g.bar([[-0.04, 0.0, 0], [0, 0.05, 0], [0.04, 0, 0]], 0.008, 0.01); g.mat('grip'); both(s => g.bar([[s * 0.49, -0.07, 0], [s * 0.37, -0.0055, 0]], 0.0172, 0)); }
    else { g.bar([[-0.215, 0, 0], [0.215, 0, 0]], 0.014, 0.02); g.bar([[-0.04, 0.0, 0], [0, 0.05, 0], [0.04, 0, 0]], 0.008, 0.01); both(s => { g.mat('move').bar([[s * 0.205, 0, 0.082], [s * 0.205, 0, -0.082]], 0.0135, 0); g.mat('grip').bar([[s * 0.205, 0, 0.07], [s * 0.205, 0, -0.07]], 0.0172, 0); }); }
  },
  at(s) {
    const top = wide ? 1.672 : 1.69, run = wide ? 0.575 : 0.595, y = top - run * s, z = lerp(0.20, 0.145, s), x = wide ? 0.435 : 0.205, yy = wide ? y - 0.035 : y;
    const bar = T(0, y, z), up = [0, y + 0.13, z];
    return { pose: { root: { pos: this.root, pitch: lerp(-6, -10, s) }, spine: { flex: lerp(0, -6, s) }, neck: { flex: lerp(-12, 2, s) }, legs: { sole: [0.17, 0, 0.36], toe: [0.18, 0, 1], pole: [0.15, 0.7, 1] }, arms: { grip: [x, wide ? yy : y, z], thumb: wide ? norm([-1, 0.5, 0]) : [0, 0, -1], pole: wide ? [0.8, -0.75, -0.15] : [0.55, -0.8, 0.35], elev: lerp(9, -9, s), wrist: 0 } },
      parts: [IDENT, bar, lift(run * s), span(up, [0, 2.17, 0.245]), span([0, 0.12 + 13 * 0.036 + 0.1 + run * s, 0.92], [0, 2.15, 0.915])], flex: { biceps: s }, trace: [x, y, z] };
  }
});
def('pulldown_neutral', pulldown(false));
def('pulldown_wide', pulldown(true));

def('reverse_pec', {
  cam: { yaw: 150, pitch: 14 }, hi: { rearDelt: 1, midBack: .36 },
  root: [0, 0.585, 0], pitch: 4, o: { px: 0.20, pz: 0.105, py: 1.70, r: 0.595, y: 1.03 },
  build(g) {
    feet(g, 0.24, -0.30, 0.98); seat(g, 0.48, 0.0, 0.32, 0.34); const R = rotX(this.pitch * RAD), at = (y, z) => add(this.root, dir(R, [0, y, z]));
    g.mat('pad').box(at(0.31, 0.155), [0.24, 0.44, 0.075], 0.028, R); g.mat('dark').box(at(0.31, 0.203), [0.17, 0.34, 0.02], 0.005, R);
    g.mat('frame').beam(at(0.3, 0.21), [0, at(0.3, 0)[1], 0.44], 0.06, 0.06); g.beam([0, 0.05, 0.46], [0, 1.80, 0.46], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 1.75, 0.50], [0, 1.75, 0.02], 0.08, 0.07); g.beam([-0.24, 0.05, 0.46], [0.24, 0.05, 0.46], 0.08, 0.05); g.beam([-0.24, 0.05, 0.0], [0.24, 0.05, 0.0], 0.07, 0.05);
    deck(g, this.o); tower(g, 0.80, { liftPart: 3, h: 1.80 }); g.cable(4);
  },
  at(s) {
    const o = this.o, a = lerp(4, 96, s) * RAD, q = [o.px + o.r * Math.sin(a), o.y, o.pz + o.r * Math.cos(a)];
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: lerp(3, -2, s) }, neck: { flex: -2 }, legs: { sole: [0.24, 0, 0.30], toe: [0.4, 0, 1], pole: [0.45, 0.6, 1] }, arms: { grip: q, thumb: [0, 1, 0], pole: [lerp(0.8, 0.4, s), -0.7, lerp(-0.1, -0.9, s)], prot: lerp(12, -8, s), wrist: 0 } },
      parts: [IDENT, chain(T(o.px, o.py, o.pz), rotY(a)), chain(T(-o.px, o.py, o.pz), rotY(-a)), lift(0.30 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.30 * s, 0.80], [0, 1.76, 0.80])], flex: {}, trace: q };
  }
});

def('preacher', {
  cam: { yaw: 58, pitch: 11 }, hi: { biceps: 1 },
  root: [0, 0.575, 0], pitch: 10,
  build(g) {
    feet(g, 0.24, -0.26, 0.98); seat(g, 0.47, 0.0, 0.32, 0.34);
    const e = this.E = this.elbow(), u = this.U, n = [0, u[2], -u[1]]; // pad normal, above the arm line
    const c = add(add(mad(e, u, -0.115), mul(n, -0.088)), [-e[0], 0, 0]), z = u, y = n, x = cross(y, z);
    g.mat('pad').box(c, [0.52, 0.075, 0.34], 0.028, frame(x, y, z, [0, 0, 0])); g.mat('dark').box(mad(c, n, -0.047), [0.42, 0.02, 0.28], 0.005, frame(x, y, z, [0, 0, 0]));
    g.mat('frame').beam([0, 0.05, 0.40], mad(c, n, -0.06), 0.08, 0.09, 0.012, [0, 0, 1]); g.beam([-0.24, 0.05, 0.40], [0.24, 0.05, 0.40], 0.08, 0.05); g.beam([-0.24, 0.05, 0.0], [0.24, 0.05, 0.0], 0.07, 0.05);
    g.mat('dark').tube([-0.37, e[1], e[2]], [0.37, e[1], e[2]], 0.018); g.mat('frame'); both(s => g.beam([s * 0.24, c[1] - 0.10, c[2] + 0.03], [s * 0.345, e[1], e[2]], 0.04, 0.05));
    const l = 0.335; g.part(1); both(s => { const x1 = s * 0.345; g.mat('move').beam([x1, 0, -0.02], [x1, 0, l], 0.04, 0.055); g.mat('steel').tube([x1, 0, 0], [x1 + s * 0.028, 0, 0], 0.042, 20); }); g.mat('steel').bar([[-0.345, 0, l], [0.345, 0, l]], 0.015, 0.02); g.mat('grip'); both(s => g.tube([s * 0.10, 0, l], [s * 0.30, 0, l], 0.0175));
    tower(g, 0.82, { liftPart: 2, h: 1.45, n: 12 }); g.cable(3);
  },
  U: norm([0, -0.70, 0.72]),
  elbow() { const W = solve(this.pose(20)); return W.elbowPosL; },
  pose(b) { return { root: { pos: this.root, pitch: this.pitch }, spine: { flex: 6 }, neck: { flex: 4 }, legs: { sole: [0.21, 0, 0.30], toe: [0.35, 0, 1], pole: [0.4, 0.6, 1] }, arms: { up: [0.03, -0.70, 0.72], world: true, bend: b, fold: [0, 1, 0.7], thumb: [1, 0, 0], prot: 8, noAuto: true } }; },
  at(s) {
    const pose = this.pose(lerp(12, 122, s)), W = solve(pose), e = W.elbowPosL, G = W.gripL;
    return { pose, W, parts: [IDENT, aim([0, e[1], e[2]], [0, G[1], G[2]], [0, 0, -1]), lift(0.30 * s), span([0, 0.12 + 12 * 0.036 + 0.1 + 0.30 * s, 0.82], [0, 1.41, 0.82])], flex: { biceps: s }, trace: G };
  }
});

def('seated_row', {
  cam: { yaw: 112, pitch: 9 }, hi: { midBack: 1, lats: 1, biceps: .36, rearDelt: .36 },
  root: [0, 0.545, 0],
  build(g) {
    g.part(0).mat('pad').box([0, 0.405, 0.03], [0.30, 0.07, 0.62], 0.026); g.mat('frame').beam([0, 0.34, -0.26], [0, 0.34, 1.20], 0.08, 0.07); both(s => { g.beam([s * 0.20, 0.03, -0.20], [0, 0.33, -0.20], 0.05, 0.05); }); g.beam([-0.24, 0.03, -0.20], [0.24, 0.03, -0.20], 0.07, 0.05); g.beam([-0.24, 0.03, 0.98], [0.24, 0.03, 0.98], 0.07, 0.05); g.beam([0, 0.05, 1.0], [0, 0.36, 1.0], 0.07, 0.07, 0.01, [0, 0, 1]);
    const R = rotX(18 * RAD); g.mat('frame').tube([-0.24, 0.40, 0.985], [0.24, 0.40, 0.985], 0.018); both(s => { g.mat('grip').box([s * 0.145, 0.425, 0.945], [0.13, 0.30, 0.022], 0.006, R); });
    tower(g, 1.34, { liftPart: 1, h: 1.40 }); g.part(0).mat('dark').box([0, 0.80, 1.27], [0.07, 0.12, 0.05], 0.01); g.wheel([0, 0.80, 1.215], [1, 0, 0], 0.05); g.cable(2);
    g.part(3).mat('steel'); g.bar([[0, 0, 0.17], [0, 0, 0.12]], 0.007, 0, 10); both(s => g.bar([[0, 0, 0.12], [s * 0.052, 0.075, 0.0], [s * 0.052, -0.075, 0.0], [0, 0, 0.12]], 0.008, 0.02, 10)); g.mat('grip'); both(s => g.tube([s * 0.052, 0.062, 0], [s * 0.052, -0.062, 0], 0.0168)); g.cable(4);
  },
  at(s) {
    const q = [0.052, lerp(0.93, 0.80, s), lerp(0.785, 0.215, s)], P = [0, 0.80, 1.165], M = aim([0, q[1], q[2]], P);
    return { pose: { root: { pos: this.root, pitch: lerp(9, -7, s) }, spine: { flex: lerp(9, -7, s) }, neck: { flex: lerp(-12, 6, s) }, legs: { sole: [0.145, 0.375, 0.92], toe: [0.08, 1, 0.33], up: [0, 0.31, -0.95], pole: [0.25, 1, 0.1] }, arms: { grip: q, thumb: [0, 1, 0.08], pole: [0.28, -0.7, -1], prot: lerp(16, -14, s) } },
      parts: [IDENT, lift(0.40 * s), span(pt(M, [0, 0, 0.17]), P), M, span([0, 0.12 + 13 * 0.036 + 0.1 + 0.40 * s, 1.34], [0, 1.35, 1.34])], flex: { biceps: s }, trace: q };
  }
});

export const dumbbell = g => { g.mat('steel').tube([-0.075, 0, 0], [0.075, 0, 0], 0.0145); g.mat('plate'); for (const s of [-1, 1]) { g.lathe([[0, 0], [0.050, 0], [0.056, 0.006], [0.056, 0.078], [0.050, 0.084], [0, 0.084]], [s * 0.066, 0, 0], [s, 0, 0], 6 * 4); g.mat('steel').lathe([[0, 0], [0.024, 0], [0.024, 0.003], [0, 0.003]], [s * 0.150, 0, 0], [s, 0, 0], 18); g.mat('plate'); } };
export const gripFrame = (W, S) => { const H = W[B['hand' + S]]; const o = W['grip' + S]; return [H[0], H[1], H[2], o[0], H[4], H[5], H[6], o[1], H[8], H[9], H[10], o[2]]; };
def('incline_curl', {
  cam: { yaw: 48, pitch: 9 }, hi: { biceps: 1 },
  root: [0, 0.545, 0.05], pitch: -36,
  build(g) {
    const at = back(g, this.root, this.pitch, { h: 0.80, lo: 0.06, w: 0.27 }); const R = rotX(-10 * RAD);
    g.mat('pad').box([0, 0.405, 0.15], [0.30, 0.07, 0.30], 0.026, R); g.mat('frame').beam([0, 0.33, 0.20], [0, 0.36, -0.12], 0.07, 0.07); g.beam([0, 0.33, 0.10], [0, 0.05, 0.36], 0.06, 0.06); g.beam([0, 0.36, -0.10], [0, 0.05, -0.62], 0.06, 0.06); g.beam([-0.22, 0.03, 0.38], [0.22, 0.03, 0.38], 0.07, 0.05); g.beam([-0.24, 0.03, -0.64], [0.24, 0.03, -0.64], 0.07, 0.05); g.beam(at(0.52, -0.215), [0, 0.18, -0.40], 0.045, 0.05); g.beam([0, 0.34, -0.08], at(0.60, -0.22), 0.05, 0.05);
    g.part(1); dumbbell(g); g.part(2); dumbbell(g);
  },
  at(s) {
    const pose = { root: { pos: this.root, pitch: this.pitch }, neck: { flex: 14 }, legs: { sole: [0.20, 0, 0.56], toe: [0.3, 0, 1], pole: [0.3, 0.8, 1] }, arms: { up: [0.09, -1, lerp(-0.02, 0.06, s)], world: true, bend: lerp(8, 128, s), fold: [0.05, 0, 1], thumb: [1, 0, lerp(0.35, 0, s)], noAuto: true } }, W = solve(pose);
    return { pose, W, parts: [IDENT, gripFrame(W, 'L'), gripFrame(W, 'R')], flex: { biceps: s }, trace: W.gripL };
  }
});

/* ================================================= LEGS */
def('hack_squat', {
  cam: { yaw: 66, pitch: 9 }, hi: { quads: 1, glutes: .36 },
  a: 36, tilt: 30, foot: [0.17, 0.30, 0.47],
  r() { return [0, Math.cos(this.a * RAD), -Math.sin(this.a * RAD)]; },
  hip(s) { const r = this.r(); return add([0, 0.917, -0.262], mul(r, -0.40 * (1 - s))); },
  build(g) {
    const r = this.r(), R = rotX(-this.a * RAD), n = [0, Math.sin(this.a * RAD), Math.cos(this.a * RAD)];
    const base = add(this.hip(0), mul(n, -0.30)), rail = k => add(base, mul(r, k));
    g.mat('steel'); both(s => g.tube([s * 0.27, ...rail(-0.32).slice(1)], [s * 0.27, ...rail(1.42).slice(1)], 0.024, 16)); g.mat('frame');
    both(s => { g.beam([s * 0.27, 0.04, rail(-0.32)[2] + 0.30], [s * 0.27, 0.04, rail(1.42)[2] - 0.10], 0.08, 0.06); g.beam([s * 0.27, 0.05, rail(1.38)[2]], [s * 0.27, rail(1.38)[1], rail(1.38)[2]], 0.07, 0.07, 0.01, [0, 0, 1]); g.beam([s * 0.27, 0.05, rail(-0.30)[2]], [s * 0.27, rail(-0.30)[1] + 0.03, rail(-0.30)[2]], 0.07, 0.07, 0.01, [0, 0, 1]); });
    g.beam([-0.27, ...rail(1.40).slice(1)], [0.27, ...rail(1.40).slice(1)], 0.07, 0.07); g.beam([-0.27, 0.05, rail(-0.3)[2] + 0.24], [0.27, 0.05, rail(-0.3)[2] + 0.24], 0.07, 0.06);
    const F = rotX(-this.tilt * RAD), f = this.foot; g.mat('dark').box([0, f[1] - 0.02, f[2] + 0.055], [0.66, 0.035, 0.44], 0.010, F); g.mat('grip').box([0, f[1] + 0.0, f[2] + 0.055], [0.58, 0.008, 0.38], 0.003, F); g.mat('frame'); both(s => g.beam([s * 0.24, 0.05, f[2] + 0.12], [s * 0.24, f[1] + 0.0, f[2] + 0.12], 0.06, 0.06, 0.01, [0, 0, 1]));
    // sled, in the athlete's trunk space
    g.part(1); g.mat('pad').box([0, 0.30, -0.160], [0.32, 0.74, 0.075], 0.030); g.mat('move').beam([0, -0.04, -0.215], [0, 0.72, -0.215], 0.10, 0.05, 0.01, [0, 0, 1]); g.beam([-0.27, 0.05, -0.235], [0.27, 0.05, -0.235], 0.06, 0.06); g.beam([-0.27, 0.60, -0.235], [0.27, 0.60, -0.235], 0.06, 0.06);
    both(s => { g.mat('dark').tube([s * 0.27, 0.0, -0.295], [s * 0.27, 0.10, -0.295], 0.042, 18); g.tube([s * 0.27, 0.55, -0.295], [s * 0.27, 0.65, -0.295], 0.042, 18); g.mat('pad').box([s * 0.135, 0.545, -0.045], [0.105, 0.075, 0.21], 0.030); g.mat('move').beam([s * 0.135, 0.60, -0.215], [s * 0.135, 0.585, 0.03], 0.05, 0.03); g.mat('grip').bar([[s * 0.205, 0.59, -0.02], [s * 0.255, 0.59, 0.06], [s * 0.255, 0.59, 0.20]], 0.0165, 0.04); g.mat('steel').tube([s * 0.27, 0.33, -0.235], [s * 0.47, 0.33, -0.235], 0.022); g.mat('plate').disc([s * 0.345, 0.33, -0.235], [1, 0, 0], 0.215, 0.045); g.disc([s * 0.40, 0.33, -0.235], [1, 0, 0], 0.215, 0.045); });
  },
  at(s) {
    const h = this.hip(s), R = rotX(-this.a * RAD), M = chain(T(...h), R), G = pt(M, [0.255, 0.59, 0.13]);
    return { pose: { root: { pos: h, pitch: -this.a }, neck: { flex: 14 }, legs: { sole: this.foot, toe: [0.24, Math.tan(this.tilt * RAD), 1], up: [0, Math.cos(this.tilt * RAD), -Math.sin(this.tilt * RAD)], pole: [0.32, 0.9, 1] }, arms: { grip: G, thumb: dir(M, [0, 0, -1]), pole: [0.65, -1, 0.25], poleWorld: false, noAuto: true, wrist: 10 } },
      parts: [IDENT, M], flex: { quads: s, hams: 1 - s }, trace: [0, h[1] + 0.1, h[2] + 0.1] };
  }
});

const legSeat = { root: [0, 0.735, 0], pitch: -14 };
const legStation = (g, o) => {
  feet(g, 0.27, -0.52, 0.66); seat(g, 0.63, 0.12, 0.40, 0.46, false); const at = back(g, o.root, o.pitch, { h: 0.68, w: 0.32 });
  g.mat('frame').beam([0, 0.52, -0.22], [0, 0.52, 0.34], 0.09, 0.08); g.beam([0, 0.05, 0.12], [0, 0.55, 0.12], 0.09, 0.10, 0.012, [0, 0, 1]); g.beam([-0.27, 0.05, 0.12], [0.27, 0.05, 0.12], 0.08, 0.05); g.beam([-0.27, 0.05, -0.30], [0.27, 0.05, -0.30], 0.08, 0.05); g.beam([0, 0.54, -0.20], at(0.42, -0.215), 0.07, 0.06);
  g.mat('grip'); both(s => g.bar([[s * 0.21, 0.56, 0.02], [s * 0.275, 0.56, 0.02], [s * 0.275, 0.70, 0.04], [s * 0.275, 0.72, 0.16]], 0.0165, 0.045));
};
def('leg_extension', {
  cam: { yaw: 62, pitch: 10 }, hi: { quads: 1 }, ...legSeat,
  pose(b) { return { root: { pos: this.root, pitch: this.pitch }, neck: { flex: 6 }, legs: { dir: [0.045, -0.02, 1], bend: b, pole: [0.02, 1, 0], point: -4 }, arms: { grip: [0.275, 0.712, 0.10], thumb: [0, 0.1, 1], pole: [0.5, -0.3, -1] } }; },
  build(g) {
    legStation(g, this); const W = solve(this.pose(90)), K = this.K = W.kneePosL;
    g.part(0).mat('frame').beam([0.0, 0.52, 0.30], [0.29, 0.52, 0.34], 0.07, 0.06); g.beam([0.29, 0.52, 0.34], [0.30, K[1], K[2]], 0.05, 0.05); g.mat('dark').tube([0.24, K[1], K[2]], [0.34, K[1], K[2]], 0.05, 22);
    g.part(1).mat('move').beam([0.235, 0, 0], [0.235, 0, 0.40], 0.045, 0.06); g.mat('steel').tube([0.24, 0.0, 0.385], [-0.20, 0.0, 0.385], 0.014); g.mat('pad').roller([-0.205, 0.0, 0.385], [0.205, 0.0, 0.385], 0.052); g.mat('move').beam([0.235, 0, 0], [0.235, 0.10, -0.06], 0.045, 0.05);
    tower(g, -0.62, { liftPart: 2, h: 1.58 }); g.cable(3);
  },
  at(s) {
    const pose = this.pose(lerp(98, 3, s)), W = solve(pose), K = W.kneePosL, A = W.anklePosL, sh = W[B.shinL], off = [sh[2], sh[6], sh[10]], d = add(mad(A, off, 0.085), [0, 0, 0]);
    return { pose, W, parts: [IDENT, aim([0, K[1], K[2]], [0, d[1] - (A[1] - K[1]) * 0.08, d[2] - (A[2] - K[2]) * 0.08], [0, 1, -0.4]), lift(0.34 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.34 * s, -0.62], [0, 1.54, -0.62])], flex: { quads: s }, trace: A };
  }
});
def('leg_curl', {
  cam: { yaw: 82, pitch: 2 }, hi: { hams: 1 }, ...legSeat,
  pose(b) { return { root: { pos: this.root, pitch: this.pitch }, neck: { flex: 8 }, legs: { dir: [0.045, 0.0, 1], bend: b, pole: [0.02, 1, 0], point: -6 }, arms: { grip: [0.275, 0.712, 0.10], thumb: [0, 0.1, 1], pole: [0.5, -0.3, -1] } }; },
  build(g) {
    legStation(g, this); const W = solve(this.pose(60)), K = this.K = W.kneePosL;
    g.part(0).mat('frame').beam([0.0, 0.52, 0.30], [0.29, 0.52, 0.34], 0.07, 0.06); g.beam([0.29, 0.52, 0.34], [0.30, K[1], K[2]], 0.05, 0.05); g.mat('dark').tube([0.24, K[1], K[2]], [0.34, K[1], K[2]], 0.05, 22);
    g.mat('frame').beam([0.30, K[1], K[2] - 0.02], [0.30, K[1] + 0.14, K[2] - 0.12], 0.04, 0.045); g.mat('steel').tube([0.30, K[1] + 0.135, K[2] - 0.115], [-0.20, K[1] + 0.135, K[2] - 0.115], 0.014); g.mat('pad').roller([-0.205, K[1] + 0.135, K[2] - 0.115], [0.215, K[1] + 0.135, K[2] - 0.115], 0.052);
    g.part(1).mat('move').beam([0.235, 0, 0], [0.235, 0, 0.42], 0.045, 0.06); g.mat('steel').tube([0.24, 0.0, 0.405], [-0.20, 0.0, 0.405], 0.014); g.mat('pad').roller([-0.205, 0.0, 0.405], [0.205, 0.0, 0.405], 0.052);
    tower(g, -0.62, { liftPart: 2, h: 1.58 }); g.cable(3);
  },
  at(s) {
    const pose = this.pose(lerp(4, 108, s)), W = solve(pose), K = W.kneePosL, A = W.anklePosL, sh = W[B.shinL], off = [sh[2], sh[6], sh[10]], d = mad(A, off, -0.088);
    return { pose, W, parts: [IDENT, aim([0, K[1], K[2]], [0, d[1], d[2]], [0, 1, 0.6]), lift(0.34 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.34 * s, -0.62], [0, 1.54, -0.62])], flex: { hams: s, calves: s * .5 }, trace: A };
  }
});

def('leg_press', {
  cam: { yaw: 68, pitch: 10 }, hi: { quads: 1, glutes: .36 },
  root: [0, 0.445, -0.10], pitch: -56, a: 45,
  r() { return [0, Math.sin(this.a * RAD), Math.cos(this.a * RAD)]; },
  build(g) {
    const r = this.r(), n = [0, r[2], -r[1]], R = rotX(-this.a * RAD);
    const at = back(g, this.root, this.pitch, { h: 0.74, w: 0.36, lo: 0.10 }); g.mat('pad').box([0, 0.335, 0.02], [0.38, 0.075, 0.34], 0.028, rotX(-16 * RAD));
    g.mat('frame'); const rl = (k, d = 0) => add(add([0, 0.30, 0.10], mul(r, k)), mul(n, d)); both(s => { g.beam([s * 0.34, ...rl(-0.06, -0.10).slice(1)], [s * 0.34, ...rl(1.52, -0.10).slice(1)], 0.06, 0.06); g.beam([s * 0.34, 0.04, -0.62], [s * 0.34, 0.04, rl(1.50)[2] + 0.06], 0.08, 0.06); g.beam([s * 0.34, 0.05, rl(1.48)[2] + 0.02], [s * 0.34, rl(1.48, -0.10)[1], rl(1.48)[2] + 0.06], 0.07, 0.07, 0.01, [0, 0, 1]); g.beam([s * 0.34, 0.05, 0.02], [s * 0.34, 0.24, 0.10], 0.06, 0.06, 0.01, [0, 0, 1]); g.mat('steel').tube([s * 0.34, ...rl(0.02, -0.055).slice(1)], [s * 0.34, ...rl(1.50, -0.055).slice(1)], 0.017, 12); g.mat('frame'); });
    g.beam([-0.34, 0.04, -0.58], [0.34, 0.04, -0.58], 0.08, 0.06); g.beam([-0.34, 0.04, rl(1.5)[2] + 0.02], [0.34, 0.04, rl(1.5)[2] + 0.02], 0.08, 0.06); g.beam([0, 0.05, -0.50], at(0.55, -0.215), 0.07, 0.07); g.beam([0, 0.28, 0.0], at(0.12, -0.20), 0.07, 0.07); g.beam([0, 0.06, 0.0], [0, 0.29, 0.0], 0.09, 0.09, 0.01, [0, 0, 1]); g.beam([-0.34, 0.06, 0.0], [0.34, 0.06, 0.0], 0.07, 0.06);
    g.mat('grip'); both(s => g.bar([[s * 0.34, 0.24, 0.05], [s * 0.30, 0.36, 0.02], [s * 0.275, 0.445, 0.04], [s * 0.275, 0.52, 0.14]], 0.0165, 0.05));
    // sled: local z along the rails, y away from them
    g.part(1); g.mat('dark').box([0, 0.24, 0.02], [0.62, 0.52, 0.035], 0.010); g.mat('grip').box([0, 0.24, 0.0], [0.54, 0.44, 0.008], 0.003); g.mat('move'); both(s => { g.beam([s * 0.34, -0.02, -0.05], [s * 0.34, -0.02, 0.42], 0.06, 0.06); g.beam([s * 0.31, 0.0, 0.03], [s * 0.31, 0.44, 0.03], 0.05, 0.05, 0.01, [0, 0, 1]); g.beam([s * 0.31, 0.42, 0.04], [s * 0.34, 0.0, 0.38], 0.045, 0.045); g.mat('steel').tube([s * 0.34, 0.03, 0.24], [s * 0.60, 0.03, 0.24], 0.024); g.mat('plate').disc([s * 0.42, 0.03, 0.24], [1, 0, 0], 0.215, 0.045); g.disc([s * 0.475, 0.03, 0.24], [1, 0, 0], 0.215, 0.045); g.disc([s * 0.53, 0.03, 0.24], [1, 0, 0], 0.215, 0.045); g.mat('move'); });
  },
  at(s) {
    const r = this.r(), n = [0, r[2], -r[1]], h = add(this.root, [0, 0, 0]), d = lerp(0.545, 0.825, s) + L.ankle, S = add(add(h, mul(r, d)), mul(n, 0.035));
    const O = add(S, mul(n, -0.24)), M = frame([1, 0, 0], n, r, O);
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: lerp(6, 0, s) }, neck: { flex: 16 }, legs: { sole: [0.165, S[1], S[2]], toe: [0.22, n[1], n[2]], up: mul(r, -1), pole: [0.42, 0.85, -0.55] }, arms: { grip: [0.275, 0.478, 0.085], thumb: [0, 0.75, 1], pole: [0.6, -0.2, -1] } },
      parts: [IDENT, M], flex: { quads: s, hams: 1 - s }, trace: S };
  }
});

def('hip_thrust', {
  cam: { yaw: 74, pitch: 12 }, hi: { glutes: 1, hams: .36 },
  Q: [0, 0.475, -0.44], piv: [0, 0.90, 0.80], // here the pad stays on the hips from bottom to top
  body(s) { const p = lerp(-56, -91, s), R = rotX(p * RAD), c = [0, 0.345, -0.118]; return { p, R, root: sub(this.Q, dir(R, c)) }; },
  build(g) {
    feet(g, 0.36, -0.72, 1.02); g.mat('frame').beam([-0.36, 0.05, -0.62], [0.36, 0.05, -0.62], 0.08, 0.05); g.beam([-0.36, 0.05, 0.96], [0.36, 0.05, 0.96], 0.08, 0.05); 
    g.mat('pad').box([0, 0.40, -0.505], [0.62, 0.15, 0.17], 0.045, rotX(-20 * RAD)); g.mat('dark').box([0, 0.33, -0.53], [0.52, 0.02, 0.13], 0.005, rotX(-20 * RAD)); g.mat('frame'); both(s => g.beam([s * 0.22, 0.05, -0.62], [s * 0.22, 0.33, -0.53], 0.06, 0.06, 0.01, [0, 0, 1]));
    g.mat('dark').box([0, 0.034, 0.46], [0.64, 0.035, 0.42], 0.010); g.mat('grip').box([0, 0.053, 0.46], [0.57, 0.008, 0.36], 0.003); g.mat('frame').beam([-0.36, 0.03, 0.46], [0.36, 0.03, 0.46], 0.07, 0.03);
    both(s => { g.beam([s * 0.36, 0.05, 0.98], [s * 0.36, 0.92, 0.80], 0.055, 0.075, 0.012, [0, 0, 1]); g.beam([s * 0.36, 0.05, 0.50], [s * 0.36, 0.52, 0.885], 0.045, 0.055, 0.01, [0, 0, 1]); }); g.beam([-0.36, 0.90, 0.80], [0.36, 0.90, 0.80], 0.055, 0.055); g.mat('dark'); both(s => g.tube([s * 0.34, 0.90, 0.80], [s * 0.42, 0.90, 0.80], 0.045, 20));
    const l = len(sub(this.padAt(this.body(0.25)), this.piv)); this.l = l;
    g.part(1).mat('move'); both(s => { g.beam([s * 0.385, 0, 0], [s * 0.385, 0, l + 0.02], 0.045, 0.062); g.mat('grip').bar([[s * 0.385, 0, l + 0.015], [s * 0.385, 0.075, l + 0.045], [s * 0.295, 0.075, l + 0.045]], 0.0155, 0.03); g.mat('steel').tube([s * 0.40, 0, l * 0.16], [s * 0.58, 0, l * 0.16], 0.022); g.mat('plate').disc([s * 0.45, 0, l * 0.16], [1, 0, 0], 0.185, 0.045); g.disc([s * 0.505, 0, l * 0.16], [1, 0, 0], 0.185, 0.045); g.mat('move'); });
    g.mat('steel').tube([-0.385, 0, l], [0.385, 0, l], 0.016); g.mat('pad').roller([-0.24, 0, l], [0.24, 0, l], 0.062);
  },
  padAt(b) { return add(b.root, dir(b.R, [0, -0.005, 0.158])); },
  at(s) {
    const b = this.body(s), P = this.padAt(b), M = aim(this.piv, P), G = pt(M, [0.340, 0.075, this.l + 0.045]);
    return { pose: { root: { pos: b.root, pitch: b.p }, spine: { flex: lerp(8, 0, s) }, neck: { flex: lerp(10, 34, s) }, legs: { sole: [0.17, 0.057, 0.38], toe: [0.25, 0, 1], pole: [0.28, 1, 0.3] }, arms: { grip: [Math.abs(G[0]), G[1], G[2]], thumb: [-1, 0, 0], pole: [0.9, -0.2, -1], noAuto: true, wrist: 15 } },
      parts: [IDENT, M], flex: { quads: 0, hams: s }, trace: P };
  }
});

def('back_extension', { closed: true,
  cam: { yaw: 70, pitch: 8 }, hi: { lowerBack: 1, glutes: .36, hams: .36 },
  H: [0, 0.93, 0.14], a: 45,
  build(g) {
    const u = [0, -Math.sin(this.a * RAD), -Math.cos(this.a * RAD)], f = [0, u[2], -u[1]], R = rotX(this.a * RAD), on = (k, d) => add(add(this.H, mul(u, k)), mul(f, d));
    g.mat('pad'); both(s => g.box(add([s * 0.115, 0, 0], on(0.135, 0.150)), [0.185, 0.25, 0.075], 0.030, R)); g.mat('dark').box(on(0.135, 0.200), [0.34, 0.20, 0.02], 0.005, R);
    g.mat('frame').beam(on(0.10, 0.215), on(1.02, 0.215), 0.08, 0.08); g.beam(on(0.18, 0.24), [0, 0.05, on(0.18, 0.24)[2] + 0.10], 0.08, 0.08); g.beam([0, 0.04, -0.72], [0, 0.04, 0.62], 0.08, 0.06); g.beam([-0.30, 0.04, 0.58], [0.30, 0.04, 0.58], 0.08, 0.06); g.beam([-0.30, 0.04, -0.68], [0.30, 0.04, -0.68], 0.08, 0.06); g.beam(on(1.0, 0.215), [0, 0.05, on(1.0, 0.215)[2]], 0.07, 0.07);
    g.mat('dark').box(on(0.962, 0.09), [0.46, 0.030, 0.34], 0.008, R); g.mat('grip').box(on(0.944, 0.09), [0.40, 0.008, 0.30], 0.003, R);
    g.mat('frame').beam(on(0.80, 0.215), on(0.80, -0.095), 0.045, 0.045); g.mat('steel').tube(add([-0.22, 0, 0], on(0.77, -0.105)), add([0.22, 0, 0], on(0.77, -0.105)), 0.014); g.mat('pad').roller(add([-0.215, 0, 0], on(0.77, -0.105)), add([-0.03, 0, 0], on(0.77, -0.105)), 0.048); g.roller(add([0.03, 0, 0], on(0.77, -0.105)), add([0.215, 0, 0], on(0.77, -0.105)), 0.048);
    g.mat('grip'); both(s => g.bar([add([0, 0, 0], on(0.16, 0.235)), add([s * 0.27, 0, 0], on(0.16, 0.235)), add([s * 0.27, 0, 0], on(-0.03, 0.235))], 0.0165, 0.05));
  },
  at(s) {
    const p = lerp(118, 45, s), R = rotX(p * RAD), root = sub(this.H, dir(R, [0, -0.02, 0]));
    const pose = { root: { pos: root, pitch: p }, spine: { flex: lerp(20, -2, s) }, neck: { flex: lerp(8, -4, s) }, legs: { dir: [0.03, -Math.sin(this.a * RAD), -Math.cos(this.a * RAD)], bend: 3, pole: [0, -0.7, 0.7], point: 0 } };
    // arms crossed, each fist resting on the other side of the chest
    const C = solve(pose)[B.chest], cross_ = (x, y, z) => ({ grip: pt(C, [x, y, z]), gripAbs: true, thumb: dir(C, [0, 1, 0.12]), pole: [0.55, -1, 0.35], prot: 14, noAuto: true, wrist: 6 }); pose.armL = cross_(-0.088, 0.078, 0.150); pose.armR = cross_(0.088, 0.050, 0.118);
    return { pose,
      parts: [IDENT], flex: { hams: s * .5 }, trace: add(root, dir(R, [0, 0.55, 0.05])) };
  }
});

def('calf_standing', {
  cam: { yaw: 118, pitch: 6 }, hi: { calves: 1 },
  ball: [0.10, 0.17, 0.10],
  foot(s) { const h = lerp(-17, 36, s), b = this.ball, sole = [b[0], b[1], b[2] - 0.125], A = add(b, dir(rotX(h * RAD), [0, L.ankle, -0.125])); return { h, sole, A }; },
  shoulders(s) { return this.foot(s).A[1] + 0.853 + 0.02 + 0.50; },
  build(g) {
    feet(g, 0.27, -0.30, 1.0); g.mat('dark').box([0, 0.085, 0.215], [0.56, 0.17, 0.27], 0.020); g.mat('grip').box([0, 0.171, 0.215], [0.52, 0.008, 0.24], 0.003); g.mat('frame').beam([-0.27, 0.05, 0.215], [0.27, 0.05, 0.215], 0.07, 0.05);
    g.beam([-0.27, 0.05, 0.66], [0.27, 0.05, 0.66], 0.08, 0.05); both(s => { g.mat('steel').tube([s * 0.16, 0.06, 0.60], [s * 0.16, 2.02, 0.60], 0.022, 16); }); g.mat('frame').beam([-0.22, 2.03, 0.62], [0.22, 2.03, 0.62], 0.09, 0.07); g.beam([0, 0.05, 0.70], [0, 2.05, 0.70], 0.09, 0.09, 0.012, [0, 0, 1]);
    g.part(1).mat('move').beam([-0.20, 0, 0.60], [0.20, 0, 0.60], 0.075, 0.10); both(s => { g.mat('dark').tube([s * 0.16, -0.055, 0.60], [s * 0.16, 0.055, 0.60], 0.040, 18); g.mat('move').beam([s * 0.155, 0.0, 0.58], [s * 0.155, 0.0, -0.10], 0.05, 0.05); g.mat('pad').box([s * 0.150, -0.052, -0.04], [0.115, 0.075, 0.25], 0.030); g.mat('grip').bar([[s * 0.155, 0, 0.37], [s * 0.255, 0, 0.37], [s * 0.255, -0.11, 0.352]], 0.0165, 0.035); });
    tower(g, 0.92, { liftPart: 2, h: 1.90 }); g.cable(3);
  },
  at(s) {
    const f = this.foot(s), y = f.A[1] + 0.853 + 0.02, z = f.A[2] + 0.03, sh = y + 0.473 + 0.115;
    return { pose: { root: { pos: [0, y, z], pitch: 2 }, spine: { flex: 0 }, neck: { flex: 2 }, legs: { sole: f.sole, toe: [0.02, 0, 1], heel: f.h, pole: [0.05, 0, 1] }, arms: { grip: [0.255, sh - 0.055, 0.362], thumb: [0, 0.98, 0.2], pole: [0.55, -1, 0.1], noAuto: true, elev: -4 } },
      parts: [IDENT, T(0, sh, 0), lift(f.A[1] - this.foot(0).A[1] + 0.05), span([0, 0.12 + 13 * 0.036 + 0.1 + f.A[1] - this.foot(0).A[1] + 0.05, 0.92], [0, 1.86, 0.92])], flex: { calves: s }, trace: f.A };
  }
});

def('ab_machine', {
  cam: { yaw: 60, pitch: 10 }, hi: { abs: 1 },
  root: [0, 0.605, 0], P: [0, 0.80, -0.03],
  build(g) {
    feet(g, 0.27, -0.66, 0.62); seat(g, 0.50, 0.06, 0.36, 0.38); g.mat('frame').beam([-0.27, 0.05, -0.32], [0.27, 0.05, -0.32], 0.08, 0.05); g.beam([-0.27, 0.05, 0.06], [0.27, 0.05, 0.06], 0.07, 0.05); g.beam([0, 0.05, -0.32], [0, 0.86, -0.32], 0.08, 0.10, 0.012, [0, 0, 1]); g.beam([0, 0.80, -0.32], [0, 0.80, -0.20], 0.10, 0.08);
    g.mat('pad').box([0, 0.735, -0.158], [0.30, 0.17, 0.06], 0.026); g.mat('frame').tube([-0.33, 0.80, -0.20], [0.33, 0.80, -0.20], 0.022); both(s => g.beam([s * 0.33, 0.80, -0.20], [s * 0.33, 0.80, -0.03], 0.05, 0.06)); g.mat('dark'); both(s => g.tube([s * 0.31, 0.80, -0.03], [s * 0.38, 0.80, -0.03], 0.046, 20));
    g.mat('frame').beam([0, 0.40, 0.20], [0, 0.22, 0.42], 0.06, 0.06); g.mat('steel').tube([-0.20, 0.20, 0.43], [0.20, 0.20, 0.43], 0.014); g.mat('pad').roller([-0.205, 0.20, 0.43], [-0.05, 0.20, 0.43], 0.046); g.roller([0.05, 0.20, 0.43], [0.205, 0.20, 0.43], 0.046);
    // lever, built upright with its axis at the origin
    g.part(1); g.mat('move'); both(s => { g.beam([s * 0.345, 0, 0], [s * 0.345, 0.50, -0.05], 0.045, 0.062, 0.01, [0, 0, 1]); g.beam([s * 0.345, 0.50, -0.05], [s * 0.255, 0.56, 0.02], 0.04, 0.05); }); g.beam([-0.345, 0.34, -0.155], [0.345, 0.34, -0.155], 0.05, 0.05); both(s => g.beam([s * 0.345, 0.34, -0.155], [s * 0.345, 0.30, -0.03], 0.045, 0.045)); g.mat('pad').box([0, 0.32, -0.110], [0.34, 0.22, 0.065], 0.028);
    g.mat('grip'); both(s => g.bar([[s * 0.255, 0.56, 0.02], [s * 0.215, 0.56, 0.05], [s * 0.215, 0.43, 0.135]], 0.0165, 0.03));
    tower(g, -0.62, { liftPart: 2, h: 1.50 }); g.cable(3);
  },
  at(s) {
    const a = lerp(-6, 47, s), M = chain(T(...this.P), rotX(a * RAD)), G = pt(M, [0.215, 0.492, 0.095]), t = dir(M, norm([0, 0.13, -0.085]));
    return { pose: { root: { pos: this.root, pitch: lerp(-4, 4, s) }, spine: { flex: lerp(-3, 50, s), share: [0.34, 0.38, 0.28] }, neck: { flex: lerp(2, 14, s) }, legs: { sole: [0.13, 0.055, 0.36], toe: [0.12, 0, 1], pole: [0.15, 0.7, 1] }, arms: { grip: G, thumb: t, pole: [0.55, -0.9, 0.6], noAuto: true } },
      parts: [IDENT, M, lift(0.30 * s), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.30 * s, -0.62], [0, 1.46, -0.62])], flex: {}, trace: G };
  }
});

export function buildMachine(id) { const g = new Geo(), m = MOVES[id]; m.build(g); return g; }
// One repetition: lift, squeeze, slow return, short pause. Returns s and the phase.
export const REP = { up: 1.1, hold: 0.45, down: 2.4, rest: 0.45 };
export function repAt(t) {
  const { up, hold, down, rest } = REP, T0 = up + hold + down + rest; t = ((t % T0) + T0) % T0;
  if (t < up) return { s: smooth(t / up), phase: 0, k: t / up };
  if (t < up + hold) return { s: 1, phase: 1, k: (t - up) / hold };
  if (t < up + hold + down) return { s: 1 - smooth((t - up - hold) / down), phase: 2, k: (t - up - hold) / down };
  return { s: 0, phase: 3, k: (t - up - hold - down) / rest };
}
