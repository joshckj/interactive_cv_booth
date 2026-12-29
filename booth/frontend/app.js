import { FilesetResolver, HandLandmarker } from "./vendor/vision_bundle.mjs";
import { FILTERS, filter, filterNumber, stepFilter, drawLive, filteredLayer, fitPicture, study, pinched, resetPinch, easeLive, warmUp } from "./filters.js";
import { keepHands, resetHands, tooClose, eachOnce } from "./closeup.js";
import { steadyHands, resetSteady } from "./steady.js";
import { drawMarks } from "./marks.js";
import { brighten, isDim, saw } from "./eyes.js";

const $ = (id) => document.getElementById(id);
const video = $("video"), overlay = $("overlay"), octx = overlay.getContext("2d");
const vf = $("viewfinder");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  step: 1,            // 1 = place the frame, 2 = photo inside it, 3 = main picture, 4 = done
  busy: false,
  stream: null,
  vw: 1280, vh: 960,  // video size in px (all geometry below is in these px)
  photo1: null,       // snapshot showing where the frame was locked (thumbnail only)
  photo2: null,       // mirrored full-size canvas: the part behind the frame ends up INSIDE it
  photo3: null,       // main photo without the frame drawn on it
  box: null,          // locked frame: 4 corners [{x,y}] (clockwise), video px
  layer: null,        // pre-rendered canvas: photo 2 shrunk into the frame, with the filter and border
  q: null,            // the 4-corner shape being made right now (step 1), video px. null = no frame yet
  byMouse: false,     // that shape was drawn with the mouse, so it stays without hands
  hands: [],          // hands in the current video frame: 21 points {x,y} each, mirrored video px (steps 1-3)
  makers: [],         // the same hands with unsure readings held back: these make the frame (step 1)
  handsAt: 0,         // last time two hands were seen
  drag: null,
  tracking: false,    // hands are being read, so step 1 shows the picture they were read from
};

/* hold-to-lock settings */
const HOLD_MS = 3000;      // hands must stay still this long for the frame to lock
const HOLD_SHOW_MS = 400;  // don't show the timer for the first moment, so it doesn't flicker while moving
const HOLD_MOVE = 0.045;   // a corner moving further than this (fraction of the view width) restarts the timer
const HOLD_GAP_MS = 600;   // hands may drop out of tracking this long before the timer restarts
const MIN_SPREAD = 0.45;   // thumb-to-index gap, relative to palm length, that counts as "making a frame"
const SPAWN_READINGS = 2;  // both hands must be making a frame in this many readings in a row before one appears
const RELAX_MS = 1000;     // the frame goes when the fingers haven't been making one (or pinching) for this long

/* open-palm trigger settings */
const PALM_MS = 1000;      // show an open palm this long to start the countdown
const PALM_GAP_MS = 250;   // tracking may lose the palm this long without starting again
const PALM_CLEAR_MS = 500; // hands must be down this long first, so the frame-making hands don't set it off
const PALM_MOVE = 0.08;    // waving further than this (fraction of the view width) starts the second again
const palm = { armed: false, clearAt: 0, since: 0, seenAt: 0, from: null, at: null };
const spawn = { count: 0, madeAt: 0 };
const hold = { recent: [], anchor: null, since: 0, seenAt: 0, spread: true };
let landmarker = null, lastVideoTime = -1;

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
    const opts = (delegate) => ({
      baseOptions: { modelAssetPath: "./vendor/hand_landmarker.task", delegate },
      runningMode: "VIDEO", numHands: 2,
    });
    try { landmarker = await HandLandmarker.createFromOptions(fileset, opts("GPU")); }
    catch { landmarker = await HandLandmarker.createFromOptions(fileset, opts("CPU")); }
    setTrack("ok", "Hand tracking: ready");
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
/* run the hand model once per video frame, on a mirrored copy of it; everything else reads state.hands */
function trackHands() {
  sctx.setTransform(-1, 0, 0, 1, state.vw, 0); sctx.drawImage(video, 0, 0, state.vw, state.vh);
  const now = performance.now(), clear = brighten(seen, now), res = landmarker.detectForVideo(clear, now);
  state.hands = eachOnce((res?.landmarks || []).slice(0, 2).map((h, i) => Object.assign(h.map((p) => ({ x: p.x * state.vw, y: p.y * state.vh })), { sig: res.handednesses?.[i]?.[0]?.score })));   // one hand can be found twice
  saw(state.hands.length >= (state.step === 1 ? 2 : 1));
  if (state.step === 1) {
    state.hands = keepHands(state.hands, seen, now, state.vw);            // hands too close for the model
    state.makers = steadyHands(state.hands, now, state.vw, state.vh);     // and nothing jumps when it's unsure
  } else { resetHands(); resetSteady(); state.makers = []; }
  rate.n++; keepPace(now);
  if (now - rate.at > 1000) {
    if (rate.at && now - rate.at < 2000) setTrack("ok", `Hand tracking: ${Math.round((rate.n * 1000) / (now - rate.at))} a second, ${state.hands.length} hand${state.hands.length === 1 ? "" : "s"}${clear !== seen && isDim() ? ", dim room" : ""}`);
    rate.at = now; rate.n = 0;
  }
}
const rate = { at: 0, n: 0 };                              // readings a second, shown at the top right
/* how long a reading takes without and with a frame. A frame must not slow the video down: if it does, its live picture gets lighter */
const pace = { last: 0, free: 0, framed: 0, n: 0 };
function keepPace(now) {
  const ms = now - pace.last; pace.last = now;
  if (state.step !== 1 || ms > 1000) { pace.n = 0; return; }
  if (!state.q) { pace.free += (ms - (pace.free || ms)) * 0.1; pace.free ||= ms; pace.framed = 0; pace.n = 0; return; }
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
const tips = { at: 0, hands: [] };                         // [{palm, tips: [thumb, index]}], in the order they were first seen
function smoothTip(t, p, dt) {
  const k = (hz) => 1 / (1 + 1 / (2 * Math.PI * hz * dt)), a = k(TIP_SPEED);
  t.vx += a * ((p.x - t.rx) / dt - t.vx); t.vy += a * ((p.y - t.ry) / dt - t.vy); t.rx = p.x; t.ry = p.y;
  const b = k(TIP_CALM + (TIP_FOLLOW * Math.hypot(t.vx, t.vy)) / state.vw);
  t.x += b * (p.x - t.x); t.y += b * (p.y - t.y);
}
function followTips(hands, now) {
  const start = (p) => ({ x: p.x, y: p.y, rx: p.x, ry: p.y, vx: 0, vy: 0 });
  const fresh = (h) => ({ palm: h[9], tips: [start(h[4]), start(h[8])] });
  if (tips.hands.length < 2 || now - tips.at > 300) { tips.hands = hands.map(fresh); tips.at = now; return; }
  const [a, b] = tips.hands, dt = Math.max(0.001, (now - tips.at) / 1000);
  // the model may list the hands in either order: keep each one with the hand it was
  if (dist(a.palm, hands[1][9]) + dist(b.palm, hands[0][9]) < dist(a.palm, hands[0][9]) + dist(b.palm, hands[1][9])) hands = [hands[1], hands[0]];
  hands.forEach((h, i) => {
    const old = tips.hands[i];
    [h[4], h[8]].forEach((p, j) => smoothTip(old.tips[j], p, dt));
    old.palm = h[9];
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
/* the frame as it is shown, right on the fingertips */
function handsToQuad(hands, now) {
  if (hands.length < 2) return null;
  hold.spread = hands.every((h) => dist(h[4], h[8]) > MIN_SPREAD * palmLength(h));
  followTips(hands, now);
  return tipsToQuad(tips.hands);
}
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
/* target: the shape between the fingertips. Returns it once the hands are really making a frame, null otherwise */
function spawnFrame(target, now) {
  const real = !state.makers.some((h) => h.gone);
  spawn.count = real && hold.spread && bigQuad(target) ? spawn.count + 1 : 0;
  if (hold.spread || state.hands.some(isPinch)) spawn.madeAt = now;          // a pinch only changes the filter
  if (state.q && !state.byMouse) return now - spawn.madeAt < RELAX_MS ? target : null;
  if (spawn.count < SPAWN_READINGS) return state.q;                          // nothing yet, or what the mouse drew
  state.byMouse = false;
  return target;
}
/* ---------- hold still to lock ---------- */
function resetHold() { Object.assign(hold, { recent: [], anchor: null, since: 0, seenAt: 0 }); }
/* median of the last few readings: only for judging whether the hands are still, and for the shape that gets locked */
function steadyQuad(q) {
  const last = hold.recent[hold.recent.length - 1];
  hold.recent.push(last ? alignQuad(last, q) : q);
  if (hold.recent.length > 5) hold.recent.shift();
  const mid = (vals) => vals.sort((a, b) => a - b)[Math.floor(vals.length / 2)];
  return [0, 1, 2, 3].map((i) => ({ x: mid(hold.recent.map((r) => r[i].x)), y: mid(hold.recent.map((r) => r[i].y)) }));
}
/* compare with where the hands were when the hold began, so slow drifting counts as moving too */
function updateHold(q, now) {
  const moved = !hold.anchor || alignQuad(hold.anchor, q).some((p, i) => dist(p, hold.anchor[i]) > state.vw * HOLD_MOVE);
  if (moved || !hold.spread) { hold.anchor = q; hold.since = now; }
}
const holdTime = (now) => (hold.anchor ? now - hold.since : 0);

/* ---------- show a palm to take a photo (steps 2 and 3) ---------- */
function resetPalm() { Object.assign(palm, { armed: false, clearAt: performance.now(), since: 0, seenAt: 0, from: null, at: null }); }
function updatePalm(now) {
  if (state.hands.some(isPinch)) { Object.assign(palm, { armed: false, clearAt: now, from: null }); return; }   // opening up after a pinch must not take a photo
  const h = state.hands.find(isPalm);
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
  if (!landmarker) return state.step === 2 ? "Frame locked. Get inside it, then press Take inside photo" : "Press Take main photo when you're ready";
  if (!palm.armed && now - palm.clearAt < 100) return "Lower your hands first, then show your palm";
  if (palm.from) return "Keep your palm up…";
  return HINTS[state.step];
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
function renderLayer(photo, q) {
  try { return filteredLayer(photo, q); } catch (e) { console.warn("filter:", e); }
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
  const m = fitPicture(q, vw, vh);
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f); ctx.drawImage(photo, 0, 0);
  ctx.restore();
  frameBorder(ctx, q);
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
  const c = centroid(q), size = clamp(Math.sqrt(area(q)) * 0.4, 28, state.vh * 0.2);
  ctx.font = `300 ${size}px Inter, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = size / 4; ctx.fillStyle = "#fff";
  ctx.fillText(Math.max(1, Math.ceil((HOLD_MS - ms) / 1000)), c.x, c.y); ctx.restore();
}
/* step 2 live view: the whole camera picture, small and with its filter, inside the frame. The room around it is dimmed */
function drawWindow(ctx, q) {
  ctx.beginPath(); ctx.rect(0, 0, state.vw, state.vh);
  q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = "rgba(10,10,10,.62)"; ctx.fill("evenodd");
  if (!drawLive(ctx, video, q, performance.now())) frameBorder(ctx, q);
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
  const { vw, vh, step } = state, ctx = octx;
  ctx.clearRect(0, 0, vw, vh);
  if (step === 1 && state.tracking) ctx.drawImage(seen, 0, 0);
  if (step === 1 && state.q) {
    const now = performance.now(), held = holdTime(now);
    if (!drawLive(ctx, state.tracking ? seen : video, state.q, now, state.tracking)) drawGhost(ctx, state.q);
    if (held > HOLD_SHOW_MS) drawHold(ctx, state.q, held);
    if (state.byMouse) handles(ctx, state.q);
    drawMarks(ctx, state.makers, state.byMouse ? null : state.q, now);
  } else if (step === 1) {
    drawMarks(ctx, state.makers, null, performance.now());
  } else if (step === 2 && state.box) {
    drawWindow(ctx, state.box);                             // exactly what the inside photo will keep
  } else if (step === 3 && state.layer) {
    ctx.drawImage(state.layer, 0, 0);                       // the inside photo in its frame, live over you
  } else if (step === 4 && state.final) {
    ctx.drawImage(state.final, 0, 0);                       // the combined picture, instead of the live camera
  }
  if (step === 2 || step === 3) drawPalm(ctx, performance.now());
}

function loop() {
  requestAnimationFrame(loop);
  if (!state.stream || video.readyState < 2) return;
  const tracking = landmarker && state.step < 4 && !state.busy && !state.drag;
  if (!tracking) state.hands = state.makers = [];
  else if (video.currentTime === lastVideoTime && state.step === 1 && state.tracking) return;   // nothing new to show
  if (tracking && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    trackHands();
    const now = performance.now(), target = state.step === 1 ? handsToQuad(state.makers, now) : null;
    if (pinched(state.hands, isPinch, now) && (state.step > 1 || state.q)) { changeFilter(1); resetHold(); }
    if (state.step > 1) updatePalm(now);
    if (target) {
      if (now - hold.seenAt > HOLD_GAP_MS) resetHold();
      if (!state.makers.some((h) => h.gone)) hold.seenAt = state.handsAt = now;
      state.q = spawnFrame(target, now);
      const steady = steadyQuad(tipsToQuad(state.makers.map((h) => ({ tips: [h[4], h[8]] }))));
      if (!state.q || state.byMouse || !bigQuad(steady)) resetHold();
      else updateHold(steady, now);
      if (holdTime(now) >= HOLD_MS) { state.q = steady; lockFrame(); }
    }
  }
  state.tracking = !!tracking;
  if (state.step === 1) {
    const now = performance.now();
    if (hold.anchor && now - hold.seenAt > HOLD_GAP_MS) resetHold();
    if (now - state.handsAt > HOLD_GAP_MS && state.makers.length < 2) { spawn.count = 0; if (!state.byMouse) state.q = null; }   // hands gone, frame gone
    $("btn-main").disabled = !state.q;
    setHint(holdTime(now) > HOLD_SHOW_MS ? "Hold still to lock the frame…"
      : now - state.handsAt < 300 && !hold.spread && !state.makers.some(isPinch) ? "Spread your thumbs and index fingers apart"
      : tooClose(now) ? "Move back until your palms show, then come closer again" : state.q ? HINTS[1] : landmarker ? NO_FRAME : "Drag on the picture to draw a frame");
  } else if (state.step < 4 && !state.busy) setHint(palmHint(performance.now()));
  draw();
}

/* ---------- mouse fallback: drag a corner = reshape, drag inside = move, drag outside = draw, wheel = resize ---------- */
const pt = (e) => {
  const r = overlay.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * state.vw) / r.width, y: ((e.clientY - r.top) * state.vh) / r.height };
};
const cornerAt = (p) => (state.q ? state.q.findIndex((c) => dist(c, p) < state.vw / 34) : -1);
overlay.addEventListener("pointerdown", (e) => {
  if (state.step !== 1 || state.busy) return;
  state.byMouse = !!state.q;
  const p = pt(e); overlay.setPointerCapture(e.pointerId); resetHold();
  const ci = cornerAt(p);
  if (ci >= 0) state.drag = { mode: "corner", i: ci };
  else if (state.q && inPoly(p, state.q)) state.drag = { mode: "move", start: p, orig: state.q.map((c) => ({ ...c })) };
  else state.drag = { mode: "draw", ox: p.x, oy: p.y };
});
overlay.addEventListener("pointermove", (e) => {
  const p = pt(e), d = state.drag;
  if (!d) { overlay.style.cursor = state.step !== 1 ? "default" : cornerAt(p) >= 0 ? "pointer" : state.q && inPoly(p, state.q) ? "grab" : "crosshair"; return; }
  if (d.mode === "corner") state.q = state.q.map((c, i) => (i === d.i ? clampPt(p) : c));
  else if (d.mode === "move") {
    const xs = d.orig.map((c) => c.x), ys = d.orig.map((c) => c.y);
    const dx = clamp(p.x - d.start.x, -Math.min(...xs), state.vw - Math.max(...xs)), dy = clamp(p.y - d.start.y, -Math.min(...ys), state.vh - Math.max(...ys));
    state.q = d.orig.map((c) => ({ x: c.x + dx, y: c.y + dy }));
  } else {
    const s = Math.max(Math.abs(p.x - d.ox), Math.abs(p.y - d.oy));
    if (s > 4) state.byMouse = true, state.q = sqToQuad({ s, x: p.x < d.ox ? d.ox - s : d.ox, y: p.y < d.oy ? d.oy - s : d.oy }).map(clampPt);
  }
});
overlay.addEventListener("pointerup", () => (state.drag = null));
overlay.addEventListener("wheel", (e) => {
  if (state.step !== 1 || !state.q) return;
  e.preventDefault(); state.byMouse = true;
  const k = e.deltaY < 0 ? 1.06 : 0.94, c = centroid(state.q);
  state.q = state.q.map((p) => clampPt({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }));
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
  for (let s = n; s > 0; s--) { el.textContent = s; await sleep(1000); }
  el.textContent = "";
  const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
}
function lockFrame() {                        // decides WHERE the frame goes: runs by itself after the hold, or from the button
  if (!state.q) return;
  state.box = state.q.map((p) => ({ ...p }));
  const f = grabFrame(); drawGhost(f.getContext("2d"), state.box);
  state.photo1 = f;
  $("img-1").src = f.toDataURL("image/jpeg", 0.9);
  resetHold(); state.drag = null;
  state.step = 2; refreshUI();
}
async function takePhoto2() {                 // decides WHAT goes in the frame
  state.busy = true; refreshUI();
  setHint("Get inside the frame…");
  await countdown();
  state.photo2 = await bestShot();              // a clean photo; the filter is an edit made on it afterwards
  await study(state.photo2).catch(() => {});
  state.layer = renderLayer(state.photo2, state.box);
  $("img-2").src = cutOut(state.layer, state.box).toDataURL("image/png");
  state.step = 3; state.busy = false; refreshUI();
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
function showFilter() {
  $("filter-name").textContent = filter().name;
  $("filter-count").textContent = `${filterNumber()} of ${FILTERS.length}`;
}
/* put the current filter on the photos already taken, always starting from the clean ones */
function refilter() {
  if (!state.photo2 || !state.box) return;
  state.layer = renderLayer(state.photo2, state.box);
  $("img-2").src = cutOut(state.layer, state.box).toDataURL("image/png");
  if (state.step !== 4) return;
  const x = state.final.getContext("2d");
  x.drawImage(state.photo3, 0, 0); x.drawImage(state.layer, 0, 0);
  $("img-3").src = state.final.toDataURL("image/png");
}
function changeFilter(by) {
  stepFilter(by); showFilter();
  const tag = $("filter-tag"); tag.textContent = filter().name;
  tag.classList.remove("go"); void tag.offsetWidth; tag.classList.add("go");
  refilter();
  const photo = state.photo2, id = filter().id;
  if (photo) study(photo).then((news) => { if (news && photo === state.photo2 && id === filter().id) refilter(); }).catch(() => {});
}
$("filter-prev").onclick = () => changeFilter(-1);
$("filter-next").onclick = () => changeFilter(1);
showFilter();

/* ---------- UI ---------- */
function setHint(t) { $("hint").hidden = !t; $("hint").textContent = t || ""; }
const NO_FRAME = "Hold up both hands and spread your thumbs and index fingers to make a frame";
const HINTS = ["", "Thumbs and index fingers are the corners. Pinch to change the filter, hold still to lock", "Frame locked. Get inside it, then show your open palm", "Main picture: show your open palm when you're ready", ""];
function refreshUI() {
  resetPalm(); resetPinch(1);
  const { step, busy } = state;
  $("count").classList.toggle("corner", step === 2);   // keep the countdown off the preview
  document.querySelectorAll("#steps li").forEach((li) => {
    const n = +li.dataset.step;
    li.classList.toggle("active", n === step);
    li.classList.toggle("done", n < step);
  });
  const main = $("btn-main"), back = $("btn-back");
  main.disabled = !state.stream || busy || (step === 1 && !state.q);
  main.textContent = ["", "Lock frame here", "Take inside photo", "Take main photo", "Start over"][step];
  back.hidden = step === 1 || busy;
  back.textContent = ["", "", "Move the frame", "Retake inside photo", "Retake main photo"][step];
  $("card-1").hidden = !state.photo1 || step === 1;
  $("card-2").hidden = !state.photo2 || step < 3;
  $("card-3").hidden = step !== 4;
  $("btn-save").hidden = step !== 4;
  if (!busy) setHint(HINTS[step]);
}
function startOver() { Object.assign(state, { step: 1, photo1: null, photo2: null, photo3: null, box: null, final: null, q: null, byMouse: false, layer: null }); resetHold(); resetSteady(); refreshUI(); }
$("btn-main").onclick = () => {
  if (state.busy || !state.stream) return;
  [null, lockFrame, takePhoto2, takePhoto3, startOver][state.step]();
};
$("btn-back").onclick = () => {
  if (state.busy) return;
  state.step -= 1;
  resetHold();
  if (state.step === 1) { state.q = state.byMouse ? state.box : null; state.photo1 = null; state.photo2 = null; state.layer = null; }
  if (state.step === 2) { state.photo2 = null; state.layer = null; }
  refreshUI();
};
$("save").onclick = $("btn-save").onclick = (e) => {
  e.preventDefault();
  state.final?.toBlob((b) => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: `frame-booth-${Date.now()}.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
};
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
  if (/^Arrow(Left|Right)$/.test(e.code) && document.activeElement.tagName !== "SELECT") changeFilter(e.code === "ArrowRight" ? 1 : -1);
  if (e.code === "Space" && !/SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $("btn-main").click(); }
});
refreshUI();
