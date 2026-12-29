/* Finds the people in a picture, off the main thread so the camera view stays smooth.
   in:  {id, bitmap, faces, live}   faces: also fit eyes, mouth and cheeks (only Cat doodle needs it)
   out: {id, person, heads}         person: bitmap, solid where people are; heads: see findHeads in heads.js, plus fit
   A classic worker on purpose: MediaPipe loads its engine with importScripts, which module workers don't have. */
importScripts("heads.js");
const at = (p) => new URL("../vendor/" + p, self.location.href).href;
let lib = null, segmenter = null, fitter = null, before = null;

const vision = () => (lib ||= (async () => { const m = await import(at("vision_bundle.mjs")); return { m, files: await m.FilesetResolver.forVisionTasks(at("wasm")) }; })());
/* On the processor, not the graphics card: there every look at the people held up the camera view and the hand tracking.
   Here it runs beside them. */
async function makeSegmenter() {
  const { m, files } = await vision();
  return m.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: at("selfie_multiclass.tflite"), delegate: "CPU" }, canvas: new OffscreenCanvas(1, 1), runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false });
}
async function makeFitter() {
  const { m, files } = await vision();
  return m.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: at("face_landmarker.task"), delegate: "CPU" }, canvas: new OffscreenCanvas(1, 1), runningMode: "IMAGE", numFaces: 1, minFaceDetectionConfidence: 0.2, minFacePresenceConfidence: 0.2 });
}
function segment(bitmap) {
  const res = segmenter.segment(bitmap), M = res.confidenceMasks;
  const out = { w: M[0].width, h: M[0].height, all: M.map((x) => x.getAsFloat32Array().slice()) };
  res.close?.(); M.forEach((x) => x.close?.());
  return out;
}
async function look({ bitmap, faces, live }) {
  segmenter ||= await makeSegmenter();
  const s = segment(bitmap);
  const { w, h, all } = s, n = w * h, px = new ImageData(w, h), a = new Float32Array(n), old = live && before && before.length === n ? before : null;
  for (let i = 0; i < n; i++) {
    let v = Math.min(1, Math.max(0, (0.75 - all[0][i]) / 0.5));
    if (old) v = old[i] + (v - old[i]) * 0.65;          // steadies the outline between video frames
    a[i] = v; const j = i * 4; px.data[j] = px.data[j + 1] = px.data[j + 2] = 255; px.data[j + 3] = v * 255;
  }
  if (live) before = a;
  const heads = findHeads(all[3], all[1], w, h, bitmap.width / bitmap.height);
  if (faces && heads.length) {
    try {
      fitter ||= await makeFitter();
      fitFaces(fitter, bitmap, heads).forEach((f, i) => { heads[i].fit = f && f.map((p) => ({ x: p.x / bitmap.width, y: p.y / bitmap.height })); });
    } catch (e) { console.warn("face fitting:", e); }   // the drawing then works from the head circle
  }
  return { person: await createImageBitmap(px), heads };
}
let line = Promise.resolve();                             // one picture at a time
self.onmessage = ({ data }) => {
  line = line.then(async () => {
    try { const r = await look(data); self.postMessage({ id: data.id, ...r }, [r.person]); }
    catch (e) { self.postMessage({ id: data.id, error: String(e && e.message || e) }); }
    finally { data.bitmap.close(); }
  });
};
