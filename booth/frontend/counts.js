/* The countdowns. Every filter has its own, made of the same stuff as the object around its picture (filters/windows.js), and the
   pink one belongs to Cat doodle alone (fkyl). Only ever drawn on the screen, never in a photo.
   All are drawn on a sheet where the middle of the number is 0,0 and the number is about 72 high. app.js puts that on the
   middle of the frame. A design gets (c, n, t, word, still):
     c: canvas   n: the number   t: seconds this number has been up, 0 to 1   word: what to say under it, or "" when there is no room
     still: a scale that undoes the pop, for what should keep its size
   `reach` is how far below the middle a design needs room, without and with its word. big: how much larger it is drawn, for
   designs whose number is small beside what is round it. */
const TAU = Math.PI * 2;
const DOT = "DotGothic16, monospace", SERIF = "Cinzel, Georgia, serif", FILM = "Anton, Impact, sans-serif", TUBE = "VT323, monospace", GROOVE = "Shrikhand, Georgia, serif";
const MARQUEE = "Limelight, Georgia, serif", BLOCK = '"Press Start 2P", monospace', LOUD = "Bangers, Impact, sans-serif", CUTE = '"Cherry Bomb One", "Arial Rounded MT Bold", system-ui, sans-serif', PLAIN = 'Inter, system-ui, "Segoe UI", Roboto, sans-serif';
document.fonts && Promise.all([DOT, `700 ${SERIF}`, FILM, TUBE, GROOVE, MARQUEE, BLOCK, LOUD, CUTE].map((f) => document.fonts.load(f.startsWith("700 ") ? `700 40px ${f.slice(4)}` : `40px ${f}`, "0123 Pose!"))).catch(() => {});
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const ring = (c, r, x = 0, y = 0) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const star = (c, x, y, r, w = 0.3) => { c.save(); c.translate(x, y); c.beginPath(); for (let i = 0; i < 4; i++) { const A = i * TAU / 4, B = A + TAU / 8, D = A + TAU / 4; c.lineTo(Math.cos(A) * r, Math.sin(A) * r); c.quadraticCurveTo(Math.cos(B) * w * r, Math.sin(B) * w * r, Math.cos(D) * r, Math.sin(D) * r); } c.fill(); c.restore(); };
const leaf = (c, r) => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.5, 0, -r); c.quadraticCurveTo(-r * 0.5, -r * 0.5, 0, 0); c.fill(); };
/* Letters with their real middle on x, y: fonts leave different room above and below. tall: how high a 0 gets.
   coats: [colour, line width, dx, dy] from back to front, width 0 fills */
function put(c, s, font, tall, x, y, coats, weight = "") {
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  c.font = `${weight} 100px ${font}`; const z = tall / (c.measureText("0").actualBoundingBoxAscent || 72);
  const m = c.measureText(s), up = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, side = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  c.save(); c.translate(x, y); c.scale(z, z);
  for (const [col, width, dx = 0, dy = 0] of coats) { if (width) { c.strokeStyle = col; c.lineWidth = width / z; c.strokeText(s, side + dx / z, up + dy / z); } else { c.fillStyle = col; c.fillText(s, side + dx / z, up + dy / z); } }
  c.restore();
  return { w: m.width * z };
}
/* a number made of little squares or characters: 5 wide, 7 high */
const BITS = ["01110100011001110101110011000101110", "00100011000010000100001000010001110", "01110100010000100010001000100011111", "11111000100010000010000011000101110", "00010001100101010010111110001000010", "11111100001111000001000011000101110", "00110010001000011110100011000101110", "11111000010001000100010000100001000", "01110100011000101110100011000101110", "01110100011000101111000010001001100"];
const cells = (n) => [...BITS[n % 10]].flatMap((on, i) => (on === "1" ? [[(i % 5) - 2, Math.floor(i / 5) - 3]] : []));

const DESIGNS = {
  // the desktop is loading: a pixel number, and a bar that fills up
  "starlight": { big: 1.1, reach: [62, 88], draw(c, n, t, word) {
    put(c, `${n}`, DOT, 76, 0, 0, [["#0f2f86", 15, 3, 4], ["#0f2f86", 15], ["#ffffff", 8], ["#3d7be6", 0]]);
    c.fillStyle = "#ffffff"; for (const [x, y, r, o] of [[-46, -30, 13, 0], [45, -14, 9, 0.35], [-40, 24, 7, 0.65]]) { const z = r * (0.65 + 0.35 * Math.sin((t + o) * TAU)); c.fillStyle = "#1f4fc0"; star(c, x, y, z * 1.5, 0.42); c.fillStyle = "#e8f2ff"; star(c, x, y, z); }
    c.fillStyle = "#0f2f86"; c.fillRect(-44, 50, 88, 15); c.fillStyle = "#eaf2ff"; c.fillRect(-42, 52, 84, 11);
    for (let i = 0; i < Math.ceil(t * 10); i++) { c.fillStyle = i % 2 ? "#4d8bee" : "#2f66d4"; c.fillRect(-40 + i * 8, 54, 7, 7); }
    if (word) put(c, word, DOT, 17, 0, 80, [["#0f2f86", 7], ["#ffffff", 0]]);
  } },
  // a wreath that grows all the way round in a second
  "fairy-garden": { big: 1.2, reach: [58, 84], draw(c, n, t, word) {
    ring(c, 46); c.fillStyle = "#fbfaea"; c.globalAlpha = 0.62; c.fill(); c.globalAlpha = 1;
    const grown = 0.3 + 0.7 * ease(t * 1.15), from = TAU / 4;
    c.strokeStyle = "#2f7a4c"; c.lineWidth = 2.4; c.lineCap = "round"; for (const way of [1, -1]) { c.beginPath(); c.arc(0, 0, 46, from, from + way * grown * TAU / 2, way < 0); c.stroke(); }
    for (let i = 0; i < 24; i++) { const way = i % 2 ? 1 : -1, at = (Math.floor(i / 2) + 0.6) / 12, z = clamp((grown - at) * 9, 0, 1); if (!z) continue; const a = from + way * at * TAU / 2; c.save(); c.translate(Math.cos(a) * 46, Math.sin(a) * 46); c.rotate(a + (way > 0 ? TAU / 2 : 0) + (i % 4 < 2 ? 0.75 : 2.3)); c.fillStyle = i % 4 < 2 ? "#3f8f5c" : "#74b986"; leaf(c, 15 * z); c.restore(); }
    for (const [way, at, r, col] of [[1, 0.02, 9, "#ee95b4"], [1, 0.36, 6.5, "#fff3f7"], [-1, 0.3, 7, "#f6bed0"], [1, 0.68, 8, "#ee95b4"], [-1, 0.64, 6.5, "#fff3f7"], [-1, 0.94, 8, "#f6bed0"]]) {
      const z = clamp((grown - at) * 9, 0, 1), a = from + way * at * TAU / 2; if (!z) continue; c.save(); c.translate(Math.cos(a) * 46, Math.sin(a) * 46); c.fillStyle = col; for (let i = 0; i < 5; i++) { ring(c, r * 0.5 * z, Math.cos(i * TAU / 5) * r * 0.55, Math.sin(i * TAU / 5) * r * 0.55); c.fill(); } c.fillStyle = "#f0b945"; ring(c, r * 0.32 * z); c.fill(); c.restore();
    }
    put(c, `${n}`, SERIF, 54, 0, 0, [["#fbfaea", 7], ["#1f6b45", 0]], 700);
    if (word) put(c, word, SERIF, 15, 0, 74, [["#fbfaea", 7], ["#1f6b45", 0]], 700);
  } },
  // a gold compass whose needle goes round once a second
  "compass-star": { big: 1.05, reach: [60, 86], draw(c, n, t, word) {
    const gold = c.createLinearGradient(-50, -50, 50, 50); ["#c8974a", "#fbe8b2", "#d3a557", "#fbe8b2", "#c8974a"].forEach((k, i) => gold.addColorStop(i / 4, k));
    ring(c, 50); c.fillStyle = "#2b1a5c"; c.globalAlpha = 0.66; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = gold; c.lineWidth = 3; ring(c, 50); c.stroke(); c.lineWidth = 1; ring(c, 40); c.stroke();
    c.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = i % 4 ? 46 : 42.5; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); } c.stroke();
    c.fillStyle = gold; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); c.beginPath(); c.moveTo(0, -60); c.lineTo(5, -49); c.lineTo(0, -44); c.lineTo(-5, -49); c.fill(); c.restore(); }
    c.save(); c.rotate(t * TAU); c.fillStyle = "#ffffff"; star(c, 0, -45, 11, 0.28); c.restore();
    put(c, `${n}`, SERIF, 52, 0, 0, [["#2b1a5c", 9], [gold, 0]], 700);
    if (word) put(c, word, SERIF, 15, 0, 77, [["#2b1a5c", 8], ["#fbe8b2", 0]], 700);
  } },
  // the leader at the start of a film reel
  "black-and-white": { big: 1.2, reach: [56, 84], draw(c, n, t, word) {
    c.save(); ring(c, 54); c.clip(); c.globalAlpha = 0.72; c.fillStyle = "#d9d7d0"; c.fillRect(-54, -54, 108, 108);
    c.fillStyle = "#8d8b86"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 90, -TAU / 4, -TAU / 4 + t * TAU); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = "#161514"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-54, 0); c.lineTo(54, 0); c.moveTo(0, -54); c.lineTo(0, 54); c.stroke();
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(t * TAU) * 60, -Math.cos(t * TAU) * 60); c.stroke(); c.restore();
    c.strokeStyle = "#f6f4ee"; c.lineWidth = 3; ring(c, 52.5); c.stroke(); c.strokeStyle = "#161514"; c.lineWidth = 2; for (const r of [50, 43]) { ring(c, r); c.stroke(); }
    put(c, `${n}`, FILM, 60, 0, 0, [["#e9e7e0", 5], ["#161514", 0]]);
    // scratches, new ones six times a second
    c.strokeStyle = "#ffffff"; c.lineWidth = 0.8; for (let i = 0, k = Math.floor(t * 6) + n * 9; i < 3; i++) { const x = (rnd(k + i * 5) - 0.5) * 70, y = (rnd(k + i) - 0.5) * 60; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + 20); c.stroke(); }
    if (word) put(c, word.toUpperCase(), FILM, 17, 0, 73, [["#161514", 7], ["#f6f4ee", 0]]);
  } },
  // the channel number on an old tube, which opens from a bright line every second
  "old-tv": { big: 1.2, reach: [50, 82], draw(c, n, t, word) {
    const open = 0.06 + 0.94 * ease(t * 5), glass = () => { c.beginPath(); c.moveTo(-54, -42); c.quadraticCurveTo(0, -50, 54, -42); c.quadraticCurveTo(61, 0, 54, 42); c.quadraticCurveTo(0, 50, -54, 42); c.quadraticCurveTo(-61, 0, -54, -42); c.closePath(); };
    c.save(); c.scale(1, open); glass(); c.fillStyle = open < 0.5 ? "#fff6dc" : "#2a1526"; c.globalAlpha = open < 0.5 ? 0.9 : 0.68; c.fill(); c.globalAlpha = 1; c.clip();
    if (open > 0.5) {
      put(c, `${n}`, TUBE, 66, 6, 0, [["#ff8a5c", 0, 1.8, 0], ["#54e0c0", 0, -1.8, 0], ["#fff2d2", 0]]); put(c, "CH", TUBE, 15, -38, -25, [["#ffcf8a", 0]]);
      ["#f2ead6", "#e9c54c", "#58b8a8", "#6aa35a", "#b0568c", "#c9503c", "#3c4a86"].forEach((k, i) => { c.fillStyle = k; c.fillRect(-60 + i * 17.2, 37, 17.4, 14); });
      c.fillStyle = "rgba(20,6,20,.3)"; for (let y = -48; y < 50; y += 4) c.fillRect(-62, y, 124, 1.6);
      c.fillStyle = "rgba(255,244,214,.2)"; c.fillRect(-62, -50 + t * 110, 124, 7);
    }
    c.restore(); c.save(); c.scale(1, open); glass(); c.restore(); c.strokeStyle = "#efe0c2"; c.lineWidth = 3.4; c.stroke();
    if (word) put(c, word, "Yellowtail, cursive", 22, 0, 69, [["#5a3014", 7], ["#ffeccb", 0]]);
  } },
  // the picture slips: the number in slices, its colours apart
  "glitch": { big: 1.1, reach: [46, 76], draw(c, n, t, word) {
    const k = Math.floor(t * 14) + n * 31, wild = t < 0.25 ? 1 : t > 0.62 && t < 0.72 ? 0.45 : 0.12, H = 92;
    for (let i = 0, y = -H / 2; y < H / 2; i++) {
      const h = 7 + rnd(i + k) * 16, x = (rnd(i * 3 + k) - 0.5) * 34 * wild, split = 2.6 + 7 * wild * rnd(i + k + 5);
      c.save(); c.beginPath(); c.rect(-90, y, 180, h + 0.3); c.clip(); c.translate(x, 0); put(c, `${n}`, FILM, 78, 0, 0, [["#14102e", 9], ["#19e3ff", 0, -split, 0], ["#ff2f7e", 0, split, 0], ["#f8fffd", 0]]); c.restore(); y += h;
    }
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#19e3ff" : "#ff2f7e"; c.globalAlpha = 0.85; c.fillRect((rnd(i + k) - 0.5) * 110 - 10, (rnd(i * 7 + k) - 0.5) * 86, 8 + rnd(i + k + 2) * 22, 2.4); } c.globalAlpha = 1;
    if (word) { const s = `${word.toUpperCase()}`; put(c, s, FILM, 18, 0, 64, [["#14102e", 7], ["#19e3ff", 0, -1.6, 0], ["#ff2f7e", 0, 1.6, 0], ["#f8fffd", 0]]); }
  } },
  // a record going round and round under the number
  "dizzy": { big: 1.2, reach: [56, 84], draw(c, n, t, word) {
    c.save(); c.rotate(t * TAU * 0.5 + n * Math.PI); c.globalAlpha = 0.6; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); const a = i * TAU / 12; c.arc(0, 0, 54, a, a + TAU / 12); c.fillStyle = i % 2 ? "#26330f" : "#c6e04f"; c.fill(); }
    c.globalAlpha = 1; c.strokeStyle = "#f4f7dc"; c.lineWidth = 2.6; ring(c, 54); c.stroke(); c.restore();
    const a = t * TAU, dx = Math.cos(a) * 6, dy = Math.sin(a) * 4;
    put(c, `${n}`, GROOVE, 62, 0, 0, [["#20290d", 9, dx, dy], ["#ff6fa3", 0, dx, dy], ["#20290d", 9], ["#fdffe9", 0]]);
    if (word) { c.save(); c.translate(0, 73); c.rotate(Math.sin(a) * 0.06); put(c, word, GROOVE, 19, 0, 0, [["#20290d", 8], ["#e4f58a", 0]]); c.restore(); }
  } },
  // white letters with a pink edge, in the letters of the booth's title
  "cat-doodle": { reach: [44, 78], draw(c, n, t, word, still) {
    lettering(c, `${n}`, 100, 0, 36);
    if (word) { c.scale(still, still); lettering(c, word, 42, 0, 77, 0.09); }      // only the number pops in
  } },
  // typed out: the number is made of characters, which fall into place
  "ascii-art": { big: 1.2, reach: [56, 82], draw(c, n, t, word) {
    c.fillStyle = "#06120c"; c.globalAlpha = 0.7; c.fillRect(-48, -54, 96, 108); c.globalAlpha = 1; c.strokeStyle = "#3ddc84"; c.lineWidth = 1.2; c.strokeRect(-48, -54, 96, 108);
    const set = "#%@&$8", junk = ".:;+=*?/", k = Math.floor(t * 18), on = new Set(cells(n).map(([x, y]) => `${x},${y}`)); c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 17px ui-monospace, Menlo, Consolas, monospace";
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const i = (y + 3) * 7 + x + 3, set2 = t * 3.2 > rnd(i + n), lit = on.has(`${x},${y}`); if (set2 && !lit) { c.fillStyle = "#1f6b45"; c.fillText(".", x * 12.6, y * 13.6); continue; } if (set2) { c.fillStyle = "#1d8a50"; c.fillRect(x * 12.6 - 6.4, y * 13.6 - 6.9, 12.8, 13.8); } c.fillStyle = set2 ? "#d9ffe8" : "#3ddc84"; c.fillText(set2 ? set[i % set.length] : junk[(i + k) % junk.length], x * 12.6, y * 13.6); }
    if (word) { const s = `> ${word.toLowerCase()}`; c.font = "700 20px ui-monospace, Menlo, Consolas, monospace"; c.lineJoin = "round"; c.strokeStyle = "#06120c"; c.lineWidth = 7; c.strokeText(s, -4, 71); c.fillStyle = "#b9ffd6"; c.fillText(s, -4, 71); if (t % 0.5 < 0.28) c.fillRect(c.measureText(s).width / 2 - 1, 62, 9, 17); }
  } },
  // a sign with light bulbs round it, like outside an old theatre. They go out one after the other
  "vintage-booth": { big: 1.05, reach: [60, 88], draw(c, n, t, word) {
    ring(c, 56); c.fillStyle = "#3a2416"; c.globalAlpha = 0.78; c.fill(); c.globalAlpha = 1; c.strokeStyle = "#d9b27a"; c.lineWidth = 2; for (const r of [56, 41]) { ring(c, r); c.stroke(); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - TAU / 4, lit = i / 16 >= t, x = Math.cos(a) * 48.5, y = Math.sin(a) * 48.5; if (lit) { c.fillStyle = "#ffdf9a"; c.globalAlpha = 0.35; ring(c, 7.5, x, y); c.fill(); c.globalAlpha = 1; } c.fillStyle = lit ? "#fff3cf" : "#7a573a"; ring(c, 4.2, x, y); c.fill(); }
    put(c, `${n}`, MARQUEE, 54, 0, 0, [["#1d110a", 7, 1.5, 2], ["#f6e3bd", 0]]);
    if (word) put(c, word, MARQUEE, 18, 0, 77, [["#3a2416", 8], ["#f6e3bd", 0]]);
  } },
  // an old video game: a life is lost every second
  "big-pixels": { big: 1.1, reach: [68, 92], draw(c, n, t, word) {
    const z = 11, px = (list, col, dx = 0, dy = 0) => { c.fillStyle = col; for (const [x, y] of list) c.fillRect((x - 0.5) * z + dx, (y - 0.5) * z + dy, z + 0.3, z + 0.3); }, on = cells(n), fat = on.flatMap(([x, y]) => [[x, y], [x - 0.45, y], [x + 0.45, y], [x, y - 0.45], [x, y + 0.45]]);
    px(fat, "#1a1c3a", 4, 5); px(fat, "#1a1c3a"); px(on, "#ffd23e"); c.fillStyle = "#fff6c2"; for (const [x, y] of on) c.fillRect((x - 0.5) * z, (y - 0.5) * z, z * 0.5, z * 0.28);
    const HEART = [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "], all = Math.min(n, 8), gone = t > 0.5 && Math.floor(t * 10) % 2; for (let i = 0; i < all; i++) { if (i === all - 1 && gone) continue; const x0 = (i - (all - 1) / 2) * 17 - 7, y0 = 51; for (const [col, g] of [["#1a1c3a", 1.4], ["#ff4b64", 0]]) { c.fillStyle = col; HEART.forEach((row, j) => [...row].forEach((v, m) => { if (v === "#") c.fillRect(x0 + m * 2 - g, y0 + j * 2 - g, 2.1 + g * 2, 2.1 + g * 2); })); } }
    if (word) put(c, word.toUpperCase(), BLOCK, 14, 0, 80, [["#1a1c3a", 8], ["#ffffff", 0]]);
  } },
  // BAM: a burst that jumps every second
  "comic": { big: 1.2, reach: [60, 86], draw(c, n, t, word) {
    const burst = (r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, z = i % 2 ? r * 0.72 : r * (0.92 + rnd(i + n * 7) * 0.16); c.lineTo(Math.cos(a) * z * 1.1, Math.sin(a) * z); } c.closePath(); c.fill(); };
    c.save(); c.rotate((n % 2 ? 1 : -1) * 0.1 * ease(t * 6)); burst(64, "#2a1f4a"); burst(58, "#e8342e"); burst(47, "#ffd23e");
    c.fillStyle = "#f59d1f"; for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 3.3) { ring(c, 0.5 + (y + 3) * 0.32, x * 8.5 + (y % 2) * 4.2, y * 8); c.fill(); } c.restore();
    c.save(); c.rotate(-0.06); put(c, `${n}`, LOUD, 60, 0, 0, [["#2a1f4a", 10, 3, 4], ["#2a1f4a", 10], ["#ffffff", 0]]); c.restore();
    if (word) { c.save(); c.translate(0, 74); c.rotate(-0.05); put(c, word.toUpperCase(), LOUD, 20, 0, 0, [["#2a1f4a", 9], ["#ffd23e", 0]]); c.restore(); }
  } },
};
/* for the main picture, which has no filter: plain, with a line that runs out */
const MAIN = { big: 1.2, reach: [54, 82], draw(c, n, t, word) {
  ring(c, 50); c.fillStyle = "#0a0a0a"; c.globalAlpha = 0.42; c.fill(); c.globalAlpha = 1; c.lineWidth = 5; c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.35)"; ring(c, 50); c.stroke();
  c.strokeStyle = "#fff"; c.beginPath(); c.arc(0, 0, 50, -TAU / 4 + t * TAU, TAU * 0.75); c.stroke();
  put(c, `${n}`, PLAIN, 50, 0, 0, [["#fff", 0]], 700);
  if (word) put(c, word, PLAIN, 17, 0, 73, [["rgba(10,10,10,.6)", 6], ["#fff", 0]], 700);
} };
/* White letters, a pink edge, and a thin dark one so they stay clear on a pink, white or busy picture. x is the middle and y the foot
   of the letters. hop: every other letter dances a little */
function lettering(ctx, text, px, x, y, hop = 0) {
  ctx.save(); ctx.translate(x, y); ctx.font = `${px}px ${CUTE}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
  const all = ctx.measureText(text), wide = all.width, tall = all.actualBoundingBoxAscent, shine = ctx.createLinearGradient(0, -tall, 0, 0);
  shine.addColorStop(0.45, "#ffffff"); shine.addColorStop(1, "#ffd9e8");
  const parts = hop ? [...text].map((l, i) => ({ l, x: ctx.measureText(text.slice(0, i)).width + ctx.measureText(l).width / 2 - wide / 2, y: (i % 2 ? -1 : 1) * hop * px * 0.3, turn: (i % 2 ? 1 : -1) * hop })) : [{ l: text, x: 0, y: 0, turn: 0 }];
  const each = (fn) => parts.forEach((p) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.turn); fn(p.l); ctx.restore(); });
  // one layer for the whole word at a time, or an edge would lie on the letter beside it
  for (const [width, colour, down] of [[0.27, "#6b1f47", 0.045], [0.27, "#6b1f47", 0], [0.2, "#ff5f9e", 0]]) { ctx.lineWidth = px * (hop ? width + 0.04 : width); ctx.strokeStyle = colour; each((l) => ctx.strokeText(l, 0, px * down)); }
  ctx.fillStyle = shine; each((l) => ctx.fillText(l, 0, 0));
  ctx.restore();
}
/* Draws the countdown of filter `id`, or the plain one when there is none, round the middle of the canvas as it is set now.
   size: how big 100 units of the sheet are. ms: how long this number has been up. deep: the room from the middle down to the edge.
   small: too small to read a word. rest: the size it shrinks to after it has popped in, which leaves more of the face free */
export function drawCountdown(ctx, id, n, ms, { word, size, deep, small, rest }) {
  const d = DESIGNS[id] || MAIN; size *= d.big || 1;
  const room = (deep / size) * 100, says = small || d.reach[1] > room ? "" : word, fit = Math.min(1, room / d.reach[0]);
  const s = Math.min(1, ms / 280), e = ease((ms - 380) / 260), pop = 1 + 2.4 * (s - 1) ** 3 + 1.4 * (s - 1) ** 2;
  const k = Math.max(0.01, pop) * (1 - (1 - rest) * e), z = (size / 100) * fit * k;
  ctx.save(); ctx.scale(z, z); d.draw(ctx, n, clamp(ms / 1000, 0, 0.999), says, 1 / k); ctx.restore();
}
/* a small number on a dark dot: which frame is first, second and so on. x, y: its middle */
export function badge(ctx, n, px, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(px / 100, px / 100); ring(ctx, 68); ctx.fillStyle = "#0a0a0acc"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 9; ctx.stroke(); put(ctx, `${n}`, PLAIN, 62, 0, 0, [["#fff", 0]], 700); ctx.restore();
}
