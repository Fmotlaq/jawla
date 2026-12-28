// The live 3D view. One canvas is shared by the whole app and moves to whichever screen needs it.
import { Stage, hexLin } from './gl.js';
import { solve, unpack, binding, M } from './body.js';
import { MOVES, repAt, REP } from './moves.js';
import './moves2.js';
import { fit, scene } from './fit.js';
import { WORLDS, HOT } from './worlds.js';
import { clamp, lerp } from './math3.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
let gl = null, failed = false, starting = null, canvas = null;
let host = null, o = {}, raf = 0, seen = true, last = 0, clock = 0, view = null, yawTo = null;
let phase = -1, glide = 0, lit = 0, wait = null; // the stage lights, and an exercise that waits for the dark before it comes on
const goal = () => wait ? 0 : o.light ?? 1;
const see = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); });
const size = new ResizeObserver(() => { if (host) { refit(); draw(); } });

// Keeps the motion smooth on weaker phones: one cheaper step at a time, and back up when a step did not help
// (a phone that is saving battery draws 30 frames a second whatever the picture costs).
// Each step: sharpness, passes over the skin, floor reflection, samples in a soft shadow.
const STEPS = [[2.5, 3, 1, 14], [2, 3, 1, 12], [1.6, 3, 1, 10], [1.5, 2, 0, 8], [1, 2, 0, 6]], KEEP = 'jawla.q'; let step = 0, sum = 0, n = 0, before = 0, calm = false;
// What suited this phone is remembered for a week, so the next visit starts smooth.
try { const [s, d] = JSON.parse(localStorage.getItem(KEEP) || '[]'); if (Date.now() - d < 6048e5) step = clamp(s | 0, 0, STEPS.length - 1); } catch {}
const settle = () => { try { localStorage.setItem(KEEP, JSON.stringify([step, Date.now()])); } catch {} };
function tune(dt) {
  if (calm || dt <= 0 || dt > .25) return; sum += dt; if (++n < 45) return; const avg = sum / n; sum = n = 0;
  if (before && avg > before * .86 && before < .037) { step--; calm = true; settle(); refit(); return; }
  before = 0; if (avg > .026 && step < STEPS.length - 1) { before = avg; step++; settle(); refit(); } else if (step === STEPS.length - 1) calm = true;
}
// Long work goes in slices of 10 ms, and the page answers in between.
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
const easy = async g => { let t = performance.now(), r; while (!(r = g.next()).done) if (performance.now() - t > 10) { await breathe(); t = performance.now(); } return r.value; };
export const ready = () => !!gl;
export const broken = () => failed;
export async function start() {
  if (gl || failed) return !!gl;
  return starting ||= (async () => {
    try {
      const file = fetch('data/body.json').then(r => r.json()); file.catch(() => {});
      canvas = document.createElement('canvas'); canvas.className = 'cv'; canvas.setAttribute('aria-hidden', 'true');
      const s = new Stage(canvas), mesh = unpack(await file); await breathe(); mesh.skin.bind = await easy(binding(mesh.skin)); s.dress(mesh); await breathe();
      gl = s; if (!drawsWell()) { plain = true; if (!drawsWell()) { gl = null; throw new Error('the picture comes out dark'); } }
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; if (host?.querySelector('.noimg')) host.classList.add('no3d'); }); // the still picture stands in until the phone gives the drawing back
      canvas.addEventListener('webglcontextrestored', () => { gl.primReady = false; gl.gMach = null; gl.init(); host?.classList.remove('no3d'); if (host) { load(); wake(); } });
      return true;
    } catch (e) { console.warn('3D view is off:', e.message); failed = true; return false; }
  })();
}
// One small test picture before anyone sees him. If the soft shadows fail on this phone, he is drawn without them.
let plain = false;
function drawsWell() {
  gl.look = look('blue'); gl.hi.fill(0); gl.side = 0; gl.closed = true; gl.on = 1; gl.pulse = 0; gl.setMachine(null); gl.passes = 2; gl.taps = plain ? 0 : 8; gl.reflect = !plain; gl.resize(72, 144, 1);
  Object.assign(gl.cam, { yaw: 20, pitch: 5, dist: 5, fov: 24, target: [0, .93, 0], shift: [0, 0] }); gl.setPose(solve(idle(0)), [], null); gl.render(); return gl.lightShare() > .07;
}
const MIRROR = { blue: .34, yellow: .26, green: .34, white: .24, black: .46 };
// side: which side the main light stands on, so it always falls on the front of the body
export function look(w, side = -1) {
  const W = WORLDS[w], g = W.gl, c = (h, s) => [...hexLin(h), s], light = w === 'white' || w === 'yellow', hi = hexLin(W.hi), bg = hexLin(W.bg), add = (v, k, b) => v.map((x, i) => x * k + b[i]);
  return { pal: [c(g.frame, .42), c(g.dark, .36), c(g.pad, .50), c('#c9ccd2', .86), c('#0c0d10', .22), c(g.stack, .42), c(g.move, .52), c('#ffffff', .4), c('#e9e4dc', .16), c('#25272c', .30), c('#f2f0ea', .3), c('#15171e', .10), c(HOT, .45), c('#15171e', .36)],
    skin: hexLin('#e9e4dc'), hot: hexLin(HOT), stripe: hexLin('#ffffff'), shade: light ? .40 : .50, reach: 1.9, mirror: MIRROR[w], exposure: .56, key: [side * .85, 1.05, .60], keyCol: [1.85, 1.78, 1.68], fill: [side * -.95, .12, .30], fillCol: [.14, .16, .22],
    sky: add(hi, .12, [.18, .19, .215]), ground: add(bg, .42, [.095, .095, .108]), roomA: add(bg, .55, [.02, .02, .025]), roomB: add(hi, .75, [.07, .07, .08]), rim: add(hi, .70, [.40, .42, .48]) };
}
export const idle = t => { // standing easy, breathing
  const b = Math.sin(t * 1.7) * .5 + .5;
  return { root: { pos: [0, .957, 0], yaw: 0 }, spine: { flex: -2 - b * 1.2 }, neck: { flex: 1 + b }, legL: { sole: [.135, 0, .02], toe: [.28, 0, 1], pole: [.15, 0, 1] }, legR: { sole: [.125, 0, -.03], toe: [.22, 0, 1], pole: [.15, 0, 1] },
    arms: { up: [.27 + b * .012, -1, .02], bend: 20, fold: [.08, 0, 1], thumb: [-.25, 0, 1], elev: b * 1.4 } };
};
// The finish screen: fists travel from the sides to the waist, elbows flare, chest opens. Three stops, blended.
const WIN = [{ g: [.335, .80, .06], t: [-.25, .05, 1], p: [.35, .1, -.9] }, { g: [.40, .95, .13], t: [.25, .85, .45], p: [.9, .1, -.4] }, { g: [.178, 1.075, .055], t: [.1, .55, -.8], p: [1, .12, -.10] }];
export const win = t => {
  const e = Math.min(1, t / 1.2), k = e * e * (3 - 2 * e) * 2, i = Math.min(1, Math.floor(k)), f = k - i, v = j => WIN[i][j].map((x, q) => lerp(x, WIN[i + 1][j][q], f)), sq = e < 1 ? 0 : (1 - Math.cos((t - 1.2) * 2.3)) * .5;
  return { sq, pose: { root: { pos: [0, .957, 0], yaw: 0 }, spine: { flex: -2 - 3 * e - 1.6 * sq }, neck: { flex: 2, turn: 0 }, legL: { sole: [.155, 0, .05], toe: [.32, 0, 1], pole: [.15, 0, 1] }, legR: { sole: [.145, 0, -.04], toe: [.28, 0, 1], pole: [.15, 0, 1] },
    arms: { grip: v('g'), thumb: v('t'), pole: v('p'), prot: 8 * e + 2 * sq, elev: 3 * e + 1.5 * sq } } };
};
// opts: { move | body, world, hi, margin, spin, free, light, hold, onPhase, onTick, onPick, paused, speed, yaw, reveal }
// reveal: the lights come up from darkness. Without it the picture is there at once.
export function mount(el, opts) {
  const same = host === el && gl && canvas.parentNode === el;
  if (same && !still.matches && lit > .05) { wait = opts; wake(); return api; } // lights down, change of scene, lights up
  if (opts.reveal) lit = 0; else if (!same) lit = opts.light ?? 1;
  take(opts); if (host && host !== el) { size.unobserve(host); see.unobserve(host); }
  host = el; if (!gl) { start().then(ok => { if (ok && host === el) { lit = 0; attach(); } else if (!ok) { el.classList.add('no3d'); if (!el.querySelector('.noimg')) el.closest('.show,.finman')?.classList.add('flat'); } }); return api; }
  attach(); return api;
}
const take = opts => { stir = performance.now(); o = Object.assign({ world: 'blue', speed: 1 }, opts); view = null; yawTo = null; clock = 0; wait = null; phase = -1; glide = 0; };
function attach() {
  if (canvas.parentNode !== host) host.prepend(canvas);
  bind(host); size.observe(host); see.observe(host); seen = true; load(); draw(); host.classList.add('live'); wake();
}
export function unmount() { if (host) { size.unobserve(host); see.unobserve(host); } host = null; wait = null; cancelAnimationFrame(raf); raf = 0; canvas?.remove(); }
// The lights jump up for a moment: the rest is over.
export function flash() { if (host && gl && !still.matches) { lit = 1.55; wake(); } }
export function set(opts) { const m = opts.move && opts.move !== o.move, w = opts.world && opts.world !== o.world; Object.assign(o, opts); if (!gl || !host) return; if (m) { view = null; yawTo = null; clock = 0; } if (m || w || opts.hi || 'body' in opts) load(); wake(); }
const api = { set, unmount, yaw: y => { glide = 0; yawTo = y; view.touched = true; wake(); }, reset: () => { view.touched = false; yawTo = view.home; wake(); }, seek: s => { o.seek = s; wake(); draw(); }, toggle: () => { if (still.matches && !o.asked) { o.asked = true; o.paused = false; } else o.paused = !o.paused; wake(); return !o.paused; } };
export default api;

function load() {
  gl.look = look(o.world, Math.sin(((o.move ? MOVES[o.move].cam.yaw : o.yaw ?? 24) % 360) * Math.PI / 180) < 0 ? 1 : -1); gl.hi.fill(0); gl.side = 0; gl.closed = !o.move || !!MOVES[o.move].closed;
  let hi = o.hi;
  if (o.move) { const m = MOVES[o.move]; gl.setMachine(scene(o.move).geo); hi = m.hi; gl.side = m.side || 0; } else gl.setMachine(null);
  for (const k in hi) if (k in M) gl.hi[M[k]] = hi[k];
  if (!view) { const c = o.move ? MOVES[o.move].cam : { yaw: o.yaw ?? 24, pitch: 5 }; view = { yaw: c.yaw, pitch: c.pitch, home: c.yaw, hp: c.pitch, touched: false }; }
  refit();
}
let framed = null;
function refit() {
  if (!gl || !host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  [, gl.passes, gl.reflect, gl.taps] = STEPS[step]; gl.reflect = !!gl.reflect && !plain; if (plain) gl.taps = 0; gl.resize(w, h, Math.min(STEPS[step][0], devicePixelRatio || 1)); const asp = w / h, m = o.margin || [.05, .05, .06, .06];
  if (o.move) framed = fit(o.move, { yaw: view.home, pitch: view.hp, aspect: asp, margin: m, loose: o.loose || 1.2 });
  else { const [y0, y1] = o.frame || [-.015, 1.845], fov = 24, H = y1 - y0, k = 1 - m[2] - m[3], d = Math.max(H / (2 * Math.tan(fov * Math.PI / 360) * k), (o.win ? 1.06 : 1.0) / (2 * Math.tan(fov * Math.PI / 360) * asp * (1 - m[0] - m[1]))), full = 2 * d * Math.tan(fov * Math.PI / 360); framed = { fov, dist: d, target: [0, (y0 + y1) / 2 + full * (m[2] - m[3]) / 2, 0] }; }
}
// To save the battery: never more than 90 pictures a second, and 30 when nobody has touched the phone for a while.
let stir = 0; const REST = 2e4; addEventListener('pointerdown', () => { stir = performance.now(); }, { capture: true, passive: true });
function frame(t) {
  raf = 0; if (!host || !gl || !seen || document.hidden) return;
  const easygoing = t - stir > REST && !drag && !glide && !wait && yawTo == null && lit === goal(); if (t - last < (easygoing ? 30 : 10)) { raf = requestAnimationFrame(frame); return; }
  if (!easygoing) tune((t - last) / 1000); const dt = Math.min(.05, (t - last) / 1000 || 0), g = goal(); last = t;
  if (still.matches) lit = g; else if (lit !== g) { const sp = wait ? 7.5 : lit > 1 ? 1.35 : g < lit ? 1.9 : 1.25; lit = g > lit ? Math.min(g, lit + dt * sp) : Math.max(g, lit - dt * sp); }
  if (wait && lit <= 0) { take(wait); load(); }
  if (!o.paused && o.seek == null && !parked()) clock += dt * o.speed;
  if (glide) { view.yaw += glide * dt; glide *= Math.exp(-dt * 3.1); if (Math.abs(glide) < 5) glide = 0; } // the turn goes on a little after the finger lets go
  if (yawTo != null) { const d = ((yawTo - view.yaw + 540) % 360) - 180; view.yaw += d * Math.min(1, dt * 9); if (Math.abs(d) < .4) yawTo = null; }
  else if (!view.touched && !o.paused && !still.matches) { if (o.spin) view.yaw += dt * 14; else if (o.move && !o.hold) view.yaw = view.home + Math.sin(clock * .42) * 9; }
  draw(); if (moving()) raf = requestAnimationFrame(frame);
}
// Parked: the man finishes his repetition and waits at the start of the next one.
const parked = () => o.park && (!o.move || still.matches || repAt(clock + REP.up * .02).phase === 3);
const moving = () => host && seen && !document.hidden && ((!o.paused && !parked()) || yawTo != null || glide || drag || wait || lit !== goal());
export function wake() { if (!raf && host && gl) { last = performance.now(); raf = requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake);
function draw() {
  if (!gl || !host || !framed) return;
  gl.on = lit; Object.assign(gl.cam, framed, { yaw: view.yaw - (still.matches ? 0 : 11 * (1 - Math.min(1, lit)) ** 2), pitch: view.pitch, shift: [0, 0] });
  if (o.move) {
    const auto = still.matches && o.seek == null && !o.asked, r = o.seek != null ? { s: o.seek, phase: -2 } : auto ? { s: .5, phase: -2 } : repAt(clock + REP.up * .02), f = MOVES[o.move].at(r.s);
    gl.pulse = .06 + .30 * r.s; gl.setPose(f.W || solve(f.pose), f.parts, f.flex); if (r.phase !== phase) { phase = r.phase; o.onPhase?.(phase); } o.onTick?.(r);
  } else if (o.win) { const v = win(still.matches ? 9 : clock); gl.pulse = .10 + .16 * v.sq; gl.setPose(solve(v.pose), [], { biceps: .5 + .3 * v.sq, triceps: .4, quads: .4 });
  } else { gl.pulse = .12 + .06 * Math.sin(clock * 2.2); gl.setPose(solve(idle(still.matches ? 0 : clock)), [], null); }
  gl.render();
}
let drag = null;
function bind(el) {
  if (el._stage) return; el._stage = 1;
  el.addEventListener('pointerdown', e => { if (host !== el || e.target.closest('button,a,input')) return; glide = 0; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId, t: performance.now(), m: performance.now(), v: 0 }; });
  el.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || host !== el) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5 && !drag.on) return; if (!drag.on) { drag.on = true; try { el.setPointerCapture(e.pointerId); } catch {} } const now = performance.now(), dt = Math.max(4, now - drag.m) / 1000; drag.m = now; drag.v = lerp(drag.v, -dx * .55 / dt, .45); view.touched = true; yawTo = null; view.yaw -= dx * .55; if (o.free || e.pointerType === 'mouse') view.pitch = clamp(view.pitch + dy * .35, -8, 58); if (!raf) { draw(); wake(); } });
  const up = e => { if (!drag || host !== el) return; const tap = !drag.on && performance.now() - drag.t < 400; if (drag.on && !still.matches && performance.now() - drag.m < 70) { glide = clamp(drag.v, -460, 460); wake(); } drag = null; if (tap && o.onTap && e.type === 'pointerup') o.onTap(); if (tap && o.onPick && e.type === 'pointerup') { const b = el.getBoundingClientRect(); o.onPick(gl.pick(e.clientX - b.left, e.clientY - b.top)); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
