// Geometry for gym equipment: rounded boxes, tubes, bent bars, plates, cables and weight stacks.
import { add, sub, mul, mad, dot, cross, len, norm, mix, clamp, frame, pt, dir, IDENT, mm, T, RAD, rotAxis, euler, chain } from './math3.js';

export const MAT = { frame: 0, dark: 1, pad: 2, steel: 3, grip: 4, stack: 5, move: 6, white: 7, skin: 8, shoe: 9, sole: 10, plate: 11, accent: 12, rubber: 13 };

export class Geo {
  constructor() { this.pos = []; this.nor = []; this.inf = []; this.idx = []; this.p = 0; this.m = 0; this.X = null; this.nParts = 1; }
  part(p) { this.p = p; this.nParts = Math.max(this.nParts, p + 1); return this; }
  mat(m) { this.m = MAT[m]; return this; }
  at(M) { this.X = M; return this; } // local transform applied to what follows
  v(p, n) { if (this.X) { p = pt(this.X, p); n = dir(this.X, n); } this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.inf.push(this.p, this.p, 0, this.m); return this.pos.length / 3 - 1; }
  // Box with rounded edges. c centre, s full size, r edge radius, R optional orientation.
  box(c, s, r = 0.008, R = IDENT) {
    const h = [s[0] / 2, s[1] / 2, s[2] / 2]; r = Math.min(r, h[0], h[1], h[2]);
    const g = a => { const q = h[a] - r, o = [-h[a], -h[a] + r * 0.42, -q, q, h[a] - r * 0.42, h[a]]; return o; };
    const G = [g(0), g(1), g(2)], C = add([0, 0, 0], c);
    for (let a = 0; a < 3; a++) for (const s1 of [-1, 1]) {
      const u = (a + 1) % 3, w = (a + 2) % 3, id = [];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const q = [0, 0, 0]; q[a] = s1 * h[a]; q[u] = G[u][i]; q[w] = G[w][j];
        const k = q.map((x, e) => clamp(x, -(h[e] - r), h[e] - r)), n = norm(sub(q, k)), p = mad(k, n, r);
        id.push(this.v(add(C, dir(R, p)), dir(R, n)));
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const A = id[i * 6 + j], B = id[i * 6 + j + 1], D = id[i * 6 + 6 + j], E = id[i * 6 + 7 + j]; s1 > 0 ? this.idx.push(A, D, E, A, E, B) : this.idx.push(A, E, D, A, B, E); }
    }
    return this;
  }
  // Rectangular bar from a to b.
  beam(a, b, w, h, r = 0.008, up = [0, 1, 0]) {
    const z = norm(sub(b, a)); let x = cross(up, z); if (len(x) < 1e-3) x = cross([1, 0, 0], z); x = norm(x); const y = cross(z, x);
    return this.box(mix(a, b, 0.5), [w, h, len(sub(b, a))], r, frame(x, y, z, [0, 0, 0]));
  }
  // Round bar through a list of points; corners are bent with radius f.
  bar(pts, r = 0.016, f = 0.05, seg = 12) {
    const P = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const A = norm(sub(pts[i - 1], pts[i])), B = norm(sub(pts[i + 1], pts[i])), ang = Math.acos(clamp(dot(A, B), -1, 1));
      const t = Math.min(f / Math.tan(ang / 2), len(sub(pts[i - 1], pts[i])) * 0.48, len(sub(pts[i + 1], pts[i])) * 0.48);
      const p0 = mad(pts[i], A, t), p2 = mad(pts[i], B, t);
      for (let k = 0; k <= 5; k++) { const u = k / 5; P.push(mix(mix(p0, pts[i], u), mix(pts[i], p2, u), u)); }
    }
    P.push(pts[pts.length - 1]);
    let t0 = norm(sub(P[1], P[0])), n = norm(Math.abs(t0[1]) < 0.9 ? cross([0, 1, 0], t0) : cross([1, 0, 0], t0));
    const rings = [];
    for (let i = 0; i < P.length; i++) {
      const t = norm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])); n = norm(sub(n, mul(t, dot(n, t)))); const b = cross(t, n), ring = [];
      for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, d = add(mul(n, Math.cos(a)), mul(b, Math.sin(a))); ring.push(this.v(mad(P[i], d, r), d)); }
      rings.push([ring, t]);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const a = rings[i][0][k], b = rings[i][0][(k + 1) % seg], c = rings[i + 1][0][k], d = rings[i + 1][0][(k + 1) % seg]; this.idx.push(a, b, d, a, d, c); }
    for (const [e, s] of [[0, -1], [rings.length - 1, 1]]) { const nn = mul(rings[e][1], s), c = this.v(P[e], nn), o = rings[e][0].map(i => { const p = this.pos.slice(i * 3, i * 3 + 3); const X = this.X; this.X = null; const q = this.v(p, X ? dir(X, nn) : nn); this.X = X; return q; }); for (let k = 0; k < seg; k++) this.idx.push(c, o[k], o[(k + 1) % seg]); }
    return this;
  }
  tube(a, b, r = 0.016, seg = 14) { return this.bar([a, b], r, 0, seg); }
  // Solid of revolution. prof: [[radius, along], ...] around axis through c.
  lathe(prof, c, axis = [1, 0, 0], seg = 28) {
    const y = norm(axis), x = norm(Math.abs(y[1]) < 0.9 ? cross([0, 1, 0], y) : cross([1, 0, 0], y)), z = cross(x, y);
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, h0] = prof[i], [r1, h1] = prof[i + 1], nr = h1 - h0, nh = r0 - r1, l = Math.hypot(nr, nh) || 1, a0 = [], a1 = [];
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, d = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), n = add(mul(d, nr / l), mul(y, nh / l)); a0.push(this.v(add(c, add(mul(d, r0), mul(y, h0))), n)); a1.push(this.v(add(c, add(mul(d, r1), mul(y, h1))), n)); }
      for (let k = 0; k < seg; k++) this.idx.push(a0[k], a0[k + 1], a1[k + 1], a0[k], a1[k + 1], a1[k]);
    }
    return this;
  }
  roller(a, b, r = 0.045) { // padded roller
    const d = sub(b, a), l = len(d), e = Math.min(0.02, r * 0.45);
    return this.lathe([[0, 0], [r - e, 0], [r - e * 0.3, e * 0.3], [r, e], [r, l - e], [r - e * 0.3, l - e * 0.3], [r - e, l], [0, l]], a, norm(d), 22);
  }
  disc(c, axis, r = 0.2, w = 0.045) { // weight plate
    const m = this.m, h = w / 2;
    this.lathe([[0.03, -h], [r * 0.42, -h], [r * 0.46, -h * 0.55], [r * 0.80, -h * 0.55], [r * 0.85, -h], [r - 0.008, -h], [r, -h + 0.008], [r, h - 0.008], [r - 0.008, h], [r * 0.85, h], [r * 0.80, h * 0.55], [r * 0.46, h * 0.55], [r * 0.42, h], [0.03, h]], c, axis, 36);
    this.m = MAT.steel; this.lathe([[0, -h - 0.004], [0.040, -h - 0.004], [0.040, h + 0.004], [0, h + 0.004]], c, axis, 20); this.m = m; return this;
  }
  wheel(c, axis, r = 0.05) { const m = this.m; this.m = MAT.dark; this.lathe([[0, -0.014], [r, -0.014], [r, -0.009], [r - 0.012, -0.002], [r - 0.012, 0.002], [r, 0.009], [r, 0.014], [0, 0.014]], c, axis, 24); this.m = MAT.steel; this.lathe([[0, -0.018], [0.014, -0.018], [0.014, 0.018], [0, 0.018]], c, axis, 14); this.m = m; return this; }
  // A straight cable is its own part: a unit rod stretched between two points each frame.
  cable(p, r = 0.0042) { this.part(p); this.m = MAT.dark; const X = this.X; this.X = null; this.lathe([[r, 0], [r, 1]], [0, 0, 0], [0, 1, 0], 8); this.X = X; return this; }
  // Weight stack: fixed plates, guide rods, and a lifted block (part `lift`).
  stack(o, lift, { n = 13, up = 5, w = 0.26, d = 0.13, th = 0.036, base = 0.12, h = 1.55, R = IDENT } = {}) {
    const X = this.X; this.X = X ? mm(X, chain(T(...o), R)) : chain(T(...o), R);
    this.part(0).mat('steel'); for (const s of [-1, 1]) this.tube([s * w * 0.33, base - 0.04, 0], [s * w * 0.33, h, 0], 0.0105, 10);
    this.mat('stack'); for (let i = 0; i < n - up; i++) this.box([0, base + th * (i + 0.5), 0], [w, th - 0.005, d], 0.005);
    this.part(lift); for (let i = n - up; i < n; i++) this.box([0, base + th * (i + 0.5), 0], [w, th - 0.005, d], 0.005);
    this.mat('steel').tube([0, base + th * n, 0], [0, base + th * n + 0.10, 0], 0.012, 10);
    this.mat('accent').tube([-w * 0.06, base + th * (n - up) + th * 0.5, d / 2], [-w * 0.06, base + th * (n - up) + th * 0.5, d / 2 + 0.035], 0.008, 8);
    this.X = X; this.part(0); return this;
  }
}
// Matrix that stretches the unit cable from a to b.
export const span = (a, b) => { const y = sub(b, a), l = len(y) || 1e-4, u = mul(y, 1 / l), x = norm(Math.abs(u[1]) < 0.95 ? cross([0, 1, 0], u) : cross([1, 0, 0], u)), z = cross(x, u); return frame(x, y, z, a); };
// Lever: local +Z points from the pivot to the target.
export const aim = (p, q, up = [0, 1, 0]) => { const z = norm(sub(q, p)); let x = cross(up, z); if (len(x) < 1e-3) x = [1, 0, 0]; x = norm(x); return frame(x, cross(z, x), z, p); };
