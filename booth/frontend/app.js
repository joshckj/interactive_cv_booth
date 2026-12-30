import { FilesetResolver, HandLandmarker } from "./vendor/vision_bundle.mjs";
import { FILTERS, stepLook, showing, newView, drawLive, filteredLayer, photoPlace, setPhotoFit, study, newPinch, pinched, resetPinch, easeLive, warmUp } from "./filters.js";
import { keepHands, resetHands, tooClose, eachOnce, someoneElse } from "./closeup.js";
import { steadyHands, resetSteady } from "./steady.js";
import { pairUp, resetPairs, twoPeople, single } from "./pairs.js";
import { drawMarks } from "./marks.js";
import { brighten, isDim, saw } from "./eyes.js";

const $ = (id) => document.getElementById(id);
const video = $("video"), overlay = $("overlay"), octx = overlay.getContext("2d");
const vf = $("viewfinder");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  step: 1,            // 1 = place the first frame, 2 = more frames, or the photos inside them, 3 = main picture, 4 = done
  busy: false,
  stream: null,
  vw: 1280, vh: 960,  // video size in px (all geometry below is in these px)
  frames: [],         // the locked frames, first to last: {box, look, view, photo, layer}. The photos are taken in this order
                      //   box: 4 corners [{x,y}] (clockwise), video px. look: its filter. photo: clean, mirrored, full size
                      //   layer: full-size canvas with only that photo in its frame, with the filter and border
  shot: -1,           // the frame whose photo is being taken
  insideIndex: 0,     // next frame waiting for its own palm-triggered photo
  insideWork: [],     // filter refinements that can finish while the next pose is prepared
  layer: null,        // the layers of all frames on top of each other
  photo3: null,       // main photo without the frames drawn on it
  final: null,        // main photo with them
  makers: [],         // the pairs of hands in view (pairs.js), each making its own frame: see newMaker
  draft: null,        // the frame being drawn with the mouse: {q, look, view}. It stays without hands
  look: 0,            // the filter a new frame starts with: the one chosen last
  chosen: null,       // the frame the filter buttons change: the one touched last
  hands: [],          // hands in the current video frame: 21 points {x,y} each, mirrored video px (steps 1-3)
  steady: [],         // the same hands with unsure readings held back: these make the frames
  count: null,        // the countdown shown inside the frame: {n, at}
  drag: null,
  tracking: false,    // hands are being read, so while a frame is made the picture they were read from is shown
};

/* hold-to-lock settings */
const HOLD_MS = 3000;      // hands must stay still this long for the frame to lock
const HOLD_SHOW_MS = 400;  // don't show the timer for the first moment, so it doesn't flicker while moving
const HOLD_MOVE = 0.045;   // a corner moving further than this (fraction of the view width) restarts the timer
const HOLD_GAP_MS = 600;   // hands may drop out of tracking this long before the timer restarts
const MIN_SPREAD = 0.45;   // thumb-to-index gap, relative to palm length, that counts as "making a frame"
const SPAWN_READINGS = 2;  // both hands must be making a frame in this many readings in a row before one appears
const SPAWN_APART = 12;   // this many when they look like the hands of two different people, who may each be about to make one
const SPAWN_AGAIN_MS = 400;// and this long once a frame is locked, when a hand may also be going up to show a palm
const CLOSE_MS = 500;     // hands that have just locked a frame make a new one after closing this long, leaving the picture,
const AWAY = 0.15;         // or moving this far away from it (fraction of the view width)
const RELAX_MS = 1000;     // the frame goes when the fingers haven't been making one (or pinching) for this long

/* open-palm trigger settings */
const PALM_MS = 1000;      // show an open palm this long to start the countdown
const PALM_GAP_MS = 250;   // tracking may lose the palm this long without starting again
const PALM_CLEAR_MS = 500; // hands must be down this long first, so the frame-making hands don't set it off
const PALM_MOVE = 0.08;    // waving further than this (fraction of the view width) starts the second again
const palm = { armed: false, clearAt: 0, since: 0, seenAt: 0, from: null, at: null };
/* a pair of hands and the frame between them. q: its 4 corners, video px, or null when there is no frame yet.
   spent: they have locked their frame and haven't been lowered since */
const newMaker = () => ({
  q: null, look: state.look, view: newView(), pinch: newPinch(), spent: false, closedAt: 0, spread: true, seenAt: 0,
  tips: { at: 0, hands: [] }, spawn: { count: 0, from: 0, madeAt: 0 }, hold: { recent: [], anchor: null, since: 0 },
});
/* the frames being made right now */
const making = () => state.makers.filter((m) => m.q);
let landmarker = null, crowd = null, lastVideoTime = -1;

/* The picture the hands were last read from. Step 1 shows this one, not the newer live video, so the corners sit on
   the fingertips in the picture you see, however long the reading took. */
const seen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }), sctx = seen.getContext("2d");

/* ---------- hand tracking ---------- */
function setTrack(cls, text) {
  $("track-chip").className = "chip " + cls;
  $("track-text").textContent = text;
}
async function loadHands() {
  try {
    const fileset = await FilesetResolver.forVisionTasks("./vendor/wasm");
    const opts = (delegate, numHands) => ({
      baseOptions: { modelAssetPath: "./vendor/hand_landmarker.task", delegate },
      runningMode: "VIDEO", numHands,
    });
    const load = async (numHands) => { try { return await HandLandmarker.createFromOptions(fileset, opts("GPU", numHands)); } catch { return HandLandmarker.createFromOptions(fileset, opts("CPU", numHands)); } };
    landmarker = await load(2);
    setTrack("ok", "Hand tracking: ready");
    const four = await load(4).catch((e) => { console.warn("four hands:", e); return null; });
    four?.detectForVideo(Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), performance.now());
    crowd = four;
  } catch (e) {
    console.error(e);
    setTrack("warn", "Hand tracking unavailable — use mouse drag");
  }
}
loadHands();

/* ---------- camera ---------- */
async function startCamera() {
  $("btn-cam").disabled = true;
  $("empty-note").textContent = "Click \"Allow while visiting the site\" and the browser won't ask again. If nothing appears, check the address bar.";
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 }, facingMode: "user" }, audio: false,
    });
    const track = state.stream.getVideoTracks()[0];         // a smooth picture matters more to the tracking than a bigger one
    if (track.getSettings().frameRate < 24) await track.applyConstraints({ width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }).catch(() => {});
    video.srcObject = state.stream;
    await video.play();
    state.vw = video.videoWidth; state.vh = video.videoHeight;
    seen.width = state.vw; seen.height = state.vh;
    overlay.width = state.vw; overlay.height = state.vh;
    vf.style.setProperty("--ar", `${state.vw} / ${state.vh}`);
    vf.style.setProperty("--ar-num", state.vw / state.vh);
    vf.classList.add("live");
    $("empty").hidden = true;
    refreshUI(); warmUp();
    requestAnimationFrame(loop);
  } catch (e) {
    $("btn-cam").disabled = false;
    $("empty-note").textContent = e.name === "NotAllowedError"
      ? "Camera blocked. Click the camera icon in the address bar, allow it, then try again."
      : `Couldn't open the camera (${e.name}). Is another app using it?`;
  }
}
$("btn-cam").onclick = startCamera;
/* the browser remembers the permission: when it's already given, start straight away instead of asking again */
navigator.permissions?.query({ name: "camera" }).then((p) => { if (p.state === "granted" && !state.stream && !$("btn-cam").disabled) startCamera(); }).catch(() => {});

/* ---------- geometry (a "box" = 4 corners, clockwise) ---------- */
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const clampPt = (p) => ({ x: clamp(p.x, 0, state.vw), y: clamp(p.y, 0, state.vh) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const centroid = (q) => ({ x: q.reduce((t, p) => t + p.x, 0) / 4, y: q.reduce((t, p) => t + p.y, 0) / 4 });
const sqToQuad = ({ x, y, s }) => [{ x, y }, { x: x + s, y }, { x: x + s, y: y + s }, { x, y: y + s }];
function area(q) {
  let a = 0;
  for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4]; a += p.x * n.y - n.x * p.y; }
  return Math.abs(a) / 2;
}
function inPoly(p, q) {
  let inside = false;
  for (let i = 0, j = 3; i < 4; j = i++) {
    if ((q[i].y > p.y) !== (q[j].y > p.y) && p.x < ((q[j].x - q[i].x) * (p.y - q[i].y)) / (q[j].y - q[i].y) + q[i].x) inside = !inside;
  }
  return inside;
}
/* Looking for four hands takes longer than for two, because the model searches the whole picture again and again for the missing
   ones. So it follows two, and only now and then looks whether somebody else has joined in. */
const LOOK_MS = 1000;      // don't run the slower four-hand search too often while following two hands
const LOOK_SHARE = 30, LOOK_MOST_MS = 4000; // on a slow computer, leave a longer gap after each four-hand search
const ALONE_MS = 3000;     // back to two hands when there haven't been more for this long
const many = { on: false, lookedAt: 0, seenAt: 0, warm: false, every: LOOK_MS };
/* run the hand model once per video frame, on a mirrored copy of it; everything else reads state.hands */
function trackHands() {
  sctx.setTransform(-1, 0, 0, 1, state.vw, 0); sctx.drawImage(video, 0, 0, state.vw, state.vh);
  const now = performance.now(), clear = brighten(seen, now), shaping = state.step < 3;
  const read = (model) => {
    const res = model.detectForVideo(clear, now);
    return eachOnce((res?.landmarks || []).map((h, i) => { const s = res.handednesses?.[i]?.[0]; return Object.assign(h.map((p) => ({ x: p.x * state.vw, y: p.y * state.vh })), { sig: s?.score, side: s ? (s.categoryName === "Left" ? 1 : -1) * s.score : 0 }); }));   // one hand can be found twice
  };
  if (!shaping || !crowd) many.on = false;
  let hands = read(many.on ? crowd : landmarker);
  if (shaping && crowd && !many.on && (hands.length > 1 || (hands.length && !many.warm)) && now - many.lookedAt > many.every) {
    const from = performance.now(), all = read(crowd);
    many.lookedAt = now; many.every = many.warm ? Math.max(LOOK_MS, Math.min(LOOK_MOST_MS, (performance.now() - from) * LOOK_SHARE)) : LOOK_MS;
    many.warm = true;                         // the first look is slow, so it's done before there is a frame
    if (all.length > 2 || someoneElse(all)) { hands = all; many.on = true; many.seenAt = now; pace.free = pace.framed = 0; }
  }
  state.hands = hands;
  saw(state.hands.length >= (state.step === 1 || making().length ? 2 : 1));
  if (shaping) {
    const most = many.on ? 4 : 2;
    state.hands = keepHands(state.hands, seen, now, state.vw, most);            // hands too close for the model
    state.steady = steadyHands(state.hands, now, state.vw, state.vh, most);     // and nothing jumps when it's unsure
    if (state.hands.length > 2) many.seenAt = now; else if (many.on && now - many.seenAt > ALONE_MS) { many.on = false; many.lookedAt = now; pace.free = pace.framed = 0; }
  } else forgetHands();
  rate.n++; keepPace(now);
  if (now - rate.at > 1000) {
    if (rate.at && now - rate.at < 2000) setTrack("ok", `Hand tracking: ${Math.round((rate.n * 1000) / (now - rate.at))} a second, ${state.hands.length} hand${state.hands.length === 1 ? "" : "s"}${clear !== seen && isDim() ? ", dim room" : ""}`);
    rate.at = now; rate.n = 0;
  }
}
function forgetHands() { resetHands(); resetSteady(); resetPairs(); state.steady = state.makers = []; many.on = false; }
const rate = { at: 0, n: 0 };                              // readings a second, shown at the top right
/* how long a reading takes without and with a frame. A frame must not slow the video down: if it does, its live picture gets lighter */
const pace = { last: 0, free: 0, framed: 0, n: 0 };
function keepPace(now) {
  const ms = now - pace.last; pace.last = now;
  if (state.step > 2 || ms > 1000) { pace.n = 0; return; }
  if (!making().length && state.frames.length) { pace.n = 0; return; }        // only locked frames: drawLive looks after those itself
  if (!making().length && !state.draft) { pace.free += (ms - (pace.free || ms)) * 0.1; pace.free ||= ms; pace.framed = 0; pace.n = 0; return; }
  pace.framed ||= ms; pace.framed += (ms - pace.framed) * 0.1;
  if (++pace.n > 12 && pace.framed > Math.max(40, pace.free * 1.25)) { easeLive(); pace.n = 0; pace.framed = 0; }
}
const palmLength = (h) => dist(h[0], h[9]);
/* pinch: thumb and index tips together, other fingers not curled into a fist */
const isPinch = (hand) => { const h = hand.read || hand; return !hand.followed && dist(h[4], h[8]) < 0.25 * palmLength(h) && dist(h[12], h[0]) > 0.9 * dist(h[10], h[0]); };
/* open palm: four straight fingers pointing up, thumb well apart from the index finger (so never a pinch) */
function isPalm(h) {
  const straight = (tip) => dist(h[tip], h[0]) / (dist(h[tip - 2], h[0]) || 1);
  return palmLength(h) > state.vw * 0.03
    && straight(8) > 1.25 && straight(12) > 1.25 && straight(16) > 1.25 && straight(20) > 1.05
    && dist(h[4], h[8]) > 0.7 * palmLength(h)
    && h[0].y - h[12].y > 0.7 * dist(h[0], h[12]);
}
/* ---------- the frame's corners are the thumb and index tips of both hands ---------- */
/* Each fingertip is smoothed by its own speed (a "one euro" filter): steady when it's still, no lag when it moves. */
const TIP_CALM = 1.5, TIP_FOLLOW = 30, TIP_SPEED = 2;      // Hz when still, extra Hz per view-width a second, Hz for the speed itself
function smoothTip(t, p, dt) {
  const k = (hz) => 1 / (1 + 1 / (2 * Math.PI * hz * dt)), a = k(TIP_SPEED);
  t.vx += a * ((p.x - t.rx) / dt - t.vx); t.vy += a * ((p.y - t.ry) / dt - t.vy); t.rx = p.x; t.ry = p.y;
  const b = k(TIP_CALM + (TIP_FOLLOW * Math.hypot(t.vx, t.vy)) / state.vw);
  t.x += b * (p.x - t.x); t.y += b * (p.y - t.y);
}
function followTips(m, now) {
  const { tips, hands } = m, start = (p) => ({ x: p.x, y: p.y, rx: p.x, ry: p.y, vx: 0, vy: 0 });
  const fresh = (h) => ({ id: h.id, tips: [start(h[4]), start(h[8])] });
  if (tips.hands.length < 2 || now - tips.at > 300) { tips.hands = hands.map(fresh); tips.at = now; return; }
  const dt = Math.max(0.001, (now - tips.at) / 1000);
  hands.forEach((h, i) => {
    if (tips.hands[i].id !== h.id) { tips.hands[i] = fresh(h); return; }
    [h[4], h[8]].forEach((p, j) => smoothTip(tips.hands[i].tips[j], p, dt));
  });
  tips.at = now;
}
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const crossing = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
/* index to index, down that hand to its thumb, thumb to thumb, back up. Joined the other way round when those lines
   would cross, such as with one hand above the other. Clockwise, starting with the hand on the left */
function tipsToQuad([a, b]) {
  if (a.tips[0].x + a.tips[1].x > b.tips[0].x + b.tips[1].x) [a, b] = [b, a];
  const [at, ai] = a.tips, [bt, bi] = b.tips;
  let q = crossing(ai, bi, bt, at) ? [ai, bt, bi, at] : [ai, bi, bt, at];
  if (q.reduce((s, p, i) => s + p.x * q[(i + 1) % 4].y - q[(i + 1) % 4].x * p.y, 0) < 0) q = [q[0], q[3], q[2], q[1]];
  return q.map(clampPt);
}
const bigQuad = (q) => area(q) >= (Math.min(state.vw, state.vh) * 0.12) ** 2;
/* relabel target's corners so each one lines up with the nearest corner of cur (avoids flips) */
function alignQuad(cur, target) {
  let best = 0, bd = Infinity;
  for (let r = 0; r < 4; r++) {
    const d = cur.reduce((t, c, i) => t + dist(c, target[(i + r) % 4]), 0);
    if (d < bd) { bd = d; best = r; }
  }
  return cur.map((_, i) => target[(i + best) % 4]);
}
/* ---------- the frame appears with the fingers and leaves with them ---------- */
/* m: the pair of hands, see newMaker. target: the shape between their fingertips. Returns it once they are really making a frame, null otherwise */
function spawnFrame(m, target, now) {
  const real = !m.hands.some((h) => h.gone || (state.step > 1 && h.followed)), { spawn } = m;
  let ready = real && m.spread && bigQuad(target);
  // one open palm next to a resting hand takes the photos: it isn't half of a new frame
  if (state.step > 1 && ready && isPalm(m.hands[0]) !== isPalm(m.hands[1])) ready = m.hands.every((h) => dist(h[4], h[8]) > 0.7 * palmLength(h));
  spawn.count = ready ? spawn.count + 1 : 0;
  if (spawn.count < 2) spawn.from = now;
  if (m.spread || m.hands.some((h) => isPinch(h.src || h))) spawn.madeAt = now;   // a pinch only changes the filter
  if (m.q) return now - spawn.madeAt < RELAX_MS ? target : null;
  if (spawn.count < (twoPeople(m) ? SPAWN_APART : SPAWN_READINGS) || (state.step > 1 && now - spawn.from < SPAWN_AGAIN_MS)) return null;
  m.look = state.look; m.view = newView();
  state.draft = null; state.chosen = m;                    // hands take over from the mouse
  showFilter();
  return target;
}
/* ---------- hold still to lock ---------- */
function resetHold(m) { Object.assign(m.hold, { recent: [], anchor: null, since: 0 }); }
/* median of the last few readings: only for judging whether the hands are still, and for the shape that gets locked */
function steadyQuad({ hold }, q) {
  const last = hold.recent[hold.recent.length - 1];
  hold.recent.push(last ? alignQuad(last, q) : q);
  if (hold.recent.length > 5) hold.recent.shift();
  const mid = (vals) => vals.sort((a, b) => a - b)[Math.floor(vals.length / 2)];
  return [0, 1, 2, 3].map((i) => ({ x: mid(hold.recent.map((r) => r[i].x)), y: mid(hold.recent.map((r) => r[i].y)) }));
}
/* compare with where the hands were when the hold began, so slow drifting counts as moving too */
function updateHold(m, q, now) {
  const { hold } = m, moved = !hold.anchor || alignQuad(hold.anchor, q).some((p, i) => dist(p, hold.anchor[i]) > state.vw * HOLD_MOVE);
  if (moved || !m.spread) { hold.anchor = q; hold.since = now; }
}
const holdTime = (m, now) => (m.hold.anchor ? now - m.hold.since : 0);
/* one reading for one pair of hands: moves their frame, and locks it once they have been still long enough */
function shape(m, now) {
  if (!m.hands) {                                          // out of view: their frame waits a moment for them
    if (now - m.seenAt > HOLD_GAP_MS) { m.q = null; resetHold(m); }
    return;
  }
  m.spread = m.hands.every((h) => dist(h[4], h[8]) > MIN_SPREAD * palmLength(h));
  if (m.spent) {                                           // the frame they locked is done, so they must be lowered, closed or moved away before the next
    if (m.hands.some((h) => dist(h[4], h[8]) > MIN_SPREAD * palmLength(h))) m.closedAt = now;
    const at = m.hands.reduce((t, h) => ({ x: t.x + (h[4].x + h[8].x) / 4, y: t.y + (h[4].y + h[8].y) / 4 }), { x: 0, y: 0 });
    if (now - m.closedAt > CLOSE_MS || dist(at, m.lockedAt) > state.vw * AWAY) { m.spent = false; m.spawn = { count: 0, from: now, madeAt: 0 }; }
    return;
  }
  if (now - m.seenAt > HOLD_GAP_MS) resetHold(m);
  if (!m.hands.some((h) => h.gone)) m.seenAt = now;
  followTips(m, now);
  m.q = spawnFrame(m, tipsToQuad(m.tips.hands), now);
  const steady = steadyQuad(m, tipsToQuad(m.hands.map((h) => ({ tips: [h[4], h[8]] }))));
  if (!m.q || !bigQuad(steady)) resetHold(m);
  else updateHold(m, steady, now);
  if (holdTime(m, now) >= HOLD_MS) { m.q = steady; lockFrames([m]); }
}

/* ---------- show a palm to take a photo (steps 2 and 3) ---------- */
function resetPalm() { Object.assign(palm, { armed: false, clearAt: performance.now(), since: 0, seenAt: 0, from: null, at: null }); }
function updatePalm(now) {
  if (state.hands.some(isPinch)) { Object.assign(palm, { armed: false, clearAt: now, from: null }); return; }   // opening up after a pinch must not take a photo
  if (making().length || state.draft) { palm.from = null; return; }     // the photos wait until the last frame is done
  const h = state.hands.find((h) => !h.followed && !h.held && isPalm(h));
  if (!palm.armed) {                                       // wait until the hands have been lowered
    if (h) palm.clearAt = now;
    else if (now - palm.clearAt >= PALM_CLEAR_MS) palm.armed = true;
    return;
  }
  if (h) {
    const c = { x: (h[0].x + h[9].x) / 2, y: (h[0].y + h[9].y) / 2 };
    if (!palm.from || now - palm.seenAt > PALM_GAP_MS || dist(c, palm.from) > state.vw * PALM_MOVE) { palm.from = c; palm.since = now; }
    palm.at = c; palm.seenAt = now;
    if (now - palm.since >= PALM_MS) $("btn-main").click();
  } else if (now - palm.seenAt > PALM_GAP_MS) palm.from = null;
}
function palmHint(now) {
  if (!landmarker) return state.step === 2 ? (state.frames.length > 1 ? "Frames locked. Press Take inside photos when you're ready" : "Frame locked. Get inside it, then press Take inside photo") : "Press Take main photo when you're ready";
  if (making().length) return "Hold still to lock this frame too. The photos wait until it is done";
  if (state.draft) return "Press Lock frame here to keep this frame too";
  if (!palm.armed && now - palm.clearAt < 100) return "Lower your hands first, then show your palm";
  if (palm.from) return "Keep your palm up…";
  if (state.step === 2 && state.insideIndex > 0 && state.insideIndex < state.frames.length) return `Frame ${state.insideIndex} is done. Show one open palm when you're ready for frame ${state.insideIndex + 1}.`;
  return state.step === 2 && state.frames.length > 1 ? `${state.frames.length} frames locked. Make another, or show one open palm to start the photos` : HINTS[state.step];
}

/* ---------- drawing ---------- */
function polyPath(ctx, q) {
  ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
}
/* white line around the frame: same in the live preview, the photo and the final image */
function frameBorder(ctx, q) {
  polyPath(ctx, q);
  ctx.lineWidth = Math.max(3, state.vw / 300); ctx.lineJoin = "round"; ctx.strokeStyle = "#fff"; ctx.stroke();
}
/* The whole photo made smaller until it just fills the frame: never stretched, no gaps, as little as possible cut off.
   Filtered photo + border, on a full-size canvas. Used for the live view AND the final image. */
function renderLayer(photo, q, look) {
  try { return filteredLayer(photo, q, look); } catch (e) { console.warn("filter:", e); }
  // plain version, only if the filter fails: shadow + shrunken photo + white border
  const { vw, vh } = state;
  const c = Object.assign(document.createElement("canvas"), { width: vw, height: vh });
  const ctx = c.getContext("2d");
  ctx.save();
  polyPath(ctx, q);
  ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = vw * 0.02; ctx.shadowOffsetY = vw * 0.005;
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.restore();
  ctx.save();
  polyPath(ctx, q); ctx.clip();
  const m = photoPlace(q, vw, vh);
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f); ctx.drawImage(photo, 0, 0);
  ctx.restore();
  frameBorder(ctx, q);
  return c;
}
/* every frame that has its photo, on one canvas. A later frame lies on top of an earlier one */
function stackLayers() {
  const done = state.frames.filter((f) => f.layer);
  if (done.length < 2) return done[0]?.layer || null;
  const c = Object.assign(document.createElement("canvas"), { width: state.vw, height: state.vh }), x = c.getContext("2d");
  for (const f of done) x.drawImage(f.layer, 0, 0);
  return c;
}
/* just the frame and what's inside it, for the thumbnail */
function cutOut(layer, q) {
  const pad = state.vw / 60, xs = q.map((p) => p.x), ys = q.map((p) => p.y);
  const x = Math.max(0, Math.min(...xs) - pad), y = Math.max(0, Math.min(...ys) - pad);
  const w = Math.min(state.vw, Math.max(...xs) + pad) - x, h = Math.min(state.vh, Math.max(...ys) + pad) - y;
  const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  c.getContext("2d").drawImage(layer, -x, -y);
  return c;
}
/* translucent frame (step 1 live view and its thumbnail) */
function drawGhost(ctx, q) {
  polyPath(ctx, q);
  ctx.fillStyle = "rgba(255,255,255,.32)"; ctx.fill();
  ctx.lineWidth = Math.max(2, state.vw / 400); ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(255,255,255,.95)";
  ctx.stroke();
}
/* the outline fills in blue while the hands stay still, with the seconds left in the middle */
function drawHold(ctx, q, ms) {
  const sides = q.map((p, i) => dist(p, q[(i + 1) % 4])), total = sides.reduce((a, b) => a + b, 0);
  let left = total * clamp(ms / HOLD_MS, 0, 1);
  ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y);
  for (let i = 0; i < 4 && left > 0; i++) {
    const a = q[i], b = q[(i + 1) % 4], k = Math.min(1, left / (sides[i] || 1));
    ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); left -= sides[i];
  }
  ctx.lineWidth = Math.max(5, state.vw / 160); ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#2563eb"; ctx.stroke();
  const n = Math.max(1, Math.ceil((HOLD_MS - ms) / 1000));
  drawCount(ctx, q, n, ms - (HOLD_MS - n * 1000));
}
/* the countdown inside the frame, with "Pose!" under it. It leans with the frame, and each new number pops in.
   ms: how long this number has been up */
const CUTE = '"Cherry Bomb One", "Arial Rounded MT Bold", system-ui, sans-serif';
document.fonts?.load(`40px ${CUTE}`, "321 Pose!").catch(() => {});
function drawCount(ctx, q, n, ms) {
  const c = centroid(q), sides = q.map((p, i) => dist(p, q[(i + 1) % 4])), short = Math.min((sides[0] + sides[2]) / 2, (sides[1] + sides[3]) / 2, area(q) / Math.max(...sides));
  const size = clamp(short * 0.46, 26, state.vh * 0.24), pose = size * 0.42;
  let lean = Math.atan2(q[1].y - q[0].y + q[2].y - q[3].y, q[1].x - q[0].x + q[2].x - q[3].x);
  while (lean > Math.PI / 4) lean -= Math.PI / 2; while (lean < -Math.PI / 4) lean += Math.PI / 2;
  const pop = ms < 220 ? 0.6 + 0.4 * (ms / 220) + 0.22 * Math.sin((Math.PI * ms) / 220) : 1;
  const say = (text, px, y, k) => {
    ctx.save(); ctx.translate(0, y); ctx.scale(k, k); ctx.font = `${px}px ${CUTE}`; ctx.lineWidth = Math.max(3, px * 0.16); ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0); ctx.restore();
  };
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(lean); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  ctx.strokeStyle = "#ff6fa8"; ctx.fillStyle = "#fff";
  say(n, size, -size * 0.2, pop); say("Pose!", pose, size * 0.52, 1);
  ctx.restore();
}
/* a small number just inside the top left corner: which photo is taken first, second and so on. Live only */
function drawNumber(ctx, q, n) {
  const c = centroid(q), top = q.reduce((a, p) => (p.x + p.y < a.x + a.y ? p : a)), far = dist(top, c) || 1, size = clamp(far * 0.3, state.vw / 60, state.vw / 32), k = Math.min(0.5, (size * 1.5) / far);
  ctx.save(); ctx.font = `${size}px ${CUTE}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = size * 0.22; ctx.strokeStyle = "#ff6fa8"; ctx.fillStyle = "#fff";
  const x = top.x + (c.x - top.x) * k, y = top.y + (c.y - top.y) * k; ctx.strokeText(n, x, y); ctx.fillText(n, x, y); ctx.restore();
}
let turn = 0;
/* The locked frames are windows with their filter, and the room around them stays as it is, so they look like they're really there.
   Once its photo is taken a frame shows that. While hands are making another one the locked ones take turns, so it stays quick */
function drawFrames(ctx, source, now, glued, share) {
  turn++;
  state.frames.forEach((f, i) => {
    if (f.layer) { ctx.drawImage(f.layer, 0, 0); return; }
    if (!drawLive(ctx, f.view, f.look, source, f.box, now, { glued, share, still: glued && turn % state.frames.length !== i })) frameBorder(ctx, f.box);
    if (state.count && i === state.shot) drawCount(ctx, f.box, state.count.n, now - state.count.at);
    else if (share > 1) drawNumber(ctx, f.box, i + 1);
  });
}
function handles(ctx, q) {
  const r = state.vw / 150;
  for (const p of q) {
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = r / 2; ctx.strokeStyle = "#2563eb"; ctx.stroke();
  }
}
/* ring around the palm that fills in blue, then the countdown starts */
function drawPalm(ctx, now) {
  if (!palm.from || state.busy) return;
  const r = state.vw / 28, k = clamp((now - palm.since) / PALM_MS, 0, 1);
  ctx.lineCap = "round"; ctx.lineWidth = r / 5;
  ctx.beginPath(); ctx.arc(palm.at.x, palm.at.y, r, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.stroke();
  ctx.beginPath(); ctx.arc(palm.at.x, palm.at.y, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.strokeStyle = "#2563eb"; ctx.stroke();
}
function draw() {
  const { vw, vh, step } = state, ctx = octx, now = performance.now();
  ctx.clearRect(0, 0, vw, vh);
  if (step < 3) {
    const mine = making(), glued = state.tracking && (step === 1 || mine.length > 0), source = glued ? seen : video, share = state.frames.length + mine.length + (state.draft ? 1 : 0);
    if (glued) ctx.drawImage(seen, 0, 0);
    showing([...state.frames, ...mine, state.draft].filter(Boolean).map((f) => f.look));
    drawFrames(ctx, source, now, glued, share);
    for (const m of [...mine, state.draft].filter(Boolean)) {
      if (!drawLive(ctx, m.view, m.look, source, m.q, now, { glued, share })) drawGhost(ctx, m.q);
      if (m !== state.draft && holdTime(m, now) > HOLD_SHOW_MS) drawHold(ctx, m.q, holdTime(m, now));
      if (m === state.draft) handles(ctx, m.q);
    }
    if (glued) {
      const open = state.makers.filter((m) => !m.spent && m.hands), groups = open.map((m) => ({ hands: m.hands, corners: m.q }));
      if (step === 1) groups.push({ hands: single(state.steady), corners: null });
      drawMarks(ctx, groups, now, numbers.on);
    }
  } else if (step === 3 && state.layer) {
    ctx.drawImage(state.layer, 0, 0);                       // the inside photos in their frames, live over you
  } else if (step === 4 && state.final) {
    ctx.drawImage(state.final, 0, 0);                       // the combined picture, instead of the live camera
  }
  if (step === 2 || step === 3) drawPalm(ctx, now);
}
/* A pinch changes only a frame that is still being shaped. Locked frames keep their chosen filter. */
function readPinches(now) {
  const live = (m) => (m.hands || []).filter((h) => !h.gone).map((h) => h.src || h);
  for (const m of state.makers) if (pinched(m.pinch, live(m), isPinch, now) && m.q) { changeFilter(1, m); resetHold(m); }
}

function loop() {
  requestAnimationFrame(loop);
  if (!state.stream || video.readyState < 2) return;
  const tracking = landmarker && state.step < 4 && !state.busy && !state.drag;
  if (!tracking) { state.hands = []; if (state.steady.length || state.makers.length) forgetHands(); }
  else if (video.currentTime === lastVideoTime && state.step === 1 && state.tracking) return;   // nothing new to show
  if (tracking && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    trackHands();
    const now = performance.now();
    if (state.step < 3) state.makers = pairUp(state.steady, now, state.vw, newMaker, many.on ? 2 : 1);
    readPinches(now);
    if (state.step > 1) updatePalm(now);
    if (state.step < 3 && !state.busy) for (const m of state.makers) shape(m, now);
  }
  state.tracking = !!tracking;
  if (state.step < 3 && !state.busy) { const lock = locks(); if (lock !== mainLocks) labelMain(); $("btn-main").disabled = state.step === 1 && !making().length && !state.draft; }
  if (state.step === 1) {
    const now = performance.now(), here = state.makers.filter((m) => m.hands);
    setHint(here.some((m) => holdTime(m, now) > HOLD_SHOW_MS) ? "Hold still to lock the frame…"
      : here.length && here.every((m) => !m.spread && !m.hands.some((h) => isPinch(h.src || h))) ? "Spread your thumbs and index fingers apart"
      : tooClose(now) ? "Move back until your palms show, then come closer again" : making().length || state.draft ? HINTS[1] : landmarker ? NO_FRAME : "Drag on the picture to draw a frame");
  } else if (state.step < 4 && !state.busy) setHint(palmHint(performance.now()));
  draw();
}

/* ---------- mouse fallback: drag a corner = reshape, drag inside = move, drag outside = draw, wheel = resize ---------- */
const pt = (e) => {
  const r = overlay.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * state.vw) / r.width, y: ((e.clientY - r.top) * state.vh) / r.height };
};
const cornerAt = (p) => (state.draft ? state.draft.q.findIndex((c) => dist(c, p) < state.vw / 34) : -1);
const frameAt = (p) => state.frames.findLast((f) => inPoly(p, f.box));
overlay.addEventListener("pointerdown", (e) => {
  if (state.busy || !state.stream) return;
  const p = pt(e), ci = cornerAt(p), q = state.draft?.q;
  if (state.step < 3 && ci >= 0) state.drag = { mode: "corner", i: ci };
  else if (state.step < 3 && q && inPoly(p, q)) state.drag = { mode: "move", start: p, orig: q.map((c) => ({ ...c })) };
  else if (frameAt(p)) { state.chosen = frameAt(p); showFilter(); return; }          // the filter buttons now change this one
  else if (state.step < 3) state.drag = { mode: "draw", ox: p.x, oy: p.y };
  if (state.drag) overlay.setPointerCapture(e.pointerId);
});
overlay.addEventListener("pointermove", (e) => {
  const p = pt(e), d = state.drag;
  if (!d) {
    const on = state.step < 3 && !state.busy, q = state.draft?.q;
    overlay.style.cursor = on && cornerAt(p) >= 0 ? "pointer" : on && q && inPoly(p, q) ? "grab" : state.frames.length > 1 && frameAt(p) ? "pointer" : on ? "crosshair" : "default"; return;
  }
  if (d.mode === "corner") state.draft.q = state.draft.q.map((c, i) => (i === d.i ? clampPt(p) : c));
  else if (d.mode === "move") {
    const xs = d.orig.map((c) => c.x), ys = d.orig.map((c) => c.y);
    const dx = clamp(p.x - d.start.x, -Math.min(...xs), state.vw - Math.max(...xs)), dy = clamp(p.y - d.start.y, -Math.min(...ys), state.vh - Math.max(...ys));
    state.draft.q = d.orig.map((c) => ({ x: c.x + dx, y: c.y + dy }));
  } else {
    const s = Math.max(Math.abs(p.x - d.ox), Math.abs(p.y - d.oy));
    if (s <= 4) return;
    state.draft ||= { look: state.look, view: newView() }; state.chosen = state.draft; showFilter();
    state.draft.q = sqToQuad({ s, x: p.x < d.ox ? d.ox - s : d.ox, y: p.y < d.oy ? d.oy - s : d.oy }).map(clampPt);
  }
});
overlay.addEventListener("pointerup", () => (state.drag = null));
overlay.addEventListener("wheel", (e) => {
  if (state.step > 2 || !state.draft) return;
  e.preventDefault();
  const k = e.deltaY < 0 ? 1.06 : 0.94, { q } = state.draft, c = centroid(q);
  state.draft.q = q.map((p) => clampPt({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }));
}, { passive: false });

/* ---------- capture ---------- */
function grabFrame() {            // mirrored, exactly what the user sees
  const c = Object.assign(document.createElement("canvas"), { width: state.vw, height: state.vh });
  const x = c.getContext("2d");
  x.save(); x.translate(state.vw, 0); x.scale(-1, 1); x.drawImage(video, 0, 0, state.vw, state.vh); x.restore();
  return c;
}
/* A webcam blurs whenever something moves, so look at a few frames in a row and keep the sharpest one.
   q: only judge the part inside this shape */
const SHOTS = 6;
async function bestShot(q) {
  const xs = (q || [{ x: 0 }, { x: state.vw }]).map((p) => p.x), ys = (q || [{ y: 0 }, { y: state.vh }]).map((p) => p.y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0, w = Math.min(640, Math.max(8, bw | 0)), h = Math.min(480, Math.max(8, bh | 0));
  const look = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true });
  let best = null, top = -1, last = -1;
  const until = performance.now() + 500;
  for (let n = 0; n < SHOTS && performance.now() < until;) {
    if (video.currentTime === last) { await sleep(8); continue; }
    last = video.currentTime; n++;
    const f = grabFrame();
    look.drawImage(f, x0 + (bw - w) / 2, y0 + (bh - h) / 2, w, h, 0, 0, w, h);      // the middle, at its real size
    const d = look.getImageData(0, 0, w, h).data; let s = 0;
    for (let i = 4 * w + 1; i < d.length - 4 * w; i += 8) { const e = 4 * d[i] - d[i - 4] - d[i + 4] - d[i - 4 * w] - d[i + 4 * w]; s += e * e; }
    if (s > top) { top = s; best = f; }
  }
  return best || grabFrame();
}
async function countdown() {
  const n = +$("timer").value, el = $("count");
  const inside = state.step === 2;             // the inside photo counts down in its frame, the main one across the screen
  for (let s = n; s > 0; s--) { if (inside) state.count = { n: s, at: performance.now() }; else el.textContent = s; await sleep(1000); }
  el.textContent = ""; state.count = null;
  const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
}
/* decides WHERE frames go: runs by itself after the hold, or from the button. They are numbered in the order they are locked */
function lockFrames(list) {
  if (!list.length) return;
  for (const m of list) {
    const f = { box: m.q.map((p) => ({ ...p })), look: m.look, view: m.view, byMouse: m === state.draft, photo: null, layer: null };
    state.frames.push(f);
    if (state.chosen === m || !state.chosen) state.chosen = f;
    if (m === state.draft) { state.draft = null; continue; }
    Object.assign(m, { lockedAt: centroid(m.q), q: null, view: newView(), spent: true, closedAt: performance.now() }); resetHold(m); resetPinch(m.pinch, 1);
  }
  state.drag = null; showPlaces();
  state.step = 2; refreshUI(false);
}
/* thumbnail with the place of every frame */
function showPlaces() {
  const g = grabFrame(), x = g.getContext("2d");
  state.frames.forEach((f, i) => { drawGhost(x, f.box); if (state.frames.length > 1) drawNumber(x, f.box, i + 1); });
  $("img-1").src = g.toDataURL("image/jpeg", 0.9);
}
/* thumbnails of the photos inside the frames */
function showInsides() {
  $("insides").replaceChildren(...state.frames.filter((f) => f.layer).map((f, i) => Object.assign(document.createElement("img"), { alt: `Photo inside frame ${i + 1}`, src: cutOut(f.layer, f.box).toDataURL("image/png") })));
}
/* Take one frame photo per call. After each photo, wait for another palm before starting the next countdown. */
async function takeInside() {
  const i = state.insideIndex;
  if (i >= state.frames.length) return;
  state.busy = true; state.draft = null; refreshUI();
  const f = state.frames[i], all = state.frames.length;
  state.shot = i;
  setHint(all > 1 ? `Photo ${i + 1} of ${all}: get inside frame ${i + 1}…` : "Get inside the frame…");
  await countdown();
  const photo = await bestShot(), look = f.look;   // a clean photo; the filter is an edit made on it afterwards
  f.photo = photo; f.layer = renderLayer(photo, f.box, f.look);
  state.insideWork.push(study(photo, look).catch(() => {}).then(() => {
    if (f.photo === photo && f.look === look) f.layer = renderLayer(photo, f.box, f.look);
  }));
  state.shot = -1; state.insideIndex++;
  if (state.insideIndex < state.frames.length) {
    state.busy = false; refreshUI();
    setHint(`Frame ${i + 1} is done. Show one open palm when you're ready for frame ${i + 2}.`);
    return;
  }
  await Promise.all(state.insideWork);
  state.layer = stackLayers(); showInsides();
  state.step = 3; state.busy = false; state.insideWork = []; refreshUI();
}
async function takePhoto3() {                 // the main picture, with the framed photo in place
  state.busy = true; refreshUI();
  setHint("Main photo — smile!");
  await countdown();
  const final = await bestShot();
  state.photo3 = Object.assign(document.createElement("canvas"), { width: state.vw, height: state.vh });
  state.photo3.getContext("2d").drawImage(final, 0, 0);
  final.getContext("2d").drawImage(state.layer, 0, 0);
  state.final = final;
  state.step = 4; state.busy = false; refreshUI();   // show the combined picture straight away…
  setTimeout(() => { $("img-3").src = final.toDataURL("image/png"); }, 60);   // …then make the thumbnail
}

/* ---------- filters ---------- */
/* the frame the buttons change: the one touched last, or the newest */
const chosen = () => { const all = [...state.frames, ...state.makers, state.draft].filter(Boolean); return all.includes(state.chosen) ? state.chosen : all.at(-1); };
function showFilter() {
  const f = chosen(), look = f ? f.look : state.look, n = state.frames.length > 1 ? state.frames.indexOf(f) + 1 : 0;
  $("filter-name").textContent = FILTERS[look].name;
  const fixed = !!f && state.frames.includes(f);
  $("filter-count").textContent = `${n > 0 ? `Frame ${n} · ` : ""}${look + 1} of ${FILTERS.length}${fixed ? " · locked" : ""}`;
  $("filter-prev").disabled = $("filter-next").disabled = fixed;
}
/* put the filters on the photos already taken, always starting from the clean ones */
function refilter(list = state.frames) {
  const done = list.filter((f) => f.photo);
  if (!done.length) return;
  for (const f of done) f.layer = renderLayer(f.photo, f.box, f.look);
  if (state.step < 3) return;                                     // the other photos are still being taken
  state.layer = stackLayers(); showInsides();
  if (state.step !== 4) return;
  const x = state.final.getContext("2d");
  x.drawImage(state.photo3, 0, 0); x.drawImage(state.layer, 0, 0);
  $("img-3").src = state.final.toDataURL("image/png");
}
function changeFilter(by, f = chosen()) {
  if (f && state.frames.includes(f)) return;
  state.look = stepLook(f ? f.look : state.look, by);
  if (f) { f.look = state.look; state.chosen = f; }
  showFilter();
  const tag = $("filter-tag"), n = state.frames.length > 1 ? state.frames.indexOf(f) + 1 : 0; tag.textContent = (n ? `${n} · ` : "") + FILTERS[state.look].name;
  tag.classList.remove("go"); void tag.offsetWidth; tag.classList.add("go");
  if (!f?.photo) return;
  refilter([f]);
  const { photo, look } = f;
  study(photo, look).then((news) => { if (news && photo === f.photo && look === f.look) refilter([f]); }).catch(() => {});
}
$("filter-prev").onclick = () => changeFilter(-1);
$("filter-next").onclick = () => changeFilter(1);
showFilter();

/* ---------- UI ---------- */
function setHint(t) { $("hint").hidden = !t; $("hint").textContent = t || ""; }
const NO_FRAME = "Hold up both hands and spread your thumbs and index fingers to make a frame";
const HINTS = ["", "Thumbs and index fingers are the corners. Pinch to change the filter, hold still to lock", "Frame locked. Show one open palm for the photo, or make another frame", "Main picture: show your open palm when you're ready", ""];
/* the main button locks while a frame is being made, and otherwise takes the photos */
let mainLocks = null;
const locks = () => state.step === 1 || (state.step === 2 && !!(making().length || state.draft));
function labelMain() {
  mainLocks = locks();
  $("btn-main").textContent = ["", "Lock frame here", mainLocks ? "Lock frame here" : state.insideIndex > 0 ? "Take next inside photo" : state.frames.length > 1 ? "Take inside photos" : "Take inside photo", "Take main photo", "Start over"][state.step];
}
/* rest: a new step begins, so hands on their way down shouldn't count as pinches */
function refreshUI(rest = true) {
  resetPalm();
  if (rest) for (const m of state.makers) resetPinch(m.pinch, 1);
  const { step, busy } = state;
  document.querySelectorAll("#steps li").forEach((li) => {
    const n = +li.dataset.step;
    li.classList.toggle("active", n === step);
    li.classList.toggle("done", n < step);
  });
  const main = $("btn-main"), back = $("btn-back");
  main.disabled = !state.stream || busy || (step === 1 && !making().length && !state.draft);
  labelMain(); showFilter();
  back.hidden = step === 1 || busy;
  back.textContent = ["", "", state.frames.length > 1 ? "Undo last frame" : "Move the frame", state.frames.length > 1 ? "Retake photos" : "Retake inside photo", "Retake main photo"][step];
  $("card-1").hidden = !state.frames.length;
  $("card-2").hidden = step < 3;
  $("card-3").hidden = step !== 4;
  $("btn-save").hidden = step !== 4;
  $("fits").hidden = step === 1;               // only once the frame is locked
  if (!busy) setHint(HINTS[step]);
}
function startOver() { Object.assign(state, { step: 1, photo3: null, final: null, layer: null, frames: [], draft: null, chosen: null, insideIndex: 0, insideWork: [] }); forgetHands(); refreshUI(); }
$("btn-main").onclick = () => {
  if (state.busy || !state.stream) return;
  const ready = [...making(), state.draft].filter(Boolean);
  if (state.step < 3 && (ready.length || state.step === 1)) lockFrames(ready);
  else [null, null, takeInside, takePhoto3, startOver][state.step]();
};
$("btn-back").onclick = () => {
  if (state.busy) return;
  if (state.step === 2 && state.draft) state.draft = null;
  else if (state.step === 2) {                 // take back the last frame
    const f = state.frames.pop();
    if (f.byMouse) state.draft = { q: f.box, look: f.look, view: f.view };
    if (state.frames.length) showPlaces(); else state.step = 1;
  } else state.step -= 1;
  if (state.step === 2) { for (const f of state.frames) f.photo = f.layer = null; state.layer = null; state.insideIndex = 0; state.insideWork = []; }
  refreshUI();
};
$("save").onclick = $("btn-save").onclick = (e) => {
  e.preventDefault();
  state.final?.toBlob((b) => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: `frame-booth-${Date.now()}.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
};
/* ---------- choice once the frame is locked: the whole picture shrunk into the frame, or the exact piece behind it ---------- */
let fit = "fit";
function chooseFit(way) {
  fit = way; setPhotoFit(way);
  for (const w of ["fit", "crop"]) $("fit-" + w).setAttribute("aria-pressed", w === way);
  try { localStorage.setItem("photo-fit", way); } catch {}
  refilter();                                 // a photo already taken changes too
}
for (const w of ["fit", "crop"]) $("fit-" + w).onclick = (e) => { chooseFit(w); e.currentTarget.blur(); };     // blur: so Space still means the main button
try { if (localStorage.getItem("photo-fit") === "crop") chooseFit("crop"); } catch {}
/* ---------- option: the small number under each fingertip ---------- */
const numbers = { on: true };
function setNumbers(on) { numbers.on = $("numbers").checked = on; try { localStorage.setItem("fingertip-numbers", on ? "on" : "off"); } catch {} }
try { numbers.on = localStorage.getItem("fingertip-numbers") !== "off"; } catch {}
$("numbers").checked = numbers.on;
$("numbers").onchange = (e) => { setNumbers(e.target.checked); e.target.blur(); };     // blur: so Space still means the main button
/* ---------- full screen: only the camera, with the buttons small in the corner ---------- */
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch((e) => console.warn("full screen:", e));
  $("btn-full").blur();                       // so Space still means the main button
}
$("btn-full").hidden = !document.fullscreenEnabled;
$("btn-full").onclick = toggleFull;
document.addEventListener("fullscreenchange", () => {
  const on = !!document.fullscreenElement;
  document.body.classList.toggle("full", on);
  $("btn-full").textContent = on ? "Exit full screen" : "Full screen";
});
document.addEventListener("keydown", (e) => {
  if (e.code === "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && document.fullscreenEnabled) toggleFull();
  if (e.code === "KeyC" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && state.step > 1) chooseFit(fit === "fit" ? "crop" : "fit");
  if (e.code === "KeyN" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) setNumbers(!numbers.on);
  if (/^Arrow(Left|Right)$/.test(e.code) && document.activeElement.tagName !== "SELECT") changeFilter(e.code === "ArrowRight" ? 1 : -1);
  if (e.code === "Space" && !/SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $("btn-main").click(); }
});
refreshUI();
