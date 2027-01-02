/* One clean photo out of a few video frames taken right after each other. In a dim room a webcam turns up its gain and every frame is full of grain, but
   the grain is different each time. So the sharpest frame is kept, the others are laid over it piece by piece, following whatever moved, and averaged in
   only where they show the same thing. That takes grain away without blurring, which a filter on one frame can't do.
   With good light there is next to no grain, and the sharpest frame is returned untouched. */
const TILE = 32;             // pieces of this many pixels are lined up on their own
const QUIET = 1.6;           // less grain than this (levels out of 255) isn't worth touching
const MOST_MS = 1500;        // a slow computer stops here and uses what it has merged so far
const GRAIN_MOST = 14;       // more difference than this is taken for movement, never for grain
const read = (c) => c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function grey({ data, width, height }) {
  const g = new Uint8Array(width * height); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (data[j] * 77 + data[j + 1] * 151 + data[j + 2] * 28) >> 8;
  return { g, w: width, h: height };
}
function shrink({ g, w, h }, n) {
  const W = Math.floor(w / n), H = Math.floor(h / n), o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < n; j++) { const r = (y * n + j) * w + x * n; for (let i = 0; i < n; i++) s += g[r + i]; } o[y * W + x] = s / (n * n); }
  return { g: o, w: W, h: H };
}
/* how much a square of a (its corner at x, y) differs from the one in b that lies dx, dy further. step: look at every so many pixels */
function apart(a, b, x, y, size, dx, dy, step, worst) {
  let s = 0; const { w, h } = a, x0 = Math.max(0, x, -dx), y0 = Math.max(0, y, -dy), x1 = Math.min(w, x + size, w - dx), y1 = Math.min(h, y + size, h - dy);
  if (x1 - x0 < size / 2 || y1 - y0 < size / 2) return Infinity;
  const full = (size * size) / ((x1 - x0) * (y1 - y0));
  for (let j = y0; j < y1; j += step) { const p = j * w, q = (j + dy) * w + dx; for (let i = x0; i < x1; i += step) { const d = a.g[p + i] - b.g[q + i]; s += d < 0 ? -d : d; } if (s * full > worst) return Infinity; }
  return s * full;
}
/* where each tile of a went in b: looked for in small copies first, then more precisely */
function follow(a, b) {
  const [a1, a2, a8] = a, [b1, b2, b8] = b, nx = Math.ceil(a1.w / TILE), ny = Math.ceil(a1.h / TILE), move = new Int16Array(nx * ny * 2);
  const search = (A, B, x, y, size, cx, cy, reach, step, stay) => {
    let bx = cx, by = cy, best = apart(A, B, x, y, size, cx, cy, step, Infinity) * (1 - stay);
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) { if (!dx && !dy) continue; const s = apart(A, B, x, y, size, cx + dx, cy + dy, step, best); if (s < best) { best = s; bx = cx + dx; by = cy + dy; } }
    return [bx, by];
  };
  for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
    const x = tx * TILE, y = ty * TILE;
    let [dx, dy] = search(a8, b8, (x >> 3) - 3, (y >> 3) - 3, 10, 0, 0, 5, 1, 0.12);
    [dx, dy] = search(a2, b2, (x >> 1) - 4, (y >> 1) - 4, 24, dx * 4, dy * 4, 3, 2, 0.04);
    [dx, dy] = search(a1, b1, x - 4, y - 4, 40, dx * 2, dy * 2, 1, 3, 0.02);
    move[(ty * nx + tx) * 2] = dx; move[(ty * nx + tx) * 2 + 1] = dy;
  }
  return { move, nx };
}
/* the grain in a, in levels, for 8 steps from dark to light: the middle difference with a frame laid over it */
function grain(a, over) {
  const bins = Array.from({ length: 8 }, () => new Uint32Array(256)), all = new Uint32Array(256);
  for (let i = 0; i < a.length; i += 7) { if (over[i] < 0) continue; const d = Math.abs(a[i] - over[i]); bins[a[i] >> 5][d]++; if (a[i] > 6) all[d]++; }
  // between two whole numbers, or little grain would be read as none
  const mid = (H) => { let t = 0; for (const v of H) t += v; if (t < 400) return 0; let s = 0, i = 0; while (s + H[i] < t / 2) s += H[i++]; return Math.max(0, i - 0.5 + (t / 2 - s) / H[i]) / 0.95; };
  const whole = mid(all);
  return { whole, at: bins.map((H) => Math.min(GRAIN_MOST, Math.max(mid(H) || whole, whole * 0.6))) };
}
/* mean of the 5 x 5 pixels around each one */
function around(d, w, h) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h), R = 2;
  for (let y = 0; y < h; y++) { const r = y * w; let s = d[r] * R; for (let i = 0; i <= R; i++) s += d[r + i]; for (let x = 0; x < w; x++) { t[r + x] = s; s += d[r + Math.min(w - 1, x + R + 1)] - d[r + Math.max(0, x - R)]; } }
  const s = new Float32Array(w); for (let x = 0; x < w; x++) { s[x] = t[x] * R; for (let i = 0; i <= R; i++) s[x] += t[i * w + x]; }
  for (let y = 0; y < h; y++) { const r = y * w, add = Math.min(h - 1, y + R + 1) * w, off = Math.max(0, y - R) * w; for (let x = 0; x < w; x++) { o[r + x] = s[x] / 25; s[x] += t[add + x] - t[off + x]; } }
  return o;
}
/* frames: canvases of the same size, all different (a repeated frame would look like a picture without grain), best: the one to keep. Returns best, or a new canvas with the others merged into it.
   rest: awaited between frames, so the page stays alive */
export async function merge(frames, best, rest = () => {}) {
  const others = frames.filter((f) => f !== best); if (!others.length) return best;
  const img = read(best), a = img.data, { width: w, height: h } = img, n = w * h, sizes = (g) => [g, shrink(g, 2), shrink(g, 8)], mine = sizes(grey(img)), g = mine[0].g;
  const sum = new Float32Array(n * 3), count = new Float32Array(n).fill(1); let level = null;
  for (let i = 0; i < n; i++) { sum[i * 3] = a[i * 4]; sum[i * 3 + 1] = a[i * 4 + 1]; sum[i * 3 + 2] = a[i * 4 + 2]; }
  const from = new Int32Array(n), over = new Int16Array(n), diff = new Float32Array(n), begun = performance.now(); let merged = 0;
  for (const f of others) {
    await rest(); if (performance.now() - begun > MOST_MS) break;
    const pic = read(f), b = pic.data, { move, nx } = follow(mine, sizes(grey(pic)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = ((y / TILE | 0) * nx + (x / TILE | 0)) * 2, X = x + move[t], Y = y + move[t + 1], i = y * w + x;
      if (X < 0 || Y < 0 || X >= w || Y >= h) { from[i] = -1; over[i] = -1; diff[i] = 255; continue; }
      const j = (Y * w + X) * 4; from[i] = j; over[i] = (b[j] * 77 + b[j + 1] * 151 + b[j + 2] * 28) >> 8; diff[i] = Math.abs(over[i] - g[i]);
    }
    if (!level) { const seen = grain(g, over); if (seen.whole < QUIET) return best; level = seen; }
    merged++;
    const near = around(diff, w, h);
    for (let i = 0; i < n; i++) {
      if (from[i] < 0) continue;
      const k = clamp(2.3 - near[i] / level.at[g[i] >> 5], 0, 1);      // grain alone gives about 0.8 to 1.1, movement more
      if (!k) continue;
      const j = from[i]; sum[i * 3] += b[j] * k; sum[i * 3 + 1] += b[j + 1] * k; sum[i * 3 + 2] += b[j + 2] * k; count[i] += k;
    }
  }
  if (!merged) return best;
  for (let i = 0; i < n; i++) { const c = count[i]; a[i * 4] = sum[i * 3] / c + 0.5; a[i * 4 + 1] = sum[i * 3 + 1] / c + 0.5; a[i * 4 + 2] = sum[i * 3 + 2] / c + 0.5; }
  const out = Object.assign(document.createElement("canvas"), { width: w, height: h }); out.getContext("2d").putImageData(img, 0, 0);
  return out;
}

/* The main picture has no filter to set its exposure, so in a dim room it came out far darker than the photos in the frames. This lifts it part of the
   way, like a longer exposure would: black stays black, highlights don't burn out, colours stay as they were. A picture with anything properly bright
   in it is left alone. Changes c, and says whether it did */
const DIM = 115, AIM = 165, LIFT_MOST = 2.6;
export function liftDim(c) {
  const small = Object.assign(document.createElement("canvas"), { width: 96, height: 54 }), s = small.getContext("2d", { willReadFrequently: true }); s.drawImage(c, 0, 0, 96, 54);
  const d = s.getImageData(0, 0, 96, 54).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  const top = v.sort((p, q) => p - q)[Math.floor(v.length * 0.95)];
  if (top >= DIM) return false;
  const lift = 1 + (Math.min(LIFT_MOST, AIM / Math.max(1, top)) - 1) * clamp((DIM - top) / 25, 0, 1);       // fades in below DIM, so a room on the edge doesn't jump
  const img = read(c), a = img.data, gain = new Float32Array(256); for (let i = 0; i < 256; i++) gain[i] = lift / (1 + (lift - 1) * Math.pow(i / 255, 1.5));
  for (let i = 0; i < a.length; i += 4) { const y = (a[i] * 77 + a[i + 1] * 151 + a[i + 2] * 28) >> 8, k = Math.min(gain[y], 255 / Math.max(1, a[i], a[i + 1], a[i + 2])); a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; }
  c.getContext("2d").putImageData(img, 0, 0);
  return true;
}
