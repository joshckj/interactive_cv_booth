/* Reads hands in the background, so the page never waits for it. One of these runs for each view (views.js).
   in:  {load: "GPU" | "CPU"}, then {bitmap, at} for each picture
   out: {ready}, then {hands, sides, ms}, or {error}
   A classic worker on purpose: MediaPipe loads its engine with importScripts, which module workers don't have. */
const file = (p) => new URL("vendor/" + p, self.location.href).href;
let model = null;
async function load(best) {
  const m = await import(file("vision_bundle.mjs")), files = await m.FilesetResolver.forVisionTasks(file("wasm"));
  const make = (delegate) => m.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: file("hand_landmarker.task"), delegate }, canvas: new OffscreenCanvas(1, 1), runningMode: "VIDEO", numHands: 2 });
  try { model = await make(best); } catch (e) { if (best === "CPU") throw e; model = await make("CPU"); }
  model.detectForVideo(blank(), 1);      // the first time is slow
}
const blank = () => { const c = new OffscreenCanvas(64, 64); c.getContext("2d").fillRect(0, 0, 64, 64); return c; };
self.onmessage = async ({ data }) => {
  try {
    if (data.load) { await load(data.load); self.postMessage({ ready: true }); return; }
    const from = performance.now(), r = model.detectForVideo(data.bitmap, data.at);
    self.postMessage({ hands: r.landmarks.map((h) => h.map((p) => ({ x: p.x, y: p.y }))), sides: r.handednesses.map((s) => s[0] && { name: s[0].categoryName, score: s[0].score }), ms: performance.now() - from });
  } catch (e) { self.postMessage({ error: String((e && e.message) || e) }); }
  finally { data.bitmap?.close(); }
};
