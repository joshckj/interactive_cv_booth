/* The photo edit of photo.js for the live view, done on the graphics card so the picture in the frame can keep the
   camera's own sharpness. Same steps and settings; saved photos still use photo.js.
   edit(photo, part, person, faces, o, tune) returns a canvas the size of part, or null when it can't (then photo.js does it).
     photo: canvas, part {x, y, w, h}: which piece of it, person: cut-out of just that piece
     faces(scale): heads measured from the corner of the piece, times scale */
import { expose, cleaning } from "./photo.js";
const VERT = "attribute vec2 p; varying vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p.x, -p.y, 0., 1.); }";
const FRAG = `precision highp float; varying vec2 v;
uniform sampler2D pic, who, wide, curve; uniform vec2 px, sz; uniform float drop, melt, sat, sharp, clear, dim, rsat, soft, fade, grain, steps, tone, midA, mapMix, stops; uniform vec3 lowC, highC, midC, map[6]; uniform vec4 split; uniform float step1;
const vec3 Y = vec3(.3, .59, .11);
vec3 near(vec2 p) { vec2 d = px * 1.1; return (texture2D(pic, p + vec2(-d.x, -d.y)).rgb + texture2D(pic, p + vec2(d.x, -d.y)).rgb + texture2D(pic, p + d * vec2(-1., 1.)).rgb + texture2D(pic, p + d).rgb) * 63.75; }
vec3 far(vec2 p, float r) { vec2 d = px * r; return (near(p) * 2. + near(p + vec2(d.x, 0.)) + near(p - vec2(d.x, 0.)) + near(p + vec2(0., d.y)) + near(p - vec2(0., d.y)) + near(p + d * .7) + near(p - d * .7) + near(p + d * vec2(.7, -.7)) + near(p + d * vec2(-.7, .7))) * .1; }
vec3 ink(float x) { vec3 c = map[0]; float s = clamp(x, 0., 1.) * (stops - 1.001); for (int i = 1; i < 6; i++) c = mix(c, map[i], clamp(s - float(i - 1), 0., 1.)); return c; }
float level(float i) { vec2 q = texture2D(curve, vec2((i + .5) / 256., .5)).ra; return q.x * 255. + q.y * 255. / 256.; }
vec3 look(vec2 p) {
  float m = texture2D(who, p).a; vec3 a = texture2D(pic, p).rgb * 255., n = near(p), f = melt > 0. ? far(p, 2.6) : n;
  float yo = dot(n, Y), ym = dot(f, Y), yk = yo - ym, yn = yo - yk * melt * (1. - clamp((abs(yk) - drop * .8) / (drop * 1.4), 0., 1.));
  float d = dot(a, Y) - yn, fine = clamp(d * clamp((abs(d) - drop) / (drop * 3.), 0., 1.) * (1. + 1.5 * sharp * m + .3 * sharp), -34., 34.);
  float L = yn + fine + clamp((yn - dot(texture2D(wide, p).rgb, Y) * 255.) * clear, -14., 14.) * (.4 + .6 * m); vec3 c = mix(n - yo, f - ym, melt);
  float s = (1. - m) * soft; if (s > 0.) { vec3 b = far(p, 5.); float yb = dot(b, Y); L = mix(L, yb, s); c = mix(c, b - yb, s); }
  L = clamp(L, 0., 255.); float T0 = mix(level(floor(L)), level(min(255., floor(L) + 1.)), fract(L)) * mix(dim, 1., m), T = T0;
  if (steps > 0.) { float x = T0 / 255. * steps, z = clamp((fract(x) - .38) / .24, 0., 1.); T = mix(T0, (floor(x) + z) / steps * 255., .8); }
  vec3 o = T + c * clamp(T / (L + 8.), .5, 2.2) * sat * mix(rsat, 1., m); float t = clamp(T / 255., 0., 1.);
  if (tone > 0.) o += (lowC - dot(lowC, Y)) * tone * (1. - t) * (1. - t) + (highC - dot(highC, Y)) * tone * t * t;
  if (mapMix > 0.) o = mix(o, ink(t), mapMix);
  o += (midC - dot(midC, Y)) * midA * 4. * t * (1. - t);
  return fade + o * (1. - fade / 255.);
}
void main() {
  vec3 o = look(v);
  // colours pulled apart sideways: everywhere by split.x, and more in one jittery line of blocks
  if (split.x > 0.) { float r = floor(v.y * 140.), j = abs(v.y - split.y) < .018 ? (fract(sin(r * 12.99 + split.z * 78.2) * 43758.5) - .5) * .09 : 0., z = 1. - .45 * texture2D(who, v).a; o.r = look(v + vec2((split.x + j) * z, 0.)).r; o.b = look(v + vec2((j - split.x) * z, 0.)).b; }
  if (grain > 0.) { vec2 g = floor(v * sz / step1); o += (fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453) - .5) * grain; }
  gl_FragColor = vec4(o / 255., 1.);
}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (read) => { const c = document.createElement("canvas"); return { c, x: c.getContext("2d", { willReadFrequently: !!read }) }; };
const fit = (o, w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (o.c.width !== w || o.c.height !== h) { o.c.width = w; o.c.height = h; } else o.x.clearRect(0, 0, w, h); return o; };
/* some computers only pretend to have a graphics card and are slower this way, so the first few pictures are timed */
export const card = { limit: 8, best: Infinity, tries: 0, slow: false };
let gl = null, at = {}, failed = false, tex = [], reads = 0;
const cut = canvas(), wide = canvas(), small = canvas(true), smallWho = canvas(true), chip = canvas(true), chipSoft = canvas(true), curveData = new Uint8Array(1024);

function start() {
  const c = document.createElement("canvas"); gl = c.getContext("webgl", { alpha: false, antialias: false, depth: false, premultipliedAlpha: false, powerPreference: "high-performance" });
  if (!gl) throw Error("no graphics card access");
  // drawn by the processor instead of a real card: that would slow the hand tracking down
  const info = gl.getExtension("WEBGL_debug_renderer_info"), made = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (card.limit < 1000 && /swiftshader|llvmpipe|software|basic render/i.test(made)) { card.slow = true; throw Error("no real graphics card: " + made); }
  c.addEventListener("webglcontextlost", () => { failed = true; });
  const prog = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const slot = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  at = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) });
  for (const [i, n] of ["pic", "who", "wide", "curve"].entries()) { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); const how = n === "curve" ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, how], [gl.TEXTURE_MAG_FILTER, how]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(at[n], i); }
}
const load = (i, img) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); };

export function edit(photo, part, person, faces, o, tune) {
  if (failed || card.slow) return null;
  try {
    if (!gl) start();
    const from = performance.now();
    const w = Math.max(1, Math.round(part.w)), h = Math.max(1, Math.round(part.h));
    fit(cut, w, h).x.drawImage(photo, part.x, part.y, part.w, part.h, 0, 0, w, h);
    const ww = 40, wh = Math.max(4, Math.round(40 * h / w)); fit(wide, ww, wh); wide.x.imageSmoothingQuality = "high"; wide.x.drawImage(cut.c, 0, 0, ww, wh);
    // the light changes slowly, so it is measured on a small copy, every few pictures
    if (tune.gam === undefined || reads++ % 4 === 0) {
      const sw = 128, sh = Math.max(4, Math.round(128 * h / w)); fit(small, sw, sh).x.drawImage(cut.c, 0, 0, sw, sh); fit(smallWho, sw, sh).x.drawImage(person, 0, 0, sw, sh);
      const m = new Uint8Array(sw * sh), a = smallWho.x.getImageData(0, 0, sw, sh).data; for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3];
      if (tune.noise === undefined || reads % 16 === 1) {                    // noise only shows at the real size
        const n = Math.min(128, w, h) & ~1; if (n > 16) { fit(chip, n, n).x.drawImage(cut.c, (w - n) / 2, (h - n) / 2, n, n, 0, 0, n, n); fit(chipSoft, n, n); const half = fit(canvas(), n / 2, n / 2); half.x.drawImage(chip.c, 0, 0, n / 2, n / 2); chipSoft.x.drawImage(half.c, 0, 0, n, n); const got = {}; expose(chipSoft.x.getImageData(0, 0, n, n).data, chip.x.getImageData(0, 0, n, n).data, new Uint8Array(n * n), [], n, n, o, got); tune.noise = tune.noise === undefined ? got.noise : tune.noise + (got.noise - tune.noise) * 0.4; }
      }
      tune.read = { d: small.x.getImageData(0, 0, sw, sh).data, m, sw, sh, faces: faces(sw / part.w) };
    }
    const g = tune.read, curve = expose(g.d, null, g.m, g.faces, g.sw, g.sh, o, tune); for (let i = 0; i < 256; i++) { const x = Math.min(65535, curve[i] * 256); curveData[i * 4] = x >> 8; curveData[i * 4 + 3] = x & 255; }
    if (gl.canvas.width !== w || gl.canvas.height !== h) { gl.canvas.width = w; gl.canvas.height = h; } gl.viewport(0, 0, w, h);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(0, cut.c); load(1, person); load(2, wide.c);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, curveData);
    const { drop, melt } = cleaning(tune.noise), room = { dim: 0.94, sat: 1, blur: 0.2, ...o.room }, one = (k, x) => gl.uniform1f(at[k], x), three = (k, x) => gl.uniform3fv(at[k], x), map = o.map ? o.map.map(rgb) : [];
    gl.uniform2f(at.px, 1 / w, 1 / h); gl.uniform2f(at.sz, w, h);
    one("drop", drop); one("melt", melt); one("sat", o.sat ?? 1); one("sharp", o.sharp ?? 1); one("clear", o.clear ?? 0.22); one("dim", room.dim); one("rsat", room.sat); one("soft", room.blur); one("fade", o.fade || 0); one("grain", (o.grain || 0) * (1 - melt)); one("steps", o.steps || 0); one("step1", Math.max(1, w / 700));
    one("tone", o.tones ? o.tones[2] : 0); three("lowC", rgb(o.tones?.[0] || "#000000")); three("highC", rgb(o.tones?.[1] || "#000000")); one("midA", o.mids ? o.mids[1] : 0); three("midC", rgb(o.mids?.[0] || "#000000"));
    one("mapMix", o.map ? o.mapMix ?? 1 : 0); one("stops", map.length || 2); if (map.length) { while (map.length < 6) map.push(map.at(-1)); gl.uniform3fv(at["map"], map.flat()); }
    gl.uniform4fv(at.split, o.split || [0, 0, 0, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (card.tries < 8) {                                    // reading one pixel back waits until the picture is really done
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); card.best = Math.min(card.best, performance.now() - from);
      if (++card.tries === 8) card.slow = card.best > card.limit;
    }
    return gl.canvas;
  } catch (e) { console.warn("live photo edit:", e); failed = true; return null; }
}
