// The live 3D view. One canvas is shared by the whole app and moves to whichever screen needs it.
import { Stage, hexLin } from './gl.js';
import { solve, unpack, M } from './body.js';
import { MOVES, repAt, REP } from './moves.js';
import './moves2.js';
import { fit, scene } from './fit.js';
import { WORLDS, HOT } from './worlds.js';
import { clamp, lerp } from './math3.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
let gl = null, failed = false, starting = null, canvas = null;
let host = null, o = {}, raf = 0, seen = true, last = 0, clock = 0, view = null, yawTo = null;
const see = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); });
const size = new ResizeObserver(() => { if (host) { refit(); draw(); } });

// Keeps the motion smooth on weaker phones: one cheaper step at a time, and back up when a step did not help
// (a phone that is saving battery draws 30 frames a second whatever the picture costs).
const STEPS = [[2, 3], [1.5, 3], [1.5, 2], [1, 2]]; let step = 0, sum = 0, n = 0, before = 0, calm = false;
function tune(dt) {
  if (calm || dt <= 0 || dt > .25) return; sum += dt; if (++n < 45) return; const avg = sum / n; sum = n = 0;
  if (before && avg > before * .86 && before < .037) { step--; calm = true; refit(); return; }
  before = 0; if (avg > .026 && step < STEPS.length - 1) { before = avg; step++; refit(); } else if (step === STEPS.length - 1) calm = true;
}
export const ready = () => !!gl;
export const broken = () => failed;
export async function start() {
  if (gl || failed) return !!gl;
  return starting ||= (async () => {
    try {
      const r = await fetch('data/body.json'), mesh = unpack(await r.json());
      canvas = document.createElement('canvas'); canvas.className = 'cv'; canvas.setAttribute('aria-hidden', 'true');
      gl = new Stage(canvas, mesh);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
      canvas.addEventListener('webglcontextrestored', () => { gl.primReady = false; gl.init(); if (host) { load(); wake(); } });
      return true;
    } catch (e) { console.warn('3D view is off:', e.message); failed = true; return false; }
  })();
}
export function look(w) {
  const g = WORLDS[w].gl, c = (h, s) => [...hexLin(h), s], light = w === 'white' || w === 'yellow';
  return { pal: [c(g.frame, .35), c(g.dark, .3), c(g.pad, .45), c('#c9ccd2', .85), c('#0c0d10', .2), c(g.stack, .35), c(g.move, .4), c('#ffffff', .3), c('#e9e4dc', .16), c('#25272c', .25), c('#f2f0ea', .3), c('#15171e', .08), c(HOT, .4), c('#15171e', .3)],
    skin: hexLin('#e9e4dc'), hot: hexLin(HOT), stripe: hexLin(w === 'white' ? '#ffffff' : w === 'yellow' ? '#ffffff' : '#ffffff'), shade: light ? .42 : .5, reach: 1.9 };
}
const idle = t => { // standing easy, breathing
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
// opts: { move | body, world, hi, margin, spin, free, onPhase, onPick, paused, speed, yaw }
export function mount(el, opts) {
  o = Object.assign({ world: 'blue', speed: 1 }, opts); view = null; yawTo = null; clock = 0;
  if (host && host !== el) { size.unobserve(host); see.unobserve(host); }
  host = el; if (!gl) { start().then(ok => { if (ok && host === el) attach(); else if (!ok) { el.classList.add('no3d'); if (!el.querySelector('.noimg')) el.closest('.show,.finman')?.classList.add('flat'); } }); return api; }
  attach(); return api;
}
function attach() {
  if (canvas.parentNode !== host) host.prepend(canvas);
  bind(host); size.observe(host); see.observe(host); seen = true; load(); host.classList.add('live'); wake();
}
export function unmount() { if (host) { size.unobserve(host); see.unobserve(host); } host = null; cancelAnimationFrame(raf); raf = 0; canvas?.remove(); }
export function set(opts) { const m = opts.move && opts.move !== o.move, w = opts.world && opts.world !== o.world; Object.assign(o, opts); if (!gl || !host) return; if (m) { view = null; yawTo = null; clock = 0; } if (m || w || opts.hi || 'body' in opts) load(); wake(); }
const api = { set, unmount, yaw: y => { yawTo = y; view.touched = true; wake(); }, reset: () => { view.touched = false; yawTo = view.home; wake(); }, seek: s => { o.seek = s; wake(); draw(); }, toggle: () => { if (still.matches && !o.asked) { o.asked = true; o.paused = false; } else o.paused = !o.paused; wake(); return !o.paused; } };
export default api;

function load() {
  gl.look = look(o.world); gl.hi.fill(0); gl.side = 0;
  let hi = o.hi;
  if (o.move) { const m = MOVES[o.move]; gl.setMachine(scene(o.move).geo); hi = m.hi; gl.side = m.side || 0; } else gl.setMachine(null);
  for (const k in hi) if (k in M) gl.hi[M[k]] = hi[k];
  if (!view) { const c = o.move ? MOVES[o.move].cam : { yaw: o.yaw ?? 24, pitch: 5 }; view = { yaw: c.yaw, pitch: c.pitch, home: c.yaw, hp: c.pitch, touched: false }; }
  refit();
}
let framed = null;
function refit() {
  if (!gl || !host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  gl.passes = STEPS[step][1]; gl.resize(w, h, Math.min(STEPS[step][0], devicePixelRatio || 1)); const asp = w / h, m = o.margin || [.05, .05, .06, .06];
  if (o.move) framed = fit(o.move, { yaw: view.home, pitch: view.hp, aspect: asp, margin: m, loose: o.loose || 1.16 });
  else { const [y0, y1] = o.frame || [-.015, 1.845], fov = 24, H = y1 - y0, k = 1 - m[2] - m[3], d = Math.max(H / (2 * Math.tan(fov * Math.PI / 360) * k), (o.win ? 1.06 : 1.0) / (2 * Math.tan(fov * Math.PI / 360) * asp * (1 - m[0] - m[1]))), full = 2 * d * Math.tan(fov * Math.PI / 360); framed = { fov, dist: d, target: [0, (y0 + y1) / 2 + full * (m[2] - m[3]) / 2, 0] }; }
}
function frame(t) {
  raf = 0; if (!host || !gl || !seen || document.hidden) return;
  tune((t - last) / 1000); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (!o.paused && o.seek == null) clock += dt * o.speed;
  if (yawTo != null) { const d = ((yawTo - view.yaw + 540) % 360) - 180; view.yaw += d * Math.min(1, dt * 9); if (Math.abs(d) < .4) yawTo = null; }
  else if (!view.touched && !o.paused && !still.matches) { if (o.spin) view.yaw += dt * 14; else if (o.move && !o.hold) view.yaw = view.home + Math.sin(clock * .42) * 9; }
  draw(); if (moving()) raf = requestAnimationFrame(frame);
}
const moving = () => host && seen && !document.hidden && (!o.paused || yawTo != null || drag);
export function wake() { if (!raf && host && gl) { last = performance.now(); raf = requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake);
let phase = -1;
function draw() {
  if (!gl || !host || !framed) return;
  Object.assign(gl.cam, framed, { yaw: view.yaw, pitch: view.pitch, shift: [0, 0] });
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
  el.addEventListener('pointerdown', e => { if (host !== el || e.target.closest('button,a,input')) return; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId, t: performance.now() }; });
  el.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || host !== el) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5 && !drag.on) return; if (!drag.on) { drag.on = true; try { el.setPointerCapture(e.pointerId); } catch {} } view.touched = true; yawTo = null; view.yaw -= dx * .55; if (o.free || e.pointerType === 'mouse') view.pitch = clamp(view.pitch + dy * .35, -8, 58); if (!raf) { draw(); wake(); } });
  const up = e => { if (!drag || host !== el) return; const tap = !drag.on && performance.now() - drag.t < 400; drag = null; if (tap && o.onPick && e.type === 'pointerup') { const b = el.getBoundingClientRect(); o.onPick(gl.pick(e.clientX - b.left, e.clientY - b.top)); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
