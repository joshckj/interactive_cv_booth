/* The object each look sits in: a desktop window, a CD case, a strip of film and so on, like the frames of a retro booth.
   They are plain shapes, drawn last and always at the full size of the view, so the trim stays crisp even when the live
   picture inside is a little softer. All designs are made up; no real brands.
   Nothing here or in the looks may touch the picture outside the frame (fkyl): only the white line and its corner dots
   lie on the edge. */
const TAU = Math.PI * 2;
const FONT = "DotGothic16, ui-monospace, Menlo, Consolas, monospace";

/* A flat drawing board in the frame q. Sizes are in units of about 1/100 of the frame's average side: x runs from 0 to b.w and
   y from 0 to b.h, whatever shape the hands make. Near a side, x and y are the real distance to that side. So a bar is equally
   thick all along and nothing gets smaller toward a short side: the shape is free, but it never looks tilted in depth (fkyl). */
function board(c, q, date) {
  const len = q.map((p, i) => Math.hypot(q[(i + 1) % 4].x - p.x, q[(i + 1) % 4].y - p.y)), W = (len[0] + len[2]) / 2, H = (len[1] + len[3]) / 2;
  const lowW = Math.min(len[0], len[2]), lowH = Math.min(len[1], len[3]), even = Math.min((W + H) / 200, W / 62, H / 46);
  const v = Math.max(0.5, Math.min(even, Math.max(even * 0.55, Math.min(lowW / 50, lowH / 30)))), b = { c, q, v, w: W / v, h: H / v, date };   // smaller trim when a side is short, so it still fits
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
  b.line = (pts, col, width = 0.4, alpha = 1, close = false) => { c.beginPath(); pts.forEach(([x, y], i) => { const p = at(x, y); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); if (close) c.closePath(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = Math.max(1, width * v); c.lineJoin = c.lineCap = "round"; c.stroke(); c.globalAlpha = 1; };
  b.box = (x, y, w, h, col, width, alpha) => b.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, width, alpha, true);
  // left to right colour change
  b.fade = (x0, x1, y, ...cols) => { const p = at(x0, y), r = at(x1, y), g = c.createLinearGradient(p.x, p.y, r.x, r.y); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };
  // a border all the way round: how much it covers on the left, top, right and bottom. round softens the inner corners
  b.mat = (l, t, r, d, fill, round = 0) => {
    const x0 = l, y0 = t, x1 = b.w - r, y1 = b.h - d, pts = [];
    if (round) for (const [cx, cy, a] of [[x0 + round, y0 + round, 2], [x1 - round, y0 + round, 3], [x1 - round, y1 - round, 0], [x0 + round, y1 - round, 1]]) for (let i = 0; i <= 6; i++) { const z = (a + i / 6) * TAU / 4; pts.push([cx + Math.cos(z) * round, cy + Math.sin(z) * round]); }
    else pts.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
    c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath();
    pts.forEach(([x, y], i) => { const p = at(x, y); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath();
    c.fillStyle = fill; c.fill("evenodd"); return pts;
  };
  // draw something small at a point, turned with the side it belongs to but never slanted; turn is in quarter turns
  b.on = (x, y, fn, turn = 0) => {
    const o = at(x, y), r = turn % 2 ? at(x, y + 1) : at(x + 1, y), z = Math.atan2(r.y - o.y, r.x - o.x) - (turn % 2 ? TAU / 4 : 0);
    c.save(); c.translate(o.x, o.y); c.rotate(z + (turn * TAU) / 4); c.scale(v, v); fn(c); c.restore();
  };
  b.text = (x, y, s, size, col, { align = "left", bold = false, turn = 0, alpha = 1 } = {}) => b.on(x, y, () => { c.globalAlpha = alpha; c.fillStyle = c.strokeStyle = col; c.font = `10px ${FONT}`; c.scale(size / 10, size / 10); c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, 0, 0.4); if (bold) { c.lineWidth = 0.55; c.lineJoin = "round"; c.strokeText(s, 0, 0.4); } }, turn);
  b.dot = (x, y, r, fill) => b.on(x, y, () => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); });
  // a raised button, light from the top left
  b.button = (x, y, w, h, face, hi, lo) => { b.rect(x, y, w, h, lo); b.rect(x, y, w - 0.4, h - 0.4, hi); b.rect(x + 0.4, y + 0.4, w - 0.8, h - 0.8, face); };
  return b;
}
const star = (c, r, w = 0.3) => { c.beginPath(); for (let i = 0; i < 4; i++) { const A = i * TAU / 4, B = A + TAU / 8, D = A + TAU / 4; c.lineTo(Math.cos(A) * r, Math.sin(A) * r); c.quadraticCurveTo(Math.cos(B) * w * r, Math.sin(B) * w * r, Math.cos(D) * r, Math.sin(D) * r); } c.fill(); };
const petal = (c, r) => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.75, -r * 0.25, r * 0.5, r * 0.55, 0, r); c.bezierCurveTo(-r * 0.5, r * 0.55, -r * 0.75, -r * 0.25, 0, -r); c.fill(); };
const bitmap = (b, x, y, z, rows, col) => rows.forEach((row, j) => [...row].forEach((on, i) => { if (on !== " ") b.rect(x + i * z, y + j * z, z * 1.04, z * 1.04, col); }));

const TRIMS = {
  // a desktop window
  "starlight": (b) => {
    const { w, h } = b; b.mat(1.7, 8.6, 1.7, 6.6, "#d3e2fb"); b.box(1.7, 8.6, w - 3.4, h - 15.2, "#7d9fdc", 0.35); b.line([[0.9, h - 0.9], [0.9, 0.9], [w - 0.9, 0.9]], "#ffffff", 0.5);
    b.rect(1.7, 1.7, w - 3.4, 6, b.fade(0, w, 4, "#2b5fd0", "#5f97f0", "#b4d6ff"));
    b.on(5.2, 4.7, (c) => { c.fillStyle = "#fff"; c.scale(0.75, 1); star(c, 2.5, 0.36); }); b.text(8.6, 4.7, "starlight.exe", 4, "#ffffff", { bold: true });
    for (let i = 0; i < 3; i++) { const x = w - 17.2 + i * 5.1; b.button(x, 2.4, 4.6, 4.6, "#dbe7fb", "#ffffff", "#6d8cc9"); if (i === 0) b.line([[x + 1.2, 5.6], [x + 3, 5.6]], "#1d3f8f", 0.5); if (i === 1) b.box(x + 1.2, 3.6, 2.1, 2, "#1d3f8f", 0.5); if (i === 2) { b.line([[x + 1.3, 3.7], [x + 3.2, 5.6]], "#1d3f8f", 0.5); b.line([[x + 3.2, 3.7], [x + 1.3, 5.6]], "#1d3f8f", 0.5); } }
    b.text(5, h - 3.8, "1 wish selected", 3.2, "#2b509f"); b.text(w - 5, h - 3.8, b.date, 3.2, "#2b509f", { align: "right" });
  },
  // a postage stamp with punched edges
  "fairy-garden": (b) => {
    const { w, h } = b, pts = [], n = Math.round(w / 4.2), m = Math.round(h / 4.2); b.mat(4.6, 4.6, 4.6, 9.4, "#f6f8e6"); b.box(4.6, 4.6, w - 9.2, h - 14, "#3f9a64", 0.4);
    for (let i = 0; i < n; i++) pts.push([(i + 0.5) / n * w, 1.5], [(i + 0.5) / n * w, h - 1.5]); for (let i = 1; i < m - 1; i++) pts.push([1.5, (i + 0.5) / m * h], [w - 1.5, (i + 0.5) / m * h]);
    for (const [x, y] of pts) b.dot(x, y, 0.85, "#9dc3a3");
    b.on(7, h - 6, (c) => { c.fillStyle = "#e58fae"; for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.translate(0, -1.1); petal(c, 1.05); c.restore(); } c.fillStyle = "#f4cf5a"; c.beginPath(); c.arc(0, 0, 0.55, 0, TAU); c.fill(); });
    b.text(10.4, h - 6, "fairy garden", 3.9, "#1f7a4d", { bold: true }); b.text(w - 5.4, h - 6, b.date, 3.2, "#1f7a4d", { align: "right" });
  },
  // a fortune card with a gold line
  "compass-star": (b) => {
    const { w, h } = b; b.mat(3.6, 3.6, 3.6, 9.6, "#3b2673"); b.box(1.7, 1.7, w - 3.4, h - 3.4, "#f0cf86", 0.35); b.box(3.6, 3.6, w - 7.2, h - 13.2, "#f0cf86", 0.5);
    for (const [x, y] of [[3.6, 3.6], [w - 3.6, 3.6], [3.6, h - 9.6], [w - 3.6, h - 9.6]]) { b.dot(x, y, 2.3, "#3b2673"); b.on(x, y, (c) => { c.fillStyle = "#f7dc9b"; star(c, 2.2, 0.28); }); }
    b.text(w / 2, h - 5.5, "compass star", 4, "#fbe7b8", { align: "center", bold: true }); b.text(5.4, h - 5.5, "XVII", 3.2, "#e0bd78"); b.text(w - 5.4, h - 5.5, b.date, 3, "#e0bd78", { align: "right" });
  },
  // a piece of film
  "black-and-white": (b) => {
    const { w, h } = b, n = Math.max(5, Math.round(w / 7)); b.mat(1.6, 9, 1.6, 9, "#161616");
    for (let i = 0; i < n; i++) for (const y of [5.1, h - 7.8]) b.rect((i + 0.5) / n * w - 1.5, y, 3, 2.7, "#f2f2ee");
    b.text(6, 2.9, "12", 2.8, "#e9c987"); b.text(w * 0.32, 2.9, "black and white 400", 2.8, "#e9c987"); b.text(w - 6, 2.9, "12A", 2.8, "#e9c987", { align: "right" });
    b.text(6, h - 2.9, b.date, 2.8, "#e9c987"); b.shape([[w - 8.4, h - 3.9], [w - 6, h - 2.9], [w - 8.4, h - 1.9]], "#e9c987");
  },
  // a small television with a panel of knobs
  "old-tv": (b) => {
    const { w, h } = b, p = Math.min(12.5, w * 0.16), x = w - p / 2 - 0.4; b.mat(3.6, 3.6, p, 6.8, "#d9b48c"); b.mat(2.6, 2.6, p - 1, 5.8, "#d9b48c", 4.4);
    const inner = b.mat(4.4, 4.4, p + 0.8, 7.6, "#00000000", 4.2); b.line(inner, "#3a2030", 1.9, 1, true); b.line(inner, "#7a4c50", 0.4, 0.8, true);
    b.box(1.2, 1.2, w - 2.4, h - 2.4, "#a87f5d", 0.35);
    for (const [y, a] of [[9.5, 0.9], [20.5, -0.6]]) { b.dot(x, y, 3.8, "#8c5f49"); b.dot(x, y, 3.1, "#3a2030"); b.on(x, y, (c) => { c.rotate(a); c.fillStyle = "#f3dcb8"; c.fillRect(-0.4, -2.7, 0.8, 2.7); }); }
    for (let y = 28; y < h - 13; y += 2.1) b.line([[x - 3, y], [x + 3, y]], "#6b4238", 0.7);
    b.dot(x, h - 8.2, 0.9, "#e2574c"); b.text(6, h - 3.5, "old tv", 3.2, "#5b3330", { bold: true }); b.text(w - p - 1, h - 3.5, b.date, 2.8, "#5b3330", { align: "right" });
  },
  // the screen of a paused video recorder
  "glitch": (b, t) => {
    const { w, h } = b, ink = "#f4fffb", deep = "#201a45", say = (x, y, s, z, o = {}) => { b.text(x + 0.35, y + 0.35, s, z, deep, o); b.text(x, y, s, z, ink, { ...o, bold: true }); };
    b.mat(1.7, 1.7, 1.7, 1.7, "#26233d");
    for (const [x, y, i, j] of [[5, 5, 1, 1], [w - 5, 5, -1, 1], [w - 5, h - 5, -1, -1], [5, h - 5, 1, -1]]) for (const [c, z] of [[deep, 1.3], [ink, 0.6]]) b.line([[x + i * 6, y], [x, y], [x, y + j * 6]], c, z, 1);
    for (const i of [8.2, 10.7]) { b.rect(i - 0.35, 7.95, 2, 4.9, deep); b.rect(i, 8.3, 1.3, 4.2, ink); } say(14, 10.4, "PAUSE", 4.4);
    if (Math.sin(t * 4) > -0.5) b.dot(w - 23.5, 10.4, 1.35, "#ff4d5e"); say(w - 8, 10.4, "GLITCH", 4, { align: "right" });
    say(8, h - 9.4, "SP 0:12:26", 3.8); say(w - 8, h - 9.4, b.date, 3.8, { align: "right" });
  },
  // a CD in its case
  "dizzy": (b) => {
    const { c, w, h } = b, r = Math.min(w - 20, h) * 0.47, cx = (w + 1) / 2, cy = h / 2;
    b.on(cx, cy, () => { for (const [z, a, l] of [[r, 0.45, 0.35], [r * 0.985, 0.2, 0.9]]) { c.globalAlpha = a; c.lineWidth = l; c.strokeStyle = "#ffffff"; c.beginPath(); c.arc(0, 0, z, 0, TAU); c.stroke(); } });
    b.mat(1.2, 1.2, 1.2, 1.2, "#f3f5e6"); b.rect(0, 0, 7.4, h, "#f3f5e6"); b.rect(7.4, 1.2, 0.7, h - 2.4, "#6d7b4a", 0.55);
    b.text(3.9, h - 5.5, "dizzy", 4, "#35451f", { turn: -1, bold: true }); b.text(3.9, 5.5, b.date, 2.9, "#35451f", { turn: -1, align: "right" });
    b.rect(w - 8.6, 1.2, 6.2, h - 2.4, "#a9c23f"); b.rect(w - 8.6, 1.2, 0.45, h - 2.4, "#ffffff", 0.8); b.text(w - 5.4, 5.5, "side A   45 rpm", 3.1, "#26330f", { turn: 1 });
    b.on(w - 17.5, h - 7.4, () => { c.rotate(-0.1); c.fillStyle = "#ffe14d"; c.fillRect(-6.6, -2.4, 13.2, 4.8); }); b.on(w - 17.5, h - 7.4, () => { c.rotate(-0.1); c.fillStyle = "#3a3a10"; c.font = `3.1px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("no. 12", 0, 0.1); });
  },
  // a page from a ring notebook, with tape
  "cat-doodle": (b) => {
    const { c, w, h } = b; b.mat(7.6, 3, 3, 9.6, "#fbf7ef"); for (let y = h - 6.4; y < h; y += 3.2) b.line([[7.6, y], [w - 1, y]], "#b9cbe6", 0.25, 0.9); b.line([[7.6, 0.6], [7.6, h - 0.6]], "#e79aa6", 0.3, 0.9);
    const n = Math.max(4, Math.round(h / 7.5)); for (let i = 0; i < n; i++) { const y = (i + 0.5) / n * h; b.dot(3.7, y, 1.25, "#8c8494"); b.line([[0.2, y - 0.6], [3.5, y - 0.2]], "#d5d2dc", 0.8); }
    b.on(w * 0.5, 2.6, () => { c.rotate(-0.04); c.globalAlpha = 0.88; c.fillStyle = "#f6b9c6"; c.fillRect(-9, -2.2, 18, 4.4); c.fillStyle = "#fff"; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(i * 2.6, i % 2 ? 0.8 : -0.8, 0.5, 0, TAU); c.fill(); } });
    b.on(11.5, h - 5, () => { c.fillStyle = "#3d3348"; c.beginPath(); c.ellipse(0, 0.8, 1.5, 1.2, 0, 0, TAU); c.fill(); for (const [x, y] of [[-1.7, -0.6], [-0.6, -1.5], [0.6, -1.5], [1.7, -0.6]]) { c.beginPath(); c.arc(x, y, 0.55, 0, TAU); c.fill(); } });
    b.text(14.6, h - 4.8, "cat doodle", 4, "#3d3348", { bold: true }); b.text(w - 4, h - 4.8, b.date, 3.2, "#3d3348", { align: "right" });
  },
  // a text terminal
  "ascii-art": (b, t) => {
    const { w, h } = b; b.mat(1.4, 7.6, 1.4, 7.4, "#0d1a16"); b.rect(1.4, 1.4, w - 2.8, 5.4, "#1f3b31"); b.box(1.4, 7.6, w - 2.8, h - 15, "#3f7d64", 0.3);
    ["#ff7d6e", "#ffd25e", "#7fe3a1"].forEach((k, i) => b.dot(4.6 + i * 3.6, 4.1, 1.1, k)); b.text(w / 2, 4.1, "ascii art", 3.7, "#d6ffe6", { align: "center", bold: true });
    b.text(5, h - 4, "> say cheese", 3.5, "#8df0b5"); if (Math.sin(t * 5) > -0.3) b.rect(27.1, h - 5.7, 1.9, 3.4, "#8df0b5"); b.text(w - 5, h - 4, b.date, 3.2, "#8df0b5", { align: "right" });
  },
  // a print held in an album by paper corners
  "vintage-booth": (b) => {
    const { w, h } = b; b.mat(4.4, 4.4, 4.4, 10, "#f1e6d1"); b.box(4.4, 4.4, w - 8.8, h - 14.4, "#8d745a", 0.3); b.box(1.5, 1.5, w - 3, h - 3, "#cdb897", 0.3);
    for (const [x, y, i, j] of [[0, 0, 1, 1], [w, 0, -1, 1], [w, h, -1, -1], [0, h, 1, -1]]) { b.shape([[x, y], [x + i * 9, y], [x, y + j * 9]], "#4b3425"); b.line([[x + i * 7.6, y + j * 0.6], [x + i * 0.6, y + j * 7.6]], "#8d6d50", 0.25); }
    b.text(w / 2, h - 5.4, "vintage booth", 4, "#4b3425", { align: "center", bold: true }); b.text(w - 9.8, h - 5.4, b.date, 3, "#a2452f", { align: "right" });
  },
  // a handheld game, with its message box
  "big-pixels": (b, t) => {
    const { w, h } = b, y = h - 14; b.mat(1.6, 1.6, 1.6, 1.6, "#1c2430");
    b.rect(3.4, y, w - 6.8, 11, "#1c2430"); b.box(4.6, y + 1.2, w - 9.2, 8.6, "#ffffff", 0.7); for (const [i, j] of [[3.4, y], [w - 4.6, y], [3.4, h - 4.2], [w - 4.6, h - 4.2]]) b.rect(i, j, 1.2, 1.2, "#ffffff");
    b.text(8, y + 3.9, "A wild YOU appears!", 3.6, "#ffffff"); b.text(8, y + 7.6, "big pixels", 2.9, "#9fd0ff"); b.text(w - 11, y + 7.6, b.date, 2.9, "#9fd0ff", { align: "right" });
    if (Math.sin(t * 5) > 0) b.shape([[w - 8.6, y + 6.6], [w - 5.8, y + 6.6], [w - 7.2, y + 8.4]], "#ffffff");
    for (let i = 0; i < 3; i++) { bitmap(b, 4.2 + i * 6.6, 4.2, 0.8, [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "], "#1c2430"); bitmap(b, 3.8 + i * 6.6, 3.8, 0.8, [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "], i < 2 ? "#ff5d6c" : "#ffffff"); }
  },
  // a comic book cover
  "comic": (b) => {
    const { c, w, h } = b; b.mat(3.2, 11, 3.2, 3.2, "#fff6df"); b.box(3.2, 11, w - 6.4, h - 14.2, "#221a3c", 0.9); b.rect(3.2, 2, w - 6.4, 7.6, "#ffd93d"); b.box(3.2, 2, w - 6.4, 7.6, "#221a3c", 0.6);
    b.text(5.6, 6.2, "COMIC PRINT", 5.4, "#221a3c", { bold: true }); b.text(5.2, 5.8, "COMIC PRINT", 5.4, "#e8433f", { bold: true }); b.text(w - 5.4, 5.8, b.date, 3.2, "#221a3c", { align: "right" });
    b.on(w - 11, h - 11, () => { c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 4.6 : 6.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = "#e8433f"; c.fill(); c.strokeStyle = "#221a3c"; c.lineWidth = 0.6; c.lineJoin = "round"; c.stroke(); c.rotate(-0.15); c.fillStyle = "#fff"; c.font = `4px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("No.1", 0, 0.2); });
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
