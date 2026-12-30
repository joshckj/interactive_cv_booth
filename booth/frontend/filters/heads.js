/* Finds every head in a picture, whichever way it is turned, from MediaPipe's selfie_multiclass segmenter.
   Face detectors look for two eyes and a mouth, so they lose people who turn sideways. This looks for a patch of
   face skin plus the hair around it, which is still there in full profile.
   findHeads(face, hair, w, h) takes the two confidence maps (0 to 1, w x h) and returns, biggest first,
     {x, y, r, top, turn}: centre and radius of the head and top of the head, 0 to 1 of the width (x, r) and height (y).
     turn is -1 facing left, 0 facing the camera, 1 facing right.
   aspect is picture width / height, needed because the maps are square. */
function findHeads(face, hair, w, h, aspect = 1) {
  const n = w * h, id = new Int16Array(n), q = new Int32Array(n), ky = 1 / aspect * w / h, seeds = []; // ky: one row measured in columns
  for (let s = 0; s < n; s++) { if (id[s] || face[s] < .5) continue; const k = seeds.length + 1, b = { k, a: 0, sx: 0, sy: 0, x0: w, x1: 0, y0: h, y1: 0 }; let i = 0, e = 0; q[e++] = s; id[s] = k;
    while (i < e) { const p = q[i++], x = p % w, y = p / w | 0; b.a++; b.sx += x; b.sy += y; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const m = Y * w + X; if (!id[m] && face[m] >= .5) { id[m] = k; q[e++] = m; } } }
    seeds.push(b); }
  // glasses, a fringe or a hand can cut one face into pieces: join two pieces when together they have the shape of one face
  const joined = (a, b) => { const A = Math.max((a.y1 - a.y0) * ky, a.x1 - a.x0), B = Math.max((b.y1 - b.y0) * ky, b.x1 - b.x0), W = Math.max(a.x1, b.x1) - Math.min(a.x0, b.x0) + 1, H = (Math.max(a.y1, b.y1) - Math.min(a.y0, b.y0) + 1) * ky, gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gy = (Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1)) * ky, L = Math.max(A, B); return Math.max(gx, gy) < L * .3 && H / W > .85 && H / W < 2.1 && Math.max(W, H) < L * 1.9; };
  for (let i = 0; i < seeds.length; i++) for (let j = i + 1; j < seeds.length; j++) if (seeds[i].a > n * .0004 && seeds[j].a > n * .0004 && joined(seeds[i], seeds[j])) { const a = seeds[i], b = seeds[j]; a.a += b.a; a.sx += b.sx; a.sy += b.sy; a.x0 = Math.min(a.x0, b.x0); a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); seeds.splice(j, 1); i = -1; break; }
  // drop specks: a face has to be a fair size on its own and next to the biggest one
  const big = Math.max(0, ...seeds.map((b) => b.a)), keep = seeds.filter((b) => b.a > n * .0012 && b.a > big * .12 && (b.y1 - b.y0) * ky > 5).map((b) => ({ ...b, fx: b.sx / b.a, fy: b.sy / b.a, fh: (b.y1 - b.y0 + 1) * ky, fw: b.x1 - b.x0 + 1 }));
  // hair belongs to the nearest face; long hair below the chin is not part of the head
  for (const b of keep) { b.size = Math.max(b.fh, b.fw); b.hx0 = b.x0; b.hx1 = b.x1; b.hy0 = b.y0; b.n = 0; b.cols = new Int32Array(w); b.rows = new Int32Array(h); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (hair[y * w + x] < .5) continue; let best = null, bd = 1e9; for (const b of keep) { const d = Math.hypot(x - b.fx, (y - b.fy) * ky) / b.size; if (d < bd) { bd = d; best = b; } } if (best && bd < 1.25 && y < best.y1 - (best.y1 - best.y0) * .15) { best.cols[x]++; best.rows[y]++; best.n++; } }
  for (const b of keep) { const need = Math.max(2, b.size * .08); for (let x = 0; x < w; x++) if (b.cols[x] * ky >= need) { b.hx0 = Math.min(b.hx0, x); b.hx1 = Math.max(b.hx1, x); } for (let y = 0; y < h; y++) if (b.rows[y] >= need) { b.hy0 = Math.min(b.hy0, y); break; } }
  return keep.sort((a, b) => b.a - a.a).map((b) => { const hw = (b.hx1 - b.hx0 + 1) / 2, hh = (b.y1 - b.hy0 + 1) * ky / 2, x = (b.hx0 + b.hx1 + 1) / 2, y = (b.hy0 + b.y1 + 1) / 2, off = (b.fx + .5 - x) / hw, r = (hw + hh) / 2;
    return { x: x / w, y: y / h, r: r / w, top: { x: x / w, y: b.hy0 / h }, turn: Math.abs(off) < .14 ? 0 : Math.max(-1, Math.min(1, off / .42)) }; });
}
/* Keeps each ring on the same person from one video frame to the next: matches by nearest head, glides instead of
   jumping, and holds on for a moment when a head is lost. Call follow(findHeads(...), seconds) every frame. */
function headTracker(hold = .5, ease = 12) {
  let list = [], next = 1, last = null;
  return (found, now) => { const dt = last === null ? 0 : Math.max(0, now - last), k = 1 - Math.exp(-ease * dt), free = new Set(found), mix = (a, b) => a + (b - a) * k; last = now;
    const pairs = []; for (const t of list) for (const f of found) { const d = Math.hypot(t.x - f.x, t.y - f.y); if (d < Math.max(t.r, f.r) * 1.6) pairs.push([d, t, f]); } pairs.sort((a, b) => a[0] - b[0]); const done = new Set();
    for (const [, t, f] of pairs) { if (done.has(t) || !free.has(f)) continue; done.add(t); free.delete(f); t.x = mix(t.x, f.x); t.y = mix(t.y, f.y); t.r = mix(t.r, f.r); t.turn = mix(t.turn, f.turn); t.top = { x: mix(t.top.x, f.top.x), y: mix(t.top.y, f.top.y) }; t.seen = now; }
    for (const f of free) list.push({ ...f, id: next++, seen: now }); list = list.filter((t) => now - t.seen <= hold); return list.map((t) => ({ ...t })); };
}
/* Where the eyes, mouth and cheeks are, for drawings that have to sit on the face itself (Cat doodle). landmarker is
   MediaPipe's FaceLandmarker. It is shown one enlarged head at a time, which also finds small and sideways faces and
   keeps two people apart. Returns, for each head from findHeads, [left eye, right eye, mouth, left cheek, right cheek]
   as picture pixels {x, y}, or null when the face can't be read (frames.js then works from the head circle). */
function fitFaces(landmarker, pic, heads) {
  const w = pic.width, h = pic.height, S = 320, c = new OffscreenCanvas(S, S), x = c.getContext("2d");
  return heads.map((o) => { const X = o.x * w, Y = o.y * h, R = o.r * w;
    for (const m of [1.3, 1.8, 2.6]) { const z = S / 2 / (R * m); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.setTransform(z, 0, 0, z, S / 2 - X * z, S / 2 - Y * z); x.drawImage(pic, 0, 0);
      const l = landmarker.detect(c).faceLandmarks[0]; if (!l) continue; const at = (i) => ({ x: (l[i].x * S - S / 2) / z + X, y: (l[i].y * S - S / 2) / z + Y }), nose = at(1);
      const mine = heads.every((e) => e === o || Math.hypot(nose.x - X, nose.y - Y) < Math.hypot(nose.x - e.x * w, nose.y - e.y * h)); if (mine && Math.hypot(nose.x - X, nose.y - Y) < R * 1.15) return [33, 263, 13, 234, 454].map(at); }
    return null; });
}
globalThis.headTracker = headTracker; globalThis.findHeads = findHeads; globalThis.fitFaces = fitFaces; // loaded by both a page module and a classic worker
