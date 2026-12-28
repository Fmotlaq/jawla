// The athlete: a skeleton, a set of soft muscle shapes, and the skin mesh built from them.
// Units are metres, Y is up, the athlete faces +Z, his left side is +X.
import { add, sub, mul, mad, dot, cross, len, norm, lerp, mix, clamp, smooth, RAD, orth, frame, IDENT, mm, inv, pt, dir, org, col, T, rotX, rotY, rotZ, rotAxis, euler, chain, swing } from './math3.js';

export const BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head',
  'clavL', 'deltL', 'upperL', 'elbowL', 'foreL', 'wristL', 'handL',
  'clavR', 'deltR', 'upperR', 'elbowR', 'foreR', 'wristR', 'handR',
  'hipL', 'thighL', 'kneeL', 'shinL', 'footL', 'toeL',
  'hipR', 'thighR', 'kneeR', 'shinR', 'footR', 'toeR'];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

// Muscle ids used for highlighting.
export const M = { none: 0, chest: 1, upperChest: 2, frontDelt: 3, sideDelt: 4, rearDelt: 5, traps: 6, midBack: 7, lats: 8, lowerBack: 9, biceps: 10, triceps: 11, forearm: 12, abs: 13, obliques: 14, glutes: 15, quads: 16, hams: 17, calves: 18, adductors: 19 };

export const L = { upper: 0.29, fore: 0.262, thigh: 0.43, shin: 0.425, ankle: 0.092 };
const GRIP = [0, -0.078, 0.022]; // centre of the handle inside the fist, in hand space

const J = {
  pelvis: [0, 0.965, 0], spine1: [0, 1.045, -0.012], spine2: [0, 1.17, -0.016], chest: [0, 1.295, -0.02], neck: [0, 1.492, -0.022], head: [0, 1.585, 0.002],
  clav: [0.022, 1.452, 0.0], shoulder: [0.183, 1.438, -0.012], hip: [0.092, 0.945, 0]
};

const side = (v, s) => [v[0] * s, v[1], v[2]];

// Build all bone matrices from a pose description.
export function solve(p) {
  const W = new Array(32);
  const root = p.root || {};
  let pel = chain(T(...(root.pos || J.pelvis)), rotY((root.yaw || 0) * RAD), rotX((root.pitch || 0) * RAD), rotZ((root.roll || 0) * RAD));
  W[B.pelvis] = pel;
  const sp = p.spine || {}; // degrees: flex (+ forward), side, twist
  const f = sp.flex || 0, sd = sp.side || 0, tw = sp.twist || 0, share = sp.share || [0.3, 0.38, 0.32];
  const step = (parent, a, b, k) => chain(parent, T(...sub(b, a)), rotX(f * k * RAD), rotZ(sd * k * RAD), rotY(tw * k * RAD));
  W[B.spine1] = step(pel, J.pelvis, J.spine1, share[0]);
  W[B.spine2] = step(W[B.spine1], J.spine1, J.spine2, share[1]);
  W[B.chest] = step(W[B.spine2], J.spine2, J.chest, share[2]);
  const n = p.neck || {};
  const nk = m => chain(rotX((n.flex || 0) * 0.5 * RAD), rotY((n.turn || 0) * 0.5 * RAD), rotZ((n.side || 0) * 0.5 * RAD));
  W[B.neck] = chain(W[B.chest], T(...sub(J.neck, J.chest)), nk());
  W[B.head] = chain(W[B.neck], T(...sub(J.head, J.neck)), nk());
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R';
    arm(W, p, s, S);
    leg(W, p, s, S);
  }
  return W;
}

function arm(W, p, s, S) {
  const a = Object.assign({}, p.arms, p['arm' + S]);
  const chest = W[B.chest];
  const toW = v => dir(chest, v);
  // First guess of where the elbow goes decides how much the shoulder blade follows.
  const cl0 = chain(chest, T(...sub(side(J.clav, s), J.chest)));
  const shLocal = side(sub(J.shoulder, J.clav), s);
  let clav = cl0, sh = pt(clav, shLocal), E, Wr, grip, upDir, foreDir, handX;
  const elev = a.elev || 0, prot = a.prot || 0; // degrees added by the exercise
  for (let pass = 0; pass < 3; pass++) {
    const r = armChain(a, s, sh, toW, chest);
    ({ E, Wr, upDir, foreDir, handX, grip } = r);
    const local = dir(inv(chest), upDir);
    const lift = clamp(Math.asin(clamp(local[1], -1, 1)) / RAD + 90 - 40, 0, 140); // humerus above ~40deg
    const auto = (a.noAuto ? 0 : lift * 0.2);
    const fwd = a.noAuto ? 0 : clamp(local[2], -1, 1) * 6;
    clav = chain(cl0, rotZ(s * (auto + elev) * RAD), rotY(-s * (prot + fwd) * RAD));
    sh = pt(clav, shLocal);
  }
  W[B['clav' + S]] = clav;
  const u = upDir, fr = foreDir;               // unit, proximal to distal
  const bend = Math.acos(clamp(dot(u, fr), -1, 1));
  let zu;
  if (bend > 0.06) zu = norm(sub(fr, mul(u, dot(fr, u)))); else zu = orth(mul(armPole(a, s, toW), -1), u);
  const yu = mul(u, -1), xu = cross(yu, zu);
  W[B['upper' + S]] = frame(xu, yu, zu, sh);
  const yf = mul(fr, -1), zf = cross(xu, yf);
  W[B['fore' + S]] = frame(xu, yf, zf, E);
  const ye = norm(add(yu, yf)), ze = cross(xu, ye);
  W[B['elbow' + S]] = frame(xu, ye, ze, E);
  // Shoulder cap follows the arm half of the way so it never collapses.
  const ry = norm([-0.643 * s, 0.766, 0]), rz = [0, 0, 1], restF = frame(cross(ry, rz), ry, rz, [0, 0, 0]);
  const now = mm(inv(clav), W[B['upper' + S]]);
  const dw = mm(clav, mm(partTurn(mm(now, inv(restF)), 0.5), restF)), o = sh;
  W[B['delt' + S]] = [dw[0], dw[1], dw[2], o[0], dw[4], dw[5], dw[6], o[1], dw[8], dw[9], dw[10], o[2]];
  // Hand and the turned end of the forearm.
  const hx = mul(handX, 1);
  const H = handFrame(a, s, hx, fr);
  W[B['hand' + S]] = frame(H.x, H.y, H.z, Wr);
  const wx = orth(H.x, yf), wz = cross(wx, yf);
  W[B['wrist' + S]] = frame(wx, yf, wz, E);
  W['grip' + S] = add(Wr, add(mul(H.y, GRIP[1]), mul(H.z, GRIP[2])));
  W['elbowPos' + S] = E; W['shoulderPos' + S] = sh; W['wristPos' + S] = Wr;
}
// A fraction of a rotation, about its own axis.
function partTurn(R, f) {
  const c = clamp((R[0] + R[5] + R[10] - 1) / 2, -1, 1), a = Math.acos(c);
  let k = [R[9] - R[6], R[2] - R[8], R[4] - R[1]];
  if (len(k) < 1e-4) return a < 1 ? IDENT.slice() : rotAxis([Math.sqrt(Math.max(0, (R[0] + 1) / 2)), Math.sqrt(Math.max(0, (R[5] + 1) / 2)), Math.sqrt(Math.max(0, (R[10] + 1) / 2))], a * f);
  return rotAxis(k, a * f);
}
const armPole = (a, s, toW) => { const q = a.pole || [0.3, -0.6, -0.7]; const v = [q[0] * s, q[1], q[2]]; return norm(a.poleWorld ? v : toW(v)); };

function handFrame(a, s, thumb, fr) {
  // thumb: world direction from little finger to thumb along the handle.
  const x = mul(thumb, s);
  let y = mul(orth(fr, x), -1), z = cross(x, y);
  const w = (a.wrist || 0) * RAD; // + = wrist extended (knuckles back)
  if (w) { const c = Math.cos(w), q = Math.sin(w); const y2 = add(mul(y, c), mul(z, q)), z2 = sub(mul(z, c), mul(y, q)); y = y2; z = z2; }
  return { x, y, z };
}

function armChain(a, s, sh, toW, chest) {
  const flip = v => [v[0] * s, v[1], v[2]];
  if (a.grip) { // inverse kinematics to a handle
    const G = a.gripAbs ? a.grip : flip(a.grip);
    const thumb = norm(a.gripAbs ? a.thumb : flip(a.thumb));
    let fr = norm(sub(G, sh)), E, Wr;
    const pole = armPole(a, s, toW);
    for (let i = 0; i < 18; i++) {
      const H = handFrame(a, s, thumb, fr);
      Wr = sub(G, add(mul(H.y, GRIP[1]), mul(H.z, GRIP[2])));
      E = ik(sh, Wr, L.upper, L.fore, pole);
      fr = norm(mix(fr, norm(sub(Wr, E)), i < 12 ? 0.6 : 1));
    }
    // If the target is out of reach keep bone lengths true.
    const u = norm(sub(E, sh));
    Wr = mad(E, fr, L.fore);
    return { E, Wr, upDir: u, foreDir: fr, handX: thumb, grip: G };
  }
  // forward kinematics: upper-arm direction, elbow angle, plane given by pole
  const U = a.world ? norm(flip(a.up || [0.25, -1, 0])) : norm(toW(flip(a.up || [0.25, -1, 0])));
  const pole = a.fold ? norm(a.world ? flip(a.fold) : toW(flip(a.fold))) : mul(armPole(a, s, toW), -1);
  const E = mad(sh, U, L.upper);
  const z = orth(pole, U), b = (a.bend || 0) * RAD;
  const fr = norm(add(mul(U, Math.cos(b)), mul(z, Math.sin(b))));
  const Wr = mad(E, fr, L.fore);
  let thumb;
  if (a.thumb) thumb = orth(a.world ? flip(a.thumb) : toW(flip(a.thumb)), fr);
  else { const x = cross(mul(U, -1), z); const pr = (a.pron ?? 0) * RAD; const xf = x, zf = cross(xf, mul(fr, -1)); thumb = mul(add(mul(xf, Math.cos(pr)), mul(zf, Math.sin(pr))), s); }
  return { E, Wr, upDir: U, foreDir: fr, handX: thumb };
}

// Two-bone solver: returns the middle joint.
export function ik(A, C, a, b, pole) {
  const d0 = sub(C, A); let d = len(d0); const n = norm(d0);
  d = clamp(d, Math.abs(a - b) + 1e-4, (a + b) * 0.9995);
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  return add(mad(A, n, x), mul(orth(pole, n), h));
}

function leg(W, p, s, S) {
  const l = Object.assign({}, p.legs, p['leg' + S]);
  const pel = W[B.pelvis];
  const H = pt(pel, side(sub(J.hip, J.pelvis), s));
  const flip = v => [v[0] * s, v[1], v[2]];
  let K, A, u, fr, fz, fy;
  const toe = l.toe ? norm(flip(l.toe)) : null, upv = l.up ? norm(flip(l.up)) : null;
  if (l.sole) { // foot planted: position under the ankle on the sole surface
    const up = upv || [0, 1, 0];
    const tz = orth(toe || [0.12 * s, 0, 1], up);
    A = mad(flip(l.sole), up, L.ankle);
    if (l.heel) { // rotate about the ball of the foot (heel raise, degrees)
      const ball = add(mad(flip(l.sole), tz, 0.125), mul(up, 0.0));
      const q = rotAxis(cross(up, tz), l.heel * RAD); // positive lifts the heel
      A = add(ball, dir(q, sub(A, ball))); fz = dir(q, tz); fy = dir(q, up);
    } else { fz = tz; fy = up; }
    const pole = norm(flip(l.pole || [0.12, 0.1, 1]));
    K = ik(H, A, L.thigh, L.shin, pole);
    u = norm(sub(K, H)); fr = norm(sub(A, K)); A = mad(K, fr, L.shin);
    l._pole = pole;
  } else { // forward kinematics in world space
    u = norm(flip(l.dir || [0.08, -1, 0]));
    const pole = norm(flip(l.pole || [0.05, 0, 1]));
    const z = orth(pole, u), b = (l.bend || 0) * RAD;
    K = mad(H, u, L.thigh);
    fr = norm(sub(mul(u, Math.cos(b)), mul(z, Math.sin(b))));
    A = mad(K, fr, L.shin); l._pole = pole;
  }
  const bend = Math.acos(clamp(dot(u, fr), -1, 1));
  let z = orth(l._pole, u);
  if (bend > 0.12) z = norm(sub(mul(u, dot(fr, u)), fr));
  const y = mul(u, -1), x = cross(y, z);
  W[B['thigh' + S]] = frame(x, y, z, H);
  const ys = mul(fr, -1), zs = cross(x, ys);
  W[B['shin' + S]] = frame(x, ys, zs, K);
  const yk = norm(add(y, ys));
  W[B['knee' + S]] = frame(x, yk, cross(x, yk), K);
  // hip helper: half-way between the pelvis and the thigh
  const uP = dir(inv(pel), u), sw = swing([0, -1, 0], uP, 0.5), hm = mm(pel, sw);
  W[B['hip' + S]] = [hm[0], hm[1], hm[2], H[0], hm[4], hm[5], hm[6], H[1], hm[8], hm[9], hm[10], H[2]];
  if (!fz) { // free foot: angle against the shin, 0 = right angle, + = pointed
    const a = (l.point ?? 10) * RAD;
    fz = norm(sub(mul(zs, Math.cos(a)), mul(ys, Math.sin(a)))); fy = norm(add(mul(ys, Math.cos(a)), mul(zs, Math.sin(a))));
  }
  const fx = cross(fy, fz);
  W[B['foot' + S]] = frame(fx, fy, fz, A);
  const toeO = add(A, add(mul(fy, -0.075), mul(fz, 0.125)));
  const tb = (l.toeBend ?? (l.heel || 0)) * RAD; // toes stay flat when the heel lifts
  const q = rotAxis(fx, -tb);
  W[B['toe' + S]] = frame(fx, dir(q, fy), dir(q, fz), toeO);
  W['kneePos' + S] = K; W['anklePos' + S] = A; W['hipPos' + S] = H;
}

// Rest pose the skin is modelled in: arms and legs held away from the body.
export const REST = {
  root: { pos: J.pelvis }, arms: { up: [0.643, -0.766, 0], bend: 14, fold: [0, 0, 1], pron: 20, noAuto: true },
  legs: { dir: [0.115, -1, 0], bend: 5, pole: [0, 0, 1], point: 0 }
};
export const R0 = solve(REST);
const R0i = BONES.map((_, i) => inv(R0[i]));

/* ------------------------------------------------------------------ shapes */
// Body regions, as bits. A skin vertex only blends with shapes its region can see, so an arm
// hanging beside the trunk stays an arm, while the armpit still blends smoothly.
const T_ = 1, AL = 2, AR = 4, LL = 8, LR = 16, TL = 32, TR = 64, SL = 128, SR = 256;
const P = [];
function put(bone, muscle, c, r, rot, vis, region, opt) {
  const R = euler(...(rot || [0, 0, 0]));
  P.push({ bone: B[bone], muscle, c, r, R, vis, region, opt: opt || 0 });
}
const mirrorBits = v => (v & (T_)) | (v & AL ? AR : 0) | (v & LL ? LR : 0) | (v & TL ? TR : 0) | (v & SL ? SR : 0);
// Shape on a trunk bone, given in rest-pose world position; mirrored when x is not 0.
function trunk(bone, muscle, c, r, rot, vis = T_, opt) {
  const both = Math.abs(c[0]) > 1e-6;
  for (const s of both ? [1, -1] : [1]) {
    const b = bone.replace('*', s > 0 ? 'L' : 'R');
    const loc = pt(R0i[B[b]], side(c, s));
    let v = !both ? vis | mirrorBits(vis) : s > 0 ? vis : mirrorBits(vis);
    const e = rot || [0, 0, 0];
    put(b, muscle, loc, r, [e[0], e[1] * s, e[2] * s], v | T_ | TL | TR, T_, opt);
  }
}
// Shape on a limb bone in that bone's own space (left side), mirrored to the right.
function limb(bone, muscle, c, r, rot, vis, region, opt) {
  const e = rot || [0, 0, 0];
  put(bone + 'L', muscle, c, r, e, vis, region, opt);
  put(bone + 'R', muscle, side(c, -1), r, [e[0], -e[1], -e[2]], mirrorBits(vis), mirrorBits(region), opt);
}
const U = T_ | SL, D = T_ | LL, DELT = T_ | TL | SL | AL, UP = TL | SL | AL;

// Trunk
trunk('chest', 0, [0, 1.300, -0.012], [0.140, 0.175, 0.096], null, U);
trunk('chest', 0, [0, 1.408, -0.022], [0.152, 0.072, 0.074], null, U);
trunk('clav*', M.traps, [0.112, 1.456, -0.020], [0.082, 0.028, 0.038], [0, 0, -8], U);
trunk('chest', M.chest, [0.074, 1.332, 0.0675], [0.072, 0.051, 0.0245], [-7, 18, 3], U);
trunk('chest', M.chest, [0.047, 1.302, 0.0695], [0.040, 0.0240, 0.0195], [-3, 10, -5], T_);
trunk('chest', M.chest, [0.121, 1.341, 0.0525], [0.052, 0.0505, 0.0295], [-4, 38, 12], U);
trunk('chest', M.upperChest, [0.080, 1.390, 0.058], [0.076, 0.038, 0.027], [-18, 20, -8], U);
trunk('chest', M.chest, [0, 1.342, 0.0595], [0.022, 0.064, 0.0165], [-6, 0, 0], T_);
trunk('chest', 0, [0.050, 1.268, 0.052], [0.050, 0.032, 0.022], [8, 14, 0], T_);
trunk('chest', 0, [0, 1.412, 0.036], [0.046, 0.046, 0.024], [-14, 0, 0], U);
trunk('spine1', 0, [0, 1.030, -0.004], [0.131, 0.056, 0.082], null, D);
trunk('chest', M.lats, [0.138, 1.290, -0.046], [0.044, 0.108, 0.060], [0, 0, -9], U);
trunk('spine2', M.lats, [0.098, 1.175, -0.052], [0.046, 0.090, 0.043], [0, 0, -16], T_);
trunk('chest', M.midBack, [0.052, 1.335, -0.090], [0.044, 0.078, 0.026], [6, 0, -6], T_);
trunk('clav*', M.midBack, [0.110, 1.370, -0.079], [0.052, 0.050, 0.029], [0, 0, 20], U);
trunk('clav*', M.traps, [0.058, 1.486, -0.030], [0.068, 0.040, 0.036], [0, 0, -26], U);
trunk('chest', M.traps, [0.027, 1.430, -0.073], [0.036, 0.078, 0.029], [10, 0, 0], T_);
trunk('spine1', M.lowerBack, [0.034, 1.090, -0.074], [0.026, 0.115, 0.027], [-3, 0, 0], T_);
trunk('spine1', 0, [0, 1.100, -0.002], [0.120, 0.135, 0.080], null, T_);
trunk('spine2', 0, [0, 1.200, -0.006], [0.128, 0.090, 0.086], null, T_);
trunk('spine2', M.abs, [0.033, 1.224, 0.075], [0.030, 0.029, 0.021], [-6, 8, 0], T_);
trunk('spine2', M.abs, [0.033, 1.162, 0.077], [0.030, 0.028, 0.021], [0, 8, 0], T_);
trunk('spine1', M.abs, [0.033, 1.101, 0.075], [0.030, 0.029, 0.021], [2, 8, 0], T_);
trunk('spine1', M.abs, [0.029, 1.026, 0.070], [0.029, 0.048, 0.019], [4, 6, 6], D);
trunk('spine1', M.obliques, [0.100, 1.085, 0.018], [0.036, 0.088, 0.054], [0, 0, 3], D);
trunk('pelvis', 0, [0, 0.955, -0.004], [0.140, 0.092, 0.086], null, D);
trunk('pelvis', 0, [0, 0.888, 0.012], [0.050, 0.050, 0.054], null, D);
trunk('hip*', M.glutes, [0.080, 0.902, -0.064], [0.077, 0.090, 0.068], [0, 10, 0], D);
trunk('pelvis', M.glutes, [0.106, 0.952, -0.030], [0.049, 0.056, 0.058], null, D);
// Neck and head
trunk('neck', 0, [0, 1.535, -0.008], [0.051, 0.085, 0.053], null, T_);
trunk('neck', M.traps, [0.032, 1.525, -0.034], [0.032, 0.062, 0.025], [0, 0, -16], T_);
trunk('neck', 0, [0.026, 1.520, 0.020], [0.013, 0.062, 0.013], [-16, 0, 18], T_);
trunk('head', 0, [0, 1.716, -0.008], [0.073, 0.086, 0.091], null, T_);
trunk('head', 0, [0, 1.668, 0.022], [0.060, 0.082, 0.064], null, T_);
trunk('head', 0, [0, 1.606, 0.050], [0.034, 0.022, 0.026], null, T_);
trunk('head', 0, [0, 1.676, 0.079], [0.013, 0.032, 0.012], [-10, 0, 0], T_);
trunk('head', 0, [0.074, 1.678, -0.006], [0.010, 0.029, 0.018], [0, 20, 0], T_);
trunk('head', 0, [0.042, 1.630, 0.014], [0.026, 0.028, 0.042], null, T_);
// Arms
limb('delt', M.sideDelt, [0.000, -0.012, 0], [0.047, 0.046, 0.047], null, DELT, AL);
limb('delt', M.sideDelt, [0.024, -0.030, 0.000], [0.036, 0.054, 0.046], null, DELT, AL);
limb('delt', M.frontDelt, [-0.002, -0.030, 0.030], [0.034, 0.056, 0.029], [6, 0, 0], DELT, AL);
limb('delt', M.rearDelt, [0.000, -0.030, -0.032], [0.034, 0.056, 0.028], [-6, 0, 0], DELT, AL);
limb('upper', M.sideDelt, [0.022, -0.078, 0.000], [0.030, 0.064, 0.038], [0, 0, 5], UP, AL);
limb('upper', M.frontDelt, [0.004, -0.070, 0.026], [0.030, 0.060, 0.026], [5, 0, 0], UP, AL);
limb('upper', M.rearDelt, [0.004, -0.070, -0.028], [0.030, 0.058, 0.025], [-5, 0, 0], UP, AL);
limb('upper', 0, [0, -0.150, 0], [0.032, 0.150, 0.036], null, UP, AL);
limb('upper', M.biceps, [0.000, -0.170, 0.027], [0.036, 0.088, 0.033], null, UP, AL, 1);
limb('upper', M.biceps, [0.019, -0.222, 0.010], [0.023, 0.056, 0.026], null, UP, AL);
limb('upper', M.triceps, [-0.018, -0.140, -0.028], [0.031, 0.096, 0.030], null, UP, AL, 2);
limb('upper', M.triceps, [0.020, -0.132, -0.026], [0.029, 0.084, 0.030], null, UP, AL, 2);
limb('upper', M.triceps, [0, -0.222, -0.019], [0.028, 0.058, 0.020], null, UP, AL);
limb('elbow', 0, [0, 0, -0.004], [0.035, 0.036, 0.034], null, AL, AL);
limb('fore', M.forearm, [0.018, -0.070, 0.008], [0.030, 0.086, 0.029], [0, 0, 5], AL, AL);
limb('fore', M.forearm, [-0.014, -0.076, 0.004], [0.029, 0.086, 0.030], [0, 0, -5], AL, AL);
limb('wrist', 0, [0, -0.165, 0], [0.025, 0.092, 0.020], null, AL, AL);
limb('wrist', 0, [0, -0.246, 0], [0.025, 0.034, 0.018], null, AL, AL);
// Legs
limb('thigh', 0, [0, -0.160, 0], [0.067, 0.200, 0.067], null, D, LL);
limb('thigh', M.quads, [0.002, -0.185, 0.044], [0.041, 0.165, 0.036], null, D, LL, 3);
limb('thigh', M.quads, [0.044, -0.212, 0.012], [0.034, 0.158, 0.046], [0, 0, -3], LL, LL, 3);
limb('thigh', M.quads, [-0.031, -0.308, 0.028], [0.031, 0.074, 0.035], [0, 0, 6], LL, LL, 3);
limb('thigh', M.quads, [0.031, -0.320, 0.025], [0.026, 0.074, 0.032], [0, 0, -6], LL, LL, 3);
limb('thigh', M.hams, [0.025, -0.225, -0.041], [0.032, 0.158, 0.033], null, D, LL, 4);
limb('thigh', M.hams, [-0.023, -0.225, -0.041], [0.032, 0.158, 0.033], null, D, LL, 4);
limb('thigh', M.adductors, [-0.036, -0.095, -0.004], [0.034, 0.110, 0.050], null, D, LL);
limb('knee', 0, [0, 0, 0.000], [0.046, 0.052, 0.047], null, LL, LL);
limb('knee', 0, [0, 0.002, 0.036], [0.027, 0.034, 0.015], null, LL, LL);
limb('shin', 0, [0, -0.170, 0.004], [0.035, 0.190, 0.037], null, LL, LL);
limb('shin', M.calves, [-0.022, -0.122, -0.032], [0.033, 0.104, 0.034], [2, 0, 3], LL, LL, 5);
limb('shin', M.calves, [0.022, -0.112, -0.030], [0.031, 0.096, 0.032], [2, 0, -3], LL, LL, 5);
limb('shin', M.calves, [0, -0.225, -0.017], [0.032, 0.090, 0.026], null, LL, LL);
limb('shin', 0, [0.012, -0.140, 0.022], [0.023, 0.120, 0.018], null, LL, LL);
limb('shin', 0, [0, -0.385, -0.002], [0.028, 0.070, 0.032], null, LL, LL);

P.sort((a, b) => a.bone - b.bone);
export const PRIMS = P;
export const K = 0.0105; // blend softness

// Rows of the affine map that turns a shape into a unit sphere, in bone space.
export function primRows(q, sx = 1, sy = 1) {
  const R = q.R, r = [q.r[0] * sx, q.r[1] * sy, q.r[2] * sx], c = q.c, o = [];
  for (let i = 0; i < 3; i++) {
    const a = R[i] / r[i], b = R[4 + i] / r[i], d = R[8 + i] / r[i]; // transpose of R, scaled
    o.push(a, b, d, -(a * c[0] + b * c[1] + d * c[2]));
  }
  return o;
}
const primW = P.map(q => { // rest-pose world space version, used while modelling
  const m = primRows(q), I = R0i[q.bone], o = [];
  for (let i = 0; i < 3; i++) {
    const a = m[i * 4], b = m[i * 4 + 1], c = m[i * 4 + 2], d = m[i * 4 + 3];
    o.push(a * I[0] + b * I[4] + c * I[8], a * I[1] + b * I[5] + c * I[9], a * I[2] + b * I[6] + c * I[10], a * I[3] + b * I[7] + c * I[11] + d);
  }
  return o;
});
const near = (m, x, y, z, out) => {
  const a = m[0] * x + m[1] * y + m[2] * z + m[3], b = m[4] * x + m[5] * y + m[6] * z + m[7], c = m[8] * x + m[9] * y + m[10] * z + m[11];
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const gx = m[0] * a + m[4] * b + m[8] * c, gy = m[1] * a + m[5] * b + m[9] * c, gz = m[2] * a + m[6] * b + m[10] * c;
  const k1 = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1e-5;
  if (out) { out[0] = gx / k1; out[1] = gy / k1; out[2] = gz / k1; }
  return k0 * (k0 - 1) / k1;
};
const g3 = [0, 0, 0];
function field(x, y, z, grad) {
  let S = 0, gx = 0, gy = 0, gz = 0;
  for (let i = 0; i < primW.length; i++) {
    const d = near(primW[i], x, y, z, grad ? g3 : null);
    if (d > 0.14) continue;
    const w = Math.exp(-d / K); S += w;
    if (grad) { gx += w * g3[0]; gy += w * g3[1]; gz += w * g3[2]; }
  }
  if (grad) { const l = Math.hypot(gx, gy, gz) || 1; grad[0] = gx / l; grad[1] = gy / l; grad[2] = gz / l; }
  return S > 0 ? -K * Math.log(S) : 0.1;
}

// Surface nets over any distance field.
export const restField = (x, y, z) => field(x, y, z);
export function surfaceNets(f, lo, hi, h, relax = 4, keepQuads = false) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    const s = (a, b, d) => v[at(i + a, j + b, k + d)];
    const edge = (a, b, d, e, g, l) => { const p = s(a, b, d), q = s(e, g, l); if ((p < 0) !== (q < 0)) { const t = p / (p - q); sx += a + (e - a) * t; sy += b + (g - b) * t; sz += d + (l - d) * t; c++; } };
    edge(0, 0, 0, 1, 0, 0); edge(0, 1, 0, 1, 1, 0); edge(0, 0, 1, 1, 0, 1); edge(0, 1, 1, 1, 1, 1);
    edge(0, 0, 0, 0, 1, 0); edge(1, 0, 0, 1, 1, 0); edge(0, 0, 1, 0, 1, 1); edge(1, 0, 1, 1, 1, 1);
    edge(0, 0, 0, 0, 0, 1); edge(1, 0, 0, 1, 0, 1); edge(0, 1, 0, 0, 1, 1); edge(1, 1, 0, 1, 1, 1);
    if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h); }
  }
  const quads = [];
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; quads.push(f ? [a, b, c, d] : [d, c, b, a]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = v[at(i, j, k)] < 0;
    if (o !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o);
    if (o !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o);
    if (o !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o);
  }
  const P3 = Float32Array.from(pos), nb = Array.from({ length: P3.length / 3 }, () => []);
  for (const q of quads) for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; if (!nb[a].includes(b)) nb[a].push(b); if (!nb[b].includes(a)) nb[b].push(a); }
  const g = [0, 0, 0];
  const G = (x, y, z) => { const e = 1e-3, d = f(x, y, z); g[0] = f(x + e, y, z) - d; g[1] = f(x, y + e, z) - d; g[2] = f(x, y, z + e) - d; const l = Math.hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return d; };
  for (let r = 0; r < relax; r++) {
    const Q = P3.slice();
    for (let i = 0; i < nb.length; i++) {
      if (!nb[i].length) continue;
      let x = 0, y = 0, z = 0; for (const b of nb[i]) { x += Q[b * 3]; y += Q[b * 3 + 1]; z += Q[b * 3 + 2]; }
      const m = nb[i].length; x = Q[i * 3] * 0.45 + x / m * 0.55; y = Q[i * 3 + 1] * 0.45 + y / m * 0.55; z = Q[i * 3 + 2] * 0.45 + z / m * 0.55;
      for (let t = 0; t < 2; t++) { const d = G(x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
      P3[i * 3] = x; P3[i * 3 + 1] = y; P3[i * 3 + 2] = z;
    }
  }
  const nor = new Float32Array(P3.length);
  for (let i = 0; i < nb.length; i++) { G(P3[i * 3], P3[i * 3 + 1], P3[i * 3 + 2]); nor[i * 3] = g[0]; nor[i * 3 + 1] = g[1]; nor[i * 3 + 2] = g[2]; }
  const idx = new Uint32Array(quads.length * 6); let o = 0;
  const D = (a, b) => (P3[a * 3] - P3[b * 3]) ** 2 + (P3[a * 3 + 1] - P3[b * 3 + 1]) ** 2 + (P3[a * 3 + 2] - P3[b * 3 + 2]) ** 2;
  for (const [a, b, c, d] of quads) { if (D(a, c) < D(b, d)) idx.set([a, b, c, a, c, d], o); else idx.set([a, b, d, b, c, d], o); o += 6; }
  return keepQuads ? { pos: P3, nor, idx, quads } : { pos: P3, nor, idx };
}

export function buildSkin(h = 0.0125) {
  return surfaceNets((x, y, z) => field(x, y, z), [-0.62, 0.07, -0.2], [0.62, 1.84, 0.2], h, 5);
}
// Bone weights, muscle labels and region for every skin vertex.
export function bindSkin(pos) {
  const n = pos.length / 3, bone = new Uint8Array(n * 4), wt = new Float32Array(n * 4), mus = new Float32Array(n * 4);
  const acc = new Float32Array(32), ma = new Float32Array(20), rg = {};
  for (let i = 0; i < n; i++) {
    acc.fill(0); ma.fill(0); let best = 1e9, reg = T_;
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let j = 0; j < P.length; j++) {
      const d = near(primW[j], x, y, z), q = P[j];
      acc[q.bone] += Math.exp(-d / 0.022); ma[q.muscle] += Math.exp(-d / 0.0045);
      if (d < best) { best = d; reg = q.region; }
    }
    if (reg === T_) for (const b of ['L', 'R']) { acc[B['upper' + b]] = 0; acc[B['delt' + b]] *= y > 1.45 ? 0.6 : 0.12; }
    const o = [...acc.keys()].sort((a, b) => acc[b] - acc[a]).slice(0, 4); let s = 0; for (const b of o) s += acc[b];
    o.forEach((b, k) => { bone[i * 4 + k] = b; wt[i * 4 + k] = acc[b] / s; });
    const m = [...ma.keys()].sort((a, b) => ma[b] - ma[a]); const a = ma[m[0]], b = ma[m[1]];
    mus[i * 4] = m[0]; mus[i * 4 + 1] = m[1]; mus[i * 4 + 2] = b / (a + b); if (reg === T_ && y > 1.2 && y < 1.5 && Math.abs(x) > 0.1) reg = x > 0 ? TL : TR;
    if (reg === AL || reg === AR) { const s = x > 0 ? 1 : -1, d = Math.hypot(x - J.shoulder[0] * s, y - J.shoulder[1], z - J.shoulder[2]); if (d < 0.135) reg = x > 0 ? SL : SR; }
    mus[i * 4 + 3] = reg;
  }
  return { bone, wt, mus };
}

/* ------------------------------------------------- hands and shoes (rigid) */
const smin = (ds, k) => { let s = 0; for (const d of ds) s += Math.exp(-d / k); return -k * Math.log(s); };
const cap = (p, a, b, r, r2 = r) => { const ab = sub(b, a), ap = sub(p, a), t = clamp(dot(ap, ab) / dot(ab, ab), 0, 1); return len(mad(ap, ab, -t)) - lerp(r, r2, t); };
const rbox = (p, c, h, r) => { const q = [Math.abs(p[0] - c[0]) - h[0] + r, Math.abs(p[1] - c[1]) - h[1] + r, Math.abs(p[2] - c[2]) - h[2] + r]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r; };
const ell = (p, c, r) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], k0 = len(q), k1 = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]) || 1e-5; return k0 * (k0 - 1) / k1; };
// grip: true = wrapped around a handle, false = a closed fist
export function buildFist(h = 0.0052, grip = true) {
  const bones = [[0.0305, 0.98], [0.0100, 1.04], [-0.0105, 1.00], [-0.0300, 0.88]]; // four fingers: place across the hand, length
  const f = (x, y, z) => {
    const p = [x, y, z], palm = [ell(p, [0, 0.002, 0], [0.0258, 0.034, 0.0200]), ell(p, [0.021, -0.036, 0.006], [0.020, 0.032, 0.0135]), ell(p, [-0.021, -0.042, 0.004], [0.0165, 0.034, 0.0130])], fing = [];
    for (const [u, k] of bones) {
      const a = [u, -0.081 + Math.abs(u - 0.006) * 0.10, -0.0055];
      palm.push(cap(p, [u * 0.40, -0.012, -0.0025], a, 0.0125, 0.0122));
      const b = grip ? [u * 0.98, -0.081 - 0.034 * k, 0.0165] : [u * 0.98, -0.080 - 0.030 * k, 0.0125], c = grip ? [u * 0.95, -0.093, 0.0450] : [u * 0.95, -0.095, 0.0345], e = grip ? [u * 0.93, -0.067, 0.0365] : [u * 0.93, -0.066, 0.0255];
      fing.push(smin([cap(p, a, b, 0.0118, 0.0104), cap(p, b, c, 0.0104, 0.0094), cap(p, c, e, 0.0094, 0.0084)], 0.0022));
    }
    const t = grip ? [[0.028, -0.018, 0.006], [0.0445, -0.049, 0.027], [0.041, -0.069, 0.0475], [0.021, -0.083, 0.0575]] : [[0.028, -0.018, 0.006], [0.0435, -0.050, 0.024], [0.0375, -0.073, 0.0395], [0.0135, -0.086, 0.0455]];
    const thumb = smin([cap(p, t[0], t[1], 0.0150, 0.0122), cap(p, t[1], t[2], 0.0120, 0.0108), cap(p, t[2], t[3], 0.0108, 0.0090)], 0.0026);
    if (!grip) palm.push(ell(p, [0.004, -0.078, 0.013], [0.034, 0.018, 0.016]));
    return smin([smin(palm, 0.0042), smin(fing, 0.0011), thumb], 0.0026);
  };
  return surfaceNets(f, [-0.07, -0.145, -0.045], [0.075, 0.075, 0.085], h, 3);
}
export function buildShoe(h = 0.0072) {
  const sole = p => { const a = [0.0, -0.036], b = [0.005, 0.120], q = [p[0], p[2]], ab = [b[0] - a[0], b[1] - a[1]], t = clamp(((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2), 0, 1); const r = lerp(0.034, 0.047, smooth(t)) - 0.006 * Math.sin(t * Math.PI); const d2 = Math.hypot(q[0] - a[0] - ab[0] * t, (q[1] - a[1] - ab[1] * t) * (t >= 1 ? 0.62 : 1)) - r; const dy = Math.abs(p[1] + 0.079) - 0.013; return Math.min(Math.max(d2, dy), 0) + Math.hypot(Math.max(d2, 0), Math.max(dy, 0)) - 0.003; };
  const f = (x, y, z) => {
    const p = [x, y, z];
    const up = smin([ell(p, [0, -0.046, -0.026], [0.034, 0.046, 0.042]), ell(p, [0, -0.048, 0.050], [0.037, 0.042, 0.090]), ell(p, [0.004, -0.062, 0.128], [0.043, 0.027, 0.066]), ell(p, [0, -0.004, -0.006], [0.036, 0.030, 0.043])], 0.008);
    return smin([Math.max(up, -(y + 0.080)), sole(p)], 0.0022);
  };
  return surfaceNets(f, [-0.075, -0.11, -0.1], [0.075, 0.05, 0.215], h, 2);
}
export { GRIP, J };

/* ---------------------------------------------------- unpack the baked mesh */
const undelta = a => { const o = new Float32Array(a.length); const l = [0, 0, 0]; for (let i = 0; i < a.length; i++) { l[i % 3] += a[i]; o[i] = l[i % 3] * 1e-4; } return o; };
function smoothNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
export function unpack(d) {
  const half = undelta(d.skin.p), hn = half.length / 3, map = new Int32Array(hn), pos = Array.from(half); let k = hn;
  for (let i = 0; i < hn; i++) { if (half[i * 3] === 0) map[i] = i; else { map[i] = k++; pos.push(-half[i * 3], half[i * 3 + 1], half[i * 3 + 2]); } }
  const P3 = Float32Array.from(pos), q = d.skin.q, idx = new Uint32Array(q.length * 3); let o = 0, l = 0;
  const D = (a, b) => (P3[a * 3] - P3[b * 3]) ** 2 + (P3[a * 3 + 1] - P3[b * 3 + 1]) ** 2 + (P3[a * 3 + 2] - P3[b * 3 + 2]) ** 2;
  for (let i = 0; i < q.length; i += 4) {
    const a = l + q[i], b = a + q[i + 1], c = a + q[i + 2], e = a + q[i + 3]; l = a;
    const t = D(a, c) < D(b, e) ? [a, b, c, a, c, e] : [a, b, e, b, c, e];
    idx.set(t, o); for (let j = 0; j < 6; j += 3) { idx[o + 6 + j] = map[t[j]]; idx[o + 7 + j] = map[t[j + 2]]; idx[o + 8 + j] = map[t[j + 1]]; } o += 12;
  }
  const rigid = m => { const pos = undelta(m.p), t = m.t, idx = new Uint32Array(t.length); let l = 0; for (let i = 0; i < t.length; i += 3) { const a = l + t[i]; idx[i] = a; idx[i + 1] = a + t[i + 1]; idx[i + 2] = a + t[i + 2]; l = a; } return { pos, idx, nor: smoothNormals(pos, idx) }; };
  return { skin: { pos: P3, idx }, fist: rigid(d.fist), hand: rigid(d.hand || d.fist), shoe: rigid(d.shoe) };
}
