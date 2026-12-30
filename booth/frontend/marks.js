/* The little boxes on the fingertips and the readout beside each hand, while a frame is being made. Live only: they are
   never in a photo. The numbers are real: SIG is how sure the tracking is of that hand, ID:TIP how many of its tips it sees, and the small
   one under each box is where that fingertip is: across (X) or down (Y) the picture, in camera pixels. */
const FONT = "DotGothic16, ui-monospace, Menlo, Consolas, monospace";
const TIPS = [4, 8, 12, 16, 20];
const PALE = "rgba(236,250,242,.95)", DARK = "rgba(10,20,16,.55)";
const ODD = "キヘブロアイウカサタナミ";                                     // now and then a letter flickers into one of these
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* smooths the tips a little, so their boxes don't shiver. Hands are told apart by .id (steady.js) */
const calm = new Map();
function settle(key, p, size) {
  const o = calm.get(key), far = o ? gap(o, p) : Infinity, k = far > size * 2 ? 1 : 0.35 + 0.65 * (far / (size * 2)), n = o ? { x: o.x + (p.x - o.x) * k, y: o.y + (p.y - o.y) * k } : { x: p.x, y: p.y };
  calm.set(key, n); return n;
}
function box(c, p, s, corner) {
  const h = s / 2;
  for (const [col, w] of [[DARK, 3], [PALE, 1.4]]) {                       // dark under pale, so it shows on any background
    c.strokeStyle = col; c.lineWidth = Math.max(1, (s / 18) * w); c.strokeRect(p.x - h, p.y - h, s, s);
    if (!corner) continue;
    const x = s * 0.17; c.beginPath();
    c.moveTo(p.x - x, p.y - x); c.lineTo(p.x + x, p.y + x); c.moveTo(p.x + x, p.y - x); c.lineTo(p.x - x, p.y + x); c.stroke();
  }
}
function label(c, text, x, y, size, right, beat) {
  const letters = [...text].map((l, i) => (/[A-Z0-9]/.test(l) && rnd(beat * 7 + i * 3 + text.length) > 0.965 ? ODD[Math.floor(rnd(beat + i) * ODD.length)] : l));
  c.font = `${size}px ${FONT}`; c.textBaseline = "middle"; c.textAlign = "left"; c.lineJoin = "round";
  const step = size * 0.68, x0 = right ? x : x - step * letters.length;
  c.lineWidth = size / 5; c.strokeStyle = DARK; c.fillStyle = PALE;
  letters.forEach((l, i) => { c.strokeText(l, x0 + i * step, y); c.fillText(l, x0 + i * step, y); });
}
/* groups: [{hands, corners}], one for each frame being made. hands: 21 points each. corners: the frame's corners, or null when there is no frame */
const AXIS = { 4: "x", 8: "y", 12: "x", 16: "y", 20: "x" };                 // one number a fingertip
export function drawMarks(c, groups, now, numbers = true) {
  const { width: w, height: h } = c.canvas, s = Math.max(12, w * 0.02), size = Math.max(11, w * 0.0135), beat = Math.floor(now / 110), used = new Set();
  c.save();
  for (const { hands, corners } of groups) {
  const middle = corners ? corners.reduce((t, p) => t + p.x / 4, 0) : hands.length > 1 ? (hands[0][9].x + hands[1][9].x) / 2 : w / 2;
  for (const hand of hands) {
    // up close only the tips the finger finder really sees: the others would be guesses
    const seen = TIPS.filter((t) => (hand.tips ? hand.tips[t] : !hand.followed || t < 9) && hand[t].x > 0 && hand[t].y > 0 && hand[t].x < w && hand[t].y < h);
    const at = {};
    for (const t of seen) {
      const key = `${hand.id}.${t}`; used.add(key);
      let p = settle(key, hand[t], s);
      if (corners && t < 9) { const q = corners.reduce((a, b) => (gap(a, hand[t]) < gap(b, hand[t]) ? a : b)); if (gap(q, hand[t]) < s * 4) p = q; }
      at[t] = p;
    }
    const pinched = at[4] && at[8] && gap(hand[4], hand[8]) < 0.3 * gap(hand[0], hand[9]);
    for (const t of seen) {
      box(c, at[t], s, corners ? t < 9 : false);
      if (pinched && t < 9) box(c, { x: at[t].x + (rnd(beat + t) - 0.5) * s, y: at[t].y + (rnd(beat * 3 + t) - 0.5) * s }, s * 1.7, false);
    }
    if (numbers) {
      const small = size * 0.85; c.font = `${small}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "top"; c.lineJoin = "round"; c.lineWidth = small / 4; c.strokeStyle = DARK; c.fillStyle = PALE;
      for (const t of seen) {
        const a = AXIS[t], text = a.toUpperCase() + String(Math.max(0, Math.round(at[t][a]))).padStart(4, "0"), y = at[t].y + s * 0.5 + small * 0.35;
        const up = y + small > h ? at[t].y - s * 0.5 - small * 1.35 : y;        // above the box at the bottom of the picture
        c.strokeText(text, at[t].x, up); c.fillText(text, at[t].x, up);
      }
    }
    // the readout goes on the side away from the frame, or inwards where that would leave the picture
    let right = hand[9].x > middle; const room = size * 8;
    const say = (t, text) => { if (!at[t]) return; const p = at[t], r = p.x < room ? true : p.x > w - room ? false : right; label(c, text, p.x + (r ? s : -s), p.y, size, r, beat); };
    say(8, (hand.held ? "HOLDING" : "TRACKING") + (Math.floor(now / 450) % 2 ? " ▮" : "  "));
    say(4, `SIG ${Math.round(100 * Math.min(0.99, hand.sig ?? 0.99))}%`);
    const last = [20, 16, 12].find((t) => at[t]);
    if (last) say(last, `ID:TIP${seen.length}`);
  }
  }
  c.restore();
  for (const k of calm.keys()) if (!used.has(k)) calm.delete(k);
}
