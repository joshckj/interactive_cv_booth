/* The object each look sits in: a desktop window, a CD case, a strip of film and so on, like the frames of a retro booth.
   They are plain shapes, drawn last and always at the full size of the view, so the trim stays crisp even when the live
   picture inside is a little softer. All designs are made up; no real brands.
   Nothing here or in the looks may touch the picture outside the frame (fkyl): only the white line and its corner dots
   lie on the edge. */
const TAU = Math.PI * 2;
const FONT = "DotGothic16, ui-monospace, Menlo, Consolas, monospace";
// every object has the lettering it would really have, so the 12 don't all look like the same card (files next to this one, see style.css)
const SERIF = "Cinzel, Georgia, serif", BADGE = "Yellowtail, cursive", PEN = '"Patrick Hand", "Comic Sans MS", cursive', LOUD = "Bangers, Impact, sans-serif", ROUND = '"Cherry Bomb One", "Arial Rounded MT Bold", sans-serif';
export const trimFonts = () => Promise.all([FONT, `700 ${SERIF}`, BADGE, PEN, LOUD, ROUND].map((f) => document.fonts?.load(f.startsWith("700 ") ? `700 16px ${f.slice(4)}` : `16px ${f}`))).catch(() => {});
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* A flat drawing board in the frame q. Sizes are in units of about 1/100 of the frame's average side: x runs from 0 to b.w and
   y from 0 to b.h, whatever shape the hands make. Near a side, x and y are the real distance to that side. So a bar is equally
   thick all along and nothing gets smaller toward a short side: the shape is free, but it never looks tilted in depth (fkyl). */
function board(c, q, date) {
  const len = q.map((p, i) => Math.hypot(q[(i + 1) % 4].x - p.x, q[(i + 1) % 4].y - p.y)), W = (len[0] + len[2]) / 2, H = (len[1] + len[3]) / 2;
  const lowW = Math.min(len[0], len[2]), lowH = Math.min(len[1], len[3]), even = Math.min((W + H) / 200, W / 62, H / 46);
  const v = Math.max(0.5, Math.min(even, Math.max(even * 0.55, Math.min(lowW / 50, lowH / 30)))), b = { c, q, v, w: W / v, h: H / v, date, fine: v > 2.2 };   // smaller trim when a side is short, so it still fits. fine: big enough on screen for small print
  // each side as a line: how far a point lies inside it, in pixels, is x * a + y * b + k
  const sides = q.map((p, i) => { const n = q[(i + 1) % 4], l = len[i] || 1, a = -(n.y - p.y) / l, d = (n.x - p.x) / l; return [a, d, -(a * p.x + d * p.y)]; });
  const sine = Math.min(...q.map((p, i) => { const o = q[(i + 3) % 4], n = q[(i + 1) % 4]; return ((p.x - o.x) * (n.y - p.y) - (p.y - o.y) * (n.x - p.x)) / ((len[(i + 3) % 4] * len[i]) || 1); }));
  const unit = (z) => Math.min(1, Math.max(0, z)), loose = Math.max(unit((26 - lowH / v) / 10), unit((26 - lowW / v) / 10), unit((0.4 - sine) / 0.2));   // a wedge or a dent has no room for even bars: stretch them there
  // the line at x (or y) of the board: even with the near side for the first 16 units, turning to the far one through the middle
  const line = (near, far, z, size) => { const edge = Math.min(0.3, 16 / size), s = unit((z / size - edge) / (1 - 2 * edge)), m = s * s * (3 - 2 * s); return [near[0] * (1 - m) - far[0] * m, near[1] * (1 - m) - far[1] * m, (near[2] - z * v) * (1 - m) - (far[2] - (size - z) * v) * m]; };
  const at = b.at = (x, y) => {
    const s = x / b.w, t = y / b.h, m = (k) => (q[0][k] * (1 - s) + q[1][k] * s) * (1 - t) + (q[3][k] * (1 - s) + q[2][k] * s) * t, soft = { x: m("x"), y: m("y") };
    if (loose === 1) return soft;
    const e = line(sides[3], sides[1], x, b.w), f = line(sides[0], sides[2], y, b.h), det = e[0] * f[1] - e[1] * f[0];
    if (Math.abs(det) < 0.05) return soft;
    const px = (e[1] * f[2] - f[1] * e[2]) / det, py = (f[0] * e[2] - e[0] * f[2]) / det;
    return { x: px + (soft.x - px) * loose, y: py + (soft.y - py) * loose };
  };
  const path = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
  b.shape = (pts, fill, alpha = 1) => { path(pts.map(([x, y]) => at(x, y))); c.globalAlpha = alpha; c.fillStyle = fill; c.fill(); c.globalAlpha = 1; };
  b.rect = (x, y, w, h, fill, alpha) => b.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, alpha);
  // many boxes [x, y, w, h] or dots [x, y, r] of one colour in one go, which is much quicker than one by one
  b.rects = (list, fill) => { c.beginPath(); for (const [x, y, w, h] of list) { [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([i, j], n) => { const p = at(i, j); n ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath(); } c.fillStyle = fill; c.fill(); };
  b.dots = (list, fill) => { c.beginPath(); for (const [x, y, r] of list) { const p = at(x, y); c.moveTo(p.x + r * v, p.y); c.arc(p.x, p.y, r * v, 0, TAU); } c.fillStyle = fill; c.fill(); };
  b.line = (pts, col, width = 0.4, alpha = 1, close = false) => { c.beginPath(); pts.forEach(([x, y], i) => { const p = at(x, y); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); if (close) c.closePath(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = Math.max(1, width * v); c.lineJoin = c.lineCap = "round"; c.stroke(); c.globalAlpha = 1; };
  b.box = (x, y, w, h, col, width, alpha) => b.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, width, alpha, true);
  // left to right colour change
  b.fade = (x0, x1, y, ...cols) => { const p = at(x0, y), r = at(x1, y), g = c.createLinearGradient(p.x, p.y, r.x, r.y); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };
  // the same from top to bottom
  b.down = (y0, y1, ...cols) => { const p = at(b.w / 2, y0), r = at(b.w / 2, y1), g = c.createLinearGradient(p.x, p.y, r.x, r.y); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };
  // fill everything between the edge of the frame and the opening pts. deep: how much shade the object throws on the picture, so it looks set in
  b.around = (pts, fill, deep = 0) => {
    const p = pts.map(([x, y]) => at(x, y)), open = () => { p.forEach((o, i) => (i ? c.lineTo(o.x, o.y) : c.moveTo(o.x, o.y))); c.closePath(); };
    if (deep) { c.lineJoin = "round"; c.strokeStyle = "#0b0a1a"; c.globalAlpha = 0.045 * deep; for (const z of [6.4, 5.5, 4.6, 3.8, 3, 2.2, 1.5, 0.9]) { c.beginPath(); open(); c.lineWidth = z * v; c.stroke(); } c.globalAlpha = 1; }
    c.beginPath(); q.forEach((o, i) => (i ? c.lineTo(o.x, o.y) : c.moveTo(o.x, o.y))); c.closePath(); open(); c.fillStyle = fill; c.fill("evenodd"); return pts;
  };
  // a border all the way round: how much it covers on the left, top, right and bottom. round softens the inner corners
  b.mat = (l, t, r, d, fill, round = 0, deep = 0) => {
    const x0 = l, y0 = t, x1 = b.w - r, y1 = b.h - d, pts = [];
    if (round) for (const [cx, cy, a] of [[x0 + round, y0 + round, 2], [x1 - round, y0 + round, 3], [x1 - round, y1 - round, 0], [x0 + round, y1 - round, 1]]) for (let i = 0; i <= 6; i++) { const z = (a + i / 6) * TAU / 4; pts.push([cx + Math.cos(z) * round, cy + Math.sin(z) * round]); }
    else pts.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
    return b.around(pts, fill, deep);
  };
  // draw something small at a point, turned with the side it belongs to but never slanted; turn is in quarter turns
  b.on = (x, y, fn, turn = 0) => {
    const o = at(x, y), r = turn % 2 ? at(x, y + 1) : at(x + 1, y), z = Math.atan2(r.y - o.y, r.x - o.x) - (turn % 2 ? TAU / 4 : 0);
    c.save(); c.translate(o.x, o.y); c.rotate(z + (turn * TAU) / 4); c.scale(v, v); fn(c); c.restore();
  };
  // most: the widest it may get, it is set smaller to fit. rim: [colour, width] of a line around the letters
  b.text = (x, y, s, size, col, { align = "left", bold = false, turn = 0, alpha = 1, font = FONT, most = 0, rim = null, tilt = 0 } = {}) => b.on(x, y, () => {
    c.font = font === SERIF ? `700 10px ${font}` : `10px ${font}`; if (tilt) c.rotate(tilt); let z = size / 10; if (most) z = Math.min(z, most / (c.measureText(s).width || 1)); c.scale(z, z);
    c.globalAlpha = alpha; c.fillStyle = c.strokeStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.lineJoin = "round";
    if (rim) { c.strokeStyle = rim[0]; c.lineWidth = rim[1] * 2 / z; c.strokeText(s, 0, 0.4); }
    c.fillText(s, 0, 0.4); if (bold) { c.lineWidth = 0.55; c.strokeText(s, 0, 0.4); }
  }, turn);
  b.dot = (x, y, r, fill) => b.on(x, y, () => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); });
  // a raised button, light from the top left
  b.button = (x, y, w, h, face, hi, lo) => { b.rect(x, y, w, h, lo); b.rect(x, y, w - 0.4, h - 0.4, hi); b.rect(x + 0.4, y + 0.4, w - 0.8, h - 0.8, face); };
  return b;
}
const star = (c, r, w = 0.3) => { c.beginPath(); for (let i = 0; i < 4; i++) { const A = i * TAU / 4, B = A + TAU / 8, D = A + TAU / 4; c.lineTo(Math.cos(A) * r, Math.sin(A) * r); c.quadraticCurveTo(Math.cos(B) * w * r, Math.sin(B) * w * r, Math.cos(D) * r, Math.sin(D) * r); } c.fill(); };
const petal = (c, r) => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.75, -r * 0.25, r * 0.5, r * 0.55, 0, r); c.bezierCurveTo(-r * 0.5, r * 0.55, -r * 0.75, -r * 0.25, 0, -r); c.fill(); };
const bitmap = (b, x, y, z, rows, col) => b.rects(rows.flatMap((row, j) => [...row].flatMap((on, i) => (on === " " ? [] : [[x + i * z, y + j * z, z * 1.04, z * 1.04]]))), col);

const HEART = [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "];
const leaf = (c, x, y, turn, r, col) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.45, -r * 0.5, 0, -r); c.quadraticCurveTo(-r * 0.45, -r * 0.5, 0, 0); c.fill(); c.restore(); };
const flower = (c, x, y, r, col, heart = "#f4cf5a") => { c.save(); c.translate(x, y); c.fillStyle = col; for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.translate(0, -r * 0.55); petal(c, r * 0.55); c.restore(); } c.fillStyle = heart; c.beginPath(); c.arc(0, 0, r * 0.28, 0, TAU); c.fill(); c.restore(); };
// black bars like on a price label, w wide and h high
const bars = (c, w, h, col) => { c.fillStyle = col; for (let x = 0, i = 0; x < w; i++) { const z = 0.25 + rnd(i) * 0.55; c.fillRect(x, 0, Math.min(z, w - x), h); x += z + 0.25 + rnd(i + 40) * 0.4; } };

const TRIMS = {
  // a desktop window
  "starlight": (b) => {
    const { w, h } = b; b.mat(2.2, 9.4, 2.2, 7.8, b.down(0, h, "#eaf2ff", "#c3d7f8"), 0, 0.8);
    b.line([[0.9, h - 0.9], [0.9, 0.9], [w - 0.9, 0.9]], "#ffffff", 0.5); b.line([[w - 0.9, 1], [w - 0.9, h - 0.9], [1, h - 0.9]], "#86a5df", 0.5);
    b.line([[2.2, h - 7.8], [2.2, 9.4], [w - 2.2, 9.4]], "#6286cc", 0.45); b.line([[w - 2.2, 9.6], [w - 2.2, h - 7.8], [2.4, h - 7.8]], "#ffffff", 0.45);
    b.rect(1.9, 1.9, w - 3.8, 6.4, b.fade(0, w, 4, "#1f4fc0", "#4d8bee", "#a9cfff")); b.rect(1.9, 1.9, w - 3.8, 2.6, "#ffffff", 0.2); b.rect(1.9, 7.7, w - 3.8, 0.6, "#123a94", 0.35);
    b.on(5.4, 5.1, (c) => { c.fillStyle = "#fff"; c.scale(0.75, 1); star(c, 2.6, 0.36); }); b.text(9, 5.5, "starlight.exe", 4, "#123a94", { alpha: 0.55 }); b.text(8.7, 5.1, "starlight.exe", 4, "#ffffff", { bold: true });
    for (let i = 0; i < 3; i++) { const x = w - 17.4 + i * 5.1, ink = i === 2 ? "#ffffff" : "#1d3f8f"; b.button(x, 2.8, 4.6, 4.6, i === 2 ? "#f0769b" : "#dbe7fb", i === 2 ? "#ffc4d6" : "#ffffff", i === 2 ? "#a83b61" : "#6d8cc9"); if (i === 0) b.line([[x + 1.2, 6], [x + 3, 6]], ink, 0.5); if (i === 1) b.box(x + 1.2, 4, 2.1, 2, ink, 0.5); if (i === 2) { b.line([[x + 1.3, 4.1], [x + 3.2, 6]], ink, 0.5); b.line([[x + 3.2, 4.1], [x + 1.3, 6]], ink, 0.5); } }
    // the bar at the bottom: sunken fields, and wishes loading as stars when there is room
    const mid = w > 92 ? w - 50 : w - 25, well = (x, z) => { b.rect(x, h - 6.5, z, 4.8, "#dce8fc"); b.line([[x, h - 1.7], [x, h - 6.5], [x + z, h - 6.5]], "#86a5df", 0.3); b.line([[x + z, h - 6.4], [x + z, h - 1.7], [x, h - 1.7]], "#ffffff", 0.3); };
    well(2.6, mid - 3.8); well(w - 24, 21.4); b.text(4.6, h - 4.1, "1 wish selected", 3.2, "#2b509f", { most: mid - 8 }); b.text(w - 13.3, h - 4.1, b.date, 3.2, "#2b509f", { align: "center" });
    if (w > 92) { well(mid, 24.8); for (let i = 0; i < 6; i++) b.on(mid + 2.6 + i * 3.9, h - 4.1, (c) => { c.fillStyle = i < 4 ? "#4d8bee" : "#b4c9ee"; star(c, 1.9, 0.4); }); }
  },
  // a postage stamp in an album, with a postmark
  "fairy-garden": (b) => {
    const { c, w, h } = b, page = "#2c5743", ink = "#1f6b45", n = Math.round(w / 3.7), m = Math.round(h / 3.7), roomy = w > 80; b.mat(5.4, 5.4, 5.4, 11, b.down(0, h, "#fbfaea", "#eaf0d3"), 0, 0.7);
    b.mat(1, 1, 1, 1, page); const holes = []; for (let i = 0; i <= n; i++) for (const y of [1, h - 1]) holes.push([1 + i / n * (w - 2), y, 1.15]); for (let i = 1; i < m; i++) for (const x of [1, w - 1]) holes.push([x, 1 + i / m * (h - 2), 1.15]); b.dots(holes, page);
    b.box(5.4, 5.4, w - 10.8, h - 16.4, ink, 0.45); b.box(4.3, 4.3, w - 8.6, h - 14.2, "#8dbb8f", 0.25);
    // flowers growing in from two corners
    for (const [x, y, i, j, z] of [[4.6, 4.6, 1, 1, 1], [w - 4.6, 4.6, -1, 1, 0.8]]) b.on(x, y, () => {
      c.scale(i * z, j * z); c.strokeStyle = "#3d8a58"; c.lineWidth = 0.45; c.lineCap = "round"; for (const k of [0, 1]) { c.save(); if (k) c.transform(0, 1, 1, 0, 0, 0); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 0.2, 14, 2); c.stroke(); for (const [lx, ly, a] of [[4, 0.4, 2.3], [6.4, 0.6, 0.9], [8.6, 0.9, 2.2], [10.8, 1.3, 0.9], [14, 2, 1.8]]) leaf(c, lx, ly, a, 2.9, lx % 4 ? "#5fa873" : "#3f8f5c"); c.restore(); }
      flower(c, 1.2, 1.2, 3.4, "#ee95b4"); flower(c, 7.6, 1.6, 1.9, "#fff3f7", "#f0b945"); flower(c, 1.7, 8.2, 2.1, "#f6bed0");
    });
    b.text(5.6, h - 7.7, "Fairy Garden", 5, ink, { font: SERIF, most: roomy ? w - 53 : w - 39 }); b.text(5.8, h - 4, b.date, 2.6, ink); b.text(w - 5.6, h - 5.9, "25", 6.6, "#d9698f", { align: "right", font: SERIF });
    // the postmark half on the picture; a pale edge under the ink keeps it visible on a dark photo
    if (b.fine) b.on(w - 25, h - 10, () => {
      c.rotate(-0.16); c.beginPath(); for (const r of [7.4, 6.4]) { c.moveTo(r, 0); c.arc(0, 0, r, 0, TAU); } if (roomy) for (let k = 0; k < 3; k++) for (let x = -10; x >= -21; x -= 0.6) c[x === -10 ? "moveTo" : "lineTo"](x + 1.6, (k - 1) * 2.4 + Math.sin(x * 0.9) * 0.6);
      c.strokeStyle = "#f4f6e2"; c.globalAlpha = 0.4; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = c.fillStyle = "#27405f"; c.globalAlpha = 0.8; c.lineWidth = 0.42; c.stroke();
      c.font = `700 2.3px ${SERIF}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 0.7; for (const [z, y] of [["BOOTH", -2.6], ["POST", 3.1]]) { c.strokeStyle = "#f4f6e2"; c.globalAlpha = 0.4; c.strokeText(z, 0, y); c.globalAlpha = 0.85; c.fillText(z, 0, y); }
      c.translate(0, 0.3); star(c, 1.9, 0.35);
    });
  },
  // a fortune card: an arched window and gold lines
  "compass-star": (b) => {
    const { c, w, h } = b, gold = b.fade(0, w, h / 2, "#c8974a", "#fbe8b2", "#d3a557", "#fbe8b2", "#c8974a"), rise = Math.min(15, h * 0.2), arch = (z) => { const l = 4.4 - z, r = w - l, t = 8.4 - z, d = h - 13 + z, pts = [[r, d], [l, d]]; for (let i = 0; i <= 28; i++) { const a = Math.PI - i / 28 * Math.PI, k = (v) => Math.sign(v) * Math.abs(v) ** 0.62; pts.push([w / 2 + k(Math.cos(a)) * (w / 2 - l), t + rise + z - k(Math.sin(a)) * (rise + z)]); } return pts; };
    b.around(arch(0), b.down(0, h, "#4d3592", "#2b1a5c"), 1);
    b.dots(Array.from({ length: 26 }, (_, i) => [rnd(i) * w, i % 2 ? rnd(i + 9) * 7 : h - rnd(i + 9) * 11, 0.16 + rnd(i + 5) * 0.2]), "#cdbcff");
    b.line(arch(0), gold, 0.6, 1, true); b.line(arch(1.1), gold, 0.25, 0.8, true); b.box(1.6, 1.6, w - 3.2, h - 3.2, gold, 0.4);
    for (const [x, y] of [[7, 7], [w - 7, 7]]) b.on(x, y, () => { c.fillStyle = "#f9e0a0"; star(c, 3.6, 0.22); c.rotate(TAU / 8); star(c, 2, 0.24); });
    b.shape([[w / 2 - 9, 1.6], [w / 2 + 9, 1.6], [w / 2 + 6.6, 7.2], [w / 2 - 6.6, 7.2]], "#2b1a5c"); b.line([[w / 2 - 9, 1.6], [w / 2 - 6.6, 7.2], [w / 2 + 6.6, 7.2], [w / 2 + 9, 1.6]], gold, 0.35); b.text(w / 2, 4.5, "XVII", 3.7, "#fbe8b2", { align: "center", font: SERIF });
    b.text(w / 2, h - 7.9, "COMPASS STAR", 5, "#fbe8b2", { align: "center", font: SERIF, most: w - 32 }); b.text(w / 2, h - 3.7, b.date, 2.8, "#e3c78a", { align: "center" });
    b.on(8.6, h - 6.8, () => { c.fillStyle = "#f9e0a0"; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill(); c.strokeStyle = "#f9e0a0"; c.lineWidth = 0.4; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 2.1); c.lineTo(0, i % 2 ? 2.8 : 3.5); c.stroke(); } });
    b.on(w - 8.6, h - 6.8, () => { c.fillStyle = "#f9e0a0"; c.beginPath(); c.arc(0, 0, 2.7, 0.9, TAU - 0.9); c.quadraticCurveTo(-1.6, 0, 2.7 * Math.cos(0.9), 2.7 * Math.sin(0.9)); c.fill(); });
  },
  // the chosen picture on a strip of film, marked with a red wax pencil
  "black-and-white": (b) => {
    const { c, w, h } = b, n = Math.max(7, Math.round(w / 5.6)), ink = "#e9b765"; b.mat(2.2, 9.6, 2.2, 9.6, b.down(0, h, "#1c1a19", "#0e0d0d"), 0.9, 1);
    for (let i = 0; i < n; i++) for (const y of [6.6, h - 6.6]) b.on((i + 0.5) / n * w, y, () => { c.beginPath(); c.roundRect(-1.35, -1.75, 2.7, 3.5, 0.75); c.fillStyle = "#f3f1ea"; c.fill(); c.strokeStyle = "#000000"; c.globalAlpha = 0.35; c.lineWidth = 0.3; c.stroke(); });
    if (b.fine) { b.text(6, 2.6, "12", 3, ink); b.text(w * 0.24, 2.6, "BLACK AND WHITE 400", 2.6, ink, { most: w * 0.5 }); b.text(w - 6, 2.6, "12A", 3, ink, { align: "right" }); b.text(6, h - 2.5, b.date, 2.8, ink); b.on(w * 0.5, h - 3.4, () => bars(c, 14, 1.8, ink)); b.shape([[w - 8.4, h - 3.5], [w - 6, h - 2.5], [w - 8.4, h - 1.5]], ink); }
    // drawn by hand: every side a little off, and past the corner
    const rub = (x0, y0, x1, y1, s) => { const pts = []; for (let i = 0; i <= 9; i++) pts.push([x0 + (x1 - x0) * i / 9 + (rnd(i + s) - 0.5) * 0.7, y0 + (y1 - y0) * i / 9 + (rnd(i + s + 50) - 0.5) * 0.7]); b.line(pts, "#e23b34", 0.95, 0.9); b.line(pts.map(([x, y]) => [x + 0.35, y + 0.3]), "#ff8a7c", 0.3, 0.5); };
    rub(4, 11.4, w - 2.4, 10.6, 1); rub(w - 3.6, 9, w - 4.2, h - 9.4, 2); rub(w - 2.6, h - 11, 4.6, h - 11.6, 3); rub(4.4, h - 9.6, 3.8, 9.6, 4);
  },
  // a small television: wood, a glass front and a panel of knobs
  "old-tv": (b) => {
    const { c, w, h } = b, p = Math.min(14, w * 0.18), x = w - p / 2 - 0.9, r = w - p - 1.4;
    b.shape([[5, 5], [w * 0.42, 5], [w * 0.2, h - 9], [5, h - 9]], "#ffffff", 0.07); b.shape([[w * 0.47, 5], [w * 0.52, 5], [w * 0.3, h - 9], [w * 0.25, h - 9]], "#ffffff", 0.07);
    const inner = b.mat(5, 5, p + 2, 9, b.down(0, h, "#c98f58", "#a86c3c"), 5, 1.3);
    for (let i = 0; i < 7; i++) { const y = [1.5, 2.9, 4, h - 7.2, h - 5, h - 2.9, h - 1.4][i]; b.line([[1, y], [w * 0.3, y + rnd(i) * 0.7 - 0.3], [w * 0.65, y - rnd(i + 3) * 0.7 + 0.3], [w - 1, y]], "#7d4a25", 0.28, 0.5); }
    b.line(inner, "#efe0c2", 3.2, 1, true); b.line(inner, "#2b1b1c", 1.9, 1, true); b.line(inner, "#6f5450", 0.35, 0.9, true); b.box(1, 1, w - 2, h - 2, "#6f4020", 0.45);
    b.rect(r, 3.6, p - 1.2, h - 7.2, "#efe0c2"); b.box(r, 3.6, p - 1.2, h - 7.2, "#8a5a34", 0.35);
    for (const [y, a, z] of [[11, 0.9, 1], [22.5, -0.6, 0.86]]) b.on(x + 0.2, y, () => { c.scale(z, z); c.strokeStyle = "#6b4238"; c.lineWidth = 0.35; for (let i = 0; i < 9; i++) { c.save(); c.rotate(-2.2 + i * 0.55); c.beginPath(); c.moveTo(0, -4.5); c.lineTo(0, -5.2); c.stroke(); c.restore(); } const g = c.createLinearGradient(-3, -3, 3, 3); g.addColorStop(0, "#6f5450"); g.addColorStop(1, "#241517"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 3.9, 0, TAU); c.fill(); c.fillStyle = "#c9b18c"; c.beginPath(); c.arc(0, 0, 2.3, 0, TAU); c.fill(); c.rotate(a); c.fillStyle = "#2b1b1c"; c.fillRect(-0.4, -3.6, 0.8, 3.8); });
    for (let y = 31; y < h - 13; y += 2.2) b.line([[r + 2, y], [r + p - 3.2, y]], "#6b4238", 0.8);
    b.dot(x + 0.2, h - 8.4, 1.5, "#8a5a34"); b.dot(x + 0.2, h - 8.4, 1, "#ff5b4c");
    b.text(6.4, h - 3.8, "Old TV", 6.6, "#5a3014", { font: BADGE }); b.text(6, h - 4.2, "Old TV", 6.6, "#ffeccb", { font: BADGE }); if (b.fine) b.text(r - 2, h - 3.6, b.date, 2.8, "#ffeccb", { align: "right" });
  },
  // the screen of a paused video recorder, its colours slipping
  "glitch": (b, t) => {
    const { w, h } = b, ink = "#f8fffd", deep = "#14102e", red = "#ff2f7e", blue = "#19e3ff";
    const say = (x, y, s, z, o = {}) => { b.text(x + 0.3, y + 0.5, s, z, deep, { ...o, alpha: 0.7, bold: true }); b.text(x - 0.45, y, s, z, blue, { ...o, alpha: 0.9 }); b.text(x + 0.45, y, s, z, red, { ...o, alpha: 0.9 }); b.text(x, y, s, z, ink, o); };
    // a band of bad tape that creeps up the picture, starting low so it stays off the face in a photo
    if (b.fine) { const y = h - 15 - ((t * 1.5) % Math.max(1, h - 38)), k = Math.floor(t * 9); for (let i = 0; i < 22; i++) { const x = rnd(i + k) * (w - 16); b.rect(2 + x, y + Math.floor(rnd(i * 3 + k) * 5) * 0.8, 1.5 + rnd(i + k + 7) * 12, 0.45, i % 5 ? "#ffffff" : i % 2 ? red : blue, 0.55); } }
    b.mat(1.7, 1.7, 1.7, 1.7, "#17132e", 0, 0.6); b.line([[1.7, 1.7], [1.7, h * 0.4]], blue, 0.5); b.line([[1.7, h * 0.46], [1.7, h * 0.52]], blue, 0.5); b.line([[w - 1.7, h - 1.7], [w - 1.7, h * 0.6]], red, 0.5); b.line([[w - 1.7, h * 0.54], [w - 1.7, h * 0.48]], red, 0.5);
    for (const [x, y, i, j] of [[5, 5, 1, 1], [w - 5, 5, -1, 1], [w - 5, h - 5, -1, -1], [5, h - 5, 1, -1]]) for (const [col, z, o] of [[deep, 1.2, 0], [i > 0 ? blue : red, 0.5, 0.45], [ink, 0.6, 0]]) b.line([[x + i * (6 + o), y + j * o], [x + i * o, y + j * o], [x + i * o, y + j * (6 + o)]], col, z);
    for (const i of [8.2, 10.7]) { b.rect(i - 0.4, 8, 1.9, 5, deep, 0.7); b.rect(i - 0.4, 8.3, 1.3, 4.2, blue); b.rect(i + 0.4, 8.3, 1.3, 4.2, red); b.rect(i, 8.3, 1.3, 4.2, ink); } say(14, 10.4, "PAUSE", 4.4);
    // battery: two bars left
    const x = w - 16; b.rect(x - 0.4, 8.1, 8.6, 5, deep, 0.6); b.box(x, 8.5, 7, 4, ink, 0.45); b.rect(x + 7.3, 9.6, 0.8, 1.8, ink); for (const i of [0, 1]) b.rect(x + 0.9 + i * 1.9, 9.4, 1.3, 2.2, i ? ink : red);
    if (Math.sin(t * 4) > -0.5) b.dot(9.2, 17.2, 1.3, red); say(12.2, 17.2, "GLITCH", 3.6);
    say(8, h - 9.4, "SP 0:12:26", 3.8, { most: w / 2 - 10 }); say(w - 8, h - 9.4, b.date, 3.8, { align: "right", most: w / 2 - 10 });
  },
  // a CD in its case: ridged hinge, rainbow on the disc, a paper band and a sticker
  "dizzy": (b) => {
    const { c, w, h } = b, r = Math.min(w - 24, h) * 0.46, cx = (w - 2) / 2, cy = h / 2;
    b.on(cx, cy, () => { const g = c.createConicGradient(0.6, 0, 0), k = ["#ff7ab8", "#ffe27a", "#7dffb8", "#6fd2ff", "#c08bff", "#ffffff"]; for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, k[(i % 12) % k.length]); c.strokeStyle = g; for (const [z, l, a] of [[r - 1.1, 2.2, 0.42], [r - 2.9, 0.5, 0.35], [r - 4, 0.3, 0.25]]) { c.globalAlpha = a; c.lineWidth = l; c.beginPath(); c.arc(0, 0, z, 0, TAU); c.stroke(); } c.strokeStyle = "#ffffff"; c.globalAlpha = 0.7; c.lineWidth = 0.3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); });
    b.shape([[w * 0.62, 1.2], [w * 0.8, 1.2], [w * 0.5, h - 1.2], [w * 0.32, h - 1.2]], "#ffffff", 0.07); b.shape([[w * 0.83, 1.2], [w * 0.86, 1.2], [w * 0.56, h - 1.2], [w * 0.53, h - 1.2]], "#ffffff", 0.08);
    b.mat(8.6, 1.3, 11.4, 1.3, "#eef1e2", 0, 0.8); b.rect(0, 0, 8.6, h, b.fade(0, 8.6, h / 2, "#fbfcf4", "#d5dbc2", "#f7f9ec", "#c2caa9"));
    for (const [y0, y1] of [[2.4, 9], [h - 9, h - 2.4]]) for (let y = y0; y < y1; y += 1.1) b.line([[1.6, y], [7, y]], "#97a17c", 0.35, 0.8); b.line([[8.4, 1.3], [8.4, h - 1.3]], "#7c8860", 0.45, 0.7);
    b.text(4.3, h - 11, "dizzy", 5.4, "#4b6418", { turn: -1, font: ROUND }); b.text(4.3, 11, b.date, 2.9, "#4b6418", { turn: -1, align: "right", most: h - 40 });
    b.rect(w - 11.4, 0.8, 10.2, h - 1.6, b.fade(w - 11.4, w - 1.2, h / 2, "#93b12c", "#bcd64a", "#a7c33a")); b.line([[w - 11.4, 1], [w - 11.4, h - 1]], "#ffffff", 0.4, 0.8); b.line([[w - 2.6, 2], [w - 2.6, h - 2]], "#ffffff", 0.3, 0.6);
    b.text(w - 7, 4.4, "DIZZY", 7.4, "#ffffff", { turn: 1, font: ROUND, rim: ["#4b6418", 0.55] }); if (h > 62) b.text(w - 7, 32, "side A  stereo", 3, "#2f4010", { turn: 1, most: h - 50 }); b.rect(w - 9.6, h - 14.4, 6.6, 11.6, "#ffffff"); b.on(w - 3.8, h - 13.6, () => { c.rotate(TAU / 4); bars(c, 10, 5, "#20290d"); });
    b.on(w - 20.5, h - 10.6, () => { c.rotate(-0.2); c.fillStyle = "#ff6fa3"; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, z = i % 2 ? 5.7 : 6.5; c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 0.3; c.beginPath(); c.arc(0, 0, 4.9, 0, TAU); c.stroke(); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `2.4px ${ROUND}`; c.fillText("no.", 0, -2.2); c.font = `4.6px ${ROUND}`; c.fillText("12", 0, 1.2); });
  },
  // a page from a ring notebook, drawn on and taped
  "cat-doodle": (b) => {
    const { c, w, h } = b, ink = "#3d3348", pink = "#f08ea6"; b.mat(8.8, 4.6, 4.2, 12, b.down(0, h, "#fffdf7", "#f8f1e4"), 0, 0.5);
    for (let y = 3; y < h; y += 3) for (const [l, r] of y < 4.6 || y > h - 12 ? [[7.4, w]] : [[7.4, 8.8], [w - 4.2, w]]) b.line([[l, y], [r, y]], "#a9c3ea", 0.22, 0.75); b.line([[7, 0.6], [7, h - 0.6]], "#e8909f", 0.35, 0.9);
    const n = Math.max(5, Math.round(h / 6.4)); for (let i = 0; i < n; i++) { const y = (i + 0.5) / n * h; b.dot(4, y, 1.15, "#5d5566"); b.line([[0, y - 0.9], [1.6, y - 1.5], [3.9, y - 0.3]], "#8f8a9b", 1.1); b.line([[0, y - 1.1], [1.6, y - 1.7], [3.7, y - 0.5]], "#f4f2f8", 0.45); }
    // the outline, gone over twice with a pen
    for (const k of [0, 1]) { const l = 8.6, t = 4.4, r = w - 4, d = h - 11.8, o = [[l, t], [r, t], [r, d], [l, d]], pts = []; o.forEach(([x, y], i) => { const [x1, y1] = o[(i + 1) % 4]; for (let j = 0; j < 8; j++) pts.push([x + (x1 - x) * j / 8 + (rnd(i * 8 + j + k * 40) - 0.5) * 0.8, y + (y1 - y) * j / 8 + (rnd(i * 8 + j + k * 40 + 99) - 0.5) * 0.8]); }); b.line(pts, ink, k ? 0.3 : 0.5, k ? 0.6 : 1, true); }
    const tape = (x, y, turn, col, dots) => b.on(x, y, () => { c.rotate(turn); c.globalAlpha = 0.86; c.fillStyle = col; c.beginPath(); c.moveTo(-8, -2.4); c.lineTo(8, -2.4); for (let i = 0; i < 5; i++) c.lineTo(i % 2 ? 8 : 7.4, -1.5 + i * 0.95); c.lineTo(8, 2.4); c.lineTo(-8, 2.4); for (let i = 0; i < 5; i++) c.lineTo(i % 2 ? -8 : -7.4, 1.5 - i * 0.95); c.fill(); c.fillStyle = "#fff"; for (let i = -3; i <= 3; i++) if (dots) { c.beginPath(); c.arc(i * 2.1, i % 2 ? 0.9 : -0.9, 0.5, 0, TAU); c.fill(); } else c.fillRect(i * 2.1 - 0.3, -2.4, 0.6, 4.8); });
    tape(14, 6.2, -0.6, "#f7b3c4", true); tape(w - 9, 6.4, 0.62, "#a9dccb", false);
    // a little cat sits on the edge of the picture, looking in
    b.on(w - 15, h - 11.8, () => { c.strokeStyle = ink; c.lineWidth = 0.5; c.lineJoin = c.lineCap = "round"; c.fillStyle = "#fffdf7"; c.beginPath(); c.moveTo(-5, 1); c.quadraticCurveTo(-5.4, -3.4, -4.4, -7.4); c.lineTo(-2, -5.4); c.quadraticCurveTo(0, -5.9, 2, -5.4); c.lineTo(4.4, -7.4); c.quadraticCurveTo(5.4, -3.4, 5, 1); c.quadraticCurveTo(0, 2, -5, 1); c.fill(); c.stroke(); c.fillStyle = ink; for (const x of [-2, 2]) { c.beginPath(); c.ellipse(x, -2.6, 0.45, 0.7, 0, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(-1, -1.3); c.quadraticCurveTo(-0.5, -0.6, 0, -1.3); c.quadraticCurveTo(0.5, -0.6, 1, -1.3); c.stroke(); c.fillStyle = pink; c.globalAlpha = 0.6; for (const x of [-3.4, 3.4]) { c.beginPath(); c.ellipse(x, -1.3, 0.8, 0.5, 0, 0, TAU); c.fill(); } });
    b.on(12.4, h - 5.8, () => { c.fillStyle = ink; c.rotate(-0.15); c.beginPath(); c.ellipse(0, 0.9, 1.7, 1.35, 0, 0, TAU); c.fill(); for (const [x, y] of [[-1.9, -0.7], [-0.7, -1.7], [0.7, -1.7], [1.9, -0.7]]) { c.beginPath(); c.arc(x, y, 0.62, 0, TAU); c.fill(); } });
    b.text(16, h - 5.8, "cat doodle", 7, ink, { font: PEN, tilt: -0.02, most: w - 44 }); b.line([[16.4, h - 2.4], [22, h - 2.8], [28, h - 2.2], [Math.min(38, w - 28), h - 2.7]], pink, 0.6, 0.9); b.text(w - 5, h - 4.8, b.date, 4, ink, { font: PEN, align: "right" });
  },
  // a program in a text terminal: a border of characters and a status line
  "ascii-art": (b, t) => {
    const { c, w, h } = b, on = "#8df0b5", dim = "#3f8a68", back = "#08120e"; b.mat(4.2, 5.8, 4.2, 9.6, back, 0, 0.5);
    b.box(2, 3, w - 4, h - 11, dim, 0.35); b.box(3, 4, w - 6, h - 13, dim, 0.35); b.rect(w / 2 - 13.6, 1.4, 27.2, 4, back); b.text(w / 2, 3.5, "[ ascii art ]", 3.8, on, { align: "center", bold: true });
    // scroll bar on the right border
    b.rect(w - 4, 9, 3, h - 21, back); const notch = []; for (let y = 9.4; y < h - 13; y += 1.6) notch.push([w - 3.4, y, 1.8, 0.8]); b.rects(notch, "#26513e"); b.rect(w - 3.6, 9 + (h - 33) * 0.35, 2.2, 10, on);
    b.rect(0, h - 6.6, w, 6.6, on); b.rect(0, h - 6.6, 15.5, 6.6, "#ffd25e"); b.shape([[15.5, h - 6.6], [18, h - 3.3], [15.5, h]], "#ffd25e"); b.text(8, h - 3.4, "SNAP", 3.5, back, { align: "center", bold: true });
    b.on(20, h - 3.4, () => { const s = "> say cheese"; c.font = `3.4px ${FONT}`; const long = c.measureText(s).width; if (long + 3 > w - 44) c.scale((w - 44) / (long + 3), 1); c.fillStyle = back; c.textBaseline = "middle"; c.fillText(s, 0, 0.1); if (Math.sin(t * 5) > -0.3) c.fillRect(long + 0.6, -1.8, 1.8, 3.4); }); b.text(w - 3.6, h - 3.4, b.date, 3.4, back, { align: "right" });
  },
  // an old print with a deckled edge, held by paper corners on a dark album page
  "vintage-booth": (b) => {
    const { c, w, h } = b, pts = [], l = 3.6, t = 3.6, r = w - 3.6, d = h - 10.4; b.mat(6.6, 6.6, 6.6, 13.4, b.down(0, h, "#f6ecd8", "#e6d6b6"), 0, 0.6); b.box(6.6, 6.6, w - 13.2, h - 20, "#a48a68", 0.25);
    for (const [x0, y0, x1, y1] of [[l, t, r, t], [r, t, r, d], [r, d, l, d], [l, d, l, t]]) { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5); for (let i = 0; i < n; i++) { const z = (rnd(pts.length) - 0.5) * 0.75 + (i % 2 ? 0.25 : -0.25); pts.push([x0 + (x1 - x0) * i / n + (x0 === x1 ? z : 0), y0 + (y1 - y0) * i / n + (y0 === y1 ? z : 0)]); } }
    b.around(pts, b.down(0, h, "#40332d", "#271e1b"), 0.8); b.dots(Array.from({ length: 40 }, (_, i) => [rnd(i) * w, i % 3 ? h - rnd(i + 20) * 9.6 : rnd(i + 20) * 3, 0.18]), "#8a7466");
    for (const [x, y, i, j] of [[l, t, 1, 1], [r, t, -1, 1], [r, d, -1, -1], [l, d, 1, -1]]) { const p = (m, n) => [x + i * m, y + j * n]; b.shape([p(-1.6, -1.6), p(10, -1.6), p(-1.6, 10)], "#120d0b", 0.35); b.shape([p(-1.6, -1.6), p(9.2, -1.6), p(-1.6, 9.2)], "#7a5c45"); b.line([p(7.4, -1), p(-1, 7.4)], "#b8977a", 0.25, 0.9); b.line([p(9.2, -1.6), p(-1.6, 9.2)], "#4e3828", 0.3); }
    b.text(w / 2, h - 5, "vintage booth", 7, "#ece3d2", { align: "center", font: BADGE, most: w - 46 }); b.text(w - 4.4, h - 4.4, b.date, 2.7, "#c0ab8e", { align: "right" }); b.on(9.5, h - 4.8, () => { c.fillStyle = "#c0ab8e"; star(c, 1.8, 0.3); c.translate(3.6, 0.5); star(c, 1, 0.3); });
  },
  // a role-playing game: tiles round the picture, hearts, coins and a message box
  "big-pixels": (b, t) => {
    const { w, h } = b, y = h - 16.4, dark = "#1a1c3a", n = Math.round(w / 3), m = Math.round(h / 3), sx = w / n, sy = h / m; b.mat(3, 3, 3, 18, "#3d4a9c", 0, 0.8);
    const tiles = []; for (let i = 0; i < n; i++) for (const k of [0, 1]) if ((i + k) % 2) tiles.push([i * sx, k ? h - 18 : 0, sx, k ? 1.6 : 3]); for (let j = 1; j < m - 5; j++) for (const k of [0, 1]) if ((j + k) % 2) tiles.push([k ? w - 3 : 0, j * sy, 3, sy]); b.rects(tiles, "#5a6cd0");
    b.box(3, 3, w - 6, h - 21, dark, 0.7); for (const [i, j] of [[3, 3], [w - 4.6, 3], [3, h - 19.6], [w - 4.6, h - 19.6]]) b.rect(i, j, 1.6, 1.6, dark);
    b.rect(0, y, w, 16.4, dark); b.rect(1.6, y + 1.4, w - 3.2, 13.4, "#f7f7ff"); b.box(3, y + 2.8, w - 6, 10.6, "#3d4a9c", 0.7); for (const [i, j] of [[1.6, y + 1.4], [w - 2.8, y + 1.4], [1.6, h - 2.8], [w - 2.8, h - 2.8]]) b.rect(i, j, 1.2, 1.2, dark);
    b.text(5.6, y + 6.2, "A wild YOU appears!", 3.9, dark, { most: w - 30 }); b.text(5.6, y + 10.6, "BIG PIXELS", 3, "#d8443c", { bold: true }); b.text(w - 10, y + 10.6, b.date, 3, "#5a6cd0", { align: "right" });
    b.text(w - 21.6, y + 6.2, "HP", 3, "#d8443c", { align: "right" }); b.rect(w - 20.6, y + 5, 15, 2.6, dark); b.rect(w - 20, y + 5.6, 13.8, 1.4, "#c9cbe6"); b.rect(w - 20, y + 5.6, 10, 1.4, "#3fc46a"); b.rect(w - 20, y + 5.6, 10, 0.5, "#9af0ae");
    if (Math.sin(t * 5) > 0) b.shape([[w - 8.2, y + 10], [w - 5, y + 10], [w - 6.6, y + 12]], "#d8443c");
    for (let i = 0; i < 3; i++) { bitmap(b, 6.4 + i * 6.6, 6.4, 0.8, HEART, dark); bitmap(b, 6 + i * 6.6, 6, 0.8, HEART, i < 2 ? "#ff5d6c" : "#ffffff"); if (i < 2) b.rect(6.8 + i * 6.6, 6.8, 0.8, 0.8, "#ffd2d6"); }
    if (w > 70) { bitmap(b, w - 19.6, 6, 0.8, [" #### ", "######", "######", "######", "######", " #### "], dark); bitmap(b, w - 19, 6.6, 0.8, [" ## ", "####", "####", " ## "], "#ffcf3f"); b.rect(w - 17.6, 7.4, 0.8, 1.8, "#c98a12"); b.text(w - 13.2, 8.8, "x07", 4, dark, { bold: true }); b.text(w - 13.6, 8.4, "x07", 4, "#ffffff", { bold: true }); }
  },
  // the cover of a comic book
  "comic": (b) => {
    const { c, w, h } = b, ink = "#1d1636"; b.mat(3, 15.6, 3, 3, "#fff8e4", 0, 0.7); b.rect(3, 2.6, w - 6, 13, b.down(2, 15, "#ffe14f", "#ffb627"));
    // print dots, bigger toward the right
    if (b.fine) { const ink2 = []; for (let j = 0; j < 5; j++) for (let x = w * 0.42 + (j % 2) * 1.35; x < w - 3.6; x += 2.7) ink2.push([x, 4 + j * 2.5, 0.2 + 0.95 * (x / w - 0.42)]); b.dots(ink2, "#f0622f"); }
    b.box(3, 15.6, w - 6, h - 18.6, ink, 1); b.box(3, 2.6, w - 6, 13, ink, 0.8);
    const most = w - 36; b.text(6.4, 10.2, "COMIC PRINT", 14, ink, { font: LOUD, most, rim: [ink, 0.9] }); b.text(5.6, 9.4, "COMIC PRINT", 14, "#e8322f", { font: LOUD, most, rim: ["#ffffff", 0.45] });
    b.rect(w - 25, 4.4, 20.4, 9.4, "#ffffff"); b.box(w - 25, 4.4, 20.4, 9.4, ink, 0.5); b.text(w - 14.8, 7.3, "ISSUE No.1", 4, ink, { align: "center", font: LOUD }); b.text(w - 14.8, 11.4, b.date, 3.3, "#e8322f", { align: "center", font: LOUD });
    // the story box and the shout
    if (w > 70) { b.rect(5.4, h - 11, 34, 6.2, ink); b.rect(4.6, h - 11.8, 34, 6.2, "#ffe14f"); b.box(4.6, h - 11.8, 34, 6.2, ink, 0.45); b.text(21.6, h - 8.7, "Meanwhile, in the booth...", 3.6, ink, { align: "center", font: PEN, most: 31 }); }
    b.on(w - 14, h - 13, () => { const burst = (o, z, col) => { c.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = (i % 2 ? 6.4 : 9 + rnd(i) * 1.8) * z; c.lineTo(Math.cos(a) * r * 1.15 + o, Math.sin(a) * r * 0.88 + o); } c.closePath(); c.fillStyle = col; c.fill(); }; burst(0.7, 1.04, ink); burst(0, 1.04, ink); burst(0, 0.94, "#ffe14f"); burst(0, 0.7, "#e8322f"); c.rotate(-0.16); c.font = `7px ${LOUD}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = ink; c.lineWidth = 1.3; c.strokeText("WOW!", 0, 0.3); c.fillStyle = "#ffffff"; c.fillText("WOW!", 0, 0.3); });
  },
};
const outline = (c, q, dx = 0, dy = 0) => { c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p.x + dx, p.y + dy) : c.moveTo(p.x + dx, p.y + dy))); c.closePath(); };

/* the object, then the white line and corner dots that every frame shares */
export function trim(c, id, q, t, date = "") {
  const u = q.reduce((s, p, i) => s + Math.hypot(q[(i + 1) % 4].x - p.x, q[(i + 1) % 4].y - p.y), 0) / 400;
  c.save(); outline(c, q); c.clip(); TRIMS[id]?.(board(c, q, date), t); c.restore();
  c.save(); c.lineJoin = "round"; c.strokeStyle = c.fillStyle = "#fff"; outline(c, q);
  c.lineWidth = u * 1.3; c.stroke();
  for (const p of q) { c.beginPath(); c.arc(p.x, p.y, u * 1.9, 0, TAU); c.fill(); }
  c.restore();
}
