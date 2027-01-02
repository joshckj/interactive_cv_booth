/* The two hand readers. Each looks for one person's two hands in its own part of the picture (views.js), in the background
   (hands-worker.js). Where that can't run, the same model reads the same views on the page itself, which is slower. */
import { FilesetResolver, HandLandmarker } from "./vendor/vision_bundle.mjs";
import { eachOnce, sameHand } from "./closeup.js";

const STUCK_MS = 4000;     // a reader that hasn't answered for this long has stopped
let readers = [];
function inBackground(best) {
  const w = new Worker(new URL("./hands-worker.js", import.meta.url));
  const ask = (msg, send, wait) => new Promise((done, no) => {
    const late = setTimeout(() => no(Error("no answer")), wait);
    w.onmessage = ({ data }) => { clearTimeout(late); data.error ? no(Error(data.error)) : done(data); };
    w.onerror = (e) => { clearTimeout(late); no(Error(e.message || "worker")); };
    w.postMessage(msg, send);
  });
  return ask({ load: best }, [], 60000).then(() => ({ read: (bitmap, at) => ask({ bitmap, at }, [bitmap], STUCK_MS), stop: () => w.terminate() }), (e) => { w.terminate(); throw e; });
}
async function onPage(best) {
  const files = await FilesetResolver.forVisionTasks("./vendor/wasm");
  const make = (delegate) => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "./vendor/hand_landmarker.task", delegate }, runningMode: "VIDEO", numHands: 2 });
  const model = await make(best).catch(() => make("CPU"));
  return { stop() { model.close(); }, async read(bitmap, at) { const r = model.detectForVideo(bitmap, at); bitmap.close(); return { hands: r.landmarks, sides: r.handednesses.map((s) => s[0] && { name: s[0].categoryName, score: s[0].score }) }; } };
}
/* best: "GPU" or "CPU". Ready once the first reader is; the second one follows */
export async function loadReaders(best) {
  let way = inBackground;
  const first = await way(best).catch((e) => { console.warn("hands in the background:", e); way = onPage; return way(best); });
  readers = [first];
  way(best).then((r) => { readers.push(r); }).catch((e) => console.warn("second hand reader:", e));
}
export const readerCount = () => readers.length;
let clock = 0;
/* source: the picture, views: the part of it for each reader, {x, y, w, h}. Returns the hands in picture px, each once */
export async function readHands(source, views, now) {
  clock = Math.max(clock + 1, Math.round(now));
  const at = clock, kx = source.width, jobs = views.slice(0, readers.length).map(async (v, i) => {
    const k = kx / v.of, bitmap = await createImageBitmap(source, Math.round(v.x * k), Math.round(v.y * k), Math.round(v.w * k), Math.round(v.h * k));
    const r = await readers[i].read(bitmap, at);
    return eachOnce(r.hands.map((h, j) => { const s = r.sides[j]; return Object.assign(h.map((p) => ({ x: v.x + p.x * v.w, y: v.y + p.y * v.h })), { sig: s?.score, side: s ? (s.name === "Left" ? 1 : -1) * s.score : 0, view: i }); }));
  });
  try { return onceAcross(await Promise.all(jobs)); }
  catch (e) {                                              // start again on the page itself
    console.warn("reading hands:", e); await Promise.allSettled(jobs); readers.forEach((r) => r.stop()); readers = [await onPage("CPU")]; return [];
  }
}
const size = (h) => Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y) || 1;
/* Where two views overlap both can find the same hand. It then has the same size in both, so a small hand of somebody
   further back isn't taken for a mistake next to a big one */
function onceAcross(lists) {
  const all = lists.flat();
  return all.filter((h, i) => !all.some((o, j) => j < i && o.view !== h.view && Math.max(size(o), size(h)) < 1.6 * Math.min(size(o), size(h)) && sameHand(h, o)));
}
