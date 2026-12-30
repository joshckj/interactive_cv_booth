/* The photo edit every filter starts from. It works on the clean camera picture at full size and does what a photo
   editor would: clean up webcam noise, set the exposure from the faces and sharpen. Then the look itself goes over the
   whole picture, people and room alike, like a film or a photobooth's own filter.
   enhance(img, mask, faces, o, tune) changes img (ImageData) in place.
     mask:  Uint8 0 to 255 per pixel, 255 on people
     faces: [{x, y, r}] in pixels of img, used to set the exposure
     o: con       contrast, 0 to 1                       sat    colour strength, 1 = as it was, 0 = black and white
        sharp     sharpening, 1 = normal                 clear  local contrast, makes shapes read better
        bright    where a face should sit, 0 to 1        tones  [shadow colour, highlight colour, strength]
        mids      [colour, strength] for the middle tones, where skin is
        fade      how far black is lifted, 0 to 255          grain  film grain, about 4 to 12
        steps     number of flat ink levels, for print looks
        map, mapMix   colours from dark to light that replace the picture's own, and how much
        room      {dim, sat, blur}: brightness and colour left in the background, and how soft it gets (0 to 1).
                  Keep it slight, the look belongs to the whole picture
        shift(x, y): sideways pull for red and blue. People get part of it, so faces stay readable.
                  split [pull, height of the jumpy line, seed, 0] says the same to the live view
     tune: keep the same object between video frames and the exposure moves smoothly; leave out for a photo */
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const make = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return { c, x }; };
/* soft copy of a canvas: n is how many pixels melt into one */
function soften(img, w, h, n) {
  let from = img; for (let s = 2; s < n; s *= 2) { const o = make(w / s, h / s); o.x.drawImage(from, 0, 0, o.c.width, o.c.height); from = o.c; }
  const small = make(w / n, h / n), out = make(w, h);
  small.x.drawImage(from, 0, 0, small.c.width, small.c.height); out.x.drawImage(small.c, 0, 0, w, h);
  return out.x.getImageData(0, 0, w, h).data;
}
const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;

/* How bright the picture should get, read from a copy of it: black and white point, curve, and how noisy it is.
   A dark room makes a webcam turn up its gain, so the darker and noisier the picture, the more cleaning it gets.
   d: soft copy (RGBA), raw: the picture as it is, or null to keep the noise already in tune */
export function expose(d, raw, mask, faces, w, h, o, tune) {
  const all = new Uint32Array(256), skin = new Uint32Array(256), rough = new Uint32Array(256), at = (H, share) => { let t = 0; for (const v of H) t += v; let s = 0, i = 0; while (i < 255 && (s += H[i]) < t * share) i++; return i; };
  let found = 0; const st = w > 400 ? 2 : 1;
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) {
    const p = y * w + x, v = lum(d, p * 4) | 0; all[v]++; if (raw) rough[Math.min(255, Math.abs(lum(raw, p * 4) - lum(d, p * 4)) * 8 | 0)]++;
    if (mask[p] > 128 && faces.some((f) => Math.hypot(x - f.x, y - f.y) < f.r * 0.6)) { skin[v]++; found++; }
  }
  const lo = Math.min(at(all, 0.005), 40) * 0.75, hi = Math.max(at(all, 0.995), 105), mid = clamp(((found > 60 ? at(skin, 0.55) : at(all, 0.55)) - lo) / (hi - lo), 0.05, 0.95);
  const want = { lo, hi, gam: clamp(Math.log(found > 60 ? o.bright ?? 0.62 : 0.55) / Math.log(mid), 0.42, 1.12) };
  if (raw) want.noise = clamp(at(rough, 0.5) / 8, 0.4, 5);                 // the middle difference: real edges are too few to move it
  for (const key in want) tune[key] = tune[key] === undefined ? want[key] : lerp(tune[key], want[key], 0.15);
  tune.noise ??= 0.8;
  const con = o.con ?? 0.2, curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = Math.pow(clamp((i - tune.lo) / (tune.hi - tune.lo), 0, 1), tune.gam); curve[i] = 255 * lerp(v, v * v * (3 - 2 * v), con); }
  return curve;
}
/* fine detail below `drop` levels is noise; it is fully kept from 4 * drop. clean: how much to melt what is left */
export const cleaning = (noise) => ({ drop: clamp(noise * 2.7, 1.2, 12), melt: clamp((noise - 1) / 1.2, 0, 1) });

export function enhance(img, mask, faces, o, tune = {}) {
  const { width: w, height: h, data: a } = img, n = w * h, room = { dim: 0.94, sat: 1, blur: 0.2, ...o.room };
  const src = make(w, h); src.x.putImageData(img, 0, 0);
  const near = soften(src.c, w, h, 2), wide = soften(src.c, w, h, Math.max(4, w / 40));
  // the room on its own, with the people cut out first so none of their colour leaks into the blur
  let back = null;
  if (room.blur) {
    const cut = new ImageData(new Uint8ClampedArray(a), w, h); for (let i = 0; i < n; i++) cut.data[i * 4 + 3] = 255 - mask[i];
    const only = make(w, h); only.x.putImageData(cut, 0, 0); back = soften(only.c, w, h, Math.max(3, w / 110));
  }

  const curve = expose(near, a, mask, faces, w, h, o, tune), { drop, melt } = cleaning(tune.noise), melted = melt ? soften(src.c, w, h, 5) : near;

  const sat = o.sat ?? 1, sharp = o.sharp ?? 1, clear = o.clear ?? 0.22, tones = o.tones && [rgb(o.tones[0]), rgb(o.tones[1]), o.tones[2]], stops = o.map && o.map.map(rgb), mix = o.mapMix ?? 1, mids = o.mids && [...rgb(o.mids[0]), o.mids[1]], fade = o.fade || 0, step = Math.max(1, w / 700);
  const speck = (x, y) => { let q = Math.imul((x / step | 0) + (y / step | 0) * 4099, 0x5bd1e995); q ^= q >>> 13; q = Math.imul(q, 0x5bd1e995); return ((q ^ (q >>> 15)) >>> 0) / 4294967296 - 0.5; };
  for (let p = 0; p < n; p++) {
    const i = p * 4, m = mask[p] / 255, soft = back ? (1 - m) * room.blur : 0, Yo = lum(near, i), Yk = Yo - lum(melted, i);
    // in a noisy picture small differences in the soft copy are noise too
    const Yn = Yo - Yk * melt * (1 - clamp((Math.abs(Yk) - drop * 0.8) / (drop * 1.4), 0, 1));
    // fine detail: noise is small and gets dropped, real edges are larger and get stronger
    const d = lum(a, i) - Yn, e = Math.abs(d), keep = clamp((e - drop) / (drop * 3), 0, 1), fine = clamp(d * keep * (1 + 1.5 * sharp * m + 0.3 * sharp), -34, 34);
    const Y = Yn + fine + clamp((Yn - lum(wide, i)) * clear, -14, 14) * (0.4 + 0.6 * m);
    // colour comes from the softened copy, which removes the coloured speckle of a webcam
    const Ym = lum(melted, i); let L = Y, R = lerp(near[i] - Yo, melted[i] - Ym, melt), G = lerp(near[i + 1] - Yo, melted[i + 1] - Ym, melt), B = lerp(near[i + 2] - Yo, melted[i + 2] - Ym, melt);
    if (soft) { const Yb = lum(back, i); L = lerp(L, Yb, soft); R = lerp(R, back[i] - Yb, soft); G = lerp(G, back[i + 1] - Yb, soft); B = lerp(B, back[i + 2] - Yb, soft); }
    const t = clamp(L, 0, 255), j = t | 0, T0 = lerp(curve[j], curve[Math.min(255, j + 1)], t - j) * lerp(room.dim, 1, m);
    // flat ink levels with a narrow soft step between them
    let T = T0; if (o.steps) { const v = T0 / 255 * o.steps, s = Math.floor(v), z = clamp((v - s - 0.38) / 0.24, 0, 1); T = lerp(T0, (s + z) / o.steps * 255, 0.8); }
    const k = clamp(T / (t + 8), 0.5, 2.2) * sat * lerp(room.sat, 1, m);
    R = T + R * k; G = T + G * k; B = T + B * k;
    if (tones) { const v = T / 255, s = tones[2] * (1 - v) * (1 - v), z = tones[2] * v * v; for (const [c, q] of [[tones[0], s], [tones[1], z]]) { const y0 = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; R += (c[0] - y0) * q; G += (c[1] - y0) * q; B += (c[2] - y0) * q; } }
    if (stops) { const v = clamp(T, 0, 255) / 255 * (stops.length - 1.001), s = v | 0, f = v - s; R = lerp(R, lerp(stops[s][0], stops[s + 1][0], f), mix); G = lerp(G, lerp(stops[s][1], stops[s + 1][1], f), mix); B = lerp(B, lerp(stops[s][2], stops[s + 1][2], f), mix); }
    if (mids) { const v = clamp(T / 255, 0, 1), q = mids[3] * 4 * v * (1 - v), y0 = mids[0] * 0.3 + mids[1] * 0.59 + mids[2] * 0.11; R += (mids[0] - y0) * q; G += (mids[1] - y0) * q; B += (mids[2] - y0) * q; }
    if (fade) { const z = 1 - fade / 255; R = fade + R * z; G = fade + G * z; B = fade + B * z; }
    if (o.grain && melt < 1) { const g = speck(p % w, p / w | 0) * o.grain * (1 - melt); R += g; G += g; B += g; }
    a[i] = R; a[i + 1] = G; a[i + 2] = B; a[i + 3] = 255;
  }
  if (o.shift) {
    const s = a.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x, [r, b] = o.shift(x / w, y / h), z = 1 - 0.45 * mask[p] / 255, xr = clamp(Math.round(x + r * w * z), 0, w - 1), xb = clamp(Math.round(x + b * w * z), 0, w - 1); a[p * 4] = s[(y * w + xr) * 4]; a[p * 4 + 2] = s[(y * w + xb) * 4 + 2]; }
  }
  return img;
}
