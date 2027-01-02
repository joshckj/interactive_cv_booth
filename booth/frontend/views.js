/* Which part of the picture each hand reader looks at. The hand model shrinks what it gets to a small square before it looks for
   hands, so hands further back disappear in a whole camera picture. Each person therefore gets a view of their own, around their
   head (the people finder in filters.js knows where heads are) or, as long as no head is known there, around their hands.
   Views stay put as long as they fit, because the model finds a hand again from where it was in the last picture. */
const REACH = 8;             // how far hands can be from the head, in head radiuses
const HEAD_MS = 3000;        // a head stays known this long after it was last found: hands often cover it
const HANDS_MS = 700;        // a view had hands this recently, so its reader is needed there
const LOOK_EVERY = 3;        // a reader without hands looks somewhere else every so many readings
const SWEEP = [[0, 0.56], [0.44, 0.56], [0, 0.4], [0.6, 0.4], [0.3, 0.4]];   // where it looks then: from, and how wide. The small ones are for people far back
const SPLIT = 0.03;          // neighbours' views overlap this much past the middle between them (share of the width)
const MOVE = 0.12;           // a view follows once it would be off by more than this, as a share of its size
const EDGE = 0.05;           // or when a hand comes this near to its edge

let spots = [], nextId = 1, n = 0, headsAt = 0, sweep = 0;
export const resetViews = () => { spots = []; n = 0; };
/* how many people there are */
export const peopleCount = () => peopleSpots().length;
export const scouted = () => sweep;
const whole = (vw, vh) => ({ x: 0, y: 0, w: vw, h: vh });
const palm = (h) => Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y) || 1;
const far = (s, p) => Math.hypot(s.x - p.x, s.y - p.y) / s.r;
const nearest = (p) => spots.reduce((b, s) => (!b || far(s, p) < far(b, p) ? s : b), null);
/* where people are, in picture px: their heads, or the middle of their two hands. They tell whose hands belong together (pairs.js) */
export const peopleSpots = () => spots.filter((s) => s.head || s.pairAt);

/* heads: from the people finder, 0 to 1 across the picture, found at `at`. hands: the last ones read */
function update(heads, at, hands, now, vw, vh) {
  if (heads && at !== headsAt) {
    headsAt = at; const free = new Set(spots);
    for (const o of heads) {
      const p = { x: o.x * vw, y: o.y * vh, r: Math.max(vh * 0.02, o.r * vw) };
      const s = [...free].filter((s) => Math.hypot(s.x - p.x, s.y - p.y) < (s.head ? 2 : 4) * Math.max(s.r, p.r)).sort((a, b) => far(a, p) - far(b, p))[0];
      if (s) { free.delete(s); Object.assign(s, p, { head: true, headAt: now }); } else spots.push({ id: nextId++, ...p, head: true, headAt: now, handsAt: -1e9, hands: [], view: null });
    }
  }
  for (const s of spots) s.hands = [];
  for (const h of hands) {
    let s = nearest(h[9]);
    if (!s || far(s, h[9]) > REACH * 1.3) { const r = Math.max(vh * 0.03, palm(h) * 0.9); s = { id: nextId++, x: h[9].x, y: h[9].y, r, head: false, headAt: -1e9, hands: [], view: null }; spots.push(s); }
    s.hands.push(h); s.handsAt = now;
  }
  // no head known: the middle of the hands will do
  for (const s of spots) if (!s.head && (s.hands.length > 1 || (s.hands.length && !s.pairAt))) { if (s.hands.length > 1) s.pairAt = now; s.x = s.hands.reduce((t, h) => t + h[9].x, 0) / s.hands.length; s.y = s.hands.reduce((t, h) => t + h[9].y, 0) / s.hands.length; s.r = Math.max(s.r, ...s.hands.map((h) => palm(h) * 0.9)); }
  spots = spots.filter((s) => now - Math.max(s.headAt, s.handsAt) < HEAD_MS);
}
/* the best view for a person. other: the other person, whose hands it should leave out */
function ideal(s, other, vw, vh) {
  let x0 = s.x - s.r * REACH, x1 = s.x + s.r * REACH, y0 = s.y - s.r * (REACH - 1), y1 = s.y + s.r * (REACH + 1);
  if (other && Math.abs(other.x - s.x) > Math.max(s.r, other.r)) { const mid = (s.x + other.x) / 2; if (other.x > s.x) x1 = Math.min(x1, mid + vw * SPLIT); else x0 = Math.max(x0, mid - vw * SPLIT); }
  for (const h of s.hands) { const m = palm(h) * 0.5; for (const p of h) { x0 = Math.min(x0, p.x - m); x1 = Math.max(x1, p.x + m); y0 = Math.min(y0, p.y - m); y1 = Math.max(y1, p.y + m); } }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(vw, x1); y1 = Math.min(vh, y1);
  // the long side decides how much it is shrunk, so the short one may as well show more
  const long = Math.max(x1 - x0, y1 - y0);
  if (y1 - y0 < long) { const add = Math.min(vh, long) - (y1 - y0); y0 = Math.max(0, Math.min(y0 - add / 2, vh - (y1 - y0) - add)); y1 = Math.min(vh, y0 + Math.min(vh, long)); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
function settle(s, want, vw, vh) {
  const v = s.view;
  if (v) {
    const size = Math.max(v.w, v.h), off = Math.max(Math.abs(v.x - want.x), Math.abs(v.y - want.y), Math.abs(v.x + v.w - want.x - want.w), Math.abs(v.y + v.h - want.y - want.h)) / size;
    const near = (p) => (v.x > 0 && p.x < v.x + v.w * EDGE) || (v.x + v.w < vw && p.x > v.x + v.w * (1 - EDGE)) || (v.y > 0 && p.y < v.y + v.h * EDGE) || (v.y + v.h < vh && p.y > v.y + v.h * (1 - EDGE));
    const edge = s.hands.some((h) => h.some(near)), busy = s.hands.length > 1;
    if (!edge && off < (busy ? MOVE * 2 : MOVE)) return v;
  }
  return (s.view = want);
}
/* Call once per reading. Returns the views for the two readers, in picture px. hurry: look for more people right now */
export function planViews({ heads, at, hands, now, vw, vh, hurry }) {
  update(heads, at, hands, now, vw, vh); n++;
  const has = (s) => now - s.handsAt < HANDS_MS, two = [...spots].sort((a, b) => has(b) - has(a) || b.r - a.r).slice(0, 2), [a, b] = two;
  for (const s of spots) if (!two.includes(s)) s.view = null;
  const views = [];
  if (!a) views.push(whole(vw, vh));
  else {
    const v = settle(a, ideal(a, b, vw, vh), vw, vh);
    views.push(!b && v.w > vw * 0.7 ? whole(vw, vh) : v);
    if (b) views.push(settle(b, ideal(b, a, vw, vh), vw, vh));
  }
  // the same reader stays with the same person
  if (b && a.reader === 1 && b.reader !== 1) views.reverse();
  if (b) { const flip = a.reader === 1 && b.reader !== 1; a.reader = flip ? 1 : 0; b.reader = flip ? 0 : 1; } else if (a) a.reader = 0;
  // a reader that has nothing to follow sweeps the rest of the picture for somebody else. All the time as long as there are no hands
  const quiet = !spots.some(has), idle = !b || (quiet && !b.head) ? 1 : has(b) ? -1 : b.reader;
  if (idle >= 0 && (hurry || quiet || n % LOOK_EVERY === 0)) {
    const [x, w] = SWEEP[sweep++ % SWEEP.length], h = Math.min(vh, w * vw); views[idle] = { x: x * vw, y: (vh - h) * 0.6, w: w * vw, h };
  }
  return views.map((v) => ({ ...v, of: vw }));
}
