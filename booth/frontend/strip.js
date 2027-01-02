/* The picture strip: one tall print with the finished pictures under each other, like the paper strip that falls out of a photo booth.
   Every picture has its own frames and its own background photo. Visitors choose one of four styles; each works for any number of pictures.
   All measures are in u, a hundredth of the strip's width. No style recolours a picture or draws over the people in it. */
const TAU = Math.PI * 2;
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const poly = (x, p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
const shape = (x, px, py, s, col) => { // the booth's four-cornered frame, its signature on every style
  const p = [[0, 1], [9, 0], [10, 7.2], [1, 8]].map(([a, b]) => [px + a * s, py + b * s]);
  x.strokeStyle = x.fillStyle = col; x.lineWidth = s * 0.75; x.lineJoin = "round"; poly(x, p); x.stroke();
  for (const [a, b] of p) { x.beginPath(); x.arc(a, b, s * 1.15, 0, TAU); x.fill(); }
};
const say = (x, t, px, py, font, col, align = "left", track = 0) => { x.font = font; x.fillStyle = col; x.textAlign = align; x.textBaseline = "alphabetic"; x.letterSpacing = track + "px"; x.fillText(t, px + (align === "center" ? track / 2 : align === "right" ? track : 0), py); x.letterSpacing = "0px"; };
const WORD = ["no", "one", "two", "three", "four", "five", "six"];

/* ---------- simple: one flat colour, even margins, all the words in one line at the foot ---------- */
const simple = { edge: 5, gap: 2.6, head: 5, foot: 17, paint({ x, W, H, u, slots, pics, date }) {
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  slots.forEach((s, i) => x.drawImage(pics[i], s.x, s.y, s.w, s.h));
  const y = H - 7.1 * u;
  shape(x, 5.9 * u, y - 3.25 * u, u * 0.42, "#17171a");
  say(x, "Frame Booth", 12.6 * u, y, `600 ${4.1 * u}px Jost`, "#17171a");
  say(x, date, 95 * u, y, `400 ${3.3 * u}px Jost`, "#17171a", "right", u * 0.1);
} };

/* ---------- cute: gingham, a scalloped card with rounded pictures, a ribbon bow ---------- */
const scallop = (x, X, Y, w, h, r) => { // a card whose whole edge is small round bumps
  const nx = Math.round(w / (2 * r)), ny = Math.round(h / (2 * r)), rx = w / nx / 2, ry = h / ny / 2;
  x.beginPath(); x.moveTo(X, Y);
  for (let i = 0; i < nx; i++) x.ellipse(X + rx * (2 * i + 1), Y, rx, r, 0, Math.PI, TAU);
  for (let i = 0; i < ny; i++) x.ellipse(X + w, Y + ry * (2 * i + 1), r, ry, 0, -Math.PI / 2, Math.PI / 2);
  for (let i = nx - 1; i >= 0; i--) x.ellipse(X + rx * (2 * i + 1), Y + h, rx, r, 0, 0, Math.PI);
  for (let i = ny - 1; i >= 0; i--) x.ellipse(X, Y + ry * (2 * i + 1), r, ry, 0, Math.PI / 2, Math.PI * 1.5);
  x.closePath();
};
const heart = (x, cx, cy, s, col, turn = 0) => { x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(s, s); x.beginPath(); x.moveTo(0, 0.95); x.bezierCurveTo(-1.5, -0.1, -1.05, -1.05, -0.5, -0.95); x.bezierCurveTo(-0.2, -0.9, 0, -0.65, 0, -0.45); x.bezierCurveTo(0, -0.65, 0.2, -0.9, 0.5, -0.95); x.bezierCurveTo(1.05, -1.05, 1.5, -0.1, 0, 0.95); x.fillStyle = col; x.fill(); x.restore(); };
const bow = (x, cx, cy, s) => {
  const mid = "#ff86b0", dark = "#e9588c", light = "#ffb3cd";
  x.save(); x.translate(cx, cy); x.scale(s, s); x.lineJoin = "round";
  x.shadowColor = "rgba(160,50,100,.28)"; x.shadowBlur = s * 1.1; x.shadowOffsetY = s * 0.35;
  for (const d of [-1, 1]) { // tails
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(d * 2, 1.5, d * 2.4, 3.6, d * 4.6, 5.6); x.lineTo(d * 3.05, 5.75); x.lineTo(d * 2.35, 7.1); x.bezierCurveTo(d * 0.9, 5, d * 0.5, 2.6, d * -0.3, 0.6); x.closePath(); x.fillStyle = dark; x.fill();
  }
  for (const d of [-1, 1]) { // loops
    const g = x.createLinearGradient(0, 0, d * 7, 0); g.addColorStop(0, dark); g.addColorStop(0.35, mid); g.addColorStop(0.75, light); g.addColorStop(1, mid);
    x.beginPath(); x.moveTo(0, -0.5); x.bezierCurveTo(d * 2, -3.4, d * 5.6, -4.3, d * 6.7, -3); x.bezierCurveTo(d * 7.7, -1.5, d * 7.5, 1.7, d * 6.4, 2.6); x.bezierCurveTo(d * 5, 3.5, d * 2, 2, 0, 0.7); x.closePath(); x.fillStyle = g; x.fill();
  }
  x.shadowColor = "transparent"; x.strokeStyle = "rgba(200,50,110,.55)"; x.lineWidth = 0.16; x.lineCap = "round";
  for (const d of [-1, 1]) for (const [a, b, c, e] of [[3.9, -1.5, 2.3, -0.6], [3.6, 1.0, 2.2, 0.45], [4.6, -0.2, 2.9, -0.05]]) { x.beginPath(); x.moveTo(d * 1.1, e * 0.5); x.quadraticCurveTo(d * c, e * 1.2, d * a, b); x.stroke(); }
  const k = x.createLinearGradient(0, -1.3, 0, 1.4); k.addColorStop(0, light); k.addColorStop(1, mid); x.fillStyle = k; x.beginPath(); x.roundRect(-1.15, -1.35, 2.3, 2.75, 0.9); x.fill();
  x.restore();
};
const cute = { edge: 9, gap: 3, head: 24, foot: 24.5, paint({ x, W, H, u, slots, pics, date }) {
  x.fillStyle = "#fff6f9"; x.fillRect(0, 0, W, H);
  const n = 20, c = W / n; x.fillStyle = "rgba(255,150,188,.34)"; // gingham
  for (let i = 0; i < n; i += 2) x.fillRect(i * c, 0, c, H);
  for (let y = 0; y < H; y += c * 2) x.fillRect(0, y, W, c);
  const top = 7.5 * u, low = H - 6 * u;
  x.save(); x.shadowColor = "rgba(190,70,120,.3)"; x.shadowBlur = 1.6 * u; x.shadowOffsetY = 0.4 * u; scallop(x, 5.4 * u, top, 89.2 * u, low - top, 1.75 * u); x.fillStyle = "#fff"; x.fill(); x.restore();
  x.save(); x.setLineDash([0.9 * u, 0.9 * u]); x.lineCap = "round"; x.lineWidth = 0.28 * u; x.strokeStyle = "#ffb9d0"; x.beginPath(); x.roundRect(6.3 * u, top + 1 * u, 87.4 * u, low - top - 2 * u, 2.5 * u); x.stroke(); x.restore();
  slots.forEach((s, i) => { x.save(); x.beginPath(); x.roundRect(s.x, s.y, s.w, s.h, 2.6 * u); x.clip(); x.drawImage(pics[i], s.x, s.y, s.w, s.h); x.restore(); });
  bow(x, W / 2, 8 * u, 1.85 * u);
  for (const [a, b, s, col, t] of [[14, 15.5, 1.5, "#ffd257", -0.25], [20.5, 19.3, 1.05, "#9fd3ff", 0.2], [26, 14.6, 0.9, "#ff9dbf", -0.1], [86, 15.5, 1.5, "#9fd3ff", 0.25], [79.5, 19.3, 1.05, "#ff9dbf", -0.2], [74, 14.6, 0.9, "#ffd257", 0.1]]) heart(x, a * u, b * u, s * u, col, t);
  const y = H - 15.8 * u; x.font = `${7.8 * u}px "Cherry Bomb One"`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#f4679b"; x.fillText("Frame Booth", W / 2, y);
  const t = `600 ${3.1 * u}px Fredoka`; x.font = t; const w = x.measureText(date).width;
  say(x, date, W / 2, H - 10.3 * u, t, "#a4567a", "center"); heart(x, W / 2 - w / 2 - 2.6 * u, H - 11.35 * u, 0.95 * u, "#ffd257", -0.2); heart(x, W / 2 + w / 2 + 2.6 * u, H - 11.35 * u, 0.95 * u, "#9fd3ff", 0.2);
} };

/* ---------- sci-fi: pictures are the windows of a ship, over a planet's edge ---------- */
const scifi = { edge: 7.5, gap: 6.6, head: 14.5, foot: 37, paint({ x, W, H, u, slots, pics, when }) {
  const ice = "#a9e6ff", hot = "#ff8a3c", dim = "rgba(169,230,255,.42)", mono = (s) => `${s * u}px "Share Tech Mono"`;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#080b1c"); g.addColorStop(0.7, "#0d1535"); g.addColorStop(1, "#16285a"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = rng(77); for (let i = 0; i < 260 * (H / W / 2); i++) { x.fillStyle = `rgba(220,240,255,${0.2 + r() * 0.6})`; x.beginPath(); x.arc(r() * W, r() * H, (0.06 + r() * r() * 0.2) * u, 0, TAU); x.fill(); }
  // the planet
  const R = 120 * u, cy = H - 19 * u + R; x.save();
  const halo = x.createRadialGradient(W / 2, cy, R * 0.985, W / 2, cy, R * 1.11); halo.addColorStop(0, "rgba(150,225,255,.75)"); halo.addColorStop(0.18, "rgba(90,170,255,.34)"); halo.addColorStop(1, "rgba(60,110,255,0)"); x.fillStyle = halo; x.fillRect(0, H - 40 * u, W, 40 * u);
  const p = x.createLinearGradient(0, cy - R, 0, H); p.addColorStop(0, "#2a63a8"); p.addColorStop(0.16, "#12305f"); p.addColorStop(1, "#050a1a"); x.beginPath(); x.arc(W / 2, cy, R, 0, TAU); x.fillStyle = p; x.fill(); x.strokeStyle = "#dff6ff"; x.lineWidth = 0.3 * u; x.stroke(); x.restore();
  slots.forEach((s, i) => {
    const k = 3.6 * u, win = (o) => [[s.x - o + k, s.y - o], [s.x + s.w + o, s.y - o], [s.x + s.w + o, s.y + s.h + o - k], [s.x + s.w + o - k, s.y + s.h + o], [s.x - o, s.y + s.h + o], [s.x - o, s.y - o + k]];
    x.save(); poly(x, win(0)); x.clip(); x.drawImage(pics[i], s.x, s.y, s.w, s.h); x.restore();
    x.save(); x.shadowColor = "rgba(110,200,255,.9)"; x.shadowBlur = 1.5 * u; poly(x, win(0.15 * u)); x.strokeStyle = ice; x.lineWidth = 0.34 * u; x.stroke(); x.restore();
    // brackets at the cut corners
    x.strokeStyle = hot; x.lineWidth = 0.55 * u; const o = 1.3 * u;
    x.beginPath(); x.moveTo(s.x - o, s.y + k + 2.5 * u); x.lineTo(s.x - o, s.y + k - o * 0.6); x.lineTo(s.x + k - o * 0.6, s.y - o); x.lineTo(s.x + k + 2.5 * u, s.y - o); x.stroke();
    const X = s.x + s.w, Y = s.y + s.h; x.beginPath(); x.moveTo(X + o, Y - k - 2.5 * u); x.lineTo(X + o, Y - k + o * 0.6); x.lineTo(X - k + o * 0.6, Y + o); x.lineTo(X - k - 2.5 * u, Y + o); x.stroke();
    // ruler down the sides
    x.fillStyle = dim; for (let j = 0; j <= 20; j++) { const ty = s.y + s.h * (0.16 + j * 0.034), l = (j % 5 ? 0.9 : 1.9) * u; x.fillRect(X + 1.5 * u, ty, l, 0.16 * u); x.fillRect(s.x - 1.5 * u - l, ty, l, 0.16 * u); }
    say(x, `WINDOW ${i + 1}/${slots.length}`, s.x, Y + 3.1 * u, mono(2.2), ice, "left", 0.12 * u);
  });
  shape(x, 7.8 * u, 5.1 * u, 0.44 * u, hot);
  say(x, "FRAME BOOTH", 14.4 * u, 8.6 * u, `${3.9 * u}px Michroma`, "#eefaff", "left", 0.25 * u);
  const day = Math.floor((Date.UTC(when.getFullYear(), when.getMonth(), when.getDate()) - Date.UTC(when.getFullYear(), 0, 0)) / 864e5), d2 = (v) => String(v).padStart(2, "0");
  say(x, `DAY ${String(day).padStart(3, "0")}`, 92.5 * u, 8.5 * u, mono(3), ice, "right", 0.12 * u);
  say(x, [d2(when.getDate()), d2(when.getMonth() + 1), when.getFullYear()].join("."), W / 2, H - 6.2 * u, `${4.2 * u}px Michroma`, "#eefaff", "center", 0.5 * u);
} };

/* ---------- old-timey: cream card, lit booth sign, deckle-edged prints in photo corners ---------- */
const deckle = (x, X, Y, w, h, seed, u) => { const r = rng(seed), pts = [], st = 1.15 * u, j = () => (r() - 0.5) * 0.55 * u;
  for (let a = 0; a < w; a += st) pts.push([X + a, Y + j()]); for (let a = 0; a < h; a += st) pts.push([X + w + j(), Y + a]); for (let a = w; a > 0; a -= st) pts.push([X + a, Y + h + j()]); for (let a = h; a > 0; a -= st) pts.push([X + j(), Y + a]); poly(x, pts); };
const oldtimey = { edge: 9.4, gap: 7.6, head: 36.5, foot: 21, paint({ x, W, H, u, slots, pics, date, n }) {
  const ink = "#3b2618", red = "#9c2f24", gold = "#c08a3a";
  x.fillStyle = "#ecdcb9"; x.fillRect(0, 0, W, H);
  const age = x.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, H * 0.62); age.addColorStop(0, "rgba(255,248,225,.55)"); age.addColorStop(0.6, "rgba(236,216,175,0)"); age.addColorStop(1, "rgba(140,92,40,.38)"); x.fillStyle = age; x.fillRect(0, 0, W, H);
  const r = rng(5); for (let i = 0; i < 1500 * (H / W / 2); i++) { x.fillStyle = r() > 0.5 ? "rgba(110,70,30,.10)" : "rgba(255,250,235,.22)"; x.fillRect(r() * W, r() * H, (0.1 + r() * 0.25) * u, (0.1 + r() * 0.5) * u); }
  // printed border with hollow corners
  const rule = (o, lw, k) => { const a = o * u, b = W - a, c = H - a, q = k * u; x.beginPath(); x.moveTo(a + q, a); x.lineTo(b - q, a); x.arc(b, a, q, Math.PI, Math.PI / 2, true); x.lineTo(b, c - q); x.arc(b, c, q, -Math.PI / 2, Math.PI, true); x.lineTo(a + q, c); x.arc(a, c, q, 0, -Math.PI / 2, true); x.lineTo(a, a + q); x.arc(a, a, q, Math.PI / 2, 0, true); x.closePath(); x.lineWidth = lw * u; x.strokeStyle = ink; x.stroke(); };
  rule(2.6, 0.55, 4.4); rule(3.9, 0.18, 4.2);
  // the sign: rays, then an oxblood board with bulbs
  const cx = W / 2, by = 12.2 * u, bw = 68 * u, bh = 13.4 * u, bx = cx - bw / 2;
  x.save(); x.beginPath(); x.rect(5 * u, 5 * u, 90 * u, by + bh / 2 - 5 * u); x.clip(); x.fillStyle = "rgba(192,138,58,.5)"; for (let i = 0; i < 25; i++) { const a = Math.PI + (i + 0.25) * Math.PI / 25, b = a + Math.PI / 50; x.beginPath(); x.moveTo(cx, by + bh); x.arc(cx, by + bh, 21 * u, a, b); x.closePath(); x.fill(); } x.restore();
  const board = (o) => { x.beginPath(); x.roundRect(bx - o, by - o, bw + 2 * o, bh + 2 * o, Math.max(0.8 * u, 2.4 * u + o)); };
  x.save(); x.shadowColor = "rgba(60,30,10,.45)"; x.shadowBlur = 1.5 * u; x.shadowOffsetY = 0.5 * u; board(0); x.fillStyle = red; x.fill(); x.restore();
  board(-2.9 * u); x.strokeStyle = gold; x.lineWidth = 0.3 * u; x.stroke();
  const ins = 1.5 * u, bulbs = []; const nx = 23, ny = 4; for (let i = 0; i <= nx; i++) for (const y of [by + ins, by + bh - ins]) bulbs.push([bx + ins + (bw - 2 * ins) * i / nx, y]); for (let i = 1; i < ny; i++) for (const a of [bx + ins, bx + bw - ins]) bulbs.push([a, by + ins + (bh - 2 * ins) * i / ny]);
  for (const [a, b] of bulbs) { const q = x.createRadialGradient(a, b, 0, a, b, 1.5 * u); q.addColorStop(0, "rgba(255,236,170,.75)"); q.addColorStop(1, "rgba(255,210,110,0)"); x.fillStyle = q; x.fillRect(a - 1.5 * u, b - 1.5 * u, 3 * u, 3 * u); x.fillStyle = "#fff6d2"; x.beginPath(); x.arc(a, b, 0.58 * u, 0, TAU); x.fill(); }
  say(x, "Frame Booth", cx, by + bh / 2 + 2.45 * u, `${7 * u}px Limelight`, "#fdf0cd", "center");
  say(x, `${WORD[n]} poses while you wait`.toUpperCase(), cx, 31 * u, `500 ${2.7 * u}px Oswald`, ink, "center", 0.55 * u);
  slots.forEach((s, i) => {
    const b = 1.7 * u; x.save(); x.shadowColor = "rgba(60,35,10,.5)"; x.shadowBlur = 1.3 * u; x.shadowOffsetY = 0.5 * u; deckle(x, s.x - b, s.y - b, s.w + 2 * b, s.h + 2 * b, 11 + i * 7, u); x.fillStyle = "#fbf5e4"; x.fill(); x.restore();
    x.drawImage(pics[i], s.x, s.y, s.w, s.h);
    const o = 2.3 * u, L = 5.6 * u; x.fillStyle = ink; for (const [a, c, dx, dy] of [[s.x - o, s.y - o, 1, 1], [s.x + s.w + o, s.y - o, -1, 1], [s.x + s.w + o, s.y + s.h + o, -1, -1], [s.x - o, s.y + s.h + o, 1, -1]]) { poly(x, [[a, c], [a + dx * L, c], [a, c + dy * L]]); x.fill(); x.strokeStyle = "rgba(236,214,170,.5)"; x.lineWidth = 0.16 * u; x.beginPath(); x.moveTo(a + dx * (L - 1.5 * u), c + dy * 0.45 * u); x.lineTo(a + dx * 0.45 * u, c + dy * (L - 1.5 * u)); x.stroke(); }
  });
  // foot: a written line, and the date as a rubber stamp
  say(x, "a fine likeness", 10.5 * u, H - 9.6 * u, `${6.2 * u}px Yellowtail`, ink);
  x.save(); x.translate(76 * u, H - 11.6 * u); x.rotate(-0.07); x.globalAlpha = 0.85; x.strokeStyle = red; x.lineWidth = 0.42 * u; x.beginPath(); x.roundRect(-14.5 * u, -3.6 * u, 29 * u, 7.2 * u, 0.8 * u); x.stroke(); say(x, date, 0, 1.35 * u, `${3.9 * u}px "Special Elite"`, red, "center"); x.restore();
} };

const LIST = [["simple", "Simple", simple], ["cute", "Cute", cute], ["scifi", "Sci-fi", scifi], ["oldtimey", "Old-timey", oldtimey]];
/* the styles in the order of their buttons: {id, name} */
export const STRIP_STYLES = LIST.map(([id, name]) => ({ id, name }));
const MOST = 12000;       // a taller strip than this is made smaller, as browsers fail on very large pictures

/* style: an id from STRIP_STYLES. pictures: the finished pictures in the order they were taken, all the same shape.
   wide: how wide each picture is drawn, at most its own width. Wait for the fonts (stripFonts) first */
export function pictureStrip({ style, pictures, when = new Date(), wide = Infinity }) {
  const S = LIST.find(([id]) => id === style)[2], n = pictures.length, ratio = pictures[0].height / pictures[0].width, side = 1 - S.edge / 50;
  const tall = (S.head + S.foot + S.gap * (n - 1)) / 100 + side * ratio * n;     // the strip's height for a width of 1
  const pw = Math.round(Math.min(wide, pictures[0].width, (MOST / tall) * side)), W = Math.round(pw / side), u = W / 100, h = pw * ratio, H = Math.round(W * tall);
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d"); x.imageSmoothingQuality = "high";
  const slots = pictures.map((_, i) => ({ x: (W - pw) / 2, y: S.head * u + i * (h + S.gap * u), w: pw, h }));
  const date = when.toLocaleDateString("en-GB", { day: "numeric", month: style === "oldtimey" ? "short" : "long", year: "numeric" });
  S.paint({ x, W, H, u, slots, pics: pictures, n, when, date: style === "oldtimey" ? date.toUpperCase() : date });
  return c;
}
const FONTS = ['400 40px Jost', '600 40px Jost', '40px "Cherry Bomb One"', '600 40px Fredoka', '40px Michroma', '40px "Share Tech Mono"', '40px Limelight', '500 40px Oswald', '40px Yellowtail', '40px "Special Elite"'];
export const stripFonts = () => Promise.allSettled(FONTS.map((f) => document.fonts?.load(f, "Frame Booth 0123")));
