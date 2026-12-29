/* Finds the five fingertips of one hand in a small picture of it, also when the palm is out of view or turned away.
   It is a small neural network, trained for this booth on photos of hands from Open Images (CC BY) and on 27,000 pictures of
   3D hands seen from every side, close up and cut off by the edge (hand model: WebXR Input Profiles, MIT).
   finder.bin holds the network: its layers as JSON, then all numbers as 16-bit floats. */
const N = 128, G = 32, C = 5;            // the picture it looks at, the grid it answers on (4 px a cell), and the tips: thumb to little finger
let tf = null, net = null;

const half = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
export async function loadFinder() {
  if (net) return true;
  await script("tf-core.min.js"); await script("tf-webgl.min.js");
  tf = window.tf;
  if (!(await tf.setBackend("webgl"))) return false;
  await tf.ready();
  const buf = await (await fetch(new URL("finder.bin", import.meta.url))).arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0];
  const spec = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), nums = Float32Array.from(new Uint16Array(buf, 4 + n), half);
  let at = 0;
  const take = (shape) => { const size = shape.reduce((a, b) => a * b); at += size; return tf.tensor(nums.slice(at - size, at), shape); };
  const layers = spec.layers.map(([shape, deep, stride, act]) => ({ w: take(shape), b: take([deep ? shape[2] : shape[3]]), deep, stride, act }));
  net = { layers, skip: spec.skip, wide: spec.wide };
  run(new Float32Array(2 * N * N * 3), 2);                                // the first run is slow: do it before it's needed
  return true;
}
const script = (name) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL(name, import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });

/* views: `count` pictures of N x N, 3 numbers a pixel, evened out by evenOut(). Returns G x G x 5 a picture: how much each
   cell looks like the tip of the thumb, index, middle, ring or little finger (0 to 1) */
export function run(views, count) {
  const out = tf.tidy(() => {
    let i = 0;
    const next = (x) => {
      const l = net.layers[i++];
      if (l.stride === 2) x = tf.pad(x, [[0, 0], [0, 1], [0, 1], [0, 0]]);
      const pad = l.stride === 2 ? "valid" : "same";
      x = tf.add(l.deep ? tf.depthwiseConv2d(x, l.w, l.stride, pad) : tf.conv2d(x, l.w, l.stride, pad), l.b);
      return l.act ? tf.clipByValue(x, 0, 6) : x;
    };
    let x = next(tf.mul(tf.tensor4d(views, [count, N, N, 3]), 0.6));
    const taps = {};
    net.skip.forEach((skip, n) => {
      const y = net.wide[n] ? next(x) : x;
      if (n === 3 || n === 6 || n === 13) taps[n] = y;
      const z = next(next(y));
      x = skip ? tf.add(x, z) : z;
    });
    x = next(next(next(x)));
    for (const n of [13, 6, 3]) {
      const t = taps[n];
      x = tf.concat([tf.image.resizeNearestNeighbor(x, [t.shape[1], t.shape[2]]), next(t)], 3);
      x = next(next(next(next(x))));
    }
    return tf.sigmoid(next(x));
  });
  const d = out.dataSync(); out.dispose();
  return d;
}
export { N, G, C };
