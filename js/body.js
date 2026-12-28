// The athlete: a skeleton, a set of soft muscle shapes, and the skin mesh built from them.
// Units are metres, Y is up, the athlete faces +Z, his left side is +X.
import { add, sub, mul, mad, dot, cross, len, norm, lerp, mix, clamp, smooth, RAD, orth, frame, IDENT, mm, inv, pt, dir, org, col, T, rotX, rotY, rotZ, rotAxis, euler, chain, swing, dual } from './math3.js';

export const BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head',
  'clavL', 'deltL', 'swingL', 'upperL', 'elbowL', 'foreL', 'wristL', 'handL',
  'clavR', 'deltR', 'swingR', 'upperR', 'elbowR', 'foreR', 'wristR', 'handR',
  'hipL', 'thighL', 'kneeL', 'shinL', 'footL', 'toeL',
  'hipR', 'thighR', 'kneeR', 'shinR', 'footR', 'toeR',
  // swing: the upper arm without its twist, for the skin near the shoulder. The rest are strands that span a joint.
  ...['lat', 'tie', 'rear'].flatMap(n => [n + 'L', n + 'R'])];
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
  const W = new Array(BONES.length);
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
    for (const n in STRANDS) strand(W, n + S, STRANDS[n], s, S);
  }
  return W;
}

// Chest, back and rear shoulder tie into the upper arm. Each tie is a strand that stretches and thins as the arm goes up.
const chestAt = v => sub(v, J.chest), bladeAt = v => sub(v, J.clav);
const STRANDS = {
  lat: { from: ['clav', bladeAt([0.126, 1.322, -0.060])], down: 0.088, off: 0.012, r: 0.026 }, tie: { from: ['chest', chestAt([0.110, 1.356, 0.050])], down: 0.070, off: 0.014, r: 0.024 }, rear: { from: ['clav', bladeAt([0.104, 1.404, -0.060])], down: 0.050, off: 0.006, r: 0.032 }
};
function strand(W, name, q, s, S) {
  const a = pt(W[B[q.from[0] + S] ?? B[q.from[0]]], side(q.from[1], s)), sh = W['shoulderPos' + S], u = norm(sub(W['elbowPos' + S], sh)), c = mad(sh, u, q.down), b = mad(c, orth(sub(a, c), u), q.off);
  const d = sub(b, a), l = Math.max(len(d), 1e-3), y = mul(d, 1 / l), F = W[B.chest], z = orth(Math.abs(dot(col(F, 2), y)) > .95 ? col(F, 0) : col(F, 2), y);
  W[B[name]] = frame(cross(y, z), y, z, mix(a, b, 0.5)); W['span' + name] = l;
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
  const ry = norm([-0.643 * s, 0.766, 0]), rz = [0, 0, 1], restF = frame(cross(ry, rz), ry, rz, [0, 0, 0]), to = dir(inv(clav), u);
  // With the arm down the twist stays below the shoulder; the higher it goes, the more the shoulder turns with it.
  const turned = (f, tw) => { const d = chain(clav, swing(mul(ry, -1), to, f), restF, rotY(tw)); return [d[0], d[1], d[2], sh[0], d[4], d[5], d[6], sh[1], d[8], d[9], d[10], sh[2]]; }, G = turned(1, 0);
  let tw = Math.atan2(-dot(xu, col(G, 2)), dot(xu, col(G, 0))) * s; if (tw < -2.1) tw += 2 * Math.PI; tw *= s * smooth((Math.acos(clamp(-to[1], -1, 1)) / RAD - 65) / 60);
  W[B['delt' + S]] = turned(0.5, tw * 0.5); W[B['swing' + S]] = turned(1, tw);
  // Hand and the turned end of the forearm.
  const hx = mul(handX, 1);
  const H = handFrame(a, s, hx, fr);
  W[B['hand' + S]] = frame(H.x, H.y, H.z, Wr);
  const wx = orth(H.x, yf), wz = cross(wx, yf);
  W[B['wrist' + S]] = frame(wx, yf, wz, E);
  W['grip' + S] = add(Wr, add(mul(H.y, GRIP[1]), mul(H.z, GRIP[2])));
  W['elbowPos' + S] = E; W['shoulderPos' + S] = sh; W['wristPos' + S] = Wr;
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
  const uP = dir(inv(pel), u); W['bend' + S] = smooth(Math.atan2(uP[2], -uP[1]) / RAD / 95); const sw = swing([0, -1, 0], uP, 0.5), hm = mm(pel, sw);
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
// Body regions, as bits: which parts of the skin a shape can reach. An arm hanging beside the trunk stays an
// arm, while the armpit blends smoothly: from trunk to limb a shape fades in or out over a few centimetres.
const T_ = 1, AL = 2, AR = 4, LL = 8, LR = 16, TL = 32, TR = 64, SL = 128, SR = 256;
const P = [];
function put(bone, muscle, c, r, rot, vis, region, opt) {
  const R = euler(...(rot || [0, 0, 0]));
  // limb: 0 trunk, 1 left arm, 2 right arm, 3 left leg, 4 right leg. zone: how far along the way from trunk (0) to
  // limb (1) the shape is seen: up to there for a trunk shape [arms, legs], from there on for a limb shape.
  // A limb shape also says which side of the elbow or knee it belongs to: -1 above, 1 below, 0 the joint itself.
  const limb = [T_, AL, AR, LL, LR].indexOf(region), tr = vis & T_, zone = limb === 0 ? [vis & (SL | SR) ? .62 : .26, vis & (LL | LR) ? .62 : .26] : [tr ? -.2 : limb > 2 ? .55 : vis & (SL | SR) ? .30 : .88, /^(upper|thigh)/.test(bone) ? -1 : /^(fore|wrist|shin)/.test(bone) ? 1 : 0];
  const span = bone.slice(0, -1) in STRANDS ? bone : null;
  P.push({ span, bone: B[bone], muscle, c, r, R, vis, region, limb, zone, opt: opt || 0 });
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
// sitting or squatting, the seat flattens and draws in instead of hanging below the thigh
for (const q of P) if (q.muscle === M.glutes && q.bone === B['hip' + (q.c[0] < 0 ? 'L' : 'R')]) q.bent = { c: add(q.c, [0, 0.025, 0.025]), r: [0.078, 0.072, 0.060] };
trunk('pelvis', M.glutes, [0.106, 0.952, -0.030], [0.049, 0.056, 0.058], null, D);
// Shorts are cloth: at the back they hang straight across the middle, and from the seat down to the thigh.
trunk('pelvis', 0, [0, 0.892, -0.070], [0.066, 0.092, 0.048], null, D);
trunk('hip*', M.hams, [0.080, 0.802, -0.052], [0.060, 0.104, 0.045], [-11, 0, 0], D);
for (const q of P) if (!q.muscle && q.r[2] === 0.048) q.bent = { c: add(q.c, [0, 0.014, 0.018]), r: [0.068, 0.078, 0.052] }; else if (q.muscle === M.hams && q.r[2] === 0.045) q.bent = { c: add(q.c, [0, 0.075, 0.040]), r: [0.045, 0.050, 0.040] };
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
for (const [k, m] of [['lat', M.lats], ['tie', M.chest], ['rear', M.rearDelt]]) limb(k, m, [0, 0, 0], [STRANDS[k].r, R0['span' + k + 'L'] / 2 + .012, STRANDS[k].r], null, DELT, AL);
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
limb('wrist', 0, [0, -0.240, 0], [0.0228, 0.047, 0.0168], null, AL, AL);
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
limb('knee', 0, [0, 0.004, -0.036], [0.042, 0.050, 0.040], null, LL, LL);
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
// How far each bone has turned and moved from the rest pose. Neighbouring bones agree on which way round they turned,
// so an arm that goes right over the head takes its skin the same way.
const PARENT = (() => { const line = { spine1: 'pelvis', spine2: 'spine1', chest: 'spine2', neck: 'chest', head: 'neck', clav: 'chest', hip: 'pelvis', delt: 'clav', swing: 'delt', upper: 'swing', elbow: 'upper', fore: 'elbow', wrist: 'fore', hand: 'wrist', thigh: 'hip', knee: 'thigh', shin: 'knee', foot: 'shin', toe: 'foot' };
  return BONES.map(n => { const S = /[LR]$/.test(n) ? n.slice(-1) : '', up = line[S ? n.slice(0, -1) : n]; return up ? B[up + S] ?? B[up] : -1; }); })();
export function boneTurns(W) {
  const o = []; for (let b = 0; b < BONES.length; b++) { const q = dual(mm(W[b], R0i[b])), a = o[PARENT[b]]; if (a && q[0] * a[0] + q[1] * a[1] + q[2] * a[2] + q[3] * a[3] < 0) for (let k = 0; k < 8; k++) q[k] = -q[k]; o.push(q); } return o;
}
// Rows of every shape in a pose: working muscles swell, strands stretch. Shapes that never change are given only once.
const SWELL = { 1: 'biceps', 2: 'triceps', 3: 'quads', 4: 'hams', 5: 'calves' };
export function poseRows(q, W, flex) {
  if (q.span) { const l = W['span' + q.span], q0 = l / R0['span' + q.span], k = q0 < 1 ? Math.max(.25, q0) : Math.max(.72, 1 / Math.sqrt(q0)); return primRows({ ...q, r: [q.r[0] * k, l / 2 + .012, q.r[2] * k] }); }
  if (q.bent) { const f = q.bone === B.hipL ? W.bendL : q.bone === B.hipR ? W.bendR : (W.bendL + W.bendR) / 2; return primRows({ ...q, c: mix(q.c, q.bent.c, f), r: mix(q.r, q.bent.r, f) }); }
  const f = q.opt && flex ? flex[SWELL[q.opt]] || 0 : 0; return primRows(q, 1 + 0.2 * f, 1 - 0.1 * f);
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
// Which bones carry each point of the skin, which muscle it shows, how far it belongs to each limb, and which shapes it
// can touch. Worked out on his left half and mirrored. half: how many points that is; twin: their mirrored points.
const ALONG = { arm: mul(col(R0[B.elbowL], 1), -1), leg: mul(col(R0[B.kneeL], 1), -1) }, other = n => n.replace(/[LR]$/, m => m === 'L' ? 'R' : 'L');
const BONE_TWIN = BONES.map(n => B[other(n)] ?? B[n]), LIMB_TWIN = [0, 2, 1, 4, 3];
const PRIM_TWIN = P.map(q => { const b = BONE_TWIN[q.bone], mid = Math.abs(q.c[0]) < 1e-6 && b === q.bone; return mid ? P.indexOf(q) : P.findIndex(t => t.bone === b && t.muscle === q.muscle && Math.abs(t.c[0] + q.c[0]) < 1e-6 && Math.abs(t.c[1] - q.c[1]) < 1e-6 && Math.abs(t.c[2] - q.c[2]) < 1e-6 && Math.abs(t.r[1] - q.r[1]) < 1e-6 && Math.abs(t.r[2] - q.r[2]) < 1e-6); });
export const REACH = 40; // the most shapes one point of the skin looks at
// It comes in small pieces, so the page never stops answering while a slow phone works through it.
export const bindSkin = skin => { const g = binding(skin); let r; do r = g.next(); while (!r.done); return r.value; };
export function* binding({ pos, idx, half, twin }) {
  const h = half, n = pos.length / 3, NB = BONES.length, NP = P.length, acc = new Float32Array(h * NB), lab = new Uint8Array(h * 2), mixed = new Float32Array(h * 2), ma = new Float32Array(20), near = new Uint8Array(h * NP), dist = new Float32Array(h * NP), from = new Uint32Array(h + 1); let zone = new Float32Array(h * 4), at = 0; // near, dist: the shapes within reach of each point, one point after another
  const m = Float32Array.from(primW.flat()), share = P.map(q => { if (!q.span) return [q.bone, q.bone]; const S = q.span.slice(-1), k = STRANDS[q.span.slice(0, -1)]; return [B[k.from[0] + S] ?? B[k.from[0]], B['upper' + S]]; });
  const ball = new Float32Array(NP * 5), FAR = .17; // round each shape a ball: a point outside it is out of reach
  for (let j = 0; j < NP; j++) { const w = primW[j], c = [0, 0, 0], r = [0, 4, 8].map(o => { const q = 1 / (w[o] ** 2 + w[o + 1] ** 2 + w[o + 2] ** 2); for (let k = 0; k < 3; k++) c[k] -= w[o + 3] * w[o + k] * q; return Math.sqrt(q); }), lo = Math.min(...r), hi = Math.max(...r); ball.set([...c, ((FAR / lo + 1) * hi) ** 2, FAR / lo + 1], j * 5); }
  const reach = (i0, i1) => { for (let i = i0; i < i1; i++) {
    ma.fill(0); let best = 1e9, reg = 0; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let j = 0, o = 0, q = 0; j < NP; j++, o += 12, q += 5) {
      const ex = x - ball[q], ey = y - ball[q + 1], ez = z - ball[q + 2]; if (ex * ex + ey * ey + ez * ez > ball[q + 3]) continue;
      const a = m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3], b = m[o + 4] * x + m[o + 5] * y + m[o + 6] * z + m[o + 7], c = m[o + 8] * x + m[o + 9] * y + m[o + 10] * z + m[o + 11], k0 = Math.sqrt(a * a + b * b + c * c); if (k0 > ball[q + 4]) continue;
      const u = m[o] * a + m[o + 4] * b + m[o + 8] * c, v = m[o + 1] * a + m[o + 5] * b + m[o + 9] * c, w = m[o + 2] * a + m[o + 6] * b + m[o + 10] * c, d = k0 * (k0 - 1) / (Math.sqrt(u * u + v * v + w * w) || 1e-5);
      if (d <= FAR) { near[at] = j; dist[at++] = d; } if (d < best) { best = d; reg = P[j].limb; } if (d > .16) continue;
      const e = Math.exp(-d / 0.022) * .5; acc[i * NB + share[j][0]] += e; acc[i * NB + share[j][1]] += e; if (d < .04) ma[P[j].muscle] += Math.exp(-d / 0.0045);
    }
    from[i + 1] = at; if (reg > 0) zone[i * 4 + reg - 1] = 1;
    let a = 0, b = -1; for (let k = 0; k < 20; k++) { if (ma[k] > ma[a]) { b = a; a = k; } else if (k !== a && (b < 0 || ma[k] > ma[b])) b = k; }
    lab[i * 2] = a; lab[i * 2 + 1] = b; mixed[i * 2] = ma[b] / (ma[a] + ma[b]) || 0;
    // place along the limb: 0 above the elbow or knee, 1 below it, so a closed joint folds cleanly over itself
    if (reg > 0) { const Q = reg < 3 ? R0.elbowPosL : R0.kneePosL, u = reg < 3 ? ALONG.arm : ALONG.leg; mixed[i * 2 + 1] = clamp(.5 + ((x - Q[0]) * u[0] + (y - Q[1]) * u[1] + (z - Q[2]) * u[2]) / .11, 0, 1); }
  } };
  for (let i = 0; i < h; i += 256) { reach(i, Math.min(h, i + 256)); yield; }
  // Neighbours along the skin. The belonging spreads over them, so nothing changes from one point to the next.
  const deg = new Uint16Array(h), top = 16, nb = new Uint16Array(h * top), link = (a, b) => { for (let e = a * top, z = e + deg[a]; e < z; e++) if (nb[e] === b) return; if (deg[a] < top) nb[a * top + deg[a]++] = b; };
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (a >= h || b >= h || c >= h) continue; link(a, b); link(b, a); link(b, c); link(c, b); link(c, a); link(a, c); }
  const pass = (v, w, u) => { for (let i = 0; i < h; i++) { const k = deg[i], e0 = i * top; for (let c = 0; c < w; c++) { let s = 0; for (let e = e0; e < e0 + k; e++) s += v[nb[e] * w + c]; u[i * w + c] = v[i * w + c] * .4 + s / k * .6; } } return u; };
  const even = (v, w, swap) => { for (let i = 0; i < h; i++) if (twin[i] === i) for (let c = 0; c < w; c++) if (swap[c] > c) { const x = (v[i * w + c] + v[i * w + swap[c]]) / 2; v[i * w + c] = v[i * w + swap[c]] = x; } }; // the middle line belongs to both sides
  yield; for (let t = 0, u = new Float32Array(h * 4); t < 14; t++) { [zone, u] = [pass(zone, 4, u), zone]; if (t % 4 === 3) yield; } even(zone, 4, [1, 0, 3, 2]);
  const st = (a, b, x) => smooth((x - a) / (b - a));
  for (let i = 0; i < h; i++) { const y = pos[i * 3 + 1]; for (const [b, k] of [['L', 0], ['R', 1]]) { const a = zone[i * 4 + k], u = i * NB + B['upper' + b], f = st(.02, .17, (pos[i * 3] - J.shoulder[0]) * .643 - (y - J.shoulder[1]) * .766); acc[u] *= st(.12, .55, a); acc[i * NB + B['swing' + b]] = acc[u] * (1 - f); acc[u] *= f; acc[i * NB + B['delt' + b]] *= lerp(lerp(.12, .6, st(1.40, 1.47, y)), 1, st(.10, .55, a)); } let s = 0; for (let k = 0; k < NB; k++) s += acc[i * NB + k]; for (let k = 0; k < NB; k++) acc[i * NB + k] /= s; }
  let A = acc; for (let t = 0, u = new Float32Array(h * NB); t < 3; t++) { [A, u] = [pass(A, NB, u), A]; yield; } even(A, NB, BONE_TWIN);
  const bone = new Uint8Array(n * 4), wt = new Float32Array(n * 4), mus = new Float32Array(n * 4), zn = new Float32Array(n * 4), list = new Uint8Array(n * REACH).fill(255), pj = new Uint8Array(NP), pd = new Float32Array(NP), ss = t => smooth(t / .3);
  const settle = (i0, i1) => { for (let i = i0; i < i1; i++) {
    const t = twin[i]; let s = 0;
    for (let k = 0; k < 4; k++) { let b = 0, v = -1; for (let j = 0; j < NB; j++) if (A[i * NB + j] > v) { v = A[i * NB + j]; b = j; } bone[t * 4 + k] = BONE_TWIN[b]; bone[i * 4 + k] = b; s += wt[i * 4 + k] = Math.max(0, v); A[i * NB + b] = -2; }
    for (let k = 0; k < 4; k++) wt[t * 4 + k] = wt[i * 4 + k] /= s;
    mus.set([lab[i * 2], lab[i * 2 + 1], mixed[i * 2], mixed[i * 2 + 1]], i * 4); mus.set([lab[i * 2], lab[i * 2 + 1], mixed[i * 2], mixed[i * 2 + 1]], t * 4);
    const z0 = zone[i * 4], z1 = zone[i * 4 + 1], z2 = zone[i * 4 + 2], z3 = zone[i * 4 + 3], own = [0, z0 - z1, z1 - z0, z2 - z3, z3 - z2]; zn.set([z1, z0, z3, z2], t * 4); zn.set([z0, z1, z2, z3], i * 4);
    let c = 0; for (let e = from[i]; e < from[i + 1]; e++) { const q = P[near[e]], far = q.limb === 0 ? ss(z0 + z1 - q.zone[0]) + ss(z2 + z3 - q.zone[1]) : ss(q.zone[0] - own[q.limb]) + (q.zone[1] ? smooth((.5 - mixed[i * 2 + 1]) * q.zone[1] / .15) : 0); if (far < .98) { pj[c] = near[e]; pd[c++] = dist[e] + far * .12; } }
    while (c > REACH) { let w = 0; for (let k = 1; k < c; k++) if (pd[k] > pd[w]) w = k; c--; for (let k = w; k < c; k++) { pj[k] = pj[k + 1]; pd[k] = pd[k + 1]; } } // too many: the farthest go
    for (let k = 0; k < c; k++) list[i * REACH + k] = pj[k];
    if (t !== i) for (let k = 0; k < c; k++) { const v = PRIM_TWIN[pj[k]]; let e = t * REACH + k; for (; e > t * REACH && list[e - 1] > v; e--) list[e] = list[e - 1]; list[e] = v; }
  } };
  for (let i = 0; i < h; i += 512) { settle(i, Math.min(h, i + 512)); yield; }
  // how strongly each point shows, for a set of muscles: softened a little, so a muscle has a clean outline
  const WAIST = 1.012, trunk = new Set([M.lats, M.midBack, M.lowerBack, M.abs, M.obliques]); // what the shorts cover does not show through them
  const at2 = (hi, i, k) => { const m = lab[i * 2 + k], y = pos[i * 3 + 1]; return y < WAIST && trunk.has(m) ? 0 : m === M.glutes ? hi[m] * smooth((.988 - y) / .03) * smooth((-.006 - pos[i * 3 + 2]) / .016) : hi[m]; }; // the waistband and the side stripe stay plain
  const glow = (hi, one) => { const v = new Float32Array(h), o = new Float32Array(n); for (let i = 0; i < h; i++) v[i] = lerp(at2(hi, i, 0), at2(hi, i, 1), mixed[i * 2]); const u = pass(pass(v, 1, new Float32Array(h)), 1, v); for (let i = 0; i < h; i++) { if (pos[i * 3 + 1] < WAIST && trunk.has(lab[i * 2])) u[i] = Math.min(u[i], at2(hi, i, 1) * mixed[i * 2] * 2); o[twin[i]] = one > 0 ? 0 : u[i]; if (twin[i] !== i || one >= 0) o[i] = one < 0 ? 0 : u[i]; } return o; };
  return { bone, wt, mus, zone: zn, list, glow };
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
    const p = [x, y, z], palm = [ell(p, [0, -0.016, 0.0005], [0.0252, 0.040, 0.0190]), ell(p, [0, 0.002, 0], [0.0232, 0.022, 0.0178]), ell(p, [0.021, -0.036, 0.006], [0.020, 0.032, 0.0135]), ell(p, [-0.021, -0.042, 0.004], [0.0165, 0.034, 0.0130])], fing = [];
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
// A trainer, drawn as smooth curves from the edge of the sole up to the collar. Left foot; the ankle is at the origin.
// Each row: a point on the edge of the sole [x, z], where on the collar it leads (degrees from the front), the collar's
// height there, how high the side stands before it leans in, and how it arrives at the collar [out, down, forward].
const LAST = [
  [-0.004, 0.190, 0, 0.022, 0.034, 0, 0.040, 0.060], [0.020, 0.183, 12, 0.021, 0.034, 0.004, 0.040, 0.055], [0.0355, 0.164, 24, 0.018, 0.033, 0.008, 0.038, 0.044], [0.0445, 0.135, 38, 0.013, 0.031, 0.011, 0.036, 0.030], [0.0455, 0.104, 53, 0.008, 0.029, 0.011, 0.033, 0.016],
  [0.0410, 0.065, 70, 0.004, 0.028, 0.009, 0.031, 0.006], [0.0362, 0.025, 88, 0.003, 0.028, 0.006, 0.030, 0], [0.0342, -0.015, 108, 0.006, 0.030, 0.004, 0.030, -0.002], [0.0315, -0.045, 132, 0.010, 0.031, 0.003, 0.030, -0.003], [0.0205, -0.066, 157, 0.0135, 0.032, 0.002, 0.030, -0.004],
  [0, -0.0735, 180, 0.0150, 0.033, 0, 0.030, -0.005]
];
const INNER = [[-0.0215, -0.066], [-0.0318, -0.045], [-0.0322, -0.010], [-0.0302, 0.030], [-0.0322, 0.065], [-0.0395, 0.100], [-0.0435, 0.130], [-0.0418, 0.158], [-0.0290, 0.181]];
export function buildShoe(around = 44) {
  const K_ = LAST.concat(INNER.map(([x, z], i) => { const r = LAST[9 - i]; return [x, z, 360 - r[2], ...r.slice(3)]; })), n = K_.length; // the inner side is slimmer, the rest is shared
  const row = u => { // a smooth closed curve through every column
    const i = Math.floor(u), f = u - i, at = k => K_[((k % n) + n) % n], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], o = [];
    for (let k = 0; k < b.length; k++) { let [p, q, r, t] = [a[k], b[k], c[k], d[k]]; if (k === 2) { const un = v => v - 360 * Math.round((v - q) / 360); p = un(p); r = un(r); t = un(t); } o.push(q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - t + f * (3 * (q - r) + t - p)))); } return o; };
  const pos = [], idx = [], mat = [], add_ = (rings, m, close) => { const o = pos.length / 3; for (const r of rings) for (const p of r) { pos.push(...p); mat.push(m); } const w = rings[0].length;
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < w; i++) { const a = o + j * w + i, b = o + j * w + (i + 1) % w; if (close || i < w - 1) idx.push(a, b, a + w, b, b + w, a + w); } return o; };
  const us = Array.from({ length: around }, (_, i) => i / around * n), R = us.map(row), base = -0.067;
  const col_ = r => { const a = r[2] * RAD, c = Math.cos(a); return [Math.sin(a) * 0.0342, r[3], -0.012 + c * (c > 0 ? 0.046 : 0.0395)]; };
  const wall = (r, t) => { // from the sole (t 0) to the collar (t 1)
    const c = col_(r), a = r[2] * RAD, sx = Math.sign(Math.sin(a)) || 0, P0 = [r[0] * .975, base, r[1] * .985], P1 = [r[0] * .99, base + r[4], r[1] * .99], P2 = [c[0] + sx * r[5], c[1] - r[6], c[2] + r[7]], q = 1 - t;
    return [0, 1, 2].map(k => q * q * q * P0[k] + 3 * q * q * t * P1[k] + 3 * q * t * t * P2[k] + t * t * t * c[k]); };
  const T_s = [0, .06, .14, .24, .35, .46, .57, .68, .78, .87, .94, 1];
  const rings = T_s.map(t => R.map(r => { const p = wall(r, t), off = ((r[2] + 180) % 360 - 180) / 26, front = Math.exp(-off * off) * smooth((t - .45) / .3); return [p[0], p[1] + front * .0022, p[2]]; })); // the tongue stands a little proud
  const rim = rings[rings.length - 1], turn = (k, y) => rim.map(p => [p[0] * k, p[1] + y, -0.012 + (p[2] + 0.012) * k]); rings.push(turn(.985, .0022), turn(.93, .0024), turn(.86, -.004), turn(.80, -.022)); add_(rings, 9, true);
  const out = R.map((r, i) => { const a = R[(i + around - 1) % around], b = R[(i + 1) % around], d = [b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...d) || 1; return [-d[0] / l, -d[1] / l]; }), edge = (off, y, lift, heel) => R.map((r, i) => { const x = r[0] + out[i][0] * off, z = r[1] + out[i][1] * off; return [x, y + lift * smooth((z - 0.115) / 0.080) + heel * smooth((-0.040 - z) / 0.035), z]; });
  const sole = [edge(-.007, -.0918, .0085, .003), edge(-.0022, -.0908, .0085, .0032), edge(.0016, -.0860, .0075, .002), edge(.0026, -.0790, .006, .001), edge(.0016, -.0715, .005, 0), edge(-.0002, -.0672, .004, 0), edge(-.0030, -.0655, .003, 0), edge(-.0080, -.0655, .003, 0)], o = add_(sole, 10, true), c0 = pos.length / 3;
  for (const z of [-0.045, 0.02, 0.085, 0.145]) { pos.push(-0.0005, -.0920 + .0085 * smooth((z - 0.115) / 0.080), z); mat.push(10); } // underside: a fan around a middle line
  const near_ = i => { const z = R[i][1]; return c0 + (z > .115 ? 3 : z > .0525 ? 2 : z > -.0125 ? 1 : 0); }; for (let i = 0; i < around; i++) { const a = o + i, b = o + (i + 1) % around, m = near_(i), k = near_((i + 1) % around); idx.push(b, a, m); if (m !== k) idx.push(b, m, k); }
  const skinAt = (u, t) => { const p = wall(row(u), t), a = wall(row(u + .05), t), b = wall(row(u), t + .02), m = norm(cross(sub(a, p), sub(b, p))); return mad([p[0], p[1] + .0022 * smooth((t - .45) / .3), p[2]], m, .0016); };
  for (const t of [.60, .70, .80, .89]) { const line = Array.from({ length: 9 }, (_, i) => skinAt((i / 8 - .5) * 3.0, t - .035 * Math.abs(i / 4 - 1))), tube = line.map((p, i) => { const d = norm(sub(line[Math.min(8, i + 1)], line[Math.max(0, i - 1)])), x = orth([0, 1, 0], d), y = cross(d, x); return Array.from({ length: 7 }, (_, k) => { const a = k / 7 * 2 * Math.PI; return add(p, add(mul(x, Math.cos(a) * .0016), mul(y, Math.sin(a) * .0024))); }); }); add_(tube, 10, true); }
  const P3 = Float32Array.from(pos), I3 = Uint32Array.from(idx); return { pos: P3, idx: I3, nor: smoothNormals(P3, I3), mat };
}
export { GRIP, J };

/* ---------------------------------------------------- unpack the baked mesh */
const undelta = a => { const o = new Float32Array(a.length); const l = [0, 0, 0]; for (let i = 0; i < a.length; i++) { l[i % 3] += a[i]; o[i] = l[i % 3] * 1e-4; } return o; };
export function smoothNormals(pos, idx) {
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
  return { skin: { pos: P3, idx, half: hn, twin: map }, fist: rigid(d.fist), hand: rigid(d.hand || d.fist), shoe: buildShoe() };
}
