/* The picture strip: one tall print with the main picture on top and every inside photo under it, like the paper strip that
   falls out of a photo booth. Photos keep the size they were taken at, so the print is as sharp as the camera.
   Up to three inside photos are stacked. With more, they go two next to each other, or the strip would get too long. */
const TAU = Math.PI * 2;
const TITLE = '"Cherry Bomb One", "Arial Rounded MT Bold", system-ui, sans-serif', SMALL = "DotGothic16, ui-monospace, Menlo, Consolas, monospace";
const PINK = "#ff6fa8", INK = "#5b5470";
const STACKED = 3;
/* the four-sided frames of the page's background, as [colour, corners] in hundredths of the strip's width. Bottom ones count from the bottom */
const TOP_SHAPES = [["#b9c6ff", [[4, 5], [17, 2.5], [20, 13], [6, 15.5]]], ["#ffbfdc", [[82, 3], [96, 5.5], [93.5, 15.5], [80, 13]]]];
const LOW_SHAPES = [["#a9ddf8", [[4.5, -11.5], [15, -13], [17, -4], [6, -2.8]]], ["#f8d77c", [[84.5, -12.5], [95.5, -11], [94, -3], [83, -4.5]]]];

/* how the photos are divided over the rows below the main picture: [[0], [1, 2]] is one wide photo, then two next to each other */
export function rows(n) {
  const all = Array.from({ length: n }, (_, i) => i);
  if (n <= STACKED) return all.map((i) => [i]);
  const out = n % 2 ? [[all.shift()]] : [];
  while (all.length) out.push(all.splice(0, 2));
  return out;
}
/* main: the finished main picture. photos: the filtered inside photos in the order they were taken, all the size of main.
   looks: the names of their filters. date: a line of text. Wait for the fonts (stripFonts) first */
export function pictureStrip({ main, photos, looks, date }) {
  const w = main.width, h = main.height, edge = Math.round(w * 0.06), gap = Math.round(w * 0.03), W = w + edge * 2, u = W / 100;
  const head = Math.round(u * 19), foot = Math.round(u * 15), lines = rows(photos.length), half = (w - gap) / 2, tall = (row) => (row.length > 1 ? Math.round((half * h) / w) : h);
  const H = head + h + lines.reduce((t, row) => t + gap + tall(row), 0) + foot;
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
  // every photo has the same thin white edge and soft shadow, so different filters still look like one print
  const place = (pic, px, py, pw, ph) => {
    const b = u * 0.7;
    x.save(); x.shadowColor = "rgba(70,50,110,.28)"; x.shadowBlur = u * 1.6; x.shadowOffsetY = u * 0.5; x.fillStyle = "#fff"; x.fillRect(px - b, py - b, pw + b * 2, ph + b * 2); x.restore();
    x.drawImage(pic, px, py, pw, ph);
  };
  let y = head; place(main, edge, y, w, h); y += h;
  for (const row of lines) {
    y += gap; const th = tall(row), tw = row.length > 1 ? half : w;
    row.forEach((n, i) => place(photos[n], edge + i * (half + gap), y, tw, th)); y += th;
  }
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const say = (text, px, py, font, most) => { x.font = `${px}px ${font}`; const k = Math.min(1, most / x.measureText(text).width); if (k < 1) x.font = `${px * k}px ${font}`; return [text, W / 2, py]; };
  const title = say("Frame Booth", u * 9.5, head * 0.5, TITLE, u * 56);
  x.lineWidth = u * 1.5; x.strokeStyle = PINK; x.fillStyle = "#fff"; x.strokeText(...title); x.fillText(...title);
  x.fillStyle = PINK; x.fillText(...say(date, u * 3.6, H - foot * 0.63, SMALL, u * 60));
  x.fillStyle = INK; x.fillText(...say([...new Set(looks)].join("  +  "), u * 2.5, H - foot * 0.33, SMALL, u * 62));
  return c;
}
export const stripFonts = () => Promise.all([document.fonts?.load(`40px ${TITLE}`, "Frame Booth"), document.fonts?.load(`40px ${SMALL}`, "0123")]).catch(() => {});
