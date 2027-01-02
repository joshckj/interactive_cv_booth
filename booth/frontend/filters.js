/* The photo filters inside the frame, and the pinch that switches between them.
   The looks themselves are in filters/frames.js; people are found in filters/people-worker.js. */
import { FRAMES, kit } from "./filters/frames.js";
import { edit, card } from "./filters/live-photo.js";
import { trim, trimFonts } from "./filters/windows.js";
import "./filters/heads.js";                       // headTracker

export const FILTERS = FRAMES;
/* Every frame has its own filter: `look` is its place in FILTERS */
export const stepLook = (look, by = 1) => (look + by + FILTERS.length) % FILTERS.length;
/* the looks on screen now. The people finder only does the work they need */
let shown = [0];
export const showing = (looks) => { shown = looks.length ? looks : [0]; };
const needsFaces = () => shown.some((l) => NEEDS_FACES.has(FILTERS[l].id)), needsNobody = () => shown.every((l) => NO_PEOPLE.has(FILTERS[l].id));

const pad = (n) => String(n).padStart(2, "0");
export const today = () => { const d = new Date(); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
trimFonts();   // the lettering on the objects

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
async function findPeople(pic, isLive, faces = needsFaces()) {
  startWorker();
  if (broken) return null;
  const bitmap = await createImageBitmap(lighten(pic)), id = nextId++;
  return new Promise((done) => { waiting.set(id, done); worker.postMessage({ id, bitmap, live: isLive, faces }, [bitmap]); });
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
function paint(out, photo, look, q, t, people, focus, how) {
  const x = out.getContext("2d"), { width: W, height: H } = out;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "copy"; x.drawImage(photo, 0, 0); x.globalCompositeOperation = "source-over";
  FILTERS[look].draw(kit(x, W, H, q, t, { photo, person: people?.person, faces: people?.faces, focus, ...how }));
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
function fitPicture(q, vw, vh) {
  q = upright(q);
  const lean = Math.atan2(q[1].y - q[0].y + q[2].y - q[3].y, q[1].x - q[0].x + q[2].x - q[3].x), far = Math.abs(lean);
  const a = far <= TILT ? lean : Math.sign(lean) * TILT * Math.max(0, (TILT_END - far) / (TILT_END - TILT));
  const cos = Math.cos(a), sin = Math.sin(a), xs = q.map((p) => p.x * cos + p.y * sin), ys = q.map((p) => p.y * cos - p.x * sin);   // the frame, as the tilted picture sees it
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.max((x1 - x0 + 2) / vw, (y1 - y0 + 2) / vh);
  const cx = (x0 + x1) / 2 - (s * vw) / 2, cy = (y0 + y1) / 2 - (s * vh) / 2;                    // its middle on the middle of the frame
  return { a: cos * s, b: sin * s, c: -sin * s, d: cos * s, e: cx * cos - cy * sin, f: cx * sin + cy * cos, s, turn: a };
}
/* Live, the frame is a window instead: it shows exactly the piece of the camera view it covers, at its real size and place,
   as TokiCam does. For the photo the user picks: "fit" shrinks the whole photo into the frame, "crop" keeps only that piece */
const LIFE_SIZE = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, s: 1, turn: 0 };
let photoFit = "fit";
export const setPhotoFit = (way) => { photoFit = way; };
export const photoPlace = (q, vw, vh) => (photoFit === "fit" ? fitPicture(q, vw, vh) : LIFE_SIZE);
/* the same, on a canvas that shows only the part r of the view at k times its size */
const onPart = (m, r, k = 1) => ({ a: m.a * k, b: m.b * k, c: m.c * k, d: m.d * k, e: (m.e - r.x) * k, f: (m.f - r.y) * k, s: m.s * k, turn: m.turn });
function putPicture(x, source, m, vw, vh, mirror) {
  const { width: w, height: h } = x.canvas;
  x.setTransform(1, 0, 0, 1, 0, 0); if (m.turn || m.e > 0 || m.f > 0) x.drawImage(source, 0, 0, w, h);          // under it, so blurs have something to work with past its edge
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
export async function study(photo, look) {
  const had = studied.get(photo);
  const fitted = NEEDS_FACES.has(FILTERS[look].id);
  if (had && (had.fitted || !fitted)) return false;
  const r = await Promise.race([findPeople(photo, false, fitted), new Promise((r) => setTimeout(r, 4000, null))]);
  if (r) studied.set(photo, { person: r.person, faces: asFaces(r.heads, photo.width / photo.height), fitted });
  return !!r;
}
/* a see-through picture the size of the photo with only the frame on it. It goes over the live
   view in step 3 and over the background photo at the end, so both look the same. */
export function filteredLayer(photo, corners, look) {
  const all = canvas(photo.width, photo.height); addFrame(all.getContext("2d"), photo, corners, look); return all;
}
/* The same, drawn straight onto a picture. k: how much bigger that picture is than the photo. The whole photo is shrunk into the frame,
   so on a picture twice the size the frame keeps twice the detail each way */
export function addFrame(x, photo, corners, look, k = 1, place = photoPlace(corners, photo.width, photo.height)) {
  const { width: w, height: h } = photo, q = upright(corners).map((p) => ({ x: p.x * k, y: p.y * k })), r = around(q, w * k, h * k), part = canvas(r.w, r.h), m = onPart(place, { x: r.x / k, y: r.y / k }, k);
  const px = part.getContext("2d"); px.imageSmoothingQuality = "high"; putPicture(px, photo, m, w, h);
  const people = placed(studied.get(photo) || live.people, m, w, h, r.w, r.h), on = q.map((p) => ({ x: p.x - r.x, y: p.y - r.y }));
  const inside = paint(canvas(r.w, r.h), part, look, on, 3.2, people, focusOf(people?.faces, on, r.w, r.h));
  x.drawImage(inside, r.x, r.y); trim(x, FILTERS[look].id, q, 3.2, today());
}

/* For the live view: the same look, on only the part of the camera picture that the frame covers. That keeps it as sharp as
   the camera, where shrinking the whole view did not. `most` and `quickMost` cap how many pixels it may paint (quickMost while hands
   shape a frame): they go down when painting takes too long, and come back up when there is time to spare. The window around the picture is always drawn at full size. Saved photos never come from here. */
const FULL = 2100000, START = 1000000, SLOW_START = 400000;   // pixels: a whole 1920 x 1080 picture, the first guess, and the first guess without a fast graphics card
/* without one only this many pixels get the whole photo edit, and the rest of the detail is added after it (finer in photo.js) */
const edited = (pixels) => Math.min(70000, Math.max(30000, pixels * 0.07));
const live = { view: canvas(1, 1), most: START, lite: false, rest: 300, quickMost: START, upAt: 0, wait: 2000, stepped: false, quickTook: 8, quickNow: 0, used: 0, spare: 14, slow: false, took: 16, tookNow: 0, gap: 16, called: 0, hands: 10, people: null, heads: null, tracked: 0, asked: 0, busy: false, follow: globalThis.headTracker(), fits: new Map() };
/* what one frame needs to be drawn live: its own picture, light and place. The people and the speed are shared by all frames */
export const newView = () => ({ cam: canvas(1, 1), out: canvas(1, 1), tune: {}, at: 0, frame: -1, key: "", place: null, q: null, focus: null, ready: false });
/* which camera picture is showing: a number that changes only when a new one has come in (see countPictures in app.js) */
export const pictureNo = (video) => video.pictureNo ?? video.currentTime;
/* Less detail at once, more again after a quiet while. Every time a step up turns out to be too much, the next try waits twice as long, so it doesn't swing */
function lessDetail(now) { if (live.stepped) live.wait = Math.min(60000, live.wait * 2); live.stepped = false; live.upAt = now + live.wait; }
const moreDetail = (budget, now) => { if (now < live.upAt || budget >= FULL) return budget; live.upAt = now + 700; live.stepped = true; return Math.min(FULL, budget * 1.25); };
function trackPeople(now, aspect) {
  if (!live.heads || live.tracked === now) return;
  live.tracked = now;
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
  const none = needsNobody();
  // mirror: nobody is shaping the frame. Otherwise leave the graphics card to the hands
  if (live.busy || broken || now - live.asked < (mirror ? (none ? 500 : 60) : none ? 1200 : live.rest)) return;
  live.busy = true; live.asked = now;
  const w = Math.min(vw, needsFaces() ? 960 : 512), h = Math.round(vh * w / vw), x = live.view.getContext("2d");
  if (live.view.width !== w || live.view.height !== h) { live.view.width = w; live.view.height = h; }
  if (mirror) x.setTransform(-1, 0, 0, 1, w, 0); else x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(source, 0, 0, w, h);
  findPeople(live.view, true).then((r) => { if (r) { live.person?.close(); live.person = r.person; live.heads = r.heads; live.headsAt = now; if (live.people) live.people.person = r.person; } }).catch((e) => console.warn("people finder:", e)).finally(() => { live.busy = false; });
}
/* how many pixels of the view a frame covers, and whether frames that cover this many together would have to be drawn clearly softer than the camera */
export const areaOf = (q, vw, vh) => { const r = around(q, vw, vh); return r.w * r.h; };
export const tooMuch = (total) => live.most < total * 0.6;
/* where the heads are, for the hand readers (views.js). Also asks when no frame is on screen. source: a mirrored picture */
export function seekHeads(now, source, vw, vh) { if (now - live.asked > 800) askForPeople(now, source, false, vw, vh); return { heads: live.heads, at: live.headsAt }; }
/* draws the filtered frame on ctx (full view size). Returns false when it couldn't, so the caller can draw a plain frame. */
/* glued: source is the mirrored picture the hands were read from. Then it repaints every time, at a smaller size,
   so the frame never trails behind the fingertips.
   me: the frame's newView(), look: its filter. total: how many pixels of the view are painted this round, all frames together (areaOf),
   because they share the time there is.
   still: show the picture painted last time, for a frame that is waiting its turn. */
export function drawLive(ctx, me, look, source, corners, now, { glued = false, total = 0, still = false } = {}) {
  if (!bigEnough(corners)) return false;
  const begun = performance.now();
  const vw = ctx.canvas.width, vh = ctx.canvas.height, q = upright(corners), key = look + q.map((p) => `${p.x | 0},${p.y | 0}`).join();
  if (card.slow && !live.slow) { live.slow = true; live.quickMost = Math.min(live.quickMost, SLOW_START); }      // found out after the first few pictures
  const fresh = pictureNo(source) !== me.frame || key !== me.key;
  if (now !== live.called) {                      // the first frame of this round: add up what the last round took
    if (live.quickNow) {                          // a repaint may take the time the hands leave over, everything included, or they are read too rarely
      live.quickTook += (live.quickNow - live.quickTook) * 0.15; live.quickNow = 0;
      if (live.quickTook > live.spare && live.quickMost > 55000) { live.quickMost = Math.max(50000, Math.min(live.quickMost, live.used) * Math.min(0.85, Math.max(0.5, live.spare / live.quickTook))); live.quickTook = live.spare * 0.85; lessDetail(now); }
      else if (live.quickTook < live.spare * 0.75) live.quickMost = moreDetail(live.quickMost, now);
    }
    if (live.tookNow) { live.took += (live.tookNow - live.took) * 0.15; live.tookNow = 0; }
    if (!glued && now - live.called < 250) live.gap += (now - live.called - live.gap) * 0.1;
    live.called = now;
  }
  if (!me.at || !me.ready || (!still && (glued || (fresh && now - me.at > live.took * 0.6)))) {
    const from = performance.now(), r = around(q, vw, vh), all = Math.max(total, r.w * r.h), shown = (ctx.canvas.clientWidth || vw) * (globalThis.devicePixelRatio || 1) * 2 / vw;
    // twice the size it has on screen, because the view is scaled once more by the page. Close to the camera's size it is that size: then nothing is scaled at all
    const s = Math.min(shown > 0.85 ? 1 : Math.max(0.5, shown), Math.sqrt((glued ? live.quickMost : live.most) / all));
    if (glued) live.used = all * s * s;
    // sizes go in steps of 64 so a moving frame doesn't need new canvases all the time
    const w = Math.ceil(r.w * s / 64) * 64, h = Math.ceil(r.h * s / 64) * 64;
    if (me.cam.width !== w || me.cam.height !== h) for (const c of [me.cam, me.out]) { c.width = w; c.height = h; }
    const x = me.cam.getContext("2d"); x.imageSmoothingQuality = "high";
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
    const m = onPart(LIFE_SIZE, r, s), on = q.map((p) => ({ x: (p.x - r.x) * s, y: (p.y - r.y) * s }));
    putPicture(x, source, m, vw, vh, !glued);
    trackPeople(now, vw / vh);
    const people = placed(live.people, m, vw, vh, w, h), aim = focusOf(people?.faces, on, w, h), f = me.focus;
    me.focus = f ? { x: f.x + (aim.x - f.x) * 0.25, y: f.y + (aim.y - f.y) * 0.25 } : aim;
    try { paint(me.out, me.cam, look, on, now / 1000, people, me.focus, { quick: edit, lite: glued || live.lite, cells: edited(w * h), tune: me.tune }); me.ready = true; }
    catch (e) { console.warn("filter:", e); me.ready = false; }
    me.place = { x: r.x, y: r.y, w: w / s, h: h / s }; me.q = q; me.look = look;
    askForPeople(now, source, !glued, vw, vh);
    me.frame = pictureNo(source); me.key = key; me.at = performance.now();
    if (!glued) live.tookNow += me.at - from;
    // slow painting, or a view that has stopped moving smoothly because the graphics card is behind. Not when reading the hands is what takes so long
    const smooth = Math.max(20, live.hands * 1.9);
    if (!glued && (live.took > 25 || live.gap > smooth + 8)) {
      if (!live.lite) live.lite = true; else if (live.most > 120000) live.most = Math.min(live.most, all) * 0.8;
      live.took = live.gap = 16; lessDetail(now);
    } else if (!glued && live.took < 16 && live.gap < smooth) live.most = moreDetail(live.most, now);
  }
  if (me.ready) {
    const { x, y, w, h } = me.place;
    ctx.drawImage(me.out, x, y, w, h); trim(ctx, FILTERS[me.look].id, me.q, now / 1000, today());
  }
  if (glued) live.quickNow += performance.now() - begun;
  return me.ready;
}

/* ms: how long reading the hands took. A camera gives a new picture about every 33 ms; the filter gets what is left, within reason.
   Where the hands alone take longer than that there is nothing left, and the filter gets about a third of their time on top */
export function handsTook(ms) { live.hands += (ms - live.hands) * 0.05; live.spare += (Math.min(20, Math.max(8, 28 - ms, Math.min(14, ms * 0.3))) - live.spare) * 0.05; }
/* The hands are being read more slowly than before the frame was there: make its picture lighter still. */
export function easeLive() { live.quickMost = Math.max(45000, Math.min(live.quickMost, live.used || FULL) * 0.75); live.rest = Math.min(900, live.rest * 1.5); lessDetail(performance.now()); }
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
/* each pair of hands has its own, so two people can pinch without getting in each other's way */
export const newPinch = () => ({ last: 0, armed: false, openAt: 0, shutAt: 0, from: 0 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const spread = (h) => gap(h[4], h[8]) / (gap(h[0], h[9]) || 1);
export function resetPinch(pinch, rest = 0) { Object.assign(pinch, { armed: false, openAt: 0, shutAt: 0, from: rest ? performance.now() + PINCH_REST_MS : 0 }); }
/* hands: array of 21 points each, isPinch: the test for one hand (app.js has it, the palm uses it too).
   pinch: from newPinch. Call once per video frame; true on the frame where a pinch happens */
export function pinched(pinch, hands, isPinch, now) {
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
