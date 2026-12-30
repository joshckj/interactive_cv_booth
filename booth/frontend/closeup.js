/* Keeps a hand going when it is too close to the camera for the hand model, so frames can be big.
   The model has to see the palm. Up close the palm slides out of view while the fingertips are still there. From then on
   the finger finder (fingers/finder.js) looks for the fingertips around where they just were. It goes by what
   fingers look like, not by colour, and never needs the palm. If it can't run on this computer, the picture around each
   tip is followed instead, which is less sure. */
import { loadFinder, run, N, G, C } from "./fingers/finder.js";

let finder = false;
loadFinder().then((ok) => { finder = ok; }).catch((e) => console.warn("finger finder:", e));

/* ---------- the finger finder ---------- */
const VIEW = 2.5, ASIDE = 0.18;  // its view: this many hand lengths wide, moved this much towards the hand's body
const SURE = 0.2;                // how sure it must be of both tips
const UNSURE_MS = 400;           // it may be unsure this long before the hand is given up
const AGAIN = 0.35, AGAIN_MS = 2500;  // after that it keeps looking in the same spot for a while, but must be surer
const REST = [12, 16, 20];       // the other fingertips. They don't make the frame, they only get a box
const REST_SURE = 0.3;
const EDGE = 0.05;               // a tip this near the edge of the picture (a share of its size) may have slipped out
const ALONE_MS = 2500;           // one close hand can't make a frame, so without a second one it's given up after this long
const FIND_MS = 30000;           // the model has to confirm the hand at least this often
const view = Object.assign(document.createElement("canvas"), { width: N, height: N }), vx = view.getContext("2d", { willReadFrequently: false });   // false: only this small view is read back, not the whole camera picture
vx.imageSmoothingQuality = "high";     // averages the grain away
/* every hand is looked at the same way: index tip up, thumb down, its body on the right. Returns picture px -> view px */
function viewOf(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, g = Math.hypot(dx, dy), L = Math.max(g, 0.75 * m.palm);
  if (g > 0.35 * L) m.angle = Math.atan2(dy, dx);
  const c = Math.cos(m.angle), s = Math.sin(m.angle), ux = -s * m.side, uy = c * m.side, k = N / (L * VIEW);
  const cx = (a.x + b.x) / 2 + ux * L * ASIDE, cy = (a.y + b.y) / 2 + uy * L * ASIDE;
  return { ux: ux * k, uy: uy * k, vx: -c * k, vy: -s * k, k, tx: N / 2 - (ux * cx + uy * cy) * k, ty: N / 2 + (c * cx + s * cy) * k };
}
const into = (v, p) => ({ x: v.ux * p.x + v.uy * p.y + v.tx, y: v.vx * p.x + v.vy * p.y + v.ty });
const back = (v, p) => { const x = (p.x - v.tx) / (v.k * v.k), y = (p.y - v.ty) / (v.k * v.k); return { x: v.ux * x + v.vx * y, y: v.uy * x + v.vy * y }; };
function drawView(source, v, vw, vh) {
  const w = source.width, h = source.height, far = 4 * N / v.k;
  vx.setTransform(v.ux, v.vx, v.uy, v.vy, v.tx, v.ty);
  // past the edge of the picture its outermost pixels go on
  for (const [sx0, sw, x, dw] of [[0, 1, -far, far + 1], [w - 1, 1, vw - 1, far], [0, w, 0, vw]])
    for (const [sy0, sh, y, dh] of [[0, 1, -far, far + 1], [h - 1, 1, vh - 1, far], [0, h, 0, vh]]) vx.drawImage(source, sx0, sy0, sw, sh, x, y, dw, dh);
  return vx.getImageData(0, 0, N, N).data;
}
/* same average and spread for every view, so neither the light nor the skin tone matters */
function evenOut(d, out, at) {
  const n = N * N, mean = [0, 0, 0]; let all = 0, sq = 0;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const x = d[i * 4 + c] / 255; mean[c] += x; all += x; sq += x * x; }
  const spread = Math.sqrt(Math.max(0, sq / (3 * n) - (all / (3 * n)) ** 2)) + 0.02;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[at + i * 3 + c] = (d[i * 4 + c] / 255 - mean[c] / n) / spread;
}
/* the best spot for one tip, preferring spots near where it's expected */
function bestSpot(d, at, ch, want) {
  let top = -1, bx = 0, by = 0;
  const ex = want.x / 4 - 0.5, ey = want.y / 4 - 0.5, val = (x, y) => d[at + (y * G + x) * C + ch];
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const s = val(x, y) * Math.exp(-((x - ex) ** 2 + (y - ey) ** 2) / 162); if (s > top) { top = s; bx = x; by = y; } }
  let sw = 0, sx1 = 0, sy1 = 0;
  for (let y = Math.max(0, by - 2); y <= Math.min(G - 1, by + 2); y++) for (let x = Math.max(0, bx - 2); x <= Math.min(G - 1, bx + 2); x++) { const s = val(x, y) ** 2; sw += s; sx1 += s * x; sy1 += s * y; }
  return { x: (sx1 / sw + 0.5) * 4, y: (sy1 / sw + 0.5) * 4, sure: val(bx, by) };
}
/* looks for the tips of these hands ({m, a, b}: the hand, and where its thumb and index tip are expected) */
function findTips(asks, source, vw, vh) {
  const pics = new Float32Array(2 * N * N * 3);
  asks.forEach((q, i) => { q.v = viewOf(q.m, q.a, q.b); evenOut(drawView(source, q.v, vw, vh), pics, i * N * N * 3); });
  const d = run(pics, 2);                                                  // always two, so the graphics card can reuse everything
  asks.forEach((q, i) => {
    const at = i * G * G * C, spot = (p, ch) => bestSpot(d, at, ch, into(q.v, p));
    const t = [q.a, q.b].map(spot), rest = REST.map((n, j) => spot(q.m.pts[n], j + 2));
    q.sure = t.map((p) => p.sure); [q.a, q.b] = t.map((p) => back(q.v, p));
    q.rest = rest.map((p) => ({ ...back(q.v, p), sure: p.sure }));
  });
}
/* the hand as the model last saw it, moved and turned so its tips sit on a and b. Its size stays, unless the tips say it's closer */
function placeHand(m, a, b) {
  const g = gap(a, b);
  m.palm = Math.max(m.palm, g / 2);
  const o = m.model, p = o[4], q = o[8], turn = g > 0.35 * m.palm ? Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(q.y - p.y, q.x - p.x) : m.turn || 0;
  m.turn = turn;
  const k = m.palm / (size(o) || 1), c = Math.cos(turn) * k, s = Math.sin(turn) * k, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, x0 = (a.x + b.x) / 2, y0 = (a.y + b.y) / 2;
  const pts = o.map((t) => { const x = t.x - mx, y = t.y - my; return { x: x0 + c * x - s * y, y: y0 + s * x + c * y }; });
  pts[4] = a; pts[8] = b; pts.followed = true; pts.sig = m.sure;
  return pts;
}

/* ---------- without it: follow the picture around each tip ---------- */
const W = 320;                 // width of the small grey picture the fingertips are followed in
const R = 12;                  // half the size of the patch around a fingertip
const REACH = 15;              // how far a fingertip may move between two readings, beyond where it was heading
const MATCH = 0.72;            // how alike the patch must stay, 1 = the same
const LIMIT_MS = 8000;         // the model has to confirm the hand at least this often
const TIPS = [4, 8];           // thumb, index

const small = document.createElement("canvas"), sx = small.getContext("2d", { willReadFrequently: true });
let lostAt = -1e9;             // when a close hand was last given up on
let mine = [];                 // the hands being used, up to 2, or 4 with two people: {pts, seen, patches, move, carried}
export const resetHands = () => { mine = []; lostAt = -1e9; };
/* a hand was lost up close just now and hasn't come back */
export const tooClose = (now) => mine.filter((m) => !m.hidden).length < 2 && now - lostAt < 3000;
export const carrying = () => mine.some((m) => m.carried && !m.hidden);

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const size = (h) => gap(h[0], h[9]);

/* ---------- one hand counted twice ---------- */
/* The model sometimes finds a second, smaller hand on the same hand, and a followed hand can slide onto other fingers of a
   hand that's already there. Two real hands making a frame have their palms well apart, and neither one's thumb and index
   tips both lie on the other hand. */
const SAME_PALM = 1, SAME_TIPS = 0.05;   // in palm lengths of the bigger hand: palms closer than this, or tips within this of the other hand
const SMALL = 0.45, SMALL_PALM = 1.7;    // a hand less than this share of the other's size, with its palm closer than this, is a mistake too
const turnOf = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/* the outline round all the points of a hand */
function outline(h) {
  const pts = [...h].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && turnOf(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return half(pts).concat(half(pts.reverse()));
}
/* how far p is outside an outline, 0 = on or in it */
function outsideBy(p, line) {
  let best = Infinity, within = true;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length], dx = b.x - a.x, dy = b.y - a.y;
    if (turnOf(a, b, p) < 0) within = false;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, gap(p, { x: a.x + t * dx, y: a.y + t * dy }));
  });
  return within ? 0 : best;
}
const middle = (h) => { const m = { x: 0, y: 0 }; for (const i of [0, 5, 9, 13, 17]) { m.x += h[i].x / 5; m.y += h[i].y / 5; } return m; };
export function sameHand(a, b) {
  const s = Math.max(size(a), size(b)) || 1, on = (h, line) => TIPS.every((t) => outsideBy(h[t], line) < SAME_TIPS * s);
  const small = Math.min(size(a), size(b)) < SMALL * s;
  return gap(middle(a), middle(b)) < (small ? SMALL_PALM : SAME_PALM) * s || on(a, outline(b)) || on(b, outline(a));
}
/* the hands the model found, each only once: the bigger one is the real one */
export const eachOnce = (hands) => hands.filter((h, i) => !hands.some((o, j) => j !== i && (size(o) > size(h) || (size(o) === size(h) && j < i)) && sameHand(h, o)));

/* could a hand the model sees be the one that is being followed, rather than somebody else's? */
const comesBack = (h, was) => size(h) > 0.5 * size(was) && size(h) < 2 * size(was) && gap(middle(h), middle(was)) < 2 * Math.max(size(h), size(was));
/* two hands are in use and the model sees another one that is neither of them: somebody else has joined in */
export const someoneElse = (hands) => { const m = mine.filter((m) => !m.hidden); return m.length > 1 && m.some((o) => o.carried) && hands.some((h) => !m.some((o) => comesBack(h, o.pts) || sameHand(h, o.pts))); };

function grey(source, vw) {
  const h = Math.max(1, Math.round((W * source.height) / source.width));
  if (small.width !== W || small.height !== h) { small.width = W; small.height = h; }
  sx.drawImage(source, 0, 0, W, h);
  const d = sx.getImageData(0, 0, W, h).data, g = new Float32Array(W * h);
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  return { g, w: W, h, k: W / vw };
}
/* the patch around x,y with its average and spread taken out, so brightness changes don't matter */
function patch(pic, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (x < 2 || y < 2 || x > pic.w - 3 || y > pic.h - 3) return null;      // the fingertip itself has left the picture
  const n = 2 * R + 1, p = new Float32Array(n * n); let sum = 0;
  for (let j = 0, i = 0; j < n; j++) for (let c = 0; c < n; c++, i++) {
    const px = Math.min(pic.w - 1, Math.max(0, x + c - R)), py = Math.min(pic.h - 1, Math.max(0, y + j - R));
    sum += p[i] = pic.g[py * pic.w + px];
  }
  const mean = sum / p.length; let s = 0;
  for (let i = 0; i < p.length; i++) { p[i] -= mean; s += p[i] * p[i]; }
  s = Math.sqrt(s);
  if (s < 60) return null;                                                // nothing to hold on to
  for (let i = 0; i < p.length; i++) p[i] /= s;
  return p;
}
const alike = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function find(pic, was, x, y) {
  let best = null, top = MATCH - 0.08;                                    // the coarse steps may just miss the best spot
  const seen = new Map(), at = (i, j) => { const k = i * 100 + j; if (!seen.has(k)) { const p = patch(pic, x + i, y + j); seen.set(k, p ? alike(was, p) : -1); } return seen.get(k); };
  for (let j = -REACH; j <= REACH; j += 3) for (let i = -REACH; i <= REACH; i += 3) { const s = at(i, j); if (s > top) { top = s; best = [i, j]; } }
  if (!best) return null;
  for (let n = 0, from = null; n < 5 && best !== from; n++) {               // then step to the best neighbour until there is none
    from = best; const [ci, cj] = from;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) if (at(i, j) > top) { top = at(i, j); best = [i, j]; }
  }
  if (top < MATCH) return null;
  const [i, j] = best, peak = (l, c, r) => { const d = l - 2 * c + r; return d < 0 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * d))) : 0; };
  return { x: Math.round(x) + i + peak(at(i - 1, j), top, at(i + 1, j)), y: Math.round(y) + j + peak(at(i, j - 1), top, at(i, j + 1)), score: top };
}
/* the whole hand, moved, turned and scaled so its thumb and index tips land on a and b */
function carryPoints(pts, a, b) {
  const p = pts[4], q = pts[8], dx = q.x - p.x, dy = q.y - p.y, n = dx * dx + dy * dy || 1, ex = b.x - a.x, ey = b.y - a.y;
  const c = (ex * dx + ey * dy) / n, s = (ey * dx - ex * dy) / n;
  return pts.map((o) => { const x = o.x - p.x, y = o.y - p.y; return { x: a.x + c * x - s * y, y: a.y + s * x + c * y }; });
}
function follow(m, pic, now) {
  if (!m.patches || now - m.seen > LIMIT_MS) return false;
  const found = TIPS.map((t, i) => find(pic, m.patches[i].look, m.pts[t].x * pic.k + m.move[i].x, m.pts[t].y * pic.k + m.move[i].y));
  if (found.some((f) => !f)) return false;
  const next = found.map((f) => ({ x: f.x / pic.k, y: f.y / pic.k })), r = gap(next[0], next[1]) / (gap(m.pts[4], m.pts[8]) || 1);
  if (r < 0.7 || r > 1.4) return false;                                  // the two tips can't jump apart or together
  m.move = found.map((f, i) => ({ x: (f.x - m.pts[TIPS[i]].x * pic.k) * 0.7, y: (f.y - m.pts[TIPS[i]].y * pic.k) * 0.7 }));
  m.pts = carryPoints(m.pts, next[0], next[1]);
  // take a new look only once the tip has moved or changed, so a hand held still can't drift
  found.forEach((f, i) => { const o = m.patches[i]; if (f.score < 0.93 || gap(f, o) > 5) { const look = patch(pic, f.x, f.y); if (look) m.patches[i] = { look, x: f.x, y: f.y }; } });
  m.carried = true;
  return true;
}
/* put the finder's tips in, and keep what the model itself read for judging a pinch */
function fixTips(m, h) { m.pts = h.slice(); TIPS.forEach((t, i) => { m.pts[t] = { x: h[t].x + m.fix[i].x, y: h[t].y + m.fix[i].y }; }); m.pts.read = h; m.pts.sig = h.sig; m.pts.side = h.side; }
/* hands: what the model found (21 points each). source: the camera picture. vw: how wide the hands' own px are.
   most: how many hands there can be. Returns the hands to use, with a dropped one filled in where possible. Call once per reading. */
export function keepHands(hands, source, now, vw = source.width, most = 2) {
  const vh = (vw * source.height) / source.width, left = [...hands], asks = [];
  let out = [];
  let pic = null; const look = () => (pic ||= grey(source, vw));
  mine = mine.filter((m) => now - m.last < 400);
  for (const m of mine) {
    const near = (h) => (gap(h[4], m.pts[4]) + gap(h[8], m.pts[8])) / 2;
    const h = left.filter((h) => near(h) < 0.6 * Math.max(size(m.pts), gap(m.pts[4], m.pts[8])) && size(h) > 0.55 * size(m.pts) && size(h) < 1.8 * size(m.pts)).sort((a, b) => near(a) - near(b))[0];
    if (h) {
      left.splice(left.indexOf(h), 1); m.move = TIPS.map((t) => ({ x: (h[t].x - m.pts[t].x) * (W / vw) * 0.7, y: (h[t].y - m.pts[t].y) * (W / vw) * 0.7 }));
      m.pts = h; m.times++; m.seen = m.last = m.sureAt = now; m.carried = m.hidden = false; m.patches = null; out.push(m);
      // its wrist is out of the picture: the model is guessing now, and the finder knows better where the tips are
      // Not while they are close together: the finder is poor at pinches. Every other reading is enough, the correction holds
      if (finder && m.ready && m.model && !inside(h[0], vw, vh, 0) && gap(h[4], h[8]) > 0.5 * size(h)) {
        if (m.fix) { fixTips(m, h); m.fix = null; } else asks.push({ m, a: h[4], b: h[8], check: true });
      } else m.fix = null;
    } else if (finder && m.ready && m.model) {
      const [a, b] = TIPS.map((t, i) => ({ x: m.pts[t].x + (m.move[i].x * vw) / W, y: m.pts[t].y + (m.move[i].y * vw) / W }));
      asks.push({ m, a, b }); out.push(m);
    } else if (m.ready) { const was = m.ready; m.patches ||= was; if (follow(m, look(), now)) { m.last = now; out.push(m); } else { lostAt = now; m.ready = null; } }
  }
  // two at a time, or it takes too long: whoever was looked at longest ago goes first
  asks.sort((p, q) => !!p.m.hidden - !!q.m.hidden || (p.m.asked || 0) - (q.m.asked || 0)).splice(2);
  for (const q of asks) q.m.asked = now;
  if (asks.length) {
    const hoped = asks.map((q) => [q.a, q.b]);
    findTips(asks, source, vw, vh);
    asks.forEach(({ m, a, b, sure, rest, check }, n) => {
      const need = m.hidden ? AGAIN : SURE, tip = [a, b], good = tip.map((p, i) => sure[i] > need && inside(p, vw, vh, 0.01)), was = TIPS.map((t) => m.pts[t]);
      // one tip slipped over the edge: it goes along with the other one, along the edge
      if (!m.hidden && !check && good[0] !== good[1]) {
        const i = good[0] ? 1 : 0, o = 1 - i;
        if (!inside(hoped[n][i], vw, vh, -EDGE)) { tip[i] = toEdge({ x: was[i].x + tip[o].x - was[o].x, y: was[i].y + tip[o].y - was[o].y }, vw, vh); good[i] = !inside(tip[i], vw, vh, -EDGE); }
      }
      const g = gap(tip[0], tip[1]), ok = good[0] && good[1] && g < 2.5 * Math.max(gap(was[0], was[1]), 0.6 * m.palm);
      if (check) { if (ok) { const h = m.pts; m.fix = [{ x: a.x - h[4].x, y: a.y - h[4].y }, { x: b.x - h[8].x, y: b.y - h[8].y }]; fixTips(m, h); } return; }
      if (ok) {
        m.move = tip.map((p, i) => ({ x: ((p.x - was[i].x) * W * 0.5) / vw, y: ((p.y - was[i].y) * W * 0.5) / vw }));
        m.sure = Math.min(...sure); m.pts = placeHand(m, tip[0], tip[1]); m.pts.tips = { 4: true, 8: true };
        rest.forEach((p, i) => { if (p.sure > REST_SURE) { m.pts[REST[i]] = { x: p.x, y: p.y }; m.pts.tips[REST[i]] = true; } }); m.sureAt = now; m.hidden = false;
      } else { m.move = TIPS.map(() => ({ x: 0, y: 0 })); m.pts = Object.assign(m.pts.slice(), { followed: m.pts.followed, tips: m.pts.tips, sig: Math.min(...sure), held: true }); }
      m.carried = true; m.last = now;
      if (!m.hidden && (now - m.sureAt > UNSURE_MS || now - m.seen > FIND_MS)) { m.hidden = true; lostAt = now; }
    });
  }
  if (left.length || out.filter((m) => !m.hidden).length > 1) for (const m of out) m.pairAt = now;
  out = out.filter((m) => !finder || !m.carried || now - (m.pairAt ??= now) < ALONE_MS);
  const away = out.filter((m) => m.hidden && now - m.sureAt < AGAIN_MS && now - m.seen < FIND_MS);
  out = out.filter((m) => !m.hidden);
  // a followed hand that has slid onto a hand that's already there goes. Of two followed ones, the one seen last stays
  const real = left.concat(out.filter((m) => !m.carried).map((m) => m.pts));
  out = out.filter((m) => !m.carried || !real.some((h) => sameHand(h, m.pts)));
  out = out.filter((m, i) => !m.carried || !out.some((o, j) => j !== i && o.carried && (o.seen > m.seen || (o.seen === m.seen && j < i)) && sameHand(o.pts, m.pts)));
  // a hand the model really sees always beats one that is only being followed
  for (const h of left) {
    if (out.length >= most) { const i = out.findIndex((m) => m.carried && size(h) > 0.5 * size(m.pts)); if (i < 0) continue; out.splice(i, 1); }
    else if (most > 2) { const i = out.findIndex((m) => m.carried && comesBack(h, m.pts)); if (i >= 0) out.splice(i, 1); }
    out.push({ pts: h, times: 1, seen: now, last: now, sureAt: now, move: [{ x: 0, y: 0 }, { x: 0, y: 0 }], patches: null, ready: null, carried: false });
  }
  mine = out.concat(away.filter((m) => !out.some((o) => sameHand(o.pts, m.pts))).slice(0, most - out.length));
  for (const m of mine) {
    if (m.carried) continue;
    const p = m.pts;
    if (finder) {                                                         // which way round the hand is, and its size
      const d = (p[8].x - p[4].x) * (p[0].y - p[4].y) - (p[8].y - p[4].y) * (p[0].x - p[4].x);
      if (inside(p[0], vw, vh, 0) || !m.model) { m.model = p; m.palm = size(p); m.side = d > 0 ? 1 : -1; m.angle = Math.atan2(p[8].y - p[4].y, p[8].x - p[4].x); m.turn = 0; }
      m.ready = m.times > 2 && size(p) > vh * 0.08;
      continue;
    }
    // big, or its palm is about to leave the picture: remember what its fingertips look like (costs a little, so only then)
    const edge = [p[0], p[9]].some((q) => !inside(q, vw, vh, -0.08));
    const looks = gap(p[4], p[8]) > vh * 0.25 || edge ? TIPS.map((t) => { const x = p[t].x * (W / vw), y = p[t].y * (W / vw), l = patch(look(), x, y); return l && { look: l, x, y }; }) : null;
    m.ready = m.times > 2 && looks && looks.every(Boolean) ? looks : null;
  }
  return out.map((m) => m.pts);
}
const toEdge = (p, vw, vh) => ({ x: Math.max(0, Math.min(vw, p.x)), y: Math.max(0, Math.min(vh, p.y)) });
/* within the picture, or up to `past` (a share of its size) outside it */
const inside = (p, vw, vh, past) => p.x > -vw * past && p.x < vw * (1 + past) && p.y > -vh * past && p.y < vh * (1 + past);
