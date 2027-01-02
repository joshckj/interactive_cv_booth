/* Sorts the hands in view into pairs, so that each person's own two hands make a frame and two people can each make one at
   the same time. Hands are told apart by .id (steady.js); .side is what the hand model thinks: 1 = left, -1 = right.
   A pair stays together once it has settled, however close the other person's hands come. */
const SETTLED_MS = 1500;     // a pair this old isn't split up any more
const SWITCH_MS = 250;       // a better way to pair the hands must last this long before a young pair is split up
const LOST_MS = 600;         // a pair waits this long for a hand that has dropped out
const DOWN_MS = 450;         // hands that have locked a frame count as lowered once they were out of view this long
const SURE_SIDE = 0.5;       // how sure the side of a hand must be, 0 to 1
const NO_SPREAD = 0.45;      // thumb-to-index gap in palm lengths: less than this isn't making a frame
const PAIR_MARGIN = 0.08;    // don't guess when two ways of pairing four hands are almost equally likely
const CLEARLY = 0.3;         // the difference between two ways of pairing four hands that leaves no doubt
const STAY = 0.1;            // hands that are a pair already have this much of a head start, so a close call doesn't take a frame away
const OFF_HEAD = 0.5;        // how much it counts against a pair when its middle is halfway between two heads
const BETWEEN = 0.75;        // from here on a pair looks like the hands of two people
const SWAPPED = 0.2;         // how much it counts against a pair when its right hand is on the left of its left hand

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const palm = (h) => gap(h[0], h[9]) || 1;
const mid = (h) => ({ x: (h[4].x + h[8].x) / 2, y: (h[4].y + h[8].y) / 2 });

let pairs = [], sides = new Map(), seenN = new Map(), better = 0;
export const resetPairs = () => { pairs = []; sides.clear(); seenN.clear(); better = 0; };
/* both hands look like left hands, or both like right hands: probably two different people */
const sameSide = (a, b) => { const s = sides.get(a) || 0, t = sides.get(b) || 0; return s * t > 0 && Math.min(Math.abs(s), Math.abs(t)) > SURE_SIDE; };
export const twoPeople = (p) => sameSide(...p.ids);
/* a right hand well to the left of a left hand (the picture is mirrored, so a left hand belongs on the left): the inner hands of two
   people side by side. One person can only do it by crossing their arms, so it only counts when there are more than two hands */
const swapped = (a, b) => {
  const s = sides.get(a.id) || 0, t = sides.get(b.id) || 0;
  if (s * t >= 0 || Math.min(Math.abs(s), Math.abs(t)) < SURE_SIDE) return false;
  const [l, r] = s > 0 ? [mid(a), mid(b)] : [mid(b), mid(a)];
  return l.x - r.x > Math.max(palm(a), palm(b), Math.abs(l.y - r.y));
};

/* A person's hands are on either side of their own head. With two heads in view: how far the middle between two hands is from the
   nearest head, where 1 is halfway to the other one. Hands of two people side by side come out near 1. 0 when there is one head or none */
let heads = [];
function offHead(a, b) {
  if (heads.length < 2) return 0;
  const x = (mid(a).x + mid(b).x) / 2, [s] = [...heads].sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x));
  const next = heads.filter((o) => o !== s && (o.x - s.x) * (x - s.x) > 0).sort((p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x))[0];
  return next ? Math.min(1, Math.abs(x - s.x) / (Math.abs(next.x - s.x) / 2)) : 0;
}

/* how unlikely it is that two hands belong to one person */
function cost(a, b, vw) {
  const loose = (h) => (gap(h[4], h[8]) < NO_SPREAD * palm(h) ? 0.15 : 0);
  // Two confidently-left or two confidently-right hands cannot be one person's pair.
  // Rejecting them is safer than allowing a distance score to connect two people.
  if (sameSide(a.id, b.id)) return Infinity;
  return gap(mid(a), mid(b)) / vw + 0.15 * Math.abs(Math.log(palm(a) / palm(b))) + loose(a) + loose(b) + (swapped(a, b) ? SWAPPED : 0) + OFF_HEAD * offHead(a, b) - (pairs.some((p) => p.ids.includes(a.id) && p.ids.includes(b.id)) ? STAY : 0);
}
/* Pair up to 4 hands. One hand stays over when there are 3. If the best two
   assignments are too close to call, wait for clearer evidence instead of
   joining people across the frame. */
function match(h, vw, margin = PAIR_MARGIN) {
  if (h.length < 2) return [];
  const ways = h.length === 2 ? [[[0, 1]]] : h.length === 3 ? [[[0, 1]], [[0, 2]], [[1, 2]]] : [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  const sum = (w) => w.reduce((t, [i, j]) => t + cost(h[i], h[j], vw), 0);
  const ranked = ways.map((w) => ({ w, score: sum(w) })).filter((x) => Number.isFinite(x.score)).sort((a, b) => a.score - b.score);
  if (!ranked.length || (ranked.length > 1 && ranked[1].score - ranked[0].score < margin)) return [];
  return ranked[0].w.map((pair) => pair.map((i) => h[i]));
}
/* hands: up to 4, from steadyHands. fresh: makes the object for a new pair. Returns the pairs, each with its two hands in .hands,
   or null there while one of them is out of view. people: how many there can be, 1 or 2.
   known: the heads in view, {x} in picture px. Call once per reading. */
export function pairUp(hands, now, vw, fresh, people = 2, known = []) {
  heads = known;
  const byId = new Map(hands.map((h) => [h.id, h]));
  // the plain average of the first few readings, then a slow one: known at once, and one wrong reading doesn't change it
  for (const h of hands) if (h.side && !h.gone) { const n = Math.min(8, (seenN.get(h.id) || 0) + 1), was = sides.get(h.id) || 0; seenN.set(h.id, n); sides.set(h.id, was + (h.side - was) / n); }
  for (const id of sides.keys()) if (!byId.has(id) && !pairs.some((p) => p.ids.includes(id))) { sides.delete(id); seenN.delete(id); }
  const see = (p) => {
    const two = p.ids.map((id) => byId.get(id));
    p.hands = two.every(Boolean) ? two : null;
    if (p.hands) { p.both = now; p.spots = two.map(mid); p.palms = two.map(palm); p.between = offHead(...two) > BETWEEN; }
    return p;
  };
  // lowered after locking a frame: when they come up again, it's for a new one
  pairs = pairs.filter((p) => { const all = p.ids.every((id) => { const h = byId.get(id); return h && !h.gone && !h.src?.held; }); if (all || !p.seen) p.seen = now; return !p.spent || now - p.seen < DOWN_MS; });
  const taken = (id) => pairs.some((p) => p.ids.includes(id));
  // a hand that comes back under a new number near where it was lost is the same hand. With one person it can only be theirs
  // (trackHands has just looked for more people when a hand turns up somewhere else). With two people the side must fit as well
  const other = (h, id) => (sides.get(h.id) || 0) * (sides.get(id) || 0) < -SURE_SIDE * SURE_SIDE;
  const same = (h, p, i) => (people < 2 && !p.spent) || (gap(mid(h), p.spots[i]) < 3 * Math.max(palm(h), p.palms[i]) && !other(h, p.ids[i]));
  for (const p of pairs) p.ids.forEach((id, i) => {
    if (byId.has(id)) return;
    const h = hands.filter((h) => !taken(h.id) && same(h, p, i)).sort((a, b) => gap(mid(a), p.spots[i]) - gap(mid(b), p.spots[i]))[0];
    if (h) p.ids[i] = h.id;
  });
  pairs = pairs.filter((p) => see(p).hands || now - p.both < LOST_MS);
  const sure = hands.length > 3 ? match(hands, vw, CLEARLY) : [];     // all hands are there and one way of pairing them is far better: then even a settled pair gives way
  const settled = (p) => (now - p.at > SETTLED_MS || p.spent) && !(sure.length && p.hands && !p.spent && !sure.some(([a, b]) => p.ids.includes(a.id) && p.ids.includes(b.id))) && !(hands.length > 2 && (twoPeople(p) || p.between || (p.hands && !p.spent && swapped(...p.hands))));
  const firm = pairs.filter(settled), young = pairs.filter((p) => !settled(p));
  const free = hands.filter((h) => !firm.some((p) => p.ids.includes(h.id)));
  const best = match(free, vw), is = (p, [a, b]) => p.ids.includes(a.id) && p.ids.includes(b.id);
  const wrong = young.filter((p) => p.hands && !best.some((w) => is(p, w)));
  if (wrong.length) { better ||= now; if (now - better >= SWITCH_MS) { pairs = pairs.filter((p) => !wrong.includes(p)); better = 0; } } else better = 0;
  for (const w of best) {
    if (w.some((h) => taken(h.id))) continue;
    const ids = w.map((h) => h.id), gone = pairs.length >= people && pairs.find((p) => !p.hands);
    // nobody else can be there, so these are the hands of the pair that was lost, somewhere else. Their frame goes on
    if (gone && !gone.spent) { gone.ids = ids; see(gone); continue; }
    if (gone) pairs = pairs.filter((p) => p !== gone);
    pairs.push(see({ ...fresh(), ids, at: now }));
  }
  return pairs;
}
/* the hands that aren't in any pair */
export const single = (hands) => hands.filter((h) => !pairs.some((p) => p.ids.includes(h.id)));
