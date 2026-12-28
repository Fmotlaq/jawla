// What the hand and the ear notice: a light tap, the clank of a plate, the bell after a rest,
// and pictures that turn into the next one instead of blinking.
import { S } from './store.js';
export const still = matchMedia('(prefers-reduced-motion: reduce)');

let ac = null;
export function wakeAudio() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} /* never stops the music that is playing */ try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); } catch {} }
function note(type, f, t, up, down, loud, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + down); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + down); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + down + .05); }
const play = fn => { if (!S.opt.sound || !ac) return; try { fn(ac.currentTime + .01); } catch {} };
export const bell = () => play(t => [0, .22, .44].forEach((d, i) => note('triangle', i === 2 ? 1175 : 880, t + d, .02, i === 2 ? .55 : .19, .5)));
export const count = () => play(t => note('triangle', 660, t, .006, .09, .16)); // three, two, one
// Iron on iron: a short thud and a few tones that do not agree with each other.
export const clank = (loud = 1) => play(t => { note('sine', 150, t, .004, .13, .34 * loud, 62); [[523, .10, .30], [1187, .13, .40], [1747, .09, .28], [2489, .06, .20], [3671, .035, .12]].forEach(([f, g, d]) => note('sine', f * (.992 + Math.random() * .016), t, .003, d, g * loud)); });
export function buzz(ms = 12) {
  try {
    if (navigator.vibrate) { navigator.vibrate(ms); return; }
    if (!('ontouchend' in document)) return; // iPhone: the tick of a system switch, off screen
    const l = document.createElement('label'), i = document.createElement('input'); l.setAttribute('aria-hidden', 'true'); l.style.display = 'none'; i.type = 'checkbox'; i.setAttribute('switch', ''); l.append(i); document.head.append(l); l.click(); l.remove();
  } catch {}
}

/* ---- one picture becomes the next ---- */
let hero = null, run = null;
export const mark = el => { if (hero) hero.style.viewTransitionName = ''; hero = el || null; if (hero) hero.style.viewTransitionName = 'stage'; };
export const grow = () => { document.documentElement.dataset.vt = 'grow'; }; // between a small picture and the studio, not between two pages
// flood: {x, y} on the screen, where the new colour starts from
export function change(fn, flood) {
  if (!document.startViewTransition || still.matches || document.hidden) { fn(); mark(null); return; }
  const r = document.documentElement; run?.skipTransition(); if (flood) r.dataset.vt = 'flood'; else delete r.dataset.vt;
  const t = run = document.startViewTransition(fn), end = () => { if (run === t) { run = null; delete r.dataset.vt; mark(null); } };
  t.ready.then(() => { if (!flood || !hero) return; const b = hero.getBoundingClientRect(), x = flood.x - b.left, y = Math.min(flood.y - b.top, b.height + 40), R = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)) + 20; r.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.35,.65,.2,1)', pseudoElement: '::view-transition-new(stage)' }); }, () => {});
  t.finished.then(end, end); t.updateCallbackDone?.catch(e => console.warn(e));
}
