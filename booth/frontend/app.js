import { FilesetResolver, HandLandmarker } from "./vendor/vision_bundle.mjs";

const $ = (id) => document.getElementById(id);
const video = $("video"), overlay = $("overlay"), octx = overlay.getContext("2d");
const vf = $("viewfinder");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = {
  step: 1,            // 1 = place the box (photo 1), 2 = fill it (photo 2), 3 = main picture (photo 3), 4 = done
  busy: false,
  stream: null,
  vw: 1280, vh: 960,  // video size in px (all geometry below is in these px)
  photo1: null,       // frame showing where the box is (thumbnail only)
  photo2: null,       // mirrored full-frame canvas: goes INSIDE the box
  box: null,          // locked box: 4 corners [{x,y}] (clockwise), chosen in photo 1, video px
  layer: null,        // pre-rendered canvas: photo 2 warped into the box (+ border/shadow)
  q: null,            // the 4-corner shape being made right now (step 1), video px
  handsAt: 0,         // last time two hands were seen
  dragging: null,
};
let landmarker = null, handPts = [], lastVideoTime = -1;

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
  $("empty-note").textContent = "Waiting for camera permission… (check the address bar if nothing appears)";
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }, audio: false,
    });
    video.srcObject = state.stream;
    await video.play();
    state.vw = video.videoWidth; state.vh = video.videoHeight;
    overlay.width = state.vw; overlay.height = state.vh;
    vf.style.setProperty("--ar", `${state.vw} / ${state.vh}`);
    vf.style.setProperty("--ar-num", state.vw / state.vh);
    state.q = defaultQuad();
    vf.classList.add("live");
    $("empty").hidden = true;
    $("btn-main").disabled = false;
    refreshUI();
    requestAnimationFrame(loop);
  } catch (e) {
    $("btn-cam").disabled = false;
    $("empty-note").textContent = e.name === "NotAllowedError"
      ? "Camera blocked. Click the camera icon in the address bar, allow it, then try again."
      : `Couldn't open the camera (${e.name}). Is another app using it?`;
  }
}
$("btn-cam").onclick = startCamera;

/* ---------- geometry (a "box" = 4 corners, clockwise) ---------- */
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const clampPt = (p) => ({ x: clamp(p.x, 0, state.vw), y: clamp(p.y, 0, state.vh) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const centroid = (q) => ({ x: q.reduce((t, p) => t + p.x, 0) / 4, y: q.reduce((t, p) => t + p.y, 0) / 4 });
const sqToQuad = ({ x, y, s }) => [{ x, y }, { x: x + s, y }, { x: x + s, y: y + s }, { x, y: y + s }];
function defaultQuad() {
  const s = Math.min(state.vw, state.vh) * 0.45;
  return sqToQuad({ x: (state.vw - s) / 2, y: (state.vh - s) / 2, s });
}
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
/* sort 4 points clockwise around their centre, starting at the top-left-most */
function orderQuad(pts) {
  const c = centroid(pts);
  const sorted = [...pts].sort((a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x));
  let start = 0;
  sorted.forEach((p, i) => { if (p.x + p.y < sorted[start].x + sorted[start].y) start = i; });
  return [0, 1, 2, 3].map((i) => sorted[(start + i) % 4]);
}
/* thumb + index tips of two hands = 4 corners (display/mirrored px) */
function handsToQuad(res) {
  if (!res || res.landmarks.length < 2) return null;
  const pts = [];
  for (const h of res.landmarks.slice(0, 2)) for (const i of [4, 8]) pts.push({ x: (1 - h[i].x) * state.vw, y: h[i].y * state.vh });
  handPts = pts;
  const q = orderQuad(pts);
  return area(q) < (Math.min(state.vw, state.vh) * 0.12) ** 2 ? null : q;
}
/* ease the current shape toward the target (matching corners by nearest rotation to avoid flips) */
function blendQuad(cur, target, k) {
  let best = 0, bd = Infinity;
  for (let r = 0; r < 4; r++) {
    const d = cur.reduce((t, c, i) => t + dist(c, target[(i + r) % 4]), 0);
    if (d < bd) { bd = d; best = r; }
  }
  return cur.map((c, i) => { const t = target[(i + best) % 4]; return clampPt({ x: c.x + (t.x - c.x) * k, y: c.y + (t.y - c.y) * k }); });
}

/* ---------- drawing ---------- */
function polyPath(ctx, q) {
  ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
}
/* unit square (u,v) -> arbitrary quad, true perspective (Heckbert) */
function homography(q) {
  const [p0, p1, p2, p3] = q;
  const sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y;
  let g = 0, h = 0;
  if (Math.abs(sx) > 1e-6 || Math.abs(sy) > 1e-6) {
    const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y;
    const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
  }
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + h * p3.x, c = p0.x;
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + h * p3.y, f = p0.y;
  return (u, v) => { const w = g * u + h * v + 1; return { x: (a * u + b * v + c) / w, y: (d * u + e * v + f) / w }; };
}
/* Warp photo (centre square) into the quad: shadow + photo + white border, on a full-size canvas.
   Used for the live preview AND the final image. */
function renderLayer(photo, q) {
  const { vw, vh } = state;
  const c = Object.assign(document.createElement("canvas"), { width: vw, height: vh });
  const ctx = c.getContext("2d");
  ctx.save();
  polyPath(ctx, q);
  ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = vw * 0.02; ctx.shadowOffsetY = vw * 0.005;
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.restore();

  const side = Math.min(photo.width, photo.height), ox = (photo.width - side) / 2, oy = (photo.height - side) / 2;
  const H = homography(q), N = 14;
  const tri = (A, B, C) => {
    const [s0, s1, s2] = [A, B, C].map((t) => ({ x: ox + t.u * side, y: oy + t.v * side }));
    const det = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
    if (Math.abs(det) < 1e-9) return;
    const dx1 = B.x - A.x, dx2 = C.x - A.x, dy1 = B.y - A.y, dy2 = C.y - A.y;
    const a = (dx1 * (s2.y - s0.y) - dx2 * (s1.y - s0.y)) / det, b = (dy1 * (s2.y - s0.y) - dy2 * (s1.y - s0.y)) / det;
    const cc = (dx2 * (s1.x - s0.x) - dx1 * (s2.x - s0.x)) / det, d = (dy2 * (s1.x - s0.x) - dy1 * (s2.x - s0.x)) / det;
    const e = A.x - a * s0.x - cc * s0.y, f = A.y - b * s0.x - d * s0.y;
    const m = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
    ctx.save();
    ctx.beginPath();                                              // clip in destination px, nudged out 1px to hide seams
    [A, B, C].forEach((t, i) => { const L = Math.hypot(t.x - m.x, t.y - m.y) || 1, px = t.x + ((t.x - m.x) / L) * 1, py = t.y + ((t.y - m.y) / L) * 1; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath(); ctx.clip();
    ctx.transform(a, b, cc, d, e, f);
    ctx.drawImage(photo, 0, 0);                                    // full image: no sub-rect edge blending, so no seams
    ctx.restore();
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => ({ u: a / N, v: b / N, ...H(a / N, b / N) }));
    tri(P[0], P[1], P[2]); tri(P[0], P[2], P[3]);
  }
  polyPath(ctx, q);
  ctx.lineWidth = Math.max(3, vw / 300); ctx.lineJoin = "round"; ctx.strokeStyle = "#fff"; ctx.stroke();
  return c;
}
/* translucent box (step 1 live view, photo 1 thumbnail, step 2 reminder) */
function drawGhost(ctx, q, strong = true) {
  polyPath(ctx, q);
  ctx.fillStyle = strong ? "rgba(255,255,255,.32)" : "rgba(255,255,255,.16)"; ctx.fill();
  ctx.lineWidth = Math.max(2, state.vw / 400); ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(255,255,255,.95)";
  if (!strong) ctx.setLineDash([state.vw / 90, state.vw / 130]);
  ctx.stroke(); ctx.setLineDash([]);
}
function handles(ctx, q) {
  const r = state.vw / 150;
  for (const p of q) {
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = r / 2; ctx.strokeStyle = "#2563eb"; ctx.stroke();
  }
}
function draw() {
  const { vw, vh, step } = state, ctx = octx;
  ctx.clearRect(0, 0, vw, vh);
  if (step === 1 && state.q) {
    drawGhost(ctx, state.q);
    if (!state.busy) handles(ctx, state.q);
    if (performance.now() - state.handsAt < 300) {
      ctx.fillStyle = "#2563eb";
      for (const p of handPts) { ctx.beginPath(); ctx.arc(p.x, p.y, vw / 190, 0, 7); ctx.fill(); }
    }
  } else if (step === 2 && state.box) {
    drawGhost(ctx, state.box, false);                       // where the box will be
    const side = Math.min(vw, vh);                          // the centre square of this photo is what fits in the box
    ctx.setLineDash([vw / 80, vw / 120]); ctx.lineWidth = Math.max(2, vw / 500); ctx.strokeStyle = "rgba(37,99,235,.8)";
    ctx.strokeRect((vw - side) / 2, (vh - side) / 2, side, side); ctx.setLineDash([]);
  } else if (step === 3 && state.layer) {
    ctx.drawImage(state.layer, 0, 0);                       // photo 2 warped into the box, live over you
  }
}

function loop() {
  requestAnimationFrame(loop);
  if (!state.stream || video.readyState < 2) return;
  if (landmarker && state.step === 1 && video.currentTime !== lastVideoTime && !state.drag) {
    lastVideoTime = video.currentTime;
    const target = handsToQuad(landmarker.detectForVideo(video, performance.now()));
    if (target) {
      state.handsAt = performance.now();
      state.q = blendQuad(state.q || target, target, 0.35);   // smooth the jitter
    }
  }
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
  const p = pt(e); overlay.setPointerCapture(e.pointerId);
  const ci = cornerAt(p);
  if (ci >= 0) state.drag = { mode: "corner", i: ci };
  else if (inPoly(p, state.q)) state.drag = { mode: "move", start: p, orig: state.q.map((c) => ({ ...c })) };
  else state.drag = { mode: "draw", ox: p.x, oy: p.y };
});
overlay.addEventListener("pointermove", (e) => {
  const p = pt(e), d = state.drag;
  if (!d) { overlay.style.cursor = state.step !== 1 ? "default" : cornerAt(p) >= 0 ? "pointer" : inPoly(p, state.q) ? "grab" : "crosshair"; return; }
  if (d.mode === "corner") state.q = state.q.map((c, i) => (i === d.i ? clampPt(p) : c));
  else if (d.mode === "move") {
    const xs = d.orig.map((c) => c.x), ys = d.orig.map((c) => c.y);
    const dx = clamp(p.x - d.start.x, -Math.min(...xs), state.vw - Math.max(...xs)), dy = clamp(p.y - d.start.y, -Math.min(...ys), state.vh - Math.max(...ys));
    state.q = d.orig.map((c) => ({ x: c.x + dx, y: c.y + dy }));
  } else {
    const s = Math.max(Math.abs(p.x - d.ox), Math.abs(p.y - d.oy));
    if (s > 4) state.q = sqToQuad({ s, x: p.x < d.ox ? d.ox - s : d.ox, y: p.y < d.oy ? d.oy - s : d.oy }).map(clampPt);
  }
});
overlay.addEventListener("pointerup", () => (state.drag = null));
overlay.addEventListener("wheel", (e) => {
  if (state.step !== 1 || !state.q) return;
  e.preventDefault();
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
async function countdown() {
  const n = +$("timer").value, el = $("count");
  for (let s = n; s > 0; s--) { el.textContent = s; await sleep(1000); }
  el.textContent = "";
  const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
}
async function takePhoto1() {                 // decides WHERE the box goes
  state.busy = true; refreshUI();
  setHint("Hold the box where you want it…");
  await countdown();
  state.box = state.q.map((p) => ({ ...p }));
  const f = grabFrame(); drawGhost(f.getContext("2d"), state.box);
  state.photo1 = f;
  $("img-1").src = f.toDataURL("image/jpeg", 0.9);
  state.step = 2; state.busy = false; refreshUI();
}
async function takePhoto2() {                 // decides WHAT goes in the box
  state.busy = true; refreshUI();
  setHint("This goes inside the box…");
  await countdown();
  state.photo2 = grabFrame();
  state.layer = renderLayer(state.photo2, state.box);
  $("img-2").src = state.photo2.toDataURL("image/jpeg", 0.9);
  state.step = 3; state.busy = false; refreshUI();
}
async function takePhoto3() {                 // the main picture, box + photo 2 in place
  state.busy = true; refreshUI();
  setHint("Main photo — smile!");
  await countdown();
  const final = grabFrame();
  final.getContext("2d").drawImage(state.layer, 0, 0);
  state.final = final;
  $("img-3").src = final.toDataURL("image/png");
  state.step = 4; state.busy = false; refreshUI();
}

/* ---------- UI ---------- */
function setHint(t) { $("hint").hidden = !t; $("hint").textContent = t || ""; }
const HINTS = ["", "Make any 4-sided shape with your fingers, or drag its corners", "Now take what goes INSIDE the box", "Main picture: the box now shows photo 2", ""];
function refreshUI() {
  const { step, busy } = state;
  document.querySelectorAll("#steps li").forEach((li) => {
    const n = +li.dataset.step;
    li.classList.toggle("active", n === step);
    li.classList.toggle("done", n < step);
  });
  const main = $("btn-main"), back = $("btn-back");
  main.disabled = !state.stream || busy;
  main.textContent = ["", "Take photo 1", "Take photo 2", "Take photo 3", "Start over"][step];
  back.hidden = step === 1 || busy;
  back.textContent = ["", "", "Move the box again", "Retake photo 2", "Retake photo 3"][step];
  $("card-1").hidden = !state.photo1 || step === 1;
  $("card-2").hidden = !state.photo2 || step < 3;
  $("card-3").hidden = step !== 4;
  if (!busy) setHint(HINTS[step]);
}
function startOver() { Object.assign(state, { step: 1, photo1: null, photo2: null, box: null, final: null, q: state.q || defaultQuad(), layer: null }); refreshUI(); }
$("btn-main").onclick = () => {
  if (state.busy || !state.stream) return;
  [null, takePhoto1, takePhoto2, takePhoto3, startOver][state.step]();
};
$("btn-back").onclick = () => {
  if (state.busy) return;
  state.step -= 1;
  if (state.step === 1) { state.q = state.box || state.q; state.photo1 = null; state.photo2 = null; state.layer = null; }
  if (state.step === 2) { state.photo2 = null; state.layer = null; }
  refreshUI();
};
$("save").onclick = (e) => {
  e.preventDefault();
  state.final?.toBlob((b) => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: `frame-booth-${Date.now()}.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
};
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !/SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $("btn-main").click(); }
});
refreshUI();
