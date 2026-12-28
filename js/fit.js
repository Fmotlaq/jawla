// Frames an exercise so the athlete and everything that moves always stays in view.
import { add, sub, mul, mad, dot, pt, RAD } from './math3.js';
import { solve, B } from './body.js';
import { MOVES, buildMachine } from './moves.js';

const cache = {};
export function scene(id) {
  if (cache[id]) return cache[id];
  const m = MOVES[id], g = buildMachine(id), A = [], S = [], n = g.pos.length / 3, step = Math.max(1, Math.floor(n / 500));
  for (const s of [0, 0.5, 1]) {
    const f = m.at(s), W = f.W || solve(f.pose);
    A.push(pt(W[B.head], [0, 0.235, 0]), pt(W[B.head], [0, 0.1, 0.12]), pt(W[B.head], [0, 0.1, -0.12]), pt(W[B.chest], [0.24, 0.1, 0]), pt(W[B.chest], [-0.24, 0.1, 0]), pt(W[B.pelvis], [0.18, 0, -0.14]), pt(W[B.pelvis], [-0.18, 0, -0.14]));
    for (const k of ['L', 'R']) A.push(W['grip' + k], W['elbowPos' + k], W['kneePos' + k], pt(W[B['foot' + k]], [0, -0.09, 0.21]), pt(W[B['foot' + k]], [0, -0.09, -0.08]));
    for (let i = 0; i < n; i += step) { const p = g.inf[i * 4]; if (!p || !f.parts[p]) continue; const v = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], q = pt(f.parts[p], v); if (Math.abs(q[0]) < 4 && Math.abs(q[2]) < 4) A.push(q); }
  }
  for (let i = 0; i < n; i += step) if (!g.inf[i * 4]) S.push([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]);
  return cache[id] = { geo: g, A, S };
}
function solveFit(P, yaw, pitch, fov, aspect, m) {
  const y = yaw * RAD, p = pitch * RAD, f = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], r = [Math.cos(y), 0, -Math.sin(y)], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const ty = Math.tan(fov * RAD / 2), tx = ty * aspect; let T = [0, 0.9, 0], d = 4;
  for (let k = 0; k < 5; k++) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of P) { const v = sub(q, T), z = d - dot(v, f), a = dot(v, r) / z, b = dot(v, u) / z; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const w = 1 - m[0] - m[1], h = 1 - m[2] - m[3]; // margins as share of the frame: left, right, top, bottom
    const need = Math.max((x1 - x0) / (2 * tx * w), (y1 - y0) / (2 * ty * h));
    // centre the subject in the free part of the frame
    const cx = (x0 + x1) / 2 - need * 2 * tx * (m[0] - m[1]) / 2, cy = (y0 + y1) / 2 - need * 2 * ty * (m[3] - m[2]) / 2;
    T = add(T, add(mul(r, cx * d), mul(u, cy * d))); d *= need;
  }
  return { target: T, dist: d };
}
// Fit the athlete tightly; let the fixed frame of the machine use a little more room if it needs it.
export function fit(id, { yaw, pitch, fov = 30, aspect = 1, margin = [0.06, 0.06, 0.07, 0.07], loose = 1.16 } = {}) {
  const c = MOVES[id].cam, s = scene(id); yaw ??= c.yaw; pitch ??= c.pitch;
  const a = solveFit(s.A, yaw, pitch, fov, aspect, margin), all = solveFit(s.A.concat(s.S), yaw, pitch, fov, aspect, margin.map((x, i) => i > 1 ? x : x * 0.6)); // above and below, the machine stays clear of the words
  if (all.dist <= a.dist * loose) return { yaw, pitch, fov, ...all };
  const k = Math.min(1, (a.dist * loose - a.dist) / Math.max(1e-3, all.dist - a.dist));
  return { yaw, pitch, fov, dist: a.dist * loose, target: mad(a.target, sub(all.target, a.target), k) };
}
