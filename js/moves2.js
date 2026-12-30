// Stand-ins for when a machine is taken or missing: dumbbells, a bench, a cable or a bar.
import { add, sub, mul, mad, dot, cross, len, norm, lerp, mix, RAD, frame, IDENT, mm, pt, dir, T, rotX, rotY, chain } from './math3.js';
import { solve, B, L } from './body.js';
import { Geo, span, aim } from './geo.js';
import { MOVES, dumbbell, gripFrame, tower, feet, seat, back, both } from './moves.js';

const def = (id, m) => { MOVES[id] = m; };
const flatBench = (g, y = 0.44, z0 = -0.62, z1 = 0.24, w = 0.30, x = 0) => {
  g.mat('pad').box([x, y - 0.04, (z0 + z1) / 2], [w, 0.08, z1 - z0], 0.03); g.mat('frame').beam([x, y - 0.105, z0 + 0.08], [x, y - 0.105, z1 - 0.06], 0.07, 0.05);
  for (const z of [z0 + 0.12, z1 - 0.10]) { g.beam([x, 0.04, z], [x, y - 0.12, z], 0.065, 0.065, 0.01, [0, 0, 1]); g.beam([x - 0.23, 0.028, z], [x + 0.23, 0.028, z], 0.07, 0.05); }
};
const pair = g => { g.part(1); dumbbell(g); g.part(2); dumbbell(g); };
const hold = (pose, extra = {}) => { const W = solve(pose); return { pose, W, parts: [IDENT, gripFrame(W, 'L'), gripFrame(W, 'R')], flex: {}, trace: W.gripL, ...extra }; };
const seatedFeet = { sole: [0.20, 0, 0.46], toe: [0.3, 0, 1], pole: [0.3, 0.8, 1] };

def('db_bench', {
  cam: { yaw: 52, pitch: 14 }, hi: { chest: 1, upperChest: .62, triceps: .36, frontDelt: .36 },
  build(g) { flatBench(g, 0.44, -0.72, 0.20); pair(g); },
  at(s) {
    return hold({ root: { pos: [0, 0.562, 0.02], pitch: -90 }, spine: { flex: -5 }, neck: { flex: 8 }, legs: { sole: [0.27, 0, 0.36], toe: [0.35, 0, 1], pole: [0.35, 1, 0.8] },
      arms: { grip: [lerp(0.385, 0.20, s), lerp(0.665, 1.155, s), lerp(-0.315, -0.40, s)], thumb: [-1, 0, -0.12], pole: [0.85, -0.45, -1], wrist: 12, prot: lerp(-6, 4, s) } }, { flex: { triceps: s } });
  }
});
// Lying press on two plate-loaded levers that turn behind the head. Handles run along the body, thumbs towards the head.
def('flat_press', {
  cam: { yaw: 50, pitch: 15 }, hi: { chest: 1, upperChest: .62, triceps: .36, frontDelt: .36 },
  piv: [0, 0.80, -1.24], L: 1.0, x: 0.275,
  ang: s => lerp(-7.5, 20, s) * RAD,
  grip(s) { const a = this.ang(s); return [this.x, this.piv[1] + this.L * Math.sin(a), this.piv[2] + this.L * Math.cos(a)]; },
  build(g) {
    const [, y, z] = this.piv, l = this.L, x = this.x; flatBench(g, 0.44, -0.82, 0.20);
    g.mat('frame').beam([0, 0.05, 0.10], [0, 0.05, z], 0.08, 0.06); g.beam([-0.36, 0.045, z], [0.36, 0.045, z], 0.08, 0.06);
    both(s => { g.beam([s * 0.30, 0.05, z], [s * 0.30, y + 0.03, z], 0.065, 0.085, 0.012, [0, 0, 1]); g.beam([s * 0.30, 0.52, z], [s * 0.10, 0.34, -0.74], 0.05, 0.05); });
    g.beam([-0.30, y - 0.10, z], [0.30, y - 0.10, z], 0.05, 0.05); g.mat('dark').tube([-0.45, y, z], [0.45, y, z], 0.026);
    g.mat('frame').beam([0, 0.20, 0.10], [0, 0.15, 0.44], 0.055, 0.07, 0.012); g.beam([0, 0.15, 0.42], [0, 0.19, 0.66], 0.055, 0.06, 0.012); g.mat('dark').tube([-0.05, 0.195, 0.67], [0.05, 0.195, 0.67], 0.022); g.mat('grip'); both(s => g.tube([s * 0.035, 0.195, 0.67], [s * 0.165, 0.195, 0.67], 0.036, 20)); // the foot lever that helps with the first repetition
    g.part(1); both(s => {
      const X = s * 0.405; g.mat('move').beam([X, 0, -0.03], [X, 0, l + 0.10], 0.05, 0.065, 0.014); g.mat('steel').tube([X, 0, 0], [X + s * 0.035, 0, 0], 0.046, 20);
      g.mat('dark'); for (const d of [0.085, -0.085]) g.tube([X, 0, l + d], [s * x, 0, l + d], 0.014); g.mat('grip').tube([s * x, 0, l - 0.105], [s * x, 0, l + 0.105], 0.0165);
      g.mat('steel').tube([X, 0, l * 0.24], [X + s * 0.20, 0, l * 0.24], 0.022); g.mat('plate').disc([X + s * 0.065, 0, l * 0.24], [1, 0, 0], 0.19, 0.045); g.disc([X + s * 0.118, 0, l * 0.24], [1, 0, 0], 0.19, 0.045);
    });
  },
  at(s) {
    const q = this.grip(s), a = this.ang(s), pose = { root: { pos: [0, 0.562, 0.02], pitch: -90 }, spine: { flex: -5 }, neck: { flex: 8 }, legs: { sole: [0.27, 0, 0.36], toe: [0.35, 0, 1], pole: [0.35, 1, 0.8] },
      arms: { grip: q, thumb: [0, -Math.sin(a), -Math.cos(a)], pole: [0.5, -0.7, -1], wrist: 8, prot: lerp(-6, 4, s) } };
    return { pose, W: solve(pose), parts: [IDENT, aim(this.piv, [0, q[1], q[2]])], flex: { triceps: s }, trace: q };
  }
});
// Seated back extension: hips against the low pad, a roller across the shoulder blades on one arm that turns beside the hip. The stack stands at his side.
def('back_machine', { closed: true,
  cam: { yaw: 108, pitch: 12 }, hi: { lowerBack: 1 },
  root: [0, 0.605, 0], P: [0, 0.610, 0.015], r: 0.060, slope: 25, foot: [0.13, 0.150, 0.50],
  body(s) {
    const a = this.slope * RAD, pose = { root: { pos: this.root, pitch: lerp(36, -8, s) }, spine: { flex: lerp(9, -4, s) }, neck: { flex: lerp(-9, 5, s) }, legs: { sole: this.foot, toe: [0.12, Math.sin(a), Math.cos(a)], up: [0, Math.cos(a), -Math.sin(a)], pole: [0.15, 0.8, 1] } };
    const C = solve(pose)[B.chest], cross_ = (x, y, z) => ({ grip: pt(C, [x, y, z]), gripAbs: true, thumb: dir(C, [0, 1, 0.12]), pole: [0.55, -1, 0.35], prot: 14, noAuto: true, wrist: 6 }); pose.armL = cross_(-0.088, 0.078, 0.150); pose.armR = cross_(0.088, 0.050, 0.118);
    return { pose, roll: pt(C, [0, 0.10, -0.096 - this.r + 0.010]) };
  },
  build(g) {
    const [, y, z] = this.P, X = -0.36, W = -0.86, a = this.slope * RAD, c = this.body(0).roll, l = this.l = Math.hypot(c[1] - y, c[2] - z);
    tower(g, 0, { x: W, R: rotY(90 * RAD), liftPart: 2, h: 1.56 });
    g.mat('frame').beam([W, 0.035, -0.36], [W, 0.035, 0.40], 0.10, 0.05); g.beam([W, 0.05, -0.02], [0, 0.05, -0.02], 0.09, 0.06); g.beam([0, 0.05, -0.38], [0, 0.05, 0.66], 0.08, 0.06); g.beam([-0.25, 0.035, -0.38], [0.25, 0.035, -0.38], 0.08, 0.05); g.beam([-0.25, 0.035, 0.66], [0.25, 0.035, 0.66], 0.08, 0.05);
    seat(g, 0.50, 0.06, 0.36, 0.38);
    g.mat('frame').beam([0, 0.05, -0.30], [0, 0.80, -0.30], 0.07, 0.09, 0.012, [0, 0, 1]); g.beam([0, 0.765, -0.30], [0, 0.765, -0.20], 0.09, 0.07); g.mat('pad').box([0, 0.765, -0.179], [0.34, 0.165, 0.075], 0.032); g.mat('dark').box([0, 0.765, -0.222], [0.24, 0.12, 0.018], 0.005);
    // foot plate on its own post
    const f = this.foot, up = [0, Math.cos(a), -Math.sin(a)], al = [0, Math.sin(a), Math.cos(a)], F = k => add(add([0, f[1], f[2]], mul(al, 0.055)), mul(up, k)), T0 = rotX(-a); g.mat('dark').box(F(-0.014), [0.48, 0.028, 0.32], 0.008, T0); g.mat('grip').box(F(0.001), [0.42, 0.006, 0.27], 0.002, T0); g.mat('frame').beam([0, 0.05, 0.60], F(-0.03), 0.07, 0.07);
    // what carries the arm's axle, on the side of the stack
    g.beam([X - 0.075, 0.05, z], [X - 0.075, y + 0.05, z], 0.075, 0.085, 0.012, [0, 0, 1]); g.beam([W, y, z], [X - 0.06, y, z], 0.06, 0.07); g.mat('dark').tube([X - 0.12, y, z], [X + 0.035, y, z], 0.030, 20);
    g.part(1).mat('move').beam([X, -0.03, 0], [X, l * 0.62, -0.030], 0.048, 0.070, 0.012, [0, 0, 1]); g.beam([X, l * 0.60, -0.030], [X, l + 0.012, 0], 0.048, 0.062, 0.012, [0, 0, 1]); g.mat('steel').tube([X - 0.03, 0, 0], [X + 0.035, 0, 0], 0.050, 22); g.tube([X, l, 0], [0.27, l, 0], 0.016); g.mat('pad').roller([-0.29, l, 0], [0.262, l, 0], this.r); g.mat('dark').tube([0.262, l, 0], [0.272, l, 0], this.r * 0.72, 22);
    g.cable(3);
  },
  at(s) {
    const { pose, roll: c } = this.body(s), [, y, z] = this.P, up = 0.30 * s, W = -0.86;
    return { pose, parts: [IDENT, chain(T(...this.P), rotX(Math.atan2(c[2] - z, c[1] - y))), T(0, up, 0), span([W, 0.12 + 13 * 0.036 + 0.1 + up, 0], [W, 1.52, 0])], flex: {}, trace: c };
  }
});
// High row with plates: chest on the pad, two arms on one axle behind his shoulders, coming over him to the handles. A rod from the tail of the arms lifts the levers that carry the plates.
def('high_row', {
  cam: { yaw: 112, pitch: 9 }, hi: { lats: 1, midBack: .62, biceps: .36 },
  root: [0, 0.585, 0], pitch: 9, P: [0, 1.62, -0.68], Q: [0, 0.86, -1.36], x: 0.215, l: 1.1, tail: [-0.24, -0.30], rod: 0.84, pin: 0.40,
  ang: s => lerp(-2.6, 37, s) * RAD,
  // The arms by their angle, the lever by the rod that joins them: where two circles meet, behind the frame.
  link(s) {
    const a = this.ang(s), [, py, pz] = this.P, [, qy, qz] = this.Q, on = (y, z) => [0, py + y * Math.cos(a) - z * Math.sin(a), pz + y * Math.sin(a) + z * Math.cos(a)], e = on(...this.tail), dy = e[1] - qy, dz = e[2] - qz, d = Math.hypot(dy, dz), k = (this.pin ** 2 - this.rod ** 2 + d * d) / (2 * d), h = Math.sqrt(this.pin ** 2 - k * k);
    return { on, e, f: [0, qy + (k * dy - h * dz) / d, qz + (k * dz + h * dy) / d], a };
  },
  grip(s) { const p = this.link(s).on(0, this.l); return [this.x, p[1], p[2]]; },
  build(g) {
    const [, py, pz] = this.P, [, qy, qz] = this.Q, x = this.x, l = this.l, R = rotX(this.pitch * RAD), at = (y, z) => add(this.root, dir(R, [0, y, z]));
    seat(g, 0.48, 0, 0.32, 0.36);
    g.mat('pad').box(at(0.325, 0.150), [0.26, 0.34, 0.075], 0.030, R); g.mat('dark').box(at(0.325, 0.198), [0.18, 0.26, 0.02], 0.005, R);
    g.mat('frame').beam(at(0.29, 0.21), [0, 0.74, 0.44], 0.06, 0.06); g.beam([0, 0.05, 0.50], [0, 0.80, 0.40], 0.075, 0.085, 0.012, [0, 0, 1]); g.beam([0, 0.70, 0.42], [0, 0.712, 0.30], 0.05, 0.05); both(s => { g.mat('pad').roller([s * 0.045, 0.712, 0.30], [s * 0.255, 0.712, 0.30], 0.055); g.mat('steel').tube([s * 0.255, 0.712, 0.30], [s * 0.265, 0.712, 0.30], 0.034, 20); });
    g.mat('frame').beam([0, 0.05, 0.54], [0, 0.05, qz], 0.08, 0.06); g.beam([-0.25, 0.04, 0.50], [0.25, 0.04, 0.50], 0.08, 0.05); g.beam([-0.30, 0.04, qz], [0.30, 0.04, qz], 0.08, 0.05); g.beam([-0.24, 0.04, -0.52], [0.24, 0.04, -0.52], 0.08, 0.05);
    g.beam([0, 0.05, -0.80], [0, py, pz], 0.075, 0.10, 0.012, [0, 0, 1]); g.beam([0, 0.98, qz], [0, 0.62, -0.50], 0.06, 0.07); g.beam([0, 0.64, -0.50], [0, 0.05, -0.50], 0.065, 0.07, 0.012, [0, 0, 1]);
    both(s => g.beam([s * 0.27, 0.04, qz], [s * 0.27, 1.00, qz], 0.06, 0.07, 0.012, [0, 0, 1])); g.beam([-0.27, 0.98, qz], [0.27, 0.98, qz], 0.06, 0.07); g.mat('dark').tube([-0.29, py, pz], [0.29, py, pz], 0.030, 20); g.tube([-0.27, qy, qz], [0.27, qy, qz], 0.026, 18);
    g.part(1); both(s => {
      const X = s * x; g.mat('move'); g.beam([X, this.tail[0], this.tail[1]], [X, 0, 0], 0.045, 0.060); g.beam([X, -0.02, -0.02], [X, 0.40, 0.60], 0.045, 0.060); g.beam([X, 0.40, 0.58], [X, 0.40, 0.72], 0.045, 0.060); g.beam([X, 0.40, 0.70], [X, 0.18, l + 0.115], 0.045, 0.060); g.beam([X, 0.02, 0.06], [X, 0.24, 0.40], 0.030, 0.16);
      g.mat('steel').tube([X - s * 0.03, 0, 0], [X + s * 0.05, 0, 0], 0.048, 22); g.mat('dark').tube([X, 0.21, l + 0.11], [X, 0.10, l + 0.11], 0.030, 20); g.mat('steel').bar([[X, 0.11, l + 0.11], [X, -0.035, l + 0.11], [X, 0.0, l]], 0.0145, 0.04); g.mat('grip').tube([X, -0.0218, l + 0.067], [X, 0.0244, l - 0.075], 0.0172, 16);
    });
    g.part(2); both(s => { // local +Z runs from the lever's axle to the pin of the rod, and on to the plates
      const X = s * x; g.mat('move').beam([X, 0, 0], [X, 0, 0.62], 0.045, 0.062); g.mat('steel').tube([X - s * 0.03, 0, 0], [X + s * 0.05, 0, 0], 0.044, 20); g.tube([X, 0, 0.60], [X + s * 0.27, 0, 0.60], 0.022); g.mat('dark').tube([X, 0, 0.60], [X + s * 0.055, 0, 0.60], 0.044, 20); g.mat('plate').disc([X + s * 0.085, 0, 0.60], [1, 0, 0], 0.19, 0.045); g.disc([X + s * 0.138, 0, 0.60], [1, 0, 0], 0.19, 0.045);
    });
    g.part(3); both(s => { const X = s * (x - 0.045); g.mat('dark').tube([X, 0, 0], [X, 0, this.rod], 0.0135, 14); g.mat('steel'); for (const z of [0, this.rod]) g.tube([X - s * 0.014, 0, z], [X + s * 0.030, 0, z], 0.022, 16); });
  },
  at(s) {
    const q = this.grip(s), { a, e, f } = this.link(s), t = 22 * RAD + a;
    return { pose: { root: { pos: this.root, pitch: this.pitch }, spine: { flex: lerp(3, -5, s) }, neck: { flex: lerp(-14, -4, s) }, legs: { sole: [0.20, 0, 0.36], toe: [0.2, 0, 1], pole: [0.25, 0.7, 1] }, arms: { grip: q, thumb: [0, Math.sin(t), -Math.cos(t)], pole: [lerp(0.26, 0.14, s), -1, lerp(0, -0.9, s)], elev: lerp(9, -8, s), prot: lerp(8, -12, s), wrist: 0 } },
      parts: [IDENT, chain(T(...this.P), rotX(a)), aim(this.Q, f), aim(f, e)], flex: { biceps: s }, trace: q };
  }
});
def('db_incline_press', {
  cam: { yaw: 50, pitch: 9 }, hi: { upperChest: 1, chest: .62, frontDelt: .36, triceps: .36 },
  root: [0, 0.545, 0.05], pitch: -56,
  build(g) { const at = back(g, this.root, this.pitch, { h: 0.80, lo: 0.06, w: 0.28 }); g.mat('pad').box([0, 0.405, 0.15], [0.30, 0.07, 0.30], 0.026, rotX(-10 * RAD)); g.mat('frame').beam([0, 0.33, 0.20], [0, 0.34, -0.16], 0.07, 0.07); g.beam([0, 0.33, 0.10], [0, 0.05, 0.36], 0.06, 0.06); g.beam([0, 0.34, -0.14], [0, 0.05, -0.66], 0.06, 0.06); g.beam([-0.22, 0.03, 0.38], [0.22, 0.03, 0.38], 0.07, 0.05); g.beam([-0.24, 0.03, -0.68], [0.24, 0.03, -0.68], 0.07, 0.05); g.beam(at(0.50, -0.215), [0, 0.12, -0.52], 0.045, 0.05); pair(g); },
  at(s) {
    const R = rotX(this.pitch * RAD), S = add(this.root, dir(R, [0, 0.473, 0])), t = dir(R, [0, 1, 0]), n = dir(R, [0, 0, 1]), a = add(S, add(mul(t, -0.07), mul(n, 0.115))), b = add(add(S, [0, 0.60, 0.13]), [0, 0, 0]), p = mix(a, b, s);
    return hold({ root: { pos: this.root, pitch: this.pitch }, neck: { flex: 14 }, legs: { ...seatedFeet, sole: [0.22, 0, 0.56] }, arms: { grip: [lerp(0.375, 0.20, s), p[1], p[2]], thumb: [-1, 0, 0], pole: [0.85, -0.7, -0.7], wrist: 12, prot: lerp(-5, 4, s) } }, { flex: { triceps: s } });
  }
});
def('db_shoulder_press', {
  cam: { yaw: 40, pitch: 7 }, hi: { frontDelt: 1, sideDelt: .36, triceps: .36 },
  root: [0, 0.575, 0], pitch: -9,
  build(g) { const at = back(g, this.root, this.pitch, { h: 0.66, lo: 0.02, w: 0.28 }); g.mat('pad').box([0, 0.435, 0.07], [0.32, 0.07, 0.36], 0.026); g.mat('frame').beam([0, 0.37, 0.18], [0, 0.37, -0.24], 0.07, 0.07); g.beam([0, 0.05, 0.10], [0, 0.36, 0.10], 0.065, 0.065, 0.01, [0, 0, 1]); g.beam([0, 0.37, -0.22], [0, 0.05, -0.46], 0.06, 0.06); g.beam([-0.22, 0.03, 0.12], [0.22, 0.03, 0.12], 0.07, 0.05); g.beam([-0.24, 0.03, -0.48], [0.24, 0.03, -0.48], 0.07, 0.05); g.beam([0, 0.38, -0.20], at(0.40, -0.215), 0.045, 0.05); pair(g); },
  at(s) { return hold({ root: { pos: this.root, pitch: this.pitch }, legs: seatedFeet, arms: { grip: [lerp(0.375, 0.185, s), lerp(1.155, 1.715, s), lerp(0.02, -0.03, s)], thumb: [-1, 0, 0.1], pole: [0.8, -1, 0.15], wrist: 8 } }, { flex: { triceps: s } }); }
});
def('db_fly', {
  cam: { yaw: 40, pitch: 16 }, hi: { chest: 1, upperChest: .62 },
  build(g) { flatBench(g, 0.44, -0.72, 0.20); pair(g); },
  at(s) {
    const a = lerp(-10, 72, s) * RAD;
    return hold({ root: { pos: [0, 0.562, 0.02], pitch: -90 }, spine: { flex: -4 }, neck: { flex: 8 }, legs: { sole: [0.27, 0, 0.36], toe: [0.35, 0, 1], pole: [0.35, 1, 0.8] }, arms: { up: [Math.cos(a), Math.sin(a), lerp(0.10, 0.02, s)], world: true, bend: lerp(26, 20, s), fold: [-Math.sin(a), Math.cos(a), 0], thumb: [0, 0, -1], prot: lerp(-8, 6, s) } });
  }
});
def('db_lateral', {
  cam: { yaw: 20, pitch: 12 }, hi: { sideDelt: 1 },
  build(g) { pair(g); },
  at(s) { const th = lerp(10, 84, s) * RAD, fw = 24 * RAD; return hold({ root: { pos: [0, 0.955, 0], pitch: 4 }, legs: { sole: [0.13, 0, 0], toe: [0.22, 0, 1], pole: [0.1, 0, 1] }, arms: { up: [Math.sin(th) * Math.cos(fw), -Math.cos(th), Math.sin(th) * Math.sin(fw)], world: true, bend: 16, fold: [0, 0.2, 1], thumb: [0, -0.05, 1] } }); }
});
const ropeEnds = (W, P, reach = 0.24) => { // two hands on a rope that joins towards a pulley
  const a = W.gripL, b = W.gripR, m = mix(a, b, 0.5), J1 = mad(m, norm(sub(P, m)), reach), hx = i => { const H = W[i ? B.handR : B.handL], q = i ? -1 : 1; return [H[0] * q, H[4] * q, H[8] * q]; };
  const ea = mad(a, hx(0), -0.075), eb = mad(b, hx(1), -0.075); return [span(J1, P), span(ea, J1), span(eb, J1), span(ea, add(ea, hx(0))), span(eb, add(eb, hx(1))), span(J1, add(J1, norm(sub(P, J1))))];
};
const ropeParts = (g, p) => { g.cable(p); g.cable(p + 1, 0.011); g.m = 4; g.cable(p + 2, 0.011); const knob = [[0, -0.018], [0.018, -0.012], [0.02, 0.012], [0, 0.018]]; g.part(p + 3).mat('grip').lathe(knob, [0, 0, 0], [0, 1, 0], 16); g.part(p + 4).lathe(knob, [0, 0, 0], [0, 1, 0], 16); g.part(p + 5).mat('steel').lathe([[0, -0.03], [0.012, -0.02], [0.012, 0.02], [0, 0.03]], [0, 0, 0], [0, 1, 0], 14); };
const station = (g, z, py, pz) => { tower(g, z, { liftPart: 1, h: 2.14, w: 0.36, n: 14, up: 4 }); g.part(0).mat('frame'); both(s => g.beam([s * 0.18, 0.035, z - 0.28], [s * 0.18, 0.035, z + 0.28], 0.07, 0.05)); g.mat('dark').box([0, py, z - 0.07], [0.07, 0.12, 0.08], 0.012); g.wheel([0, py, pz], [1, 0, 0], 0.05); };
def('pushdown', {
  cam: { yaw: 72, pitch: 6 }, hi: { triceps: 1 },
  build(g) { station(g, 0.80, 1.98, 0.70); ropeParts(g, 2); g.cable(8); },
  at(s) {
    const pose = { root: { pos: [0, 0.945, -0.02], pitch: 9 }, neck: { flex: -6 }, legL: { sole: [0.11, 0, 0.05], toe: [0.12, 0, 1], pole: [0.1, 0, 1] }, legR: { sole: [0.12, 0, -0.09], toe: [0.15, 0, 1], pole: [0.1, 0, 1] }, arms: { up: [0.10, -1, 0.10], world: true, bend: lerp(108, 6, s), fold: [lerp(-0.12, 0.05, s), 0, 1], thumb: [lerp(-0.2, -0.05, s), 1, lerp(0.3, 0.9, s)], noAuto: true, wrist: 0 } }, W = solve(pose), P = [0, 1.975, 0.645];
    return { pose, W, parts: [IDENT, T(0, 0.36 * s, 0), ...ropeEnds(W, P, 0.20), span([0, 0.12 + 14 * 0.036 + 0.1 + 0.36 * s, 0.80], [0, 2.10, 0.80])], flex: { triceps: s }, trace: W.gripL };
  }
});
def('db_row', {
  cam: { yaw: 58, pitch: 12 }, hi: { lats: 1, midBack: 1, biceps: .36, rearDelt: .36 }, side: 1,
  build(g) { flatBench(g, 0.46, -0.52, 0.66, 0.30, -0.14); g.part(1); dumbbell(g); },
  at(s) {
    const pose = { root: { pos: [0, 0.945, -0.02], pitch: 80, roll: 0 }, spine: { flex: -4, twist: lerp(-3, 5, s) }, neck: { flex: -18 }, legL: { sole: [0.20, 0, -0.08], toe: [0.25, 0, 1], pole: [0.2, 0, 1] }, legR: { dir: [0.10, -1, 0.02], bend: 90, pole: [0, 0, 1], point: 62 },
      armR: { grip: [0.14, 0.492, 0.545], thumb: [-1, 0, 0.1], pole: [0.5, 0.2, -1], poleWorld: true, wrist: 62, noAuto: true }, armL: { up: mix([0.06, -1, 0.10], [0.20, 0.16, -1], s), world: true, bend: lerp(8, 82, s), fold: mix([0, 0, 1], [0, -1, 0.1], Math.min(1, s * 1.6)), thumb: [0, 0, 1], prot: lerp(10, -12, s), noAuto: true } }, W = solve(pose);
    return { pose, W, parts: [IDENT, gripFrame(W, 'L')], flex: { biceps: s }, trace: W.gripL };
  }
});
def('db_rear_fly', {
  cam: { yaw: 126, pitch: 30 }, hi: { rearDelt: 1, midBack: .36 },
  build(g) { pair(g); },
  at(s) { const a = lerp(6, 84, s) * RAD; return hold({ root: { pos: [0, 0.865, -0.20], pitch: 74 }, spine: { flex: -2 }, neck: { flex: -14 }, legs: { sole: [0.13, 0, 0.0], toe: [0.18, 0, 1], pole: [0.12, 0.1, 1] }, arms: { up: [Math.sin(a), -Math.cos(a), 0.10], world: true, bend: 18, fold: [-Math.cos(a), -Math.sin(a), 0], thumb: [-0.1, 0, 1], prot: lerp(8, -8, s), noAuto: true } }); }
});
def('db_curl', {
  cam: { yaw: 34, pitch: 6 }, hi: { biceps: 1 },
  build(g) { pair(g); },
  at(s) { return hold({ root: { pos: [0, 0.955, 0], pitch: 0 }, legs: { sole: [0.12, 0, 0], toe: [0.2, 0, 1], pole: [0.1, 0, 1] }, arms: { up: [0.14, -1, lerp(0.0, 0.10, s)], world: true, bend: lerp(8, 128, s), fold: [0.08, 0, 1], thumb: [1, 0, lerp(0.35, 0, s)], noAuto: true } }, { flex: { biceps: s } }); }
});
def('goblet_squat', {
  cam: { yaw: 52, pitch: 8 }, hi: { quads: 1, glutes: .36 },
  build(g) { g.part(1); g.at(rotX(0)); dumbbell(g); g.at(null); },
  at(s) {
    const y = lerp(0.485, 0.955, s), z = lerp(-0.23, -0.01, s), p = lerp(24, 3, s), base = { root: { pos: [0, y, z], pitch: p }, spine: { flex: lerp(6, 0, s) }, neck: { flex: lerp(-14, 0, s) }, legs: { sole: [0.19, 0, 0], toe: [0.42, 0, 1], pole: [0.5, 0.1, 1] } };
    const C = solve(base)[B.chest], D = pt(C, [0, -0.01, 0.235]), M = chain(T(...D), frame([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]));
    const G = pt(C, [0.060, 0.030, 0.225]), pose = { ...base, arms: { grip: G, thumb: [-0.35, 0.8, -0.5], pole: [0.45, -1, 0.1], noAuto: true, prot: 4 } };
    return { pose, W: solve(pose), parts: [IDENT, M], flex: { quads: s, hams: 1 - s }, trace: D };
  }
});
def('db_rdl', {
  cam: { yaw: 68, pitch: 7 }, hi: { hams: 1, glutes: .36, lowerBack: .36 },
  build(g) { pair(g); },
  at(s) { const k = 1 - s; return hold({ root: { pos: [0, lerp(0.957, 0.885, k), lerp(0, -0.21, k)], pitch: lerp(1, 74, k) }, spine: { flex: lerp(0, -3, k) }, neck: { flex: lerp(0, -16, k) }, legs: { sole: [0.11, 0, 0], toe: [0.12, 0, 1], pole: [0.08, 0, 1] }, arms: { up: [lerp(0.16, 0.05, k), -1, lerp(0.16, -0.24, k)], world: true, bend: 6, fold: [0, 0, 1], thumb: [-1, 0, 0], noAuto: true } }, { flex: { hams: k } }); }
});
def('lying_leg_curl', {
  cam: { yaw: 66, pitch: 14 }, hi: { hams: 1 },
  build(g) {
    g.mat('pad').box([0, 0.585, 0.32], [0.40, 0.08, 0.86], 0.03, rotX(8 * RAD)); g.box([0, 0.595, -0.27], [0.40, 0.08, 0.34], 0.03, rotX(-8 * RAD)); g.mat('frame').beam([0, 0.50, 0.66], [0, 0.50, -0.42], 0.09, 0.08); g.beam([0, 0.05, 0.50], [0, 0.48, 0.50], 0.08, 0.08, 0.01, [0, 0, 1]); g.beam([0, 0.05, -0.20], [0, 0.48, -0.20], 0.08, 0.08, 0.01, [0, 0, 1]); g.beam([0, 0.04, 0.90], [0, 0.04, -0.52], 0.09, 0.06); g.beam([-0.28, 0.035, 0.86], [0.28, 0.035, 0.86], 0.08, 0.06); g.beam([-0.28, 0.035, -0.50], [0.28, 0.035, -0.50], 0.08, 0.06);
    g.mat('grip'); both(s => g.bar([[0, 0.46, 0.62], [s * 0.24, 0.46, 0.62], [s * 0.24, 0.42, 0.78]], 0.0165, 0.05));
    const W = solve(this.pose(60)), K = this.K = W.kneePosL; g.mat('frame').beam([0, 0.50, -0.38], [0.27, 0.52, -0.40], 0.06, 0.06); g.beam([0.27, 0.52, -0.40], [0.28, K[1], K[2]], 0.05, 0.05); g.mat('dark').tube([0.22, K[1], K[2]], [0.32, K[1], K[2]], 0.048, 22);
    g.part(1).mat('move').beam([0.225, 0, 0], [0.225, 0, 0.41], 0.045, 0.06); g.mat('steel').tube([0.23, 0, 0.395], [-0.19, 0, 0.395], 0.014); g.mat('pad').roller([-0.195, 0, 0.395], [0.195, 0, 0.395], 0.052); tower(g, 1.02, { liftPart: 2, h: 1.40 }); g.cable(3);
  },
  pose(b) { return { root: { pos: [0, 0.735, 0.06], pitch: 86 }, spine: { flex: 4 }, neck: { flex: -14 }, legs: { dir: [0.04, 0.035, -1], bend: b, pole: [0, -1, 0], point: 6 }, arms: { grip: [0.24, 0.432, 0.735], thumb: [0.35, -0.3, -0.9], pole: [0.9, 0.2, 0.4], noAuto: true } }; },
  at(s) {
    const pose = this.pose(lerp(6, 112, s)), W = solve(pose), K = W.kneePosL, A = W.anklePosL, sh = W[B.shinL], d = mad(A, [sh[2], sh[6], sh[10]], -0.085);
    return { pose, W, parts: [IDENT, aim([0, K[1], K[2]], [0, d[1], d[2]], [0, 1, -0.3]), T(0, 0.32 * s, 0), span([0, 0.12 + 13 * 0.036 + 0.1 + 0.32 * s, 1.02], [0, 1.36, 1.02])], flex: { hams: s, calves: s * .5 }, trace: A };
  }
});
def('leg_press_calf', {
  cam: { yaw: 74, pitch: 10 }, hi: { calves: 1 }, base: null,
  build(g) { MOVES.leg_press.build(g); },
  at(s) {
    const m = MOVES.leg_press, r = m.r(), n = [0, r[2], -r[1]], h = lerp(-20, 34, s), A = add(m.root, mul(r, 0.842)), up = mul(r, -1), q = rotX(0), ax = cross(up, n), th = h * RAD;
    const rot = v => { const c = Math.cos(th), q1 = Math.sin(th); return add(add(mul(v, c), mul(cross(ax, v), q1)), mul(ax, dot(ax, v) * (1 - c))); };
    const ball = sub(A, rot(add(mul(n, -0.125), mul(up, L.ankle)))), S = mad(ball, n, -0.125), O = mad(S, n, -(0.24 - 0.15)), M = frame([1, 0, 0], n, r, O);
    return { pose: { root: { pos: m.root, pitch: m.pitch }, neck: { flex: 16 }, legs: { sole: [0.13, S[1], S[2]], toe: [0.02, n[1], n[2]], up, heel: h, pole: [0.2, 0.85, -0.55] }, arms: { grip: [0.275, 0.478, 0.085], thumb: [0, 0.75, 1], pole: [0.6, -0.2, -1] } }, parts: [IDENT, M], flex: { calves: s }, trace: S };
  }
});
def('cable_crunch', {
  cam: { yaw: 78, pitch: 8 }, hi: { abs: 1 },
  build(g) { station(g, 0.86, 1.98, 0.76); g.part(0).mat('rubber').box([0, 0.02, -0.16], [0.62, 0.04, 0.80], 0.012); ropeParts(g, 2); g.cable(8); },
  at(s) {
    const pose = { root: { pos: [0, 0.545, -0.05], pitch: lerp(14, 30, s) }, spine: { flex: lerp(2, 62, s), share: [0.34, 0.38, 0.28] }, neck: { flex: lerp(6, 18, s) }, legs: { dir: [0.09, -1, 0.05], bend: 88, pole: [0, 0, 1], point: 58 }, arms: { up: [0.34, 0.02, 1], bend: 136, fold: [-0.35, 1, -0.2], thumb: [-0.25, 0.85, 0.45], noAuto: true, prot: 6 } }, W = solve(pose), P = [0, 1.975, 0.705];
    return { pose, W, parts: [IDENT, T(0, 0.34 * s, 0), ...ropeEnds(W, P, 0.22), span([0, 0.12 + 14 * 0.036 + 0.1 + 0.34 * s, 0.86], [0, 2.10, 0.86])], flex: {}, trace: W.gripL };
  }
});
def('bb_hip_thrust', {
  cam: { yaw: 34, pitch: 15 }, hi: { glutes: 1, hams: .36 }, Q: [0, 0.432, -0.40],
  body(s) { const p = lerp(-56, -91, s), R = rotX(p * RAD), c = [0, 0.345, -0.118]; return { p, R, root: sub(this.Q, dir(R, c)) }; },
  build(g) {
    g.mat('pad').box([0, 0.395, -0.55], [1.10, 0.085, 0.30], 0.032); g.mat('frame').beam([-0.48, 0.33, -0.55], [0.48, 0.33, -0.55], 0.07, 0.05); both(s => { g.beam([s * 0.40, 0.04, -0.55], [s * 0.40, 0.32, -0.55], 0.065, 0.065, 0.01, [0, 0, 1]); g.beam([s * 0.40, 0.028, -0.76], [s * 0.40, 0.028, -0.34], 0.07, 0.05); });
    g.part(1).mat('steel').tube([-0.98, 0, 0], [0.98, 0, 0], 0.0145); both(s => { g.tube([s * 0.68, 0, 0], [s * 0.99, 0, 0], 0.025, 18); g.lathe([[0, 0], [0.036, 0], [0.036, 0.022], [0, 0.022]], [s * 0.66, 0, 0], [s, 0, 0], 20); g.mat('plate').disc([s * 0.715, 0, 0], [1, 0, 0], 0.225, 0.052); g.mat('move').disc([s * 0.772, 0, 0], [1, 0, 0], 0.17, 0.034); g.mat('steel'); }); g.mat('pad').roller([-0.20, 0, 0], [0.20, 0, 0], 0.045);
  },
  at(s) {
    const b = this.body(s), P = add(b.root, dir(b.R, [0, -0.02, 0.150]));
    return { pose: { root: { pos: b.root, pitch: b.p }, spine: { flex: lerp(8, 0, s) }, neck: { flex: lerp(10, 34, s) }, legs: { sole: [0.17, 0, 0.36], toe: [0.25, 0, 1], pole: [0.28, 1, 0.3] }, arms: { grip: [0.335, P[1], P[2]], thumb: [-1, 0, 0], pole: [0.9, -0.2, -1], noAuto: true, wrist: 0 } }, parts: [IDENT, T(...P)], flex: { hams: s }, trace: P };
  }
});
