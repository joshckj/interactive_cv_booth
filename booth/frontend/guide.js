/* The little guide at the bottom of the camera picture: one line with a small drawing and a few words, so it hardly covers anything.
   The longer explanation and the pose ideas are in the side panel. app.js says which card to show (guide), this file draws it. */
const INK = "#0a0a0a", BLUE = "#2563eb", PINK = "#ff5f9e";

/* ---------- drawings, all on a 96 x 72 sheet ---------- */
/* Hands are thick round strokes: once in black and a little thinner in white on top, which leaves a clean outline. No skin colour, they are anybody's */
const limbs = (d, w = 9) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="${w + 4}"/><path d="${d}" stroke="#fff" stroke-width="${w}"/></g>`;
const put = (x, y, what, more = "") => `<g transform="translate(${x} ${y}) ${more}">${what}</g>`;
// a left hand with the index finger up and the thumb to the right; the corner between them is at 0,0
const ell = limbs("M-7 9V-15M-5 8L11 4M-14 9V2M-7 10V22M-13 12V22") + `<path d="M-17 3.5v3M-11 1.5v3" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
const palm = limbs("M-9 0V-17M-2 -2V-22M5 -1V-19M12 3V-12M-8 8L-18 -2M-5 6V16M1 6V18M7 6V16", 7) + `<rect x="-10" y="-5" width="22" height="20" rx="6" fill="#fff"/><path d="M-5 11q6 3 11 -1" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
const pinch = limbs("M-6 12L2 -4L9 -8M0 14L13 2L11 -7M-10 10L-9 -4M-4 15V24M-10 14V24", 7);
const dots = (pts, r = 2.6) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BLUE}"/>`).join("");
const arrow = (x, y, dx, dy, col = BLUE) => { const l = Math.hypot(dx, dy), a = dx / l, b = dy / l, ex = x + dx, ey = y + dy; return `<path d="M${x} ${y}L${ex} ${ey}M${ex - a * 5 - b * 4} ${ey - b * 5 + a * 4}L${ex} ${ey}L${ex - a * 5 + b * 4} ${ey - b * 5 - a * 4}" stroke="${col}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; };
const frame = (cls = "") => `<path class="${cls}" d="M28 15H68V57H28Z" pathLength="100" fill="#dbe7ff" stroke="${BLUE}" stroke-width="2.6" stroke-linejoin="round"/>`;
const hands = (gap = 0) => put(22 - gap, 47, ell) + put(74 + gap, 25, ell, "rotate(180)");
// head and shoulders. arms: the line of both arms, over the body. face: eyes and mouth, looking ahead if left out
const person = (arms, face = "", lean = 0) => `<g transform="rotate(${lean} 48 60)"><path d="M26 74q2 -23 22 -23t22 23v20h-44z" fill="#ffd3e3" stroke="${INK}" stroke-width="2"/><circle cx="48" cy="32" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/>${face || `<path d="M43 30v1M53 30v1M43 37q5 4 10 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}${arms ? limbs(arms, 5) : ""}</g>`;
const wink = `<path d="M42 31h4M53 30v1M43 36q5 6 10 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`, wow = `<path d="M43 29v1M53 29v1" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="48" cy="38" rx="2.6" ry="3.4" fill="${INK}"/>`;

const PICTURES = {
  frame: frame("grow") + hands() + dots([[28, 15], [68, 15], [68, 57], [28, 57]]),
  both: put(22, 47, ell) + `<g opacity=".35" class="blink">${put(74, 25, ell, "rotate(180)")}</g>`,
  spread: put(40, 48, `<g transform="scale(1.35)">${ell}</g>`) + `<path d="M34 16Q60 18 63 46" stroke="${BLUE}" stroke-width="2.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round"/>` + dots([[31, 15], [64, 48]], 3.4),
  apart: put(34, 47, ell) + put(62, 25, ell, "rotate(180)") + arrow(16, 60, -11, 0) + arrow(80, 12, 11, 0),
  back: put(52, 42, `<g transform="scale(1.5)">${palm}</g>`) + arrow(12, 22, 0, 28),
  crowd: put(-22, 4, person("")) + put(22, 4, person("")) + arrow(18, 8, -12, 0) + arrow(78, 8, 12, 0),
  hold: frame() + `<path class="fill" d="M28 15H68V57H28Z" pathLength="100" fill="none" stroke="${PINK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>` + hands(),
  pinch: put(46, 38, `<g transform="scale(1.3)">${pinch}</g>`) + `<path d="M70 14l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2z" fill="${PINK}"/>`,
  lower: put(30, 34, palm, "scale(.8)") + put(66, 34, palm, "scale(-.8 .8)") + arrow(48, 42, 0, 22),
  palm: `<circle cx="48" cy="37" r="31" fill="#fff" stroke="#dbe7ff" stroke-width="5"/><circle class="fill" cx="48" cy="37" r="31" pathLength="100" fill="none" stroke="${BLUE}" stroke-width="5" stroke-linecap="round" transform="rotate(-90 48 37)"/>` + put(49, 41, palm),
  mouse: frame() + dots([[28, 15], [68, 15], [68, 57], [28, 57]]) + `<path d="M62 48l17 7l-7 3l-3 7z" fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  look: `<rect x="20" y="20" width="56" height="38" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.4"/><circle cx="48" cy="39" r="12" fill="#dbe7ff" stroke="${INK}" stroke-width="2.4"/><circle cx="48" cy="39" r="4.5" fill="${BLUE}"/><path d="M36 20l4 -7h16l4 7" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
  strip: `<rect x="32" y="4" width="32" height="64" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M37 9h22v19h-22zM37 32h22v14h-22zM37 50h22v13h-22z" fill="#dbe7ff" stroke="${BLUE}" stroke-width="1.8"/>`,
  tall: `<path d="M36 18H60V56H36Z" fill="#dbe7ff" stroke="${BLUE}" stroke-width="2.6"/>` + put(57, 21, ell, "rotate(90) scale(.62)") + put(39, 53, ell, "rotate(-90) scale(.62)"),
  // the whole camera picture goes into the frame, or only the part behind it
  whole: `<rect x="6" y="8" width="84" height="56" rx="5" fill="#f1f5ff" stroke="${INK}" stroke-width="2" stroke-dasharray="4 4"/>` + put(24, 16, `<g transform="scale(.5)">${person("M27 62L14 40M69 62L82 40")}</g>`),
  behind: `<rect x="6" y="8" width="84" height="56" rx="5" fill="#fff" stroke="#c9ced8" stroke-width="2"/>` + `<path d="M30 15H66V58H30Z" fill="#dbe7ff" stroke="${BLUE}" stroke-width="3"/>` + `<svg x="31.5" y="16.5" width="33" height="40" viewBox="19 12 58 70">${person("")}</svg>`,
};
/* ideas for a pose, shown in turn while the booth waits for a palm */
const POSES = [
  ["Peace sign", person("M68 64L72 46M72 46L67 30M72 46L77 30", wink)],
  ["Hands on your cheeks", person("M28 68L36 42M68 68L60 42", wow)],
  ["Arms up", person("M28 62L12 30L18 8M68 62L84 30L78 8")],
  ["Lean in", person("", wink, 16)],
  ["Big heart", person("M28 62L12 30Q24 2 48 9M68 62L84 30Q72 2 48 9") + `<path d="M81 62c-7 -5 -5 -10 -1.500 -9.500q1.500 .3 1.500 2q0 -1.700 1.500 -2c3.500 -.5 5.500 4.500 -1.500 9.500z" fill="${PINK}"/>`],
];
const svg = (inside, cls = "") => `<svg class="${cls}" viewBox="0 0 96 72" aria-hidden="true">${inside}</svg>`;
export const picture = (name) => svg(PICTURES[name]);

/* ---------- the cards ---------- */
/* pic: a drawing. title: the thing to do, in as few words as possible. text: one line for the side panel. poses: pose ideas there too */
const CARDS = {
  frame: () => ({ pic: "frame", title: "Make a frame with your hands", text: "Your thumbs and index fingers are the corners" }),
  wait: () => ({ pic: "frame", title: "Getting ready…", text: "In a moment you can make a frame with your hands" }),
  both: () => ({ pic: "both", title: "Show your other hand too", text: "A frame needs two hands" }),
  spread: () => ({ pic: "spread", title: "Spread thumb and index finger", text: "Like the letter L, with both hands" }),
  apart: () => ({ pic: "apart", title: "Move your hands apart", text: "The frame is still too small" }),
  back: () => ({ pic: "back", title: "Move back a little", text: "Until your palms show, then come closer again" }),
  crowd: () => ({ pic: "crowd", title: "Stand a little further apart", text: "Your hands are hard to tell apart" }),
  shape: () => ({ pic: "pinch", title: "Hold still to lock it", text: "Pinch to change the filter" }),
  hold: () => ({ pic: "hold", title: "Hold still…", text: "" }),
  draft: () => ({ pic: "mouse", title: "Drag the corners, then press Lock", text: "Then press Lock frame here" }),
  mouse: () => ({ pic: "mouse", title: "Drag on the picture", text: "That draws a frame with the mouse" }),
  lower: () => ({ pic: "lower", title: "Lower your hands", text: "Then show one open palm" }),
  palm: ({ n, all, whole, more }) => ({ pic: "palm", title: n > 1 ? `Open palm for photo ${n} of ${all}` : "Show one open palm", text: more ? "That starts the photos. Or make another frame" : whole ? "All of you goes in the frame, use the whole room" : "Stand right behind the frame", poses: true }),
  keep: () => ({ pic: "palm", title: "Keep your palm up…", text: "" }),
  press: ({ button }) => ({ pic: "look", title: `Press ${button}`, text: "When you're ready", poses: true }),
  main: () => ({ pic: "palm", title: "Open palm for the background photo", text: "Stand where the frames don't cover you", poses: true }),
  photo: ({ n, all, whole }) => ({ pic: whole ? "whole" : "behind", title: all > 1 ? `Photo ${n} of ${all}` : "Look at the camera", text: whole ? "All of you goes in the frame" : "Stay behind the frame" }),
  smile: () => ({ pic: "look", title: "Look at the camera", text: "" }),
  strip: () => ({ pic: "strip", title: "Making your picture strip…", text: "" }),
  saving: () => ({ pic: "strip", title: "Saving your strip…", text: "" }),
  next: ({ n, all }) => ({ pic: "look", title: `Picture ${n} of ${all} done`, text: "The next one starts by itself. Make new frames for it" }),
  noStrip: () => ({ pic: "strip", title: "The strip couldn't be made", text: "Your pictures are still here" }),
};
const CALM_MS = 350;         // a new card must be wanted this long first, so the guide doesn't flicker while hands move about
const POSE_MS = 4000;        // how long each pose idea stays
let box = null, side = null, on = "", wanted = "", since = 0, pose = 0, poseAt = 0;
/* el: the line on the camera picture. more: the place in the side panel for the longer explanation and the pose ideas */
export const guideBox = (el, more) => { box = el; side = more; };
/* keep the line off a frame that reaches low. It only moves back once the frame is well clear */
let up = false;
export function guideAway(bottom) { up = bottom > (up ? 0.82 : 0.9); box.classList.toggle("high", up); }   // bottom: the lowest point, as a share of the picture's height
/* card: a name from CARDS, or "" for none. about: numbers and choices for its words, and round: "1/3", the picture being made.
   calm: may be called for every picture, and waits for CALM_MS */
export function guide(card, about = {}, calm = false) {
  const now = performance.now(), key = card && card + JSON.stringify(about);
  if (key !== wanted) { wanted = key; since = now; }
  if (key !== on && (!calm || !on || now - since >= CALM_MS)) { on = key; show(card && CARDS[card](about), about.round); }
  const spot = side.querySelector(".pose");
  if (spot && now - poseAt > POSE_MS) { pose = (pose + 1) % POSES.length; poseAt = now; spot.innerHTML = posed(); }
}
const posed = () => `${svg(POSES[pose][1])}<span><i>Pose idea</i>${POSES[pose][0]}</span>`;
function show(c, round) {
  box.hidden = !c; side.hidden = !c || !(c.text || c.poses); if (!c) { box.replaceChildren(); side.replaceChildren(); return; }
  poseAt = performance.now();
  box.innerHTML = `${round ? "<i></i>" : ""}${svg(PICTURES[c.pic], "pic")}<b></b>`;
  if (round) box.querySelector("i").textContent = round;
  box.querySelector("b").textContent = c.title;
  side.innerHTML = `<p></p>${c.poses ? `<div class="pose" aria-hidden="true">${posed()}</div>` : ""}`;
  const p = side.querySelector("p"); p.textContent = c.text; p.hidden = !c.text;
}
