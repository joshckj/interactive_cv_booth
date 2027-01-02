/* The picture strip: one tall print with three finished pictures under each other, like the paper strip that falls out of a photo
   booth. Every one has its own frames and its own background photo. */
const TAU = Math.PI * 2;
const TITLE = '"Cherry Bomb One", "Arial Rounded MT Bold", system-ui, sans-serif', SMALL = "DotGothic16, ui-monospace, Menlo, Consolas, monospace";
const PINK = "#ff6fa8", INK = "#5b5470";
/* the four-sided frames of the page's background, as [colour, corners] in hundredths of the strip's width. Bottom ones count from the bottom */
const TOP_SHAPES = [["#b9c6ff", [[4, 5], [17, 2.5], [20, 13], [6, 15.5]]], ["#ffbfdc", [[82, 3], [96, 5.5], [93.5, 15.5], [80, 13]]]];
const LOW_SHAPES = [["#a9ddf8", [[4.5, -11.5], [15, -13], [17, -4], [6, -2.8]]], ["#f8d77c", [[84.5, -12.5], [95.5, -11], [94, -3], [83, -4.5]]]];

/* pictures: the finished pictures in the order they were taken, all the same size, each with its own frames and background photo.
   looks: the names of their filters. date: a line of text. Wait for the fonts (stripFonts) first */
export function pictureStrip({ pictures, looks, date }) {
  const w = pictures[0].width, h = pictures[0].height, edge = Math.round(w * 0.06), gap = Math.round(w * 0.03), W = w + edge * 2, u = W / 100;
  const head = Math.round(u * 19), foot = Math.round(u * 15), H = head + pictures.length * (h + gap) - gap + foot;
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  const paper = x.createLinearGradient(0, 0, W * 0.3, H); paper.addColorStop(0, "#e4eaff"); paper.addColorStop(0.5, "#fff8fb"); paper.addColorStop(1, "#ffdfec");
  x.fillStyle = paper; x.fillRect(0, 0, W, H);
  const shapes = (list, y0) => { for (const [col, pts] of list) {
    x.strokeStyle = x.fillStyle = col; x.lineWidth = u * 0.35; x.lineJoin = "round";
    x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a * u, y0 + b * u) : x.moveTo(a * u, y0 + b * u))); x.closePath(); x.stroke();
    for (const [a, b] of pts) { x.beginPath(); x.arc(a * u, y0 + b * u, u * 0.75, 0, TAU); x.fill(); }
  } };
  shapes(TOP_SHAPES, 0); shapes(LOW_SHAPES, H);
  // every picture has the same thin white edge and soft shadow
  const place = (pic, px, py, pw, ph) => {
    const b = u * 0.7;
    x.save(); x.shadowColor = "rgba(70,50,110,.28)"; x.shadowBlur = u * 1.6; x.shadowOffsetY = u * 0.5; x.fillStyle = "#fff"; x.fillRect(px - b, py - b, pw + b * 2, ph + b * 2); x.restore();
    x.drawImage(pic, px, py, pw, ph);
  };
  pictures.forEach((p, i) => place(p, edge, head + i * (h + gap), w, h));
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const say = (text, px, py, font, most) => { x.font = `${px}px ${font}`; const k = Math.min(1, most / x.measureText(text).width); if (k < 1) x.font = `${px * k}px ${font}`; return [text, W / 2, py]; };
  const title = say("Frame Booth", u * 9.5, head * 0.5, TITLE, u * 56);
  x.lineWidth = u * 1.5; x.strokeStyle = PINK; x.fillStyle = "#fff"; x.strokeText(...title); x.fillText(...title);
  x.fillStyle = PINK; x.fillText(...say(date, u * 3.6, H - foot * 0.63, SMALL, u * 60));
  const names = [...new Set(looks)], most = 5;
  x.fillStyle = INK; x.fillText(...say(names.slice(0, most).join("  +  ") + (names.length > most ? "  + …" : ""), u * 2.5, H - foot * 0.33, SMALL, u * 62));
  return c;
}
export const stripFonts = () => Promise.all([document.fonts?.load(`40px ${TITLE}`, "Frame Booth"), document.fonts?.load(`40px ${SMALL}`, "0123")]).catch(() => {});
