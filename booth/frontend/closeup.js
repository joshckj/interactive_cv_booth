/* Keeps a hand going when it is too close to the camera for the hand model.
   The model has to see the palm. Up close the palm slides out of view while the fingertips are still there, and the
   model then drops the hand. From that moment this follows the picture around each thumb and index tip instead,
   until the model finds the hand again or the fingertips can't be recognised any more. */
const W = 320;                 // width of the small grey picture the fingertips are followed in
const R = 12;                  // half the size of the patch around a fingertip
const REACH = 15;              // how far a fingertip may move between two readings, beyond where it was heading
const MATCH = 0.72;            // how alike the patch must stay, 1 = the same
const LIMIT_MS = 8000;         // the model has to confirm the hand at least this often
const TIPS = [4, 8];           // thumb, index

const small = document.createElement("canvas"), sx = small.getContext("2d", { willReadFrequently: true });
let lostAt = -1e9;             // when a close hand was last given up on
let mine = [];                 // the two hands being used: {pts, seen, patches, move, carried}
export const resetHands = () => { mine = []; lostAt = -1e9; };
/* a hand was lost up close just now and hasn't come back */
export const tooClose = (now) => mine.length < 2 && now - lostAt < 3000;
export const carrying = () => mine.some((m) => m.carried);

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const size = (h) => gap(h[0], h[9]);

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
/* hands: what the model found (21 points each). source: the picture it looked at. vw: how wide the hands' own px are.
   Returns the hands to use, with a dropped one filled in where possible. Call once per reading. */
export function keepHands(hands, source, now, vw = source.width) {
  const vh = (vw * source.height) / source.width, left = [...hands], out = [];
  let pic = null; const look = () => (pic ||= grey(source, vw));
  mine = mine.filter((m) => now - m.last < 400);
  for (const m of mine) {
    const near = (h) => (gap(h[4], m.pts[4]) + gap(h[8], m.pts[8])) / 2;
    const h = left.filter((h) => near(h) < 0.6 * Math.max(size(m.pts), gap(m.pts[4], m.pts[8])) && size(h) > 0.55 * size(m.pts) && size(h) < 1.8 * size(m.pts)).sort((a, b) => near(a) - near(b))[0];
    if (h) { left.splice(left.indexOf(h), 1); m.move = TIPS.map((t) => ({ x: (h[t].x - m.pts[t].x) * (W / vw) * 0.7, y: (h[t].y - m.pts[t].y) * (W / vw) * 0.7 })); m.pts = h; m.times++; m.seen = m.last = now; m.carried = false; m.patches = null; out.push(m); }
    else if (m.ready) { const was = m.ready; m.patches ||= was; if (follow(m, look(), now)) { m.last = now; out.push(m); } else { lostAt = now; m.ready = null; } }
  }
  // a hand the model really sees always beats one that is only being followed
  for (const h of left) {
    if (out.length >= 2) { const i = out.findIndex((m) => m.carried && size(h) > 0.5 * size(m.pts)); if (i < 0) continue; out.splice(i, 1); }
    out.push({ pts: h, times: 1, seen: now, last: now, move: [{ x: 0, y: 0 }, { x: 0, y: 0 }], patches: null, ready: null, carried: false });
  }
  mine = out;
  for (const m of mine) {
    if (m.carried) continue;
    // big, or its palm is about to leave the picture: remember what its fingertips look like (costs a little, so only then)
    const p = m.pts, edge = [p[0], p[9]].some((q) => q.x < vw * 0.08 || q.x > vw * 0.92 || q.y < vh * 0.08 || q.y > vh * 0.92);
    const looks = gap(p[4], p[8]) > vh * 0.25 || edge ? TIPS.map((t) => { const x = p[t].x * (W / vw), y = p[t].y * (W / vw), l = patch(look(), x, y); return l && { look: l, x, y }; }) : null;
    m.ready = m.times > 2 && looks && looks.every(Boolean) ? looks : null;
  }
  return mine.map((m) => m.pts);
}
