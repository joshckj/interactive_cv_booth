/* The 12 looks of the booth. They began as the project's frame designs (frame-designs/frames.js), but the picture is
   treated differently here: every look starts from a proper photo edit (photo.js), so it stays sharp, and then changes
   the whole picture inside the frame, people and room alike. Only the rings, diamonds and petals stay behind people.

   Every look is a photo edit (exposure, sharpness, a light touch of colour, see photo.js) and, for some, a drawing on top.
   The cute looks put their symbol, drawn in light, behind the person (see k.behind). k.frame ends the look.
   The object the picture sits in, the white border and the shadow are in windows.js.
   FRAMES[i].draw(kit(ctx, W, H, corners, seconds, src))
   corners: 4 points {x,y}, clockwise from top left (same shape as the booth's app.js).
   src: {photo, person, focus, view}. person is a picture the same shape as photo, solid where the
   person is and see-through elsewhere (MediaPipe's image segmenter makes one); without it a soft
   head-and-shoulders shape around the focus point is used. photo is the clean camera picture; focus {x,y} is where the face is,
   0 to 1 across the view (leave out to use the middle of the frame); tilt is how far the head leans, in radians; faces is for more than one person:
   [{x, y, tilt, top: {x, y}, head: {x, y, r, turn}}], nose, top and middle of each head, same 0 to 1 scale (r is a share of the
   width, turn runs from -1 facing left to 1 facing right). heads.js finds them, side profiles included. glow picks the finish: "screen" (default) lights the
   whole picture like a TV, "edge", "inner" and "dust" light the person's outline instead (see k.aura). view {x, y, w, h} says where the whole camera view lies on the
   canvas when the photo is only the part around the frame. */
import { enhance, sketch, finer } from "./photo.js";
const TAU = Math.PI * 2;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const grain = (i) => { let h = Math.imul(i ^ 0x9e37, 0x5bd1e995); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const cv = (read) => { const c = document.createElement("canvas"); return { c, x: c.getContext("2d", { willReadFrequently: !!read }) }; };
// making canvases is slow, so one that already has the right size is only wiped
const size = (o, w, h) => { w = Math.max(1, w | 0); h = Math.max(1, h | 0); if (o.x.reset && o.c.width === w && o.c.height === h) o.x.reset(); else { o.c.width = w; o.c.height = h; } o.x.imageSmoothingQuality = "high"; return o; };
/* scratch canvases, used again for the next picture. Everything a look draws is done before the next kit() starts */
const pool = []; let used = 0;
const tmp = () => (pool[used++] ||= cv());
const work = cv(true), even = cv(true), b1 = cv(), b2 = cv(), b3 = cv(), mask = cv(true);
let paper = null; // Vintage booth's streaks, made once
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// wide soft blur without ctx.filter (Safari has none): shrink twice, then grow back
function blur(img, w, h, hot) {
  size(b1, w / 3, h / 3); b1.x.drawImage(img, 0, 0, b1.c.width, b1.c.height);
  if (hot) { b1.x.globalCompositeOperation = "multiply"; b1.x.drawImage(img, 0, 0, b1.c.width, b1.c.height); }
  size(b2, w / 14, h / 14); b2.x.drawImage(b1.c, 0, 0, b2.c.width, b2.c.height);
  size(b3, w / 4, h / 4); const ox = b3.c.width / b2.c.width * .35, oy = b3.c.height / b2.c.height * .35;
  for (const [i, [dx, dy]] of [[0, 0], [ox, oy], [-ox, oy], [ox, -oy], [-ox, -oy]].entries()) { b3.x.globalAlpha = 1 / (i + 1); b3.x.drawImage(b2.c, dx, dy, b3.c.width, b3.c.height); }
  return b3.c;
}
// the room around the frame: slightly hazy and quiet, so the frame is what glows
function hazeScene(photo) {
  const o = size(cv(), photo.width, photo.height), { x } = o; x.drawImage(photo, 0, 0);
  const s = blur(photo, photo.width, photo.height, true); x.globalCompositeOperation = "screen"; x.globalAlpha = .3; x.drawImage(s, 0, 0, photo.width, photo.height);
  x.globalCompositeOperation = "source-over"; x.globalAlpha = .1; x.fillStyle = "#8a7a63"; x.fillRect(0, 0, photo.width, photo.height);
  const n = size(cv(), photo.width / 2.2, photo.height / 2.2); x.globalAlpha = 1; n.x.drawImage(o.c, 0, 0, n.c.width, n.c.height); x.imageSmoothingEnabled = false; x.drawImage(n.c, 0, 0, photo.width, photo.height); return o.c;
}

// only what is close to white, so the glow never greys the rest
const hotOnly = (o) => { for (let i = 0; i < 3; i++) { o.x.globalCompositeOperation = "multiply"; o.x.drawImage(o.c, 0, 0); } return o.c; };

function kit(c, W, H, q, t, src) {
  used = 0;
  const len = q.map((p, i) => Math.hypot(q[(i + 1) % 4].x - p.x, q[(i + 1) % 4].y - p.y)), u = (len[0] + len[1] + len[2] + len[3]) / 400;
  const cen = { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), bx = Math.max(0, Math.min(...xs)), by = Math.max(0, Math.min(...ys));
  // the live canvas is just the part around the frame; using all of it keeps the scratch canvases the same size as the frame moves
  const box = src.quick ? { x: 0, y: 0, w: W, h: H } : { x: bx, y: by, w: Math.min(W, Math.max(...xs)) - bx, h: Math.min(H, Math.max(...ys)) - by };
  // where the whole camera view lies on this canvas; people and focus are given as 0 to 1 across that view
  const V = src.view || { x: 0, y: 0, w: W, h: H };
  const fx = src.focus ? V.x + src.focus.x * V.w : cen.x, fy = src.focus ? V.y + src.focus.y * V.h : cen.y;
  const face = { x: clamp(fx, box.x + box.w * .25, box.x + box.w * .75), y: clamp(fy, box.y + box.h * .25, box.y + box.h * .7) };
  const k = { c, W, H, q, t, u, cen, box, face, src, V };
  k.at = (a, b) => ({ x: lerp(lerp(q[0].x, q[1].x, a), lerp(q[3].x, q[2].x, a), b), y: lerp(lerp(q[0].y, q[1].y, a), lerp(q[3].y, q[2].y, a), b) });
  k.poly = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
  k.trace = (pts, col, w) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = "round"; c.stroke(); };
  k.inside = (fn) => { c.save(); k.poly(q); c.clip(); fn(); c.restore(); };
  k.put = (img, dx = 0, dy = 0) => c.drawImage(img, box.x + dx, box.y + dy, box.w, box.h);
  k.fill = (f, mode, a) => { c.save(); c.globalCompositeOperation = mode; c.globalAlpha = a; c.fillStyle = f; c.fillRect(box.x, box.y, box.w, box.h); c.restore(); };
  // colour that is clear at the face and full at the edges, or the reverse with out = false
  k.ring = (col, a, r0 = 26, r1 = 92, out = true) => { const g = c.createRadialGradient(face.x, face.y, u * r0, face.x, face.y, u * r1), v = rgb(col).join(); g.addColorStop(0, `rgba(${v},${out ? 0 : a})`); g.addColorStop(1, `rgba(${v},${out ? a : 0})`); return g; };
  k.sample = (cells) => { const f = src.photo.width / W, w = Math.max(8, Math.round(cells)), h = Math.max(8, Math.round(w * box.h / box.w)); size(work, w, h); work.x.drawImage(src.photo, box.x * f, box.y * f, box.w * f, box.h * f, 0, 0, w, h); return { w, h, d: work.x.getImageData(0, 0, w, h) }; };
  /* the photo edit, see photo.js for the settings. It works on every pixel of a photo; the live view does the same edit
     on the graphics card (src.quick, see live-photo.js), or on fewer pixels where that isn't possible (src.cells).
     The result stays in k.pic for looks that build on it. */
  k.develop = (o) => {
    const f = src.photo.width / W, inBox = (s) => k.heads().map(({ head }) => ({ x: (head.x - box.x) * s, y: (head.y - box.y) * s, r: head.r * s }));
    k.byCard = false; k.pic = src.quick?.(src.photo, { x: box.x * f, y: box.y * f, w: box.w * f, h: box.h * f }, k.person(), inBox, o, src.tune);
    if (k.pic) k.byCard = true; else if (o.ascii) return false; else {
      // live, only so many pixels are edited, and never more than a quarter: the rest of the detail comes from finer
      const wide = Math.round(box.w * f), { w, h, d } = k.sample(src.cells ? wide * Math.min(.5, Math.sqrt(src.cells / (wide * box.h * f))) : Math.min(wide, 2400)), who = size(mask, w, h); who.x.drawImage(k.person(), 0, 0, w, h);
      const p = who.x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = p[i * 4 + 3];
      if (!src.cells) enhance(d, m, inBox(w / box.w), o, src.tune); else {
        const was = new Uint8Array(w * h), a = d.data; for (let i = 0; i < was.length; i++) was[i] = a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11;
        sketch(d, work.c, m, inBox(w / box.w), o, src.tune); k.pic = was;
      }
      work.x.putImageData(d, 0, 0); k.pic = src.cells && !o.blocks ? finer(src.photo, { x: box.x * f, y: box.y * f, w: box.w * f, h: box.h * f }, work.c, k.pic, w, h, o, src.tune) : work.c;
    }
    k.inside(() => k.put(k.pic)); return true;
  };
  // who is in front: solid on the person, clear elsewhere, at the size of the box
  const lay = (n) => { const o = size(tmp(), box.w * n, box.h * n); o.x.setTransform(o.c.width / box.w, 0, 0, o.c.height / box.h, -box.x * o.c.width / box.w, -box.y * o.c.height / box.h); return o; };
  let me = null;
  k.person = () => me ||= cutOut();
  const cutOut = () => { const o = lay(1), x = o.x; if (src.person) x.drawImage(src.person, V.x, V.y, V.w, V.h); else { const e = (cx, cy, rx, ry) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, .6, 0, 0, 1); g.addColorStop(0, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }; e(face.x, face.y, u * 25, u * 32); e(face.x, face.y + u * 72, u * 56, u * 56); } return o.c; };
  // top of the head, read from the cut-out (or guessed from the face)
  k.crown = () => { if (!src.person) return { x: face.x, y: face.y - u * 25 }; const w = 120, h = Math.round(w * H / W); size(work, w, h); work.x.drawImage(src.person, 0, 0, w, h); const a = work.x.getImageData(0, 0, w, h).data, X = face.x / W * w, r = Math.max(2, u * 14 / W * w); for (let y = 0; y < h; y++) { let n = 0, sum = 0; for (let x = Math.max(0, X - r | 0); x < Math.min(w, X + r); x++) if (a[(y * w + x) * 4 + 3] > 128) { n++; sum += x; } if (n > r * .5) return { x: (sum / n + .5) / w * W, y: y / h * H }; } return { x: face.x, y: face.y - u * 25 }; };
  // every head in the frame: nose, top, distance between them and lean
  k.heads = () => { const ball = (h) => ({ ...h, head: h.head || { x: h.x + (h.top.x - h.x) * .3, y: h.y + (h.top.y - h.y) * .3, r: h.r * .78, turn: 0 } });
    if (!src.faces) { const top = k.crown(); return [ball({ x: face.x, y: face.y, top, r: clamp(face.y - top.y, u * 17, u * 32), tilt: src.tilt || 0, many: false })]; }
    return src.faces.map((f) => { const x = V.x + f.x * V.w, y = V.y + f.y * V.h, top = { x: V.x + f.top.x * V.w, y: V.y + f.top.y * V.h }; return ball({ x, y, top, fit: f.fit, r: Math.hypot(top.x - x, top.y - y), tilt: f.tilt || 0, many: src.faces.length > 1, head: f.head && { x: V.x + f.head.x * V.w, y: V.y + f.head.y * V.h, r: f.head.r * V.w, turn: f.head.turn || 0 } }); }); };
  /* where each face really is: x, y between the eyes, cos/sin of its lean, d from eyes to mouth, wl/wr from the middle to
     its left and right edge. Read from src.faces[i].fit (see fitFaces in heads.js), or worked out from the head circle. */
  k.fits = () => k.heads().map(({ head: h, tilt, fit }) => { let p = fit && fit.map((a) => ({ x: V.x + a.x * V.w, y: V.y + a.y * V.h }));
    if (!p) { const s = h.turn, a = Math.abs(s), C = Math.cos(tilt), S = Math.sin(tilt), at = (x, y) => ({ x: h.x + (x * C - y * S) * h.r, y: h.y + (x * S + y * C) * h.r }), e = s * .6; p = [at(e - .35, .06), at(e + .35, .06), at(s * .72, .62), at(s > 0 ? e - .63 - .2 * a : e - .63 + .4 * a, .2), at(s > 0 ? e + .63 - .4 * a : e + .63 + .2 * a, .2)]; }
    const [l, r, m, cl, cr] = p, x = (l.x + r.x) / 2, y = (l.y + r.y) / 2, n = Math.hypot(r.x - l.x, r.y - l.y) || 1, cos = (r.x - l.x) / n, sin = (r.y - l.y) / n, d = Math.max(h.r * .3, (m.y - y) * cos - (m.x - x) * sin), side = (q) => (q.x - x) * cos + (q.y - y) * sin; return { x, y, cos, sin, d, wl: Math.max(d * .4, -side(cl)), wr: Math.max(d * .4, side(cr)) }; });
  /* one ring for each person, behind their head and sized to it. draw(x, i) gets a canvas where the head is at 0,0 and is
     1 across from middle to edge. A head that turns takes its ring along: it narrows a little, like a plate turning away. */
  // every ring stays whole: people standing close get slightly smaller rings, and where they still touch they
  // cross over each other. They never merge into one,
  // and every ring is the same colour (fkyl)
  k.halos = (x, draw) => { const all = k.heads(); all.forEach(({ head: h, tilt }, i) => { const fit = Math.min(1, ...all.filter((o) => o.head !== h).map(({ head: o }) => clamp(Math.hypot(o.x - h.x, o.y - h.y) / (1.85 * (h.r + o.r)), .95, 1))), z = h.r * fit; x.save(); x.translate(h.x - h.turn * h.r * .1, h.y); x.rotate(tilt * .5); x.scale(z * (1 - Math.abs(h.turn) * .1), z); draw(x, i); x.restore(); }); };
  const over = []; // light symbols that stay crisp on top of the screen, like a cursor on a monitor
  const lit = !src.glow || src.glow === "screen";
  // drawing on top of the photo that stays sharp and white whatever the finish does to the picture
  k.pen = (fn) => { const o = lay(1); fn(o.x); if (lit) over.push(o.c); else late.push(o.c); };
  const late = [];
  /* the person glows. Always: a bright line of light hugging their outline, fading out into the colour of the look,
     and the same light catching the edge of hair and shoulders. src.glow adds one of two extras:
     "inner" lights skin and hair from within, "dust" lets sparks lift off the outline. */
  k.aura = (who, light, col) => {
    const w = box.w, h = box.h, pale = "#ffffff", full = () => size(cv(), w, h), dye = (o, f) => { o.x.globalAlpha = 1; o.x.globalCompositeOperation = "source-in"; o.x.fillStyle = f; o.x.fillRect(0, 0, w, h); return o.c; };
    const breathe = 1 + Math.sin(t * 1.3) * .1, spread = (r, times) => { const n = Math.max(1.5, u * r), S = size(cv(), w / n, h / n); S.x.drawImage(who, 0, 0, S.c.width, S.c.height); const o = full(); for (let i = 0; i < times; i++) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { o.x.globalAlpha = .6; o.x.drawImage(S.c, a * n * .7, b * n * .7, w, h); } return o; };
    const outside = (o) => { o.x.globalAlpha = 1; o.x.globalCompositeOperation = "destination-out"; o.x.drawImage(who, 0, 0, w, h); return o; };
    const within = (o) => { o.x.globalAlpha = 1; o.x.globalCompositeOperation = "destination-in"; o.x.drawImage(who, 0, 0, w, h); return o; };
    const lay2 = (img, mode, a) => { c.globalCompositeOperation = mode; c.globalAlpha = clamp(a, 0, 1); k.put(img); };
    lay2(dye(outside(spread(9, 1)), col), "soft-light", .7); lay2(dye(outside(spread(7, 1)), light), "screen", .6 * breathe);
    const real = !!src.person; // a guessed shape has no true outline, so it only gets the soft glow
    if (real) { lay2(dye(outside(spread(3.2, 1)), light), "source-over", .5 * breathe); lay2(dye(outside(spread(1.3, 1)), pale), "source-over", .8 * breathe); }
    // rim: the part of the person that lies close to their own edge
    const rim = (r, f) => { const o = full(), n = Math.max(1.5, u * r), S = size(cv(), w / n, h / n); S.x.drawImage(who, 0, 0, S.c.width, S.c.height); o.x.drawImage(who, 0, 0, w, h); o.x.globalCompositeOperation = "destination-out"; o.x.drawImage(S.c, 0, 0, w, h); return dye(o, f); };
    if (real) { lay2(rim(7, light), "screen", .75); lay2(rim(2.5, pale), "screen", .7); }
    if (src.glow === "inner") { const o = full(), X = face.x - box.x, Y = face.y - box.y, g = o.x.createRadialGradient(X, Y, 0, X, Y, u * 62), v = rgb(light).join(); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.45, `rgba(${v},.7)`); g.addColorStop(1, `rgba(${v},.25)`); o.x.fillStyle = g; o.x.fillRect(0, 0, w, h); within(o); const me = full(); me.x.drawImage(c.canvas, box.x, box.y, w, h, 0, 0, w, h); const soft = within((() => { const b = full(); b.x.drawImage(blur(me.c, w, h, true), 0, 0, w, h); return b; })()); lay2(o.c, "soft-light", .75 * breathe); lay2(soft.c, "screen", .38 * breathe); }
    if (src.glow === "dust") { const m = 60, mh = Math.round(m * h / w); size(work, m, mh); work.x.drawImage(who, 0, 0, m, mh); const a = work.x.getImageData(0, 0, m, mh).data, on = (x, y) => a[(y * m + x) * 4 + 3] > 128, rimPts = []; for (let y = 1; y < mh - 1; y++) for (let x = 1; x < m - 1; x++) if (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1))) rimPts.push([x / m * w, y / mh * h, on(x - 1, y) ? 1 : -1]);
      if (rimPts.length) for (const [size1, f, al] of [[2.6, light, .35], [1, pale, 1]]) { c.globalCompositeOperation = "source-over"; c.fillStyle = f; for (let i = 0; i < 70; i++) { const life = (t * (.1 + rnd(i + 3) * .1) + rnd(i)) % 1, q = rimPts[rnd(i + 40) * rimPts.length | 0], z = u * (.35 + rnd(i + 9) * .75) * size1; c.globalAlpha = al * Math.sin(life * Math.PI); c.save(); c.translate(box.x + q[0] + q[2] * u * (1 + life * 7) + Math.sin(life * 6 + i) * u, box.y + q[1] - life * u * 17); if (size1 === 1 && i % 4 === 0) { starPath(c, z * 2.1, .2); } else { c.beginPath(); c.arc(0, 0, z * .7, 0, TAU); } c.fill(); c.restore(); } } }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  };
  /* light behind the person, kept close to the original picture.
     tint, wash: a light colour that settles on the background, strongest around the head.
     halo, haloA: glow along the person's outline. far: very soft shapes. near: the symbol itself, white
     light with ink as the colour of its glow, so it reads on pale and dark walls alike. */
  // shine: [colour, strength, core colour] floods the space around the symbol with light, and lets a little of it spill over the person
  k.behind = ({ shine, tint, wash, halo, haloA = .35, ink, inkA = .5, far, near, nearA = 1, res = .5, front, crownLight }) => {
    if (src.lite) {                                   // the same symbol with one simple glow, while speed matters most
      const N = lay(1); near(N.x); N.x.setTransform(1, 0, 0, 1, 0, 0); N.x.globalAlpha = 1; N.x.globalCompositeOperation = "destination-out"; N.x.drawImage(k.person(), 0, 0, N.c.width, N.c.height);
      const G = size(tmp(), box.w / 12, box.h / 12); G.x.drawImage(N.c, 0, 0, G.c.width, G.c.height); G.x.globalCompositeOperation = "source-in"; G.x.fillStyle = shine?.[0] || ink; G.x.fillRect(0, 0, G.c.width, G.c.height);
      k.inside(() => { c.globalAlpha = .8; k.put(G.c); c.globalAlpha = 1; k.put(N.c); }); return;
    }
    const who = k.person(), clear = (o) => { o.x.setTransform(1, 0, 0, 1, 0, 0); o.x.globalAlpha = 1; o.x.globalCompositeOperation = "destination-out"; o.x.drawImage(who, 0, 0, o.c.width, o.c.height); return o.c; };
    const dye = (o, col) => { o.x.setTransform(1, 0, 0, 1, 0, 0); o.x.globalCompositeOperation = "source-in"; o.x.fillStyle = col; o.x.fillRect(0, 0, o.c.width, o.c.height); o.x.globalCompositeOperation = "source-over"; return o; };
    const big = (img) => { const o = lay(1); o.x.drawImage(img, box.x, box.y, box.w, box.h); return o; };
    k.inside(() => {
      const D = lay(1), v = rgb(tint).join(), g = D.x.createRadialGradient(face.x, face.y, u * 10, face.x, face.y, u * 95); g.addColorStop(0, `rgba(${v},1)`); g.addColorStop(1, `rgba(${v},.5)`); D.x.fillStyle = g; D.x.fillRect(box.x, box.y, box.w, box.h);
      c.globalCompositeOperation = "multiply"; c.globalAlpha = wash; k.put(clear(D));
      // the room drops a little so that light around the person has something to shine against
      if (!lit) { const Q = lay(1); Q.x.fillStyle = tint; Q.x.fillRect(box.x, box.y, box.w, box.h); c.globalAlpha = .3; k.put(clear(Q)); }
      const h = dye(big(who), halo), H1 = big(blur(h.c, box.w, box.h)); c.globalCompositeOperation = "screen"; c.globalAlpha = haloA; k.put(clear(H1));
      if (far) { const F = lay(.16); far(F.x); c.globalAlpha = 1; k.put(clear(big(F.c))); }
      const glow = (fn, hide) => { const G = lay(res); fn(G.x); const N = big(G.c), b = blur(N.c, box.w, box.h), B = dye(big(b), ink), Wh = dye(big(b), "#ffffff"); c.globalCompositeOperation = "multiply"; c.globalAlpha = inkA; k.put(hide(B)); c.globalCompositeOperation = "source-over"; c.globalAlpha = .55; k.put(hide(Wh)); c.globalAlpha = nearA; k.put(hide(N)); if (lit) over.push(N.c); };
      if (near) glow(near, clear);
      if (shine) {
        const G = lay(res); near(G.x, true); const N = big(G.c), gather = (img, n, times) => { const S = size(tmp(), box.w / n, box.h / n); S.x.drawImage(img, 0, 0, S.c.width, S.c.height); const o = lay(1); for (let i = 0; i < times; i++) o.x.drawImage(S.c, box.x, box.y, box.w, box.h); return o; };
        const wide = dye(gather(blur(N.c, box.w, box.h), 26, 4), shine[0]), mid = dye(gather(N.c, 13, 2), shine[0]), tight = dye(gather(N.c, 6, 2), shine[2] || "#ffffff");
        c.globalCompositeOperation = "screen"; c.globalAlpha = .3 * shine[1]; k.put(clear(wide)); c.globalAlpha = .45 * shine[1]; k.put(clear(mid)); c.globalAlpha = .5 * shine[1]; k.put(clear(tight)); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; k.put(clear(N));
      }
      // light falling from the halo onto the top of the hair
      if (crownLight) for (const { top: p } of k.heads()) { const o = lay(1), g = o.x.createRadialGradient(p.x, p.y - u * 5, 0, p.x, p.y - u * 5, u * 27), v = rgb(crownLight).join(); g.addColorStop(0, `rgba(${v},1)`); g.addColorStop(.4, `rgba(${v},.6)`); g.addColorStop(1, `rgba(${v},0)`); o.x.fillStyle = g; o.x.fillRect(box.x, box.y, box.w, box.h); o.x.setTransform(1, 0, 0, 1, 0, 0); o.x.globalCompositeOperation = "destination-in"; o.x.drawImage(who, 0, 0); c.globalCompositeOperation = "soft-light"; c.globalAlpha = 1; k.put(o.c); c.globalCompositeOperation = "screen"; c.globalAlpha = .4; k.put(o.c); }
      if (front) glow(front, (o) => o.c);
      if (!lit) k.aura(who, halo, ink);
    });
  };
  // one-sided light on the person: bright from the left, shadow on the right. Light only, nobody's features are moved
  k.sculpt = (hi, lo, a) => { if (src.lite) return; const o = lay(1), g = o.x.createLinearGradient(face.x - u * 24, face.y - u * 14, face.x + u * 26, face.y + u * 16); const H = rgb(hi).join(), S = rgb(lo).join(); g.addColorStop(0, `rgba(${H},.9)`); g.addColorStop(.42, `rgba(${H},.45)`); g.addColorStop(.56, `rgba(${S},.2)`); g.addColorStop(1, `rgba(${S},1)`); o.x.fillStyle = g; o.x.fillRect(box.x, box.y, box.w, box.h); o.x.setTransform(1, 0, 0, 1, 0, 0); o.x.globalCompositeOperation = "destination-in"; o.x.drawImage(k.person(), 0, 0); k.inside(() => { c.globalCompositeOperation = "soft-light"; c.globalAlpha = a; k.put(o.c); }); };
  // brightness 0 to 1 stretched to the full range, plus the average brightness around each point
  k.tone = (cells) => { const { w, h, d } = k.sample(cells), a = d.data, Y = new Float32Array(w * h), A = new Float32Array(w * h), hist = new Uint32Array(256); for (let i = 0; i < Y.length; i++) { const v = a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11; Y[i] = v; hist[v | 0]++; }
    let lo = 0, hi = 255, n = 0; while (lo < 200 && (n += hist[lo]) < Y.length * .02) lo++; n = 0; while (hi > 60 && (n += hist[hi]) < Y.length * .02) hi--; const span = Math.max(40, hi - lo); for (let i = 0; i < Y.length; i++) Y[i] = clamp((Y[i] - lo) / span, 0, 1);
    const R = Math.max(2, w * .022 | 0), T = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; for (let j = -R; j <= R; j++) s += Y[y * w + clamp(j, 0, w - 1)]; for (let x = 0; x < w; x++) { T[y * w + x] = s / (2 * R + 1); s += Y[y * w + Math.min(w - 1, x + R + 1)] - Y[y * w + Math.max(0, x - R)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let j = -R; j <= R; j++) s += T[clamp(j, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { A[y * w + x] = s / (2 * R + 1); s += T[Math.min(h - 1, y + R + 1) * w + x] - T[Math.max(0, y - R) * w + x]; } }
    return { w, h, d, a, Y, A }; };
  /* the finish: the picture stays as sharp as it is, with a touch of glow from its brightest parts and a thin line of
     light along the inside of the border. (The designs' old-screen finish made the picture 240 pixels wide.) */
  k.finish = ({ glow = .12 } = {}) => {
    if (src.lite) return;
    const me = size(tmp(), box.w / 2, box.h / 2); me.x.drawImage(c.canvas, box.x, box.y, box.w, box.h, 0, 0, me.c.width, me.c.height);
    k.inside(() => { if (glow) { c.globalCompositeOperation = "screen"; c.globalAlpha = glow; k.put(blur(hotOnly(me), me.c.width, me.c.height)); c.globalCompositeOperation = "source-over"; }
      c.lineJoin = "round"; c.strokeStyle = "#fff"; for (let i = 0; i < 6; i++) { c.globalAlpha = .045; c.lineWidth = u * (2 + i * 1.1); k.poly(q); c.stroke(); } c.globalAlpha = 1; });
  };
  // finishes the picture and drops everything outside the frame. The object around it and its border come after, see windows.js
  k.frame = (own = {}) => {
    k.finish(own); k.inside(() => [...over, ...late].forEach((o) => k.put(o)));
    c.save(); c.globalCompositeOperation = "destination-in"; c.fillStyle = "#000"; k.poly(q); c.fill(); c.restore();
  };
  return k;
}

// a part of a picture averaged down to a few blocks
const blurTo = (img, x, y, w, h, nx, ny) => { const a = size(tmp(), nx * 8, ny * 8), b = size(tmp(), nx * 2, ny * 2), o = size(tmp(), nx, ny); a.x.drawImage(img, x, y, w, h, 0, 0, nx * 8, ny * 8); b.x.drawImage(a.c, 0, 0, nx * 2, ny * 2); o.x.drawImage(b.c, 0, 0, nx, ny); return o.c; };
const starPath = (c, r, w = .16) => { c.beginPath(); for (let i = 0; i < 4; i++) { const A = i * TAU / 4, B = A + TAU / 8, D = A + TAU / 4; c.lineTo(Math.cos(A) * r, Math.sin(A) * r); c.quadraticCurveTo(Math.cos(B) * w * r, Math.sin(B) * w * r, Math.cos(D) * r, Math.sin(D) * r); } };

/* A filter window has to look like clear glass. What made it look fogged was tone, not sharpness: `fade` turned black into grey and bloom washed out pale walls. Too dark looks dull, though: at .64 the
   pictures came out about a fifth darker than before. So keep fade near 0 and con low,
   and let bright do the lifting: .7 to .8, checked against how much of the picture goes pure white, except where a look is meant to be faded
   (Old TV, Vintage booth, and a little in Dizzy). */
// The cute looks keep the camera detail. Their colour grade and drawn light provide the dreaminess.
const dreamy = (shadow, high, mid, amount) => ({ con: .12, sat: .95, sharp: 1, clear: .3, fade: 4, bright: .8, tones: [shadow, high, amount], mids: [mid, .2], room: { blur: 0 } });

const FRAMES = [
/* ---------- cute: almost the original photo, a light colour behind, and one princess's symbol as a halo ---------- */
{ id: "starlight", set: "cute", name: "Starlight", look: "Talia's diamonds on clear blue. Everyone in the frame gets their own circle of icy, almost white diamonds, which follows their head even in side profile.", pose: "Lower your eyes and let your arms fall, as if you're floating.",
  draw(k) { const { u, t } = k; k.develop(dreamy("#2f58b8", "#dcebff", "#8fb4f2", .34)); const n = 24;
    k.behind({ tint: "#5584e2", wash: .16, halo: "#a9cdff", haloA: .22, shine: ["#5f9dff", .75, "#a9d2ff"], ink: "#2f64d0", inkA: .6, res: 1,
      near: (x) => { x.fillStyle = "#fff"; k.halos(x, (x, m) => { x.fillStyle = "#e2f1ff"; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; const z = .165 * (1 + Math.sin(t * 1.2 - i / n * TAU * 2 + m) * .1); x.save(); x.translate(Math.cos(a) * 1.6, Math.sin(a) * 1.6); x.scale(.72, 1); starPath(x, z, .36); x.fill(); x.restore(); } }); x.fillStyle = "#fff"; for (let i = 0; i < 18; i++) { const p = k.at(rnd(i), rnd(i + 90) * .8); x.globalAlpha = .3 + .4 * Math.abs(Math.sin(t * .7 + i)); x.beginPath(); x.arc(p.x, p.y, u * (.25 + rnd(i + 5) * .35), 0, TAU); x.fill(); } x.globalAlpha = 1; } });
    k.frame({ glow: .12 }); } },
{ id: "fairy-garden", set: "cute", name: "Fairy garden", look: "Lyna's magic. Soft garden light fills the space behind you, with a few glowing petals drifting past.", pose: "Turn one shoulder forward and look back over it.",
  draw(k) { const { u, t } = k; k.develop(dreamy("#1f6b4c", "#fff4bf", "#a8d98c", .34));
    const petal = (x, r) => { x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * .75, -r * .25, r * .5, r * .55, 0, r); x.bezierCurveTo(-r * .5, r * .55, -r * .75, -r * .25, 0, -r); };
    k.behind({ tint: "#8fd0a4", wash: .16, halo: "#dcffe2", haloA: .22, shine: ["#8dffb4", 1], ink: "#4fb67a", inkA: .5, res: 1,
      near: (x) => { [[.1, .12, 1.7, .6], [.5, .07, 1.3, 1.1], [.93, .62, 1.6, .4], [.7, .1, 1.1, -.7], [.05, .5, 1.3, -.5]].forEach(([a, b, r, q], i) => { const d = k.at(a, b + Math.sin(t * .4 + i * 2) * .015); x.save(); x.translate(d.x, d.y); x.rotate(q + Math.sin(t * .3 + i) * .2); x.fillStyle = "#fff"; petal(x, u * r); x.fill(); x.restore(); }); } });
    k.frame({ glow: .12 }); } },
{ id: "compass-star", set: "cute", name: "Compass star", look: "Carissa's compass, as an engraved halo. Everyone in the frame gets their own, with double rings, star signs and eight points, and it follows their head even in side profile.", pose: "Face the camera straight on, palms open at your sides.",
  draw(k) { const { t } = k; k.develop(dreamy("#5a35a0", "#ffe3bd", "#c79cf0", .36));
    // small invented signs, not a real alphabet
    const SIGN = [[[-1, 1, 0, -1, 1, 1], [-.5, .2, .5, .2]], [[0, -1, 0, 1], [-.8, -.3, 0, .3, .8, -.3]], [[-.8, -1, .8, 1], [.8, -1, 0, 0]], [[-.7, -1, -.7, 1, .7, 1], [-.7, 0, .4, -.4]], [[0, -1, .8, 0, 0, 1, -.8, 0, 0, -1]], [[-.8, -.8, .8, -.8], [0, -.8, 0, 1], [-.5, .4, .5, .4]], [[-.8, 1, -.2, -1, .3, .4, .9, -1]]];
    k.behind({ tint: "#a98be0", wash: .14, halo: "#eadbff", haloA: .22, shine: ["#b98bff", 1, "#fff0cc"], ink: "#8a55d6", inkA: .7, res: 1,
      near: (x) => k.halos(x, (x, m) => { x.rotate(-.06); x.scale(.044, .044); x.lineCap = x.lineJoin = "round"; const gold = x.createLinearGradient(0, -48, 0, 40); gold.addColorStop(0, "#fff3c4"); gold.addColorStop(1, "#ffe19a"); x.strokeStyle = x.fillStyle = gold;
        const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }, line = (a, r0, r1, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.stroke(); };
        ring(36, .85); ring(34.2, .35); ring(27, .75); ring(25.4, .35);
        for (let i = 0; i < 72; i++) line(i / 72 * TAU, 34.2, i % 3 ? 33.2 : 32, .3);
        x.save(); x.rotate(t * .03 * (m % 2 ? -1 : 1)); for (let i = 0; i < 24; i++) { if (i % 6 === 0) continue; x.save(); x.rotate(i / 24 * TAU); x.translate(0, -29.7); x.scale(1.15, 1.35); x.lineWidth = .42; for (const l of SIGN[i % 7]) { x.beginPath(); for (let j = 0; j < l.length; j += 2) j ? x.lineTo(l[j], l[j + 1]) : x.moveTo(l[j], l[j + 1]); x.stroke(); } x.restore(); } x.restore();
        for (let i = 0; i < 48; i++) if (i % 6) line(i / 48 * TAU, 37.4, i % 2 ? 39.4 : 42.5, i % 2 ? .35 : .5);
        for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * TAU); const big = i % 2 === 0, r = big ? 52 : 45, w = big ? 2.9 : 2; x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(w * .3, -38 - (r - 38) * .35, w, -38); x.lineTo(0, -35); x.lineTo(-w, -38); x.quadraticCurveTo(-w * .3, -38 - (r - 38) * .35, 0, -r); x.fill(); if (big) { x.lineWidth = .5; x.beginPath(); x.moveTo(-3.6, -39.4); x.quadraticCurveTo(-3.4, -42.6, -.9, -42.4); x.moveTo(3.6, -39.4); x.quadraticCurveTo(3.4, -42.6, .9, -42.4); x.stroke(); x.save(); x.translate(0, -30.4); x.scale(.75, 1); starPath(x, 3.3, .3); x.fill(); x.restore(); } x.restore(); }
        for (let i = -4; i <= 4; i++) { x.save(); x.rotate(i * .19); const h = i % 2 ? 2.4 : 4.4; x.beginPath(); x.moveTo(0, -24.4 + h); x.lineTo(.75, -24.6); x.lineTo(0, -25.4); x.lineTo(-.75, -24.6); x.fill(); x.restore(); } }) });
    k.frame({ glow: .12 }); } },

/* ---------- cool: recorded by a machine ---------- */
{ id: "black-and-white", set: "cool", name: "Black and white", look: "A clean black and white photo with deep blacks and bright skin. Nothing else.", pose: "Laugh at something off camera.",
  draw(k) { k.develop({ con: .4, sat: 0, clear: .35, fade: 5, bright: .74, grain: 6, room: { dim: .94, blur: 0 } });
    k.frame(); } },
{ id: "old-tv", set: "cool", name: "Old TV", look: "A faded colour film on a small old television. Plum shadows, rich reds, creamy skin, big soft pixels and clear scanlines.", pose: "Look straight into the camera with your fingertips together, like the opening shot of a film.",
  draw(k) { const { c, u, box } = k; k.develop({ map: ["#21122a", "#47263f", "#86504c", "#c88f70", "#efcba0", "#fff2d2"], mapMix: .5, con: .2, sat: .85, bright: .7, fade: 30, grain: 7, room: { dim: .92 } });
    // the scanlines of the set, thin enough to keep eyes and mouths clear
    k.inside(() => { const st = Math.max(3, u * 1.25); c.fillStyle = "rgba(28,8,30,.17)"; for (let y = box.y; y < box.y + box.h; y += st) c.fillRect(box.x, y, box.w, st * .45); });
    k.frame({ glow: .26 }); } },
{ id: "glitch", set: "cool", name: "Glitch", look: "A paused video. Colours split apart toward the edges while the face stays sharp.", pose: "Hold completely still, as if someone pressed pause.",
  draw(k) { const { c, u, t, box } = k, line = .79 + .03 * Math.sin(t * .7), b = Math.floor(t * 6); k.develop({ con: .18, sat: .75, tones: ["#2a2c8c", "#d8fff4", .3], mids: ["#7fa6d8", .1], fade: 9, bright: .74, room: { blur: 0 }, shift: (x, y) => { const j = Math.abs(y - line) < .018 ? (rnd(Math.floor(y * 140) + b) - .5) * .09 : 0; return [.0095 + j, -.0095 + j]; }, split: [.0095, line, b % 97, 0] });
    k.inside(() => { const st = Math.max(3, u * 1.1); c.fillStyle = "rgba(16,12,52,.09)"; for (let y = box.y; y < box.y + box.h; y += st) c.fillRect(box.x, y, box.w, st * .42); });
    k.frame(); } },

/* ---------- interesting: moody selfie filters, and comic print ---------- */
{ id: "dizzy", set: "interesting", name: "Dizzy", look: "Sickly green-gold light, deep shadows and smooth skin. The room sways and doubles while your stare stays locked.", pose: "Chin down, eyes up, no smile.",
  draw(k) { const { c, u, t, box } = k; k.develop({ map: ["#0a130b", "#2c3d26", "#7d8a52", "#c5c988", "#f4f2c0", "#fffde6"], mapMix: .52, con: .26, sat: .85, bright: .7, fade: 14, grain: 5, room: { dim: .9, blur: 0 } });
    // everything sways and doubles a little; the sharp picture stays underneath, so the stare holds
    const dx = Math.sin(t * 1.1) * u * 2.6, dy = Math.cos(t * .8) * u * 1.4;
    if (k.src.lite) k.inside(() => { c.globalAlpha = .16; k.put(k.pic, dx, dy); c.globalAlpha = .14; k.put(k.pic, -dx, -dy); }); else {
    const o = size(tmp(), k.pic.width, k.pic.height); o.x.drawImage(blur(k.pic, k.pic.width, k.pic.height), 0, 0, o.c.width, o.c.height); o.x.globalAlpha = .5; o.x.drawImage(k.pic, 0, 0);
    // less of the doubling on people, or teeth and eyes turn into a mesh
    o.x.globalAlpha = .7; o.x.globalCompositeOperation = "destination-out"; o.x.drawImage(k.person(), 0, 0, o.c.width, o.c.height);
    k.inside(() => { for (const m of [-1, 1]) { c.globalAlpha = .3; k.put(o.c, dx * m, dy * m); } c.globalAlpha = 1; }); }
    k.sculpt("#fffbd0", "#0b1a0c", .35); k.inside(() => k.fill(k.ring("#0a140a", 1, 40, 100), "multiply", .45));
    k.frame(); } },
{ id: "cat-doodle", set: "interesting", name: "Cat doodle", look: "A dim bedroom selfie with cat ears, cheeks and whiskers drawn on in white pen. Everyone gets their own, fitted to their face.", pose: "Tilt your head back a little and look bored.",
  draw(k) { const { c } = k; k.develop({ con: .28, sat: .8, sharp: 1, tones: ["#4a2f6b", "#ffdcd2", .34], mids: ["#c89ab0", .16], fade: 8, bright: .69, grain: 4, room: { dim: .86, blur: 0 } }); k.sculpt("#fff0ea", "#1c1428", .32);
    // measured from fkyl's example: across in half face widths (each side has its own), up and down in eye-to-mouth distances
    const all = k.fits(); k.pen((x) => { for (const f of all) { x.save();
      // stay on this person's side: never reach further than a third of the way to the next face
      const W = [f.wl, f.wr], reach = [9, 9]; for (const o of all) if (o !== f) { const dx = (o.x - f.x) * f.cos + (o.y - f.y) * f.sin, s = dx > 0 ? 1 : 0, gap = Math.abs(dx) - W[s] - (s ? o.wl : o.wr); reach[s] = Math.min(reach[s], Math.max(.9, 1 + gap * .3 / W[s])); }
      const X = (v) => { const s = v > 0 ? 1 : 0; return Math.sign(v) * Math.min(Math.abs(v), reach[s]) * W[s]; }, Y = (v) => v * f.d;
      x.translate(f.x, f.y); x.rotate(Math.atan2(f.sin, f.cos)); x.lineCap = x.lineJoin = "round";
      const line = (w, al, fn) => { for (const [m, a] of [[2.6, .14], [1, 1]]) { x.lineWidth = f.d * w * m; x.strokeStyle = `rgba(255,255,255,${al * a})`; x.beginPath(); fn(); x.stroke(); } }, M = (a, b) => x.moveTo(X(a), Y(b)), L = (a, b) => x.lineTo(X(a), Y(b)), Q = (a, b, p, q) => x.quadraticCurveTo(X(a), Y(b), X(p), Y(q));
      const seen = W.map((w) => w > f.d * .5); // the far cheek of a face turned sideways can't be seen
      line(.085, 1, () => { M(-1.2, -.6); Q(-1.2, -.95, -.98, -1.12); Q(-.8, -1.02, -.62, -.88); Q(0, -.93, .55, -.9); Q(.75, -1.04, .94, -1.13); Q(1.18, -1, 1.2, -.58); });
      line(.07, 1, () => { M(-.34, -1.78); Q(-.32, -1.45, -.25, -1.25); M(.42, -1.9); Q(.42, -1.5, .36, -1.22); M(-.6, -1.47); Q(0, -1.52, .68, -1.46); });
      [-1, 1].forEach((s, i) => { if (!seen[i]) return; line(.085, 1, () => { M(s * 1.17, -.08); Q(s * 1.24, .82, s * .72, 1.06); });
        const out = Math.min(1.55, reach[i]), inn = out - .46; line(.055, .85, () => { M(s * out, .43); L(s * inn, .46); M(s * out, .82); L(s * inn, .62); }); });
      if (reach[0] > 2.2 && seen[0] && f.x - f.wl * 2.2 > k.box.x) line(.07, 1, () => { M(-2.02, -.22); Q(-1.98, 0, -2, .24); M(-2.12, -.2); Q(-1.58, -.34, -1.68, .02); Q(-1.75, .26, -2, .24); });
      x.restore(); } });
    k.frame(); } },
{ id: "ascii-art", set: "interesting", name: "ASCII art", look: "The whole picture is typed out in letters and symbols on a dark screen, you included. People glow in their own colours while the room stays dim.", pose: "Come in close and hold a big, clear expression.",
  draw(k) { const { c, box } = k, cols = 100;
    if (k.src.quick && k.develop({ ascii: box.w / cols, bright: .62, con: 0 })) return k.frame({ glow: 0 });      // typed out by the graphics card
    const { w, h, a, Y, A } = k.tone(cols * 2), cw = box.w / cols, ch = cw * 1.5, rows = Math.ceil(box.h / ch), ramp = " .,:;~=+*xoa#%@";
    const who = size(cv(true), w, h); who.x.drawImage(k.person(), 0, 0, w, h); const P = who.x.getImageData(0, 0, w, h).data;
    k.inside(() => k.fill("#060b0a", "source-over", 1));
    k.pen((x) => { x.font = `700 ${cw * 1.85}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`; x.textAlign = "center"; x.textBaseline = "middle";
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { let v = 0, n = 0, R = 0, G = 0, B = 0, p = 0; const y0 = r * ch / box.h * h | 0, y1 = Math.min(h, Math.max(y0 + 1, (r + 1) * ch / box.h * h | 0)); for (let y = y0; y < y1; y++) for (let i = 0; i < 2; i++) { const j = y * w + Math.min(w - 1, q * 2 + i); v += Y[j] + (Y[j] - A[j]) * .9; R += a[j * 4]; G += a[j * 4 + 1]; B += a[j * 4 + 2]; p += P[j * 4 + 3] / 255; n++; } if (!n) continue; v = clamp(v / n, 0, 1); p /= n;
        // eyes, brows and mouths need the dark end, so people get more contrast; the room is held back
        const t = lerp(v * .6, Math.pow(v, .85), p), g = ramp[Math.min(ramp.length - 1, t * ramp.length | 0)], m = (R * .3 + G * .59 + B * .11) / n || 1, z = (s, to) => clamp(lerp(m, s / n, 1.3) / m * to, 0, 255) | 0, ink = (to) => `rgb(${z(R, to)},${z(G, to)},${z(B, to)})`, X = box.x + q * cw, y = box.y + r * ch;
        // a dark tint of the same colour under each character, like the glow of a screen, keeps faces readable
        x.fillStyle = ink(t * lerp(34, 105, p)); x.fillRect(X, y, cw + .6, ch + .6); if (g === " ") continue; x.fillStyle = ink(lerp(lerp(40, 85, p), lerp(210, 275, p), t)); x.fillText(g, X + cw / 2, y + ch / 2); } });
    k.frame({ glow: 0 }); } },
{ id: "vintage-booth", set: "interesting", name: "Vintage booth", look: "A strip from an old chemical photobooth. Faded brown-black and cream, a soft glow on the skin and fine streaks down the paper.", pose: "Drop one shoulder toward the camera, tilt your head and part your lips.",
  draw(k) { const { c, u } = k; k.develop({ map: ["#150c07", "#35241a", "#6b5748", "#9c8a7a", "#cfc2b3", "#f8f2e6"], con: .3, sat: 0, clear: .35, fade: 22, bright: .72, grain: 10, room: { dim: .92 } }); k.sculpt("#fff6e8", "#160b05", .25); k.inside(() => k.fill(k.ring("#3a2a1e", 1, 45, 105), "multiply", .5));
    // the paper: fine streaks that run straight down and fade in and out, then a few hairline scratches and specks. Nothing moves
    paper ||= (() => { const w = 420, h = 75, o = size(cv(), w, h); const d = o.x.createImageData(w, h), a = d.data; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const j = y / 15, n = j | 0, f = j - n, s = lerp(grain(x * 31 + n * 977), grain(x * 31 + (n + 1) * 977), f * f * (3 - 2 * f)), i = (y * w + x) * 4; a[i] = a[i + 1] = a[i + 2] = s * 255; a[i + 3] = 255; } o.x.putImageData(d, 0, 0); return o.c; })();
    k.inside(() => { c.globalCompositeOperation = "soft-light"; c.globalAlpha = .16; k.put(paper); c.globalCompositeOperation = "source-over"; c.fillStyle = c.strokeStyle = "#f3e9d8"; c.lineCap = "round";
      for (let i = 0; i < 9; i++) { const x = .05 + rnd(i + 3) * .9, y = rnd(i + 20) * .7, p = k.at(x, y), q = k.at(x + (rnd(i + 50) - .5) * .008, y + .08 + rnd(i + 70) * .2); c.globalAlpha = .14 + rnd(i + 9) * .16; c.lineWidth = u * .16; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
      for (let i = 0; i < 24; i++) { const p = k.at(rnd(i + 130), rnd(i + 700)); c.globalAlpha = .2 + rnd(i + 7) * .3; c.beginPath(); c.arc(p.x, p.y, u * (.1 + rnd(i + 90) * .16), 0, TAU); c.fill(); } c.globalAlpha = 1; });
    k.frame(); } },
{ id: "big-pixels", set: "interesting", name: "Big pixels", look: "The whole picture breaks into big square blocks of colour. Up close it's a mosaic, from across the room it's you.", pose: "Make a bold shape with your arms, because small details disappear.",
  draw(k) { const { c, box } = k; k.develop({ blocks: true, con: .2, sat: 1.05, bright: .73, fade: 6, room: { dim: .94, sat: .9, blur: 0 } });
    const nx = 38, s = box.w / nx, ny = Math.ceil(box.h / s), full = size(tmp(), nx * 8, ny * 8); full.x.drawImage(k.pic, 0, 0, k.pic.width, k.pic.height, 0, 0, nx * 8, box.h / s * 8); const t = blurTo(full.c, 0, 0, nx * 8, ny * 8, nx, ny);
    const blocks = (x) => { x.imageSmoothingEnabled = false; x.drawImage(t, box.x, box.y, nx * s, ny * s); x.imageSmoothingEnabled = true; }; k.inside(() => blocks(c)); k.pen(blocks); // again on top, so the edges of the blocks stay sharp
    k.frame({ glow: 0 }); } },
{ id: "comic", set: "interesting", name: "Comic print", look: "The photo printed as ink dots on warm paper, with only a blush of colour left.", pose: "Go for one big clear expression.",
  draw(k) { const { c, u, box } = k; k.develop({ con: .32, sat: 1.05, bright: .74, clear: .5, sharp: 2, steps: 5, tones: ["#3a2470", "#fff0c8", .4], room: { blur: 0 }, dots: u * 1.12 });
    if (k.byCard) return k.frame();                     // the graphics card has already put the dots in
    // the ink: dots over the whole page, bigger where it is darker. They are smaller and lighter on people, so faces read
    if (k.pic !== work.c) { size(work, 480, 480 * box.h / box.w); work.x.drawImage(k.pic, 0, 0, work.c.width, work.c.height); }
    const d = work.x.getImageData(0, 0, work.c.width, work.c.height), { width: w, height: h, data: a } = d, st = u * 1.12, r = .5, C = Math.cos(r), S = Math.sin(r), n = Math.ceil(Math.hypot(box.w, box.h) / st / 2), who = size(cv(true), w, h); who.x.drawImage(k.person(), 0, 0, w, h); const P = who.x.getImageData(0, 0, w, h).data;
    k.inside(() => { k.fill("#fff0cf", "multiply", .6); c.fillStyle = "#2a1f4a"; for (const on of [0, 1]) { c.globalAlpha = on ? .42 : .8; c.beginPath(); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = box.w / 2 + (i * C - j * S) * st, y = box.h / 2 + (i * S + j * C) * st, X = x / box.w * w | 0, Y = y / box.h * h | 0; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const p = (Y * w + X) * 4; if ((P[p + 3] > 128 ? 1 : 0) !== on) continue; const v = 1 - (a[p] * .3 + a[p + 1] * .59 + a[p + 2] * .11) / 255, z = st * .5 * Math.sqrt(clamp((v - .14) * 1.1, 0, 1)); if (z > st * .08) { c.moveTo(box.x + x + z, box.y + y); c.arc(box.x + x, box.y + y, z, 0, TAU); } } c.fill(); } });
    k.frame(); } },
];

export { FRAMES, kit };
