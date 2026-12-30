/* Holds the frame still while the tracking is unsure, instead of letting a corner jump to a wrong spot.
   A fingertip that leaps is only believed once the next readings agree with it, and a hand that drops out while it is
   turned, close to the camera or at the edge keeps its last good place for a moment. */
const LEAP = 0.35, LEAP_SPEED = 8;      // in palm lengths: a tip may move this much in one reading, plus this much a second
const AGREE = 0.3;                      // leaps that land this close together (palm lengths) are talking about the same spot
const AGREE_N = 2, AGREE_FOLLOWED = 4;  // so many further readings must agree: more when the hand is only being followed
const AGREE_MS = 160;                   // on a slow computer, this long is enough
const KEEP_MS = 1300, KEEP_SHORT_MS = 250; // how long a lost hand keeps its place: when it was hard to see, and otherwise
const LEAVING = 0.7;                    // a hand moving faster than this (view widths a second) is on its way out, so it isn't kept
const NEAR_EDGE = 0.06;
const TIPS = [4, 8];

let kept = [];
export const resetSteady = () => { kept = []; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const palmOf = (h) => gap(h[0], h[9]) || 1;
/* the palm looks short next to how wide the hand is: it is seen from the side */
const turned = (h) => gap(h[5], h[17]) < 0.45 * palmOf(h) || palmOf(h) < 1.1 * gap(h[5], h[17]);

/* hands: 21 points each, as closeup.js returns them. Gives back the hands to build the frame from; one that is being
   held in place carries .held = true, and .gone = true when it isn't seen at all. .src is the hand as it came in.
   most: how many hands there can be. Call once per reading. */
export function steadyHands(hands, now, vw, vh, most = 2) {
  const left = [...hands], out = [];
  // each hand goes with the one it was: the pairing with the least movement
  const far = (m, h) => TIPS.reduce((s, t) => s + gap(m.pts[t], h[t]), 0) + gap(m.pts[9], h[9]);
  const pairs = kept.flatMap((m) => left.map((h) => ({ m, h, d: far(m, h) }))).sort((a, b) => a.d - b.d), got = new Map();
  for (const { m, h, d } of pairs) if (!got.has(m) && left.includes(h) && d < 6 * Math.max(palmOf(m.pts), palmOf(h))) { got.set(m, h); left.splice(left.indexOf(h), 1); }
  for (const m of kept) {
    const h = got.get(m), dt = Math.max(0.001, (now - m.at) / 1000);
    if (h) {
      const palm = palmOf(h), dx = h.followed || m.followed ? 0 : h[9].x - m.palm.x, dy = h.followed || m.followed ? 0 : h[9].y - m.palm.y, pts = h.slice();
      let held = false;
      TIPS.forEach((t, i) => {
        const was = m.pts[t], leap = Math.hypot(h[t].x - was.x - dx, h[t].y - was.y - dy), q = m.leap[i];
        if (leap <= palm * (LEAP + LEAP_SPEED * dt)) { m.leap[i] = null; return; }
        const same = q && gap(q, h[t]) < palm * (AGREE + LEAP_SPEED * dt / 2);
        m.leap[i] = { x: h[t].x, y: h[t].y, n: same ? q.n + 1 : 0, from: same ? q.from : now };
        const l = m.leap[i];
        if (l.n >= (h.followed ? AGREE_FOLLOWED : AGREE_N) || (l.n > 0 && l.from < now - AGREE_MS)) { m.leap[i] = null; return; }
        pts[t] = { x: was.x + dx, y: was.y + dy }; held = true;           // stays on the hand, where it was
      });
      m.speed += (Math.hypot(h[9].x - m.palm.x, h[9].y - m.palm.y) / vw / dt - m.speed) * 0.4;
      pts.followed = h.followed; pts.sig = h.sig; pts.tips = h.tips; pts.held = held || h.held; pts.side = h.side; pts.src = h;
      Object.assign(m, { pts, palm: h[9], followed: h.followed, at: now, seen: now, times: m.times + 1, hard: hard(h, vw, vh) });
      out.push(m);
    } else if (m.times > 4 && m.speed < LEAVING && now - m.seen < (m.hard ? KEEP_MS : KEEP_SHORT_MS)) {
      const pts = m.pts.slice(); pts.held = pts.gone = true; pts.sig = m.pts.sig; pts.tips = m.pts.tips; pts.followed = m.followed; m.pts = pts; m.at = now; out.push(m);
    }
  }
  for (const h of left) if (out.filter((m) => !m.pts.held || got.has(m)).length < most) {
    if (out.length >= most) out.splice(out.findIndex((m) => !got.has(m)), 1);            // a real hand takes the place of a held one
    out.push({ pts: h, palm: h[9], followed: h.followed, at: now, seen: now, times: 1, speed: 0, hard: hard(h, vw, vh), leap: [null, null], id: nextId = nextId % 999 + 37 });
  }
  kept = out;
  return out.map((m) => { m.pts.id = m.id; return m.pts; });
}
let nextId = 2;
function hard(h, vw, vh) {
  const edge = [0, 4, 8, 9].some((i) => h[i].x < vw * NEAR_EDGE || h[i].x > vw * (1 - NEAR_EDGE) || h[i].y < vh * NEAR_EDGE || h[i].y > vh * (1 - NEAR_EDGE));
  return !!h.followed || edge || turned(h) || palmOf(h) > vh * 0.3;
}
