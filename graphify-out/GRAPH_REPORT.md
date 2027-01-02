# Graph Report - interactive_cv_booth  (2027-01-02)

## Corpus Check
- 47 files · ~72,451 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .woff2 18, (none) 3, .bin 1)
- WARNING: 22 of 70 files seen (31%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 629 nodes · 1430 edges · 35 communities (30 shown, 5 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 123 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f16b6eff`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- filters.js
- closeup.js
- map/AGENTS.md
- frames.js
- README.md
- live-photo.js
- app.js
- refreshUI
- guide.js
- pairs.js
- takePhoto3
- views.js
- dist
- loop
- windows.js
- readPinches
- draw
- strip.js
- marks.js
- people-worker.js
- lockFrames
- hands-worker.js
- counts.js
- serve.py
- eyes.js
- map - how to walk it and keep it true
- read-and-draw.md
- Filter
- Frame
- Photo
- Picture strip
- Make a frame
- effects - open these before a change

## God Nodes (most connected - your core abstractions)
1. `drawLive()` - 25 edges
2. `loop()` - 22 edges
3. `k` - 22 edges
4. `trackHands()` - 18 edges
5. `keepHands()` - 17 edges
6. `draw()` - 16 edges
7. `refreshUI()` - 16 edges
8. `addFrame()` - 16 edges
9. `drawCount()` - 15 edges
10. `b` - 15 edges

## Surprising Connections (you probably didn't know these)
- `31 December 2026` --references--> `drawCount()`  [INFERRED]
  CHANGELOG.md → booth/frontend/app.js
- `If you change this` --references--> `refreshUI()`  [INFERRED]
  map/processes/take-photos.md → booth/frontend/app.js
- `Tech notes` --references--> `board()`  [INFERRED]
  README.md → booth/frontend/filters/windows.js
- `Troubleshooting` --references--> `sameHand()`  [INFERRED]
  README.md → booth/frontend/closeup.js
- `Shape` --references--> `newMaker()`  [INFERRED]
  map/objects/hand-pair.md → booth/frontend/app.js

## Import Cycles
- None detected.

## Communities (35 total, 5 thin omitted)

### Community 0 - "filters.js"
Cohesion: 0.07
Nodes (56): drawFrames(), addFrame(), areaOf(), around(), asFaces(), askForPeople(), bigEnough(), canvas() (+48 more)

### Community 1 - "closeup.js"
Cohesion: 0.07
Nodes (48): Backlog, Interaction and reliability, Recently completed, alike(), back(), bestSpot(), carryPoints(), comesBack() (+40 more)

### Community 3 - "frames.js"
Cohesion: 0.10
Nodes (22): b1, b2, b3, blur(), blurTo(), clamp(), cv(), even (+14 more)

### Community 4 - "README.md"
Cohesion: 0.13
Nodes (14): After a change, interactive_cv_booth, Route by task, Where things live, Backlog, Current status, Filters, How it works (+6 more)

### Community 5 - "live-photo.js"
Cohesion: 0.11
Nodes (37): acted(), at, canvas(), card, chip, chipSoft, curveData, cut (+29 more)

### Community 6 - "app.js"
Cohesion: 0.07
Nodes (29): copies, forgetHands(), frameAt(), inPoly(), job, many, newMaker(), newRound() (+21 more)

### Community 7 - "refreshUI"
Cohesion: 0.20
Nodes (18): asFile(), chooseStyle(), dropStrip(), freeLooks(), makeStrip(), refreshUI(), resetPalm(), saveFile() (+10 more)

### Community 8 - "guide.js"
Cohesion: 0.15
Nodes (15): CARDS, guide(), guideAway(), guideBox(), hands(), limbs(), person(), picture() (+7 more)

### Community 9 - "pairs.js"
Cohesion: 0.20
Nodes (20): cost(), gap(), heads, match(), mid(), offHead(), pairs, pairUp() (+12 more)

### Community 10 - "takePhoto3"
Cohesion: 0.09
Nodes (37): bestShot(), chooseFit(), countdown(), cutOut(), finish(), frameBorder(), nextPicture(), polyPath() (+29 more)

### Community 11 - "views.js"
Cohesion: 0.08
Nodes (38): canTrack(), loadHands(), setTrack(), startReading(), loadReaders(), onceAcross(), onPage(), readerCount() (+30 more)

### Community 12 - "dist"
Cohesion: 0.27
Nodes (15): alignQuad(), bigQuad(), cornerAt(), dist(), followTips(), isPalm(), isPinch(), palmLength() (+7 more)

### Community 13 - "loop"
Cohesion: 0.24
Nodes (16): countPictures(), frameGuide(), holdTime(), keepPace(), labelMain(), locks(), loop(), making() (+8 more)

### Community 14 - "windows.js"
Cohesion: 0.06
Nodes (21): bars(), board(), b, flower(), HEART, outline(), petal(), rnd() (+13 more)

### Community 15 - "readPinches"
Cohesion: 0.29
Nodes (7): changeFilter(), chosen(), readPinches(), resetHold(), showFilter(), live, stepLook()

### Community 16 - "draw"
Cohesion: 0.25
Nodes (11): area(), clamp(), clampPt(), draw(), drawCount(), drawHold(), drawPalm(), handles() (+3 more)

### Community 17 - "strip.js"
Cohesion: 0.13
Nodes (13): cute, deckle(), FONTS, LIST, oldtimey, poly(), rng(), scifi (+5 more)

### Community 18 - "marks.js"
Cohesion: 0.36
Nodes (9): AXIS, box(), calm, drawMarks(), gap(), label(), rnd(), settle() (+1 more)

### Community 19 - "people-worker.js"
Cohesion: 0.54
Nodes (7): at(), line, look(), makeFitter(), makeSegmenter(), segment(), vision()

### Community 20 - "lockFrames"
Cohesion: 0.20
Nodes (11): centroid(), cross(), crossing(), drawGhost(), drawNumber(), grabFrame(), lockFrames(), showPlaces() (+3 more)

### Community 21 - "hands-worker.js"
Cohesion: 0.83
Nodes (3): blank(), file(), load()

### Community 23 - "counts.js"
Cohesion: 0.18
Nodes (9): badge(), BITS, clamp(), DESIGNS, drawCountdown(), ease(), MAIN, put() (+1 more)

### Community 25 - "eyes.js"
Cohesion: 0.20
Nodes (10): brighten(), isDim(), LOOKS, measure(), out, ox, range, saw() (+2 more)

### Community 26 - "map - how to walk it and keep it true"
Cohesion: 0.25
Nodes (6): Check, Keeping it true, map - how to walk it and keep it true, Status, Words that mean two things, schema - the two kinds of card

### Community 27 - "read-and-draw.md"
Cohesion: 0.29
Nodes (5): Processes, If you change this, Read and draw, See, Why this shape

### Community 28 - "Filter"
Cohesion: 0.40
Nodes (5): Connected to, Filter, If you change this, See, Why this shape

### Community 29 - "Frame"
Cohesion: 0.40
Nodes (5): Connected to, Frame, If you change this, See, Why this shape

### Community 30 - "Photo"
Cohesion: 0.40
Nodes (5): Connected to, If you change this, Photo, See, Why this shape

### Community 31 - "Picture strip"
Cohesion: 0.40
Nodes (5): Connected to, If you change this, Picture strip, See, Why this shape

### Community 33 - "Make a frame"
Cohesion: 0.50
Nodes (4): If you change this, Make a frame, See, Why this shape

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `board()` connect `windows.js` to `README.md`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `drawLive()` (e.g. with `edit()` and `2 January 2027`) actually correct?**
  _`drawLive()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `filters.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07080200501253132 - nodes in this community are weakly interconnected._
- **Why does `kit()` connect `frames.js` to `filters.js`, `live-photo.js`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `loop()` (e.g. with `newMaker()` and `startCamera()`) actually correct?**
  _`loop()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `closeup.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07197763801537387 - nodes in this community are weakly interconnected._
- **Are the 4 inferred relationships involving `trackHands()` (e.g. with `3 January 2027` and `The parts`) actually correct?**
  _`trackHands()` has 4 INFERRED edges - model-reasoned connections that need verification._