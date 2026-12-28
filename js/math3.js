// Small 3D maths helpers. Vectors are [x,y,z]; rigid transforms are 12 numbers,
// row-major 3x4: [r00,r01,r02,tx, r10,r11,r12,ty, r20,r21,r22,tz].
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const RAD = Math.PI / 180;
export const orth = (v, n) => { const d = dot(v, n); return norm([v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d]); };

// Transform from basis columns x,y,z and origin o.
export const frame = (x, y, z, o) => [x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2]];
export const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export const mm = (A, B) => {
  const R = new Array(12);
  for (let r = 0; r < 3; r++) {
    const a = A[r * 4], b = A[r * 4 + 1], c = A[r * 4 + 2];
    R[r * 4] = a * B[0] + b * B[4] + c * B[8];
    R[r * 4 + 1] = a * B[1] + b * B[5] + c * B[9];
    R[r * 4 + 2] = a * B[2] + b * B[6] + c * B[10];
    R[r * 4 + 3] = a * B[3] + b * B[7] + c * B[11] + A[r * 4 + 3];
  }
  return R;
};
export const inv = A => { // rigid only
  const tx = A[3], ty = A[7], tz = A[11];
  return [A[0], A[4], A[8], -(A[0] * tx + A[4] * ty + A[8] * tz),
          A[1], A[5], A[9], -(A[1] * tx + A[5] * ty + A[9] * tz),
          A[2], A[6], A[10], -(A[2] * tx + A[6] * ty + A[10] * tz)];
};
export const pt = (A, p) => [A[0] * p[0] + A[1] * p[1] + A[2] * p[2] + A[3], A[4] * p[0] + A[5] * p[1] + A[6] * p[2] + A[7], A[8] * p[0] + A[9] * p[1] + A[10] * p[2] + A[11]];
export const dir = (A, p) => [A[0] * p[0] + A[1] * p[1] + A[2] * p[2], A[4] * p[0] + A[5] * p[1] + A[6] * p[2], A[8] * p[0] + A[9] * p[1] + A[10] * p[2]];
export const org = A => [A[3], A[7], A[11]];
export const col = (A, i) => [A[i], A[4 + i], A[8 + i]];
export const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const rotAxis = (k, a) => {
  const [x, y, z] = norm(k), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, 0, t * x * y + s * z, t * y * y + c, t * y * z - s * x, 0, t * x * z - s * y, t * y * z + s * x, t * z * z + c, 0];
};
export const euler = (ex, ey, ez) => mm(rotY(ey * RAD), mm(rotX(ex * RAD), rotZ(ez * RAD)));
export const chain = (...m) => m.reduce((a, b) => mm(a, b));
// A rigid transform as two quaternions (turn, then move), so joints bend like joints when transforms are blended.
export const dual = A => {
  const t = A[0] + A[5] + A[10]; let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (A[9] - A[6]) / s; y = (A[2] - A[8]) / s; z = (A[4] - A[1]) / s; }
  else if (A[0] > A[5] && A[0] > A[10]) { const s = Math.sqrt(1 + A[0] - A[5] - A[10]) * 2; w = (A[9] - A[6]) / s; x = s / 4; y = (A[1] + A[4]) / s; z = (A[2] + A[8]) / s; }
  else if (A[5] > A[10]) { const s = Math.sqrt(1 + A[5] - A[0] - A[10]) * 2; w = (A[2] - A[8]) / s; x = (A[1] + A[4]) / s; y = s / 4; z = (A[6] + A[9]) / s; }
  else { const s = Math.sqrt(1 + A[10] - A[0] - A[5]) * 2; w = (A[4] - A[1]) / s; x = (A[2] + A[8]) / s; y = (A[6] + A[9]) / s; z = s / 4; }
  const a = A[3] / 2, b = A[7] / 2, c = A[11] / 2;
  return [x, y, z, w, a * w + b * z - c * y, b * w + c * x - a * z, c * w + a * y - b * x, -(a * x + b * y + c * z)];
};
// Rotation about an axis that passes through a point.
export const pivot = (p, k, a) => chain(T(p[0], p[1], p[2]), rotAxis(k, a), T(-p[0], -p[1], -p[2]));
// Smallest rotation taking unit a to unit b, scaled by f.
export const swing = (a, b, f = 1) => {
  const k = cross(a, b), s = len(k), c = clamp(dot(a, b), -1, 1);
  if (s < 1e-6) return IDENT.slice();
  return rotAxis(k, Math.atan2(s, c) * f);
};
