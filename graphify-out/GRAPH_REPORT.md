# Graph Report - work  (2027-01-02)

## Corpus Check
- 43 files · ~60,950 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .woff2 6, (none) 3, .bin 1)

## Summary
- 550 nodes · 1238 edges · 17 communities (15 shown, 2 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- filters.js
- closeup.js
- map/AGENTS.md
- frames.js
- README.md
- live-photo.js
- app.js
- steady.js
- guide.js
- pairs.js
- makeStrip
- eyes.js
- b
- Frame
- marks.js
- people-worker.js

## God Nodes (most connected - your core abstractions)
1. `drawLive()` - 24 edges
2. `k` - 22 edges
3. `loop()` - 19 edges
4. `trackHands()` - 19 edges
5. `keepHands()` - 17 edges
6. `filteredLayer()` - 15 edges
7. `draw()` - 15 edges
8. `refreshUI()` - 15 edges
9. `shape()` - 15 edges
10. `b` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Connected to` --references--> `handsTook()`  [INFERRED]
  map/objects/hand-reading.md → booth/frontend/filters.js
- `Interaction and reliability` --references--> `sameHand()`  [INFERRED]
  BACKLOG.md → booth/frontend/closeup.js
- `Troubleshooting` --references--> `sameHand()`  [INFERRED]
  README.md → booth/frontend/closeup.js
- `If you change this` --references--> `refreshUI()`  [INFERRED]
  map/processes/take-photos.md → booth/frontend/app.js
- `Shape` --references--> `showFinal()`  [INFERRED]
  map/objects/picture-strip.md → booth/frontend/app.js

## Import Cycles
- None detected.

## Communities (17 total, 2 thin omitted)

### Community 0 - "filters.js"
Cohesion: 0.06
Nodes (62): drawFrames(), frameBorder(), newMaker(), polyPath(), renderLayer(), around(), asFaces(), askForPeople() (+54 more)

### Community 1 - "closeup.js"
Cohesion: 0.08
Nodes (45): alike(), back(), bestSpot(), carryPoints(), comesBack(), drawView(), eachOnce(), evenOut() (+37 more)

### Community 2 - "map/AGENTS.md"
Cohesion: 0.06
Nodes (37): Check, Keeping it true, map - how to walk it and keep it true, Status, Words that mean two things, effects - open these before a change, Who points in from outside, schema - the two kinds of card (+29 more)

### Community 3 - "frames.js"
Cohesion: 0.08
Nodes (42): b1, b2, b3, blur(), blurTo(), clamp(), cv(), even (+34 more)

### Community 4 - "README.md"
Cohesion: 0.05
Nodes (27): After a change, interactive_cv_booth, Route by task, Where things live, Backlog, Interaction and reliability, Recently completed, Handler (+19 more)

### Community 5 - "live-photo.js"
Cohesion: 0.10
Nodes (26): loadHands(), setTrack(), acted(), at, canvas(), card, chip, chipSoft (+18 more)

### Community 6 - "app.js"
Cohesion: 0.05
Nodes (91): alignQuad(), area(), bigQuad(), centroid(), changeFilter(), chosen(), clamp(), clampPt() (+83 more)

### Community 7 - "steady.js"
Cohesion: 0.29
Nodes (11): gap(), hard(), kept, palmOf(), steadyHands(), TIPS, turned(), Before a change (+3 more)

### Community 8 - "guide.js"
Cohesion: 0.16
Nodes (13): CARDS, guideBox(), hands(), limbs(), person(), picture(), PICTURES, pinch (+5 more)

### Community 9 - "pairs.js"
Cohesion: 0.21
Nodes (18): cost(), gap(), match(), mid(), pairs, pairUp(), palm(), sameSide() (+10 more)

### Community 10 - "makeStrip"
Cohesion: 0.08
Nodes (39): bestShot(), chooseFit(), countdown(), cutOut(), makeStrip(), refilter(), showInsides(), sleep() (+31 more)

### Community 11 - "eyes.js"
Cohesion: 0.22
Nodes (8): brighten(), LOOKS, measure(), out, ox, range, tiny, tx

### Community 17 - "Frame"
Cohesion: 0.40
Nodes (5): Connected to, Frame, If you change this, See, Why this shape

### Community 18 - "marks.js"
Cohesion: 0.36
Nodes (9): AXIS, box(), calm, drawMarks(), gap(), label(), rnd(), settle() (+1 more)

### Community 19 - "people-worker.js"
Cohesion: 0.54
Nodes (7): at(), line, look(), makeFitter(), makeSegmenter(), segment(), vision()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `board()` connect `README.md` to `filters.js`, `b`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `drawLive()` (e.g. with `edit()` and `The parts`) actually correct?**
  _`drawLive()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `filters.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0574400723654455 - nodes in this community are weakly interconnected._
- **Why does `b` connect `b` to `README.md`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `loop()` (e.g. with `newMaker()` and `startCamera()`) actually correct?**
  _`loop()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `closeup.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `kit()` connect `frames.js` to `filters.js`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._