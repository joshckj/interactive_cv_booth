/* The picture the hand model gets to see. In good light that is the camera picture itself. In a dim room it is a
   brightened, slightly softened copy, because the model can't find hands in a dark or grainy picture. Only the model
   sees it: what's on screen and in the photos stays as the camera sent it. */
const LOOKS = [
  null,                                  // as it is
  { low: 0.01, high: 0.98 },             // stretch the light over the whole range
  { low: 0.01, high: 0.8 },              // more: for dark hands with a lamp, a window or a screen in view
  { low: 0, high: 1, lift: 2 },          // open up the shadows: for a hand darker than what's behind it, in any light
];
const DIM = 1.5;                         // stretching by less than this isn't worth it
const GRAINY = 5;                        // a picture this dark is mostly grain in the shadows, so opening them up doesn't help
const TRY = 4, TRY_BRIGHT = 12;          // readings to give a look before trying the next one, in a dim and in a bright picture
const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const out = make(1, 1), ox = out.getContext("2d"), tiny = make(64, 36), tx = tiny.getContext("2d", { willReadFrequently: false });
let look = 0, missed = 0, at = -1e9, range = LOOKS.map(() => null), median = 128;

function measure(source) {
  tx.drawImage(source, 0, 0, 64, 36);
  const d = tx.getImageData(0, 0, 64, 36).data, v = [];
  for (let i = 0; i < d.length; i += 4) v.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  v.sort((a, b) => a - b);
  const part = (f) => v[Math.min(v.length - 1, Math.floor(v.length * f))] / 255;
  median = part(0.5) * 255;
  range = LOOKS.map((l) => {
    if (!l) return null;
    const lo = part(l.low), stretch = 1 / Math.max(0.05, part(l.high) - lo);
    if (l.lift ? stretch > GRAINY : stretch < DIM) return null;
    return { stretch, lo };
  });
}
/* source: the mirrored camera picture. Returns the picture to look for hands in */
export function brighten(source, now) {
  if (now - at > 500) {
    if (at < 0) { measure(source); look = median < 70 && range[1] ? 1 : 0; } else measure(source);
    at = now;
  }
  const r = range[look];
  if (!r) return source;
  const w = Math.min(960, source.width), h = Math.round((w * source.height) / source.width);
  if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
  const c = 1 + 2 * r.lo * r.stretch;    // brightness and contrast together: (light - lo) * stretch
  ox.filter = `blur(${((Math.min(3, 1 + r.stretch * 0.17) * w) / 960).toFixed(2)}px) brightness(${(r.stretch / c).toFixed(3)}) contrast(${c.toFixed(3)})`;
  ox.drawImage(source, 0, 0, w, h);
  ox.filter = "none";
  ox.globalCompositeOperation = "screen";   // each time over itself lifts the dark parts most and leaves white as it is
  for (let i = 0; i < (LOOKS[look].lift || 0); i++) ox.drawImage(out, 0, 0);
  ox.globalCompositeOperation = "source-over";
  return out;
}
export const isDim = () => median < 90;
/* tell it how the reading went. enough: the hands that were wanted were found */
export function saw(enough) {
  if (enough) { missed = 0; return; }
  if (++missed < (isDim() ? TRY : TRY_BRIGHT)) return;
  missed = 0;
  for (let i = 1; i <= LOOKS.length; i++) { const n = (look + i) % LOOKS.length; if (!n || range[n]) { look = n; break; } }
}
