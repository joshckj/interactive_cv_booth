/* The photo filters inside the frame, and the pinch that switches between them.
   The looks themselves are in filters/frames.js; people are found in filters/people-worker.js. */
import { FRAMES, kit } from "./filters/frames.js";
import { edit, card } from "./filters/live-photo.js";
import { trim } from "./filters/windows.js";
import "./filters/heads.js";                       // headTracker

export const FILTERS = FRAMES;
let current = 0;
export const filter = () => FILTERS[current];
export const filterNumber = () => current + 1;
export function stepFilter(by = 1) { current = (current + by + FILTERS.length) % FILTERS.length; live.at = 0; return filter(); }

const pad = (n) => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
document.fonts?.load("16px DotGothic16").catch(() => {});

/* ---------- finding people ---------- */
const NEEDS_FACES = new Set(["cat-doodle"]);       // eyes, mouth and cheeks, not just the head
const NO_PEOPLE = new Set(["black-and-white", "glitch", "big-pixels", "comic"]);   // only use the face position, for the light
const waiting = new Map();
let worker = null, nextId = 1, broken = false;
function startWorker() {
  if (worker || broken) return;
  worker = new Worker(new URL("./filters/people-worker.js", import.meta.url));
  worker.onmessage = ({ data }) => { const done = waiting.get(data.id); waiting.delete(data.id); if (data.error) { console.warn("people finder:", data.error); broken = true; } done?.(data.error ? null : data); };
  worker.onerror = (e) => { console.warn("people finder:", e.message); broken = true; waiting.forEach((done) => done(null)); waiting.clear(); };
}
/* the people finder misses faces in a dark room, so it gets a brighter copy: the picture added to itself a few times */
const gauge = canvas(32, 18).getContext("2d", { willReadFrequently: false });
function lighten(pic) {
  gauge.drawImage(pic, 0, 0, 32, 18); const d = gauge.getImageData(0, 0, 32, 18).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  const times = Math.min(5, 115 / Math.max(1, sum / (32 * 18))); if (times < 1.4) return pic;
  const c = canvas(pic.width, pic.height), x = c.getContext("2d"); x.drawImage(pic, 0, 0); x.globalCompositeOperation = "lighter";
  for (let left = times - 1; left > 0.05; left--) { x.globalAlpha = Math.min(1, left); x.drawImage(pic, 0, 0); }
  return c;
}
async function findPeople(pic, isLive) {
  startWorker();
  if (broken) return null;
  const bitmap = await createImageBitmap(lighten(pic)), id = nextId++;
  return new Promise((done) => { waiting.set(id, done); worker.postMessage({ id, bitmap, live: isLive, faces: NEEDS_FACES.has(filter().id) }, [bitmap]); });
}
/* heads in the shape the looks expect: 0 to 1 across the picture */
const asFaces = (heads, aspect) => heads.map((o) => ({
  x: o.x + o.turn * o.r * 0.45, y: o.y + o.r * 0.2 * aspect, top: { x: o.x, y: o.y - o.r * aspect }, tilt: 0,
  head: { x: o.x, y: o.y, r: o.r, turn: o.turn }, fit: o.fit || undefined,
}));
/* the light goes on the people inside the frame, or on its middle when nobody is */
function focusOf(faces, q, w, h) {
  const xs = q.map((p) => p.x / w), ys = q.map((p) => p.y / h), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const mine = (faces || []).filter((f) => f.x > x0 && f.x < x1 && f.y > y0 && f.y < y1);
  return mine.length ? { x: mine.reduce((t, f) => t + f.x, 0) / mine.length, y: mine.reduce((t, f) => t + f.y, 0) / mine.length } : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

/* ---------- drawing ---------- */
/* start the corners at the top left of the frame as it is held now, so the caption is always along the bottom */
function upright(q) {
  const right = (r) => q[(r + 1) % 4].x - q[r].x + q[(r + 2) % 4].x - q[(r + 3) % 4].x;
  const best = [0, 1, 2, 3].reduce((b, r) => (right(r) > right(b) ? r : b), 0);
  return q.map((_, i) => q[(i + best) % 4]);
}
/* photo with the current look inside q, clear everywhere else. people: {person, faces} or null, already placed (see placed) */
function paint(out, photo, q, t, people, focus, how) {
  const x = out.getContext("2d"), { width: W, height: H } = out;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "copy"; x.drawImage(photo, 0, 0); x.globalCompositeOperation = "source-over";
  filter().draw(kit(x, W, H, q, t, { photo, person: people?.person, faces: people?.faces, focus, ...how }));
  return out;
}
/* the part of the view the frame covers, in whole pixels */
function around(q, vw, vh) {
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), x = Math.max(0, Math.floor(Math.min(...xs)) - 2), y = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  return { x, y, w: Math.max(8, Math.min(vw, Math.ceil(Math.max(...xs)) + 2) - x), h: Math.max(8, Math.min(vh, Math.ceil(Math.max(...ys)) + 2) - y) };
}
/* The whole camera picture, made smaller and tilted along with the frame until it just fills it: never stretched, no gaps,
   and as little as possible falls outside. Returns how a point of the picture lands in the view (canvas order: a b c d e f) */
const TILT = 0.4, TILT_END = Math.PI / 4;                // it follows the frame's tilt up to here, then eases back to upright
export function fitPicture(q, vw, vh) {
  q = upright(q);
  const lean = Math.atan2(q[1].y - q[0].y + q[2].y - q[3].y, q[1].x - q[0].x + q[2].x - q[3].x), far = Math.abs(lean);
  const a = far <= TILT ? lean : Math.sign(lean) * TILT * Math.max(0, (TILT_END - far) / (TILT_END - TILT));
  const cos = Math.cos(a), sin = Math.sin(a), xs = q.map((p) => p.x * cos + p.y * sin), ys = q.map((p) => p.y * cos - p.x * sin);   // the frame, as the tilted picture sees it
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.max((x1 - x0 + 2) / vw, (y1 - y0 + 2) / vh);
  const cx = (x0 + x1) / 2 - (s * vw) / 2, cy = (y0 + y1) / 2 - (s * vh) / 2;                    // its middle on the middle of the frame
  return { a: cos * s, b: sin * s, c: -sin * s, d: cos * s, e: cx * cos - cy * sin, f: cx * sin + cy * cos, s, turn: a };
}
/* the same, on a canvas that shows only the part r of the view at k times its size */
const onPart = (m, r, k = 1) => ({ a: m.a * k, b: m.b * k, c: m.c * k, d: m.d * k, e: (m.e - r.x) * k, f: (m.f - r.y) * k, s: m.s * k, turn: m.turn });
function putPicture(x, source, m, vw, vh, mirror) {
  const { width: w, height: h } = x.canvas;
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(source, 0, 0, w, h);          // under it, so blurs have something to work with past its edge
  x.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); if (mirror) x.transform(-1, 0, 0, 1, vw, 0);
  x.drawImage(source, 0, 0, vw, vh); x.setTransform(1, 0, 0, 1, 0, 0);
}
/* people and faces, moved along with the picture. Positions are 0 to 1 across the canvas w x h */
const outline = canvas(1, 1);
function placed(people, m, vw, vh, w, h) {
  if (!people) return null;
  const at = (p) => ({ x: (m.a * p.x * vw + m.c * p.y * vh + m.e) / w, y: (m.b * p.x * vw + m.d * p.y * vh + m.f) / h });
  if (people.person) {
    if (outline.width !== w || outline.height !== h) { outline.width = w; outline.height = h; }
    const x = outline.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
    x.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); x.drawImage(people.person, 0, 0, vw, vh);
  }
  const faces = people.faces?.map((f) => ({ ...f, ...at(f), top: at(f.top), tilt: (f.tilt || 0) + m.turn, fit: f.fit?.map(at), head: f.head && { ...f.head, ...at(f.head), r: (f.head.r * vw * m.s) / w } }));
  return { person: people.person && outline, faces };
}
const bigEnough = (q) => { const w = Math.max(...q.map((p) => p.x)) - Math.min(...q.map((p) => p.x)), h = Math.max(...q.map((p) => p.y)) - Math.min(...q.map((p) => p.y)); return w > 40 && h > 40; };

/* For a photo that has been taken. Await study(photo) first so the people in that exact photo are used;
   it says true when it learned something new. */
const studied = new WeakMap();
export async function study(photo) {
  const had = studied.get(photo);
  if (had && (had.fitted || !NEEDS_FACES.has(filter().id))) return false;
  const fitted = NEEDS_FACES.has(filter().id);
  const r = await Promise.race([findPeople(photo, false), new Promise((r) => setTimeout(r, 4000, null))]);
  if (r) studied.set(photo, { person: r.person, faces: asFaces(r.heads, photo.width / photo.height), fitted });
  return !!r;
}
/* a see-through picture the size of the photo with only the frame on it. It goes over the live
   view in step 3 and over the background photo at the end, so both look the same. */
export function filteredLayer(photo, corners) {
  const { width: w, height: h } = photo, q = upright(corners), r = around(q, w, h), part = canvas(r.w, r.h), m = onPart(fitPicture(q, w, h), r);
  const px = part.getContext("2d"); px.imageSmoothingQuality = "high"; putPicture(px, photo, m, w, h);
  const people = placed(studied.get(photo) || live.people, m, w, h, r.w, r.h), on = q.map((p) => ({ x: p.x - r.x, y: p.y - r.y }));
  const inside = paint(canvas(r.w, r.h), part, on, 3.2, people, focusOf(people?.faces, on, r.w, r.h));
  const all = canvas(w, h), x = all.getContext("2d");
  x.drawImage(inside, r.x, r.y); trim(x, filter().id, q, 3.2, today());
  return all;
}

/* For the live view: the same look, on only the part of the camera picture that the frame covers. That keeps it as sharp as
   the camera, where shrinking the whole view did not. `most` and `quickMost` cap how many pixels it may paint, and go down
   on slow computers. The window around the picture is always drawn at full size. Saved photos never come from here. */
const live = { cam: canvas(1, 1), out: canvas(1, 1), view: canvas(1, 1), most: 1000000, lite: false, rest: 300, quickMost: 150000, quickTook: 8, tune: {}, at: 0, took: 16, gap: 16, called: 0, frame: -1, key: "", place: null, q: null, people: null, heads: null, asked: 0, busy: false, follow: globalThis.headTracker(), fits: new Map(), focus: null, ready: false };
function trackPeople(now, aspect) {
  if (!live.heads) return;
  const faces = live.follow(live.heads, now / 1000), seen = new Set();
  for (const f of faces) {                         // eyes and mouth glide along with the head
    seen.add(f.id);
    const near = live.heads.reduce((b, h) => (!b || Math.hypot(h.x - f.x, h.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? h : b), null), old = live.fits.get(f.id);
    f.fit = near?.fit ? (old ? old.map((p, i) => ({ x: p.x + (near.fit[i].x - p.x) * 0.5, y: p.y + (near.fit[i].y - p.y) * 0.5 })) : near.fit) : undefined;
    live.fits.set(f.id, f.fit);
  }
  for (const id of live.fits.keys()) if (!seen.has(id)) live.fits.delete(id);
  live.people = { person: live.person, faces: asFaces(faces, aspect) };
}
function askForPeople(now, source, mirror, vw, vh) {
  const none = NO_PEOPLE.has(filter().id);
  // mirror: nobody is shaping the frame. Otherwise leave the graphics card to the hands
  if (live.busy || broken || now - live.asked < (mirror ? (none ? 500 : 60) : none ? 1200 : live.rest)) return;
  live.busy = true; live.asked = now;
  const w = Math.min(vw, NEEDS_FACES.has(filter().id) ? 960 : 512), h = Math.round(vh * w / vw), x = live.view.getContext("2d");
  if (live.view.width !== w || live.view.height !== h) { live.view.width = w; live.view.height = h; }
  if (mirror) x.setTransform(-1, 0, 0, 1, w, 0); else x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(source, 0, 0, w, h);
  findPeople(live.view, true).then((r) => { if (r) { live.person?.close(); live.person = r.person; live.heads = r.heads; } }).catch((e) => console.warn("people finder:", e)).finally(() => { live.busy = false; });
}
/* draws the filtered frame on ctx (full view size). Returns false when it couldn't, so the caller can draw a plain frame. */
/* glued: source is the mirrored picture the hands were read from. Then it repaints every time, at a smaller size,
   so the frame never trails behind the fingertips. */
export function drawLive(ctx, source, corners, now, glued = false) {
  if (!bigEnough(corners)) return false;
  const begun = performance.now();
  const vw = ctx.canvas.width, vh = ctx.canvas.height, q = upright(corners), key = current + q.map((p) => `${p.x | 0},${p.y | 0}`).join();
  const fresh = source.currentTime !== live.frame || key !== live.key;
  if (!glued) { if (now - live.called < 250) live.gap += (now - live.called - live.gap) * 0.1; live.called = now; }
  if (glued || !live.at || (fresh && now - live.at > live.took * 0.6)) {
    const from = performance.now(), r = around(q, vw, vh), shown = (ctx.canvas.clientWidth || vw) * (globalThis.devicePixelRatio || 1) * 1.15 / vw;
    const s = Math.min(1, Math.max(0.5, shown), Math.sqrt((glued ? Math.min(live.quickMost, card.slow ? 75000 : 150000) : live.most) / (r.w * r.h)));
    // sizes go in steps of 64 so a moving frame doesn't need new canvases all the time
    const w = Math.ceil(r.w * s / 64) * 64, h = Math.ceil(r.h * s / 64) * 64;
    if (live.cam.width !== w || live.cam.height !== h) for (const c of [live.cam, live.out]) { c.width = w; c.height = h; }
    const x = live.cam.getContext("2d"); x.imageSmoothingQuality = "high";
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
    const m = onPart(fitPicture(q, vw, vh), r, s), on = q.map((p) => ({ x: (p.x - r.x) * s, y: (p.y - r.y) * s }));
    putPicture(x, source, m, vw, vh, !glued);
    trackPeople(now, vw / vh);
    const people = placed(live.people, m, vw, vh, w, h), aim = focusOf(people?.faces, on, w, h), f = live.focus;
    live.focus = f ? { x: f.x + (aim.x - f.x) * 0.25, y: f.y + (aim.y - f.y) * 0.25 } : aim;
    try { paint(live.out, live.cam, on, now / 1000, people, live.focus, { quick: edit, lite: glued || live.lite, cells: glued ? 360 : 520, tune: live.tune }); live.ready = true; }
    catch (e) { console.warn("filter:", e); live.ready = false; }
    live.place = { x: r.x, y: r.y, w: w / s, h: h / s }; live.q = q;
    askForPeople(now, source, !glued, vw, vh);
    live.frame = source.currentTime; live.key = key; live.at = performance.now();
    if (!glued) live.took += (live.at - from - live.took) * 0.15;
    // slow painting, or a view that has stopped moving smoothly because the graphics card is behind
    if (!glued && (live.took > 25 || live.gap > 28)) {
      if (!live.lite) live.lite = true; else if (live.most > 120000) live.most = Math.min(live.most, r.w * r.h) * 0.8;
      live.took = live.gap = 16;
    }
  }
  if (live.ready) {
    const { x, y, w, h } = live.place, id = filter().id;
    ctx.drawImage(live.out, x, y, w, h); trim(ctx, id, live.q, now / 1000, today());
  }
  if (glued) {                                    // a repaint may take 14 ms, everything included, or the hands are read too rarely
    live.quickTook += (performance.now() - begun - live.quickTook) * 0.15;
    if (live.quickTook > 14 && live.quickMost > 55000) { live.quickMost = Math.min(live.quickMost, card.slow ? 75000 : 150000) * 0.8; live.quickTook = 8; }
  }
  return live.ready;
}

/* The hands are being read more slowly than before the frame was there: make its picture lighter still. */
export function easeLive() { live.quickMost = Math.max(45000, Math.min(live.quickMost, 150000) * 0.75); live.rest = Math.min(900, live.rest * 1.5); }
/* Get everything ready before the first frame appears, or the video would stop for a moment right then. */
export function warmUp() {
  const c = canvas(64, 64); c.getContext("2d").fillRect(0, 0, 64, 64);
  try { edit(c, { x: 0, y: 0, w: 64, h: 64 }, c, () => [], {}, {}); } catch (e) { console.warn("warm-up:", e); }
  findPeople(c, false).then((r) => r?.person.close()).catch(() => {});
}

/* ---------- pinch ----------
   A pinch is a thumb and index tip coming together after being apart. Both hands pinching at once counts as one,
   and the fingers have to open again before the next one counts. Tuned on the TokiCam how-to clip. */
const PINCH_OFF = 0.4;       // thumb-to-index gap, relative to palm length, that counts as open again
const PINCH_NEAR = 0.32;     // both hands this close at once is a sure pinch, no waiting
const PINCH_MS = 50;         // otherwise the fingers must stay together this long, so one bad reading doesn't count
const PINCH_ONE_MS = 150;    // and longer when only one hand is in view, because a hand being lowered can look like a pinch
const PINCH_NEXT_MS = 600;   // one pinch can't count twice
const PINCH_REST_MS = 1200;  // ignore hands this long after a step changes, while they are being lowered
const pinch = { last: 0, armed: false, openAt: 0, shutAt: 0, from: 0 };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const spread = (h) => gap(h[4], h[8]) / (gap(h[0], h[9]) || 1);
export function resetPinch(rest = 0) { Object.assign(pinch, { armed: false, openAt: 0, shutAt: 0, from: rest ? performance.now() + PINCH_REST_MS : 0 }); }
/* hands: array of 21 points each, isPinch: the test for one hand (app.js has it, the palm uses it too).
   Call once per video frame; true on the frame where a pinch happens */
export function pinched(hands, isPinch, now) {
  const half = Math.min(200, now - pinch.last) / 2; pinch.last = now;    // what was seen just now was so for about half the time since the last look
  hands = hands.map((h) => h.read || h);                                  // the hand model's own tips, not the corrected ones (closeup.js)
  if (!hands.length || now < pinch.from) { pinch.openAt = pinch.shutAt = 0; return false; }
  const shut = hands.some(isPinch), open = hands.every((h) => spread(h) > PINCH_OFF);
  pinch.openAt = open ? pinch.openAt || now : 0;
  pinch.shutAt = shut ? pinch.shutAt || now : 0;
  if (open && now - pinch.openAt + half >= PINCH_MS) pinch.armed = true;
  const two = hands.length > 1, sure = two && hands.every((h) => spread(h) < PINCH_NEAR);
  if (!pinch.armed || !shut || !(sure || now - pinch.shutAt + half >= (two ? PINCH_MS : PINCH_ONE_MS))) return false;
  pinch.armed = false; pinch.from = now + PINCH_NEXT_MS;
  return true;
}
