// Small helpers shared by every screen.
import { S } from './store.js';
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const num = (x, c = '') => `<span class="n ${c}">${x}</span>`;
// Plain words with their numbers set in the number font.
export const rich = t => esc(t).replace(/\d[\d,.]*\d|\d/g, m => num(m));
export const nf = x => { const r = Math.round(x * 10) / 10; return r >= 1000 ? r.toLocaleString('en-US') : String(r); };
// Weights keep their quarters: 6.25 stays 6.25.
export const wt = x => { const r = Math.round(x * 100) / 100; return r >= 1000 ? r.toLocaleString('en-US') : String(r); };
// Arabic counting: one, two, 3-10, 11+
export const cnt = (n, w) => n === 1 ? w[0] : n === 2 ? w[1] : `${num(n)} ${n % 100 >= 3 && n % 100 <= 10 ? w[2] : w[3]}`;
export const many = (n, w) => n % 100 >= 3 && n % 100 <= 10 ? w[2] : w[3]; // the word beside a large number
export const W = { set: ['جولة وحدة', 'جولتين', 'جولات', 'جولة'], ses: ['حصة وحدة', 'حصتين', 'حصص', 'حصة'], min: ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'], ex: ['تمرين واحد', 'تمرينين', 'تمارين', 'تمرين'], rep: ['عدّة', 'عدّتين', 'عدّات', 'عدّة'], day: ['يوم', 'يومين', 'أيام', 'يوم'] };
export const digits = s => String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[٫,،]/g, '.').replace(/[^\d.]/g, '');
export const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export function ago(t) { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(t); d1.setHours(0, 0, 0, 0); const n = Math.round((d0 - d1) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'أمس' : n < 7 ? DAYS[d1.getDay()] : `${d1.getDate()}/${d1.getMonth() + 1}`; }
const DATE = (() => { try { return new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' }); } catch { return null; } })();
export const dated = t => DATE ? DATE.format(new Date(t)) : `${new Date(t).getDate()}/${new Date(t).getMonth() + 1}`;
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const unit = () => S.opt.unit;
let tt = 0; export function toast(m) { const t = $('#toast'); t.innerHTML = `<span>${esc(m)}</span>`; clearTimeout(tt); tt = setTimeout(() => { t.innerHTML = ''; }, 2600); }

// Bottom sheet
let onClose = null, back = null;
export function sheet(title, html, close) {
  const s = $('#sheet'), old = s.hidden ? null : $('.dlg', s), same = old?.getAttribute('aria-label') === title, y = same ? old.scrollTop : 0, on = same && old.contains(document.activeElement) ? document.activeElement.dataset : null; back = back || document.activeElement;
  s.innerHTML = `<div class="dlg${same ? ' again' : ''}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="icon" data-a="close" aria-label="إغلاق">${ic('x')}</button></div>${html}</div>`; s.hidden = false; onClose = close;
  const d = $('.dlg', s); d.scrollTop = y; (on?.a && $(`[data-a="${on.a}"]${on.v ? `[data-v="${on.v}"]` : ''}`, d) || d).focus({ preventScroll: true }); // redrawn after a choice: it stays where he was
}
export function closeSheet() { const s = $('#sheet'); if (s.hidden) return; s.hidden = true; s.innerHTML = ''; const f = onClose; onClose = null; f?.(); back?.isConnected && back.focus({ preventScroll: true }); back = null; }

// Line chart. pts: [{x, y, l}], goal: optional dashed line
export function chart(el, pts, { fmt = nf, dots = true } = {}) {
  const w = el.clientWidth || 320, h = el.clientHeight || 190, L = 6, R = 44, T = 16, B = 26; if (!pts.length) { el.innerHTML = ''; return; }
  let y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y)); const pad = Math.max((y1 - y0) * .18, y1 * .012, .5); y0 -= pad; y1 += pad; const one = pts.length === 1, x0 = pts[0].x - (one ? 1 : 0), x1 = Math.max(pts[pts.length - 1].x, x0 + 1) + (one ? 1 : 0);
  const X = x => L + (w - L - R) * (x - x0) / (x1 - x0), Y = y => T + (h - T - B) * (1 - (y - y0) / (y1 - y0)), last = pts[pts.length - 1];
  const g = [y0 + (y1 - y0) * .15, (y0 + y1) / 2, y1 - (y1 - y0) * .15].map(v => `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${w - R + 7}" y="${Y(v) + 5}">${fmt(v)}</text>`).join('');
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');
  const lab = pts.length > 1 ? [pts[0], last] : [last];
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.innerHTML = `${g}${pts.length > 1 ? `<path d="${d}L${X(last.x)} ${h - B}L${X(x0)} ${h - B}Z" fill="var(--red)" opacity=".1"/><path d="${d}" fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${dots ? pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p === last ? 6 : 3.4}" fill="${p === last ? 'var(--red)' : 'var(--sheet)'}" stroke="var(--red)" stroke-width="2.4"/>`).join('') : ''}${lab.map((p, i) => `<text x="${X(p.x)}" y="${h - 6}" text-anchor="${one ? 'middle' : i ? 'end' : 'start'}">${p.l}</text>`).join('')}`;
}
