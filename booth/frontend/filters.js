/* The photo filters inside the frame, and the pinch that switches between them.
   The looks themselves are in filters/frames.js; people are found in filters/people-worker.js. */
import { FRAMES, kit } from "./filters/frames.js";
import { edit, card } from "./filters/live-photo.js";
import { room, shadow, trim } from "./filters/windows.js";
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
const gauge = canvas(32, 18).getContext("2d", { willReadFrequently: true });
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
/* photo with the current look inside q, clear everywhere else. people: {person, faces} or null.
   view: where the whole camera view lies on this canvas, because only the part around the frame is drawn */
function paint(out, photo, q, t, people, focus, view, how) {
  const x = out.getContext("2d"), { width: W, height: H } = out;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "copy"; x.drawImage(photo, 0, 0); x.globalCompositeOperation = "source-over";
  filter().draw(kit(x, W, H, q, t, { photo, person: people?.person, faces: people?.faces, focus, view, ...how }));
  return out;
}
/* the part of the view the frame covers, in whole pixels */
function around(q, vw, vh) {
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), x = Math.max(0, Math.floor(Math.min(...xs)) - 2), y = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  return { x, y, w: Math.max(8, Math.min(vw, Math.ceil(Math.max(...xs)) + 2) - x), h: Math.max(8, Math.min(vh, Math.ceil(Math.max(...ys)) + 2) - y) };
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
/* a see-through picture the size of the photo: a faint veil and shadow for the room, then the frame. It goes over the live
   view in step 3 and over the background photo at the end, so both look the same. */
export function filteredLayer(photo, corners) {
  const people = studied.get(photo) || live.people, { width: w, height: h } = photo, q = upright(corners), r = around(q, w, h), part = canvas(r.w, r.h);
  part.getContext("2d").drawImage(photo, -r.x, -r.y);
  const inside = paint(canvas(r.w, r.h), part, q.map((p) => ({ x: p.x - r.x, y: p.y - r.y })), 3.2, people, focusOf(people?.faces, q, w, h), { x: -r.x, y: -r.y, w, h });
  const all = canvas(w, h), x = all.getContext("2d");
  room(x, filter().id); shadow(x, q); x.drawImage(inside, r.x, r.y); trim(x, filter().id, q, 3.2, today());
  return all;
}

/* For the live view: the same look, on only the part of the camera picture that the frame covers. That keeps it as sharp as
   the camera, where shrinking the whole view did not. `most` and `quickMost` cap how many pixels it may paint, and go down
   on slow computers. The window around the picture is always drawn at full size. Saved photos never come from here. */
const live = { cam: canvas(1, 1), out: canvas(1, 1), view: canvas(1, 1), most: 1000000, quickMost: 150000, quickTook: 8, tune: {}, at: 0, took: 16, gap: 16, called: 0, frame: -1, key: "", place: null, q: null, people: null, heads: null, asked: 0, busy: false, follow: globalThis.headTracker(), fits: new Map(), focus: null, ready: false };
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
  if (live.busy || broken || now - live.asked < (NO_PEOPLE.has(filter().id) ? 400 : 50)) return;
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
    if (glued) x.setTransform(s, 0, 0, s, -r.x * s, -r.y * s); else x.setTransform(-s, 0, 0, s, (vw - r.x) * s, -r.y * s);
    x.drawImage(source, 0, 0, vw, vh);
    trackPeople(now, vw / vh);
    const aim = focusOf(live.people?.faces, q, vw, vh), f = live.focus;
    live.focus = f ? { x: f.x + (aim.x - f.x) * 0.25, y: f.y + (aim.y - f.y) * 0.25 } : aim;
    try { paint(live.out, live.cam, q.map((p) => ({ x: (p.x - r.x) * s, y: (p.y - r.y) * s })), now / 1000, live.people, live.focus, { x: -r.x * s, y: -r.y * s, w: vw * s, h: vh * s }, { quick: edit, cells: 520, tune: live.tune }); live.ready = true; }
    catch (e) { console.warn("filter:", e); live.ready = false; }
    live.place = { x: r.x, y: r.y, w: w / s, h: h / s }; live.q = q;
    if (!glued || now - live.asked > 200) askForPeople(now, source, !glued, vw, vh);   // leave the graphics card to the hands while they shape the frame
    live.frame = source.currentTime; live.key = key; live.at = performance.now();
    if (!glued) live.took += (live.at - from - live.took) * 0.15;
    // slow painting, or a view that has stopped moving smoothly because the graphics card is behind
    if (!glued && (live.took > 35 || live.gap > 45) && live.most > 120000) { live.most = Math.min(live.most, r.w * r.h) * 0.8; live.took = live.gap = 20; }
  }
  if (live.ready) {
    const { x, y, w, h } = live.place, id = filter().id;
    room(ctx, id); shadow(ctx, live.q, glued); ctx.drawImage(live.out, x, y, w, h); trim(ctx, id, live.q, now / 1000, today());
  }
  if (glued) {                                    // a repaint may take 14 ms, everything included, or the hands are read too rarely
    live.quickTook += (performance.now() - begun - live.quickTook) * 0.15;
    if (live.quickTook > 14 && live.quickMost > 55000) { live.quickMost = Math.min(live.quickMost, card.slow ? 75000 : 150000) * 0.8; live.quickTook = 8; }
  }
  return live.ready;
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
const pinch = { armed: false, openAt: 0, shutAt: 0, from: 0 };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const spread = (h) => gap(h[4], h[8]) / (gap(h[0], h[9]) || 1);
export function resetPinch(rest = 0) { Object.assign(pinch, { armed: false, openAt: 0, shutAt: 0, from: rest ? performance.now() + PINCH_REST_MS : 0 }); }
/* hands: array of 21 points each, isPinch: the test for one hand (app.js has it, the palm uses it too).
   Call once per video frame; true on the frame where a pinch happens */
export function pinched(hands, isPinch, now) {
  if (!hands.length || now < pinch.from) { pinch.openAt = pinch.shutAt = 0; return false; }
  const shut = hands.some(isPinch), open = hands.every((h) => spread(h) > PINCH_OFF);
  pinch.openAt = open ? pinch.openAt || now : 0;
  pinch.shutAt = shut ? pinch.shutAt || now : 0;
  if (open && now - pinch.openAt >= PINCH_MS) pinch.armed = true;
  const two = hands.length > 1, sure = two && hands.every((h) => spread(h) < PINCH_NEAR);
  if (!pinch.armed || !shut || !(sure || now - pinch.shutAt >= (two ? PINCH_MS : PINCH_ONE_MS))) return false;
  pinch.armed = false; pinch.from = now + PINCH_NEXT_MS;
  return true;
}
