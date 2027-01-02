# Graph Report - interactive_cv_booth  (2027-01-03)

## Corpus Check
- 47 files · ~72,828 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .woff2 18, (none) 3, .bin 1)
- WARNING: 22 of 70 files seen (31%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 630 nodes · 1432 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 124 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7758ff1b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- filters.js
- closeup.js
- map/AGENTS.md
- frames.js
- b
- live-photo.js
- app.js
- guide.js
- pairs.js
- takePhoto3
- views.js
- windows.js
- strip.js
- marks.js
- people-worker.js
- hands-worker.js
- counts.js
- serve.py

## God Nodes (most connected - your core abstractions)
1. `drawLive()` - 25 edges
2. `k` - 22 edges
3. `loop()` - 22 edges
4. `trackHands()` - 18 edges
5. `keepHands()` - 17 edges
6. `addFrame()` - 16 edges
7. `draw()` - 16 edges
8. `refreshUI()` - 16 edges
9. `b` - 15 edges
10. `drawCount()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Next tasks` --references--> `finish()`  [INFERRED]
  BACKLOG.md → booth/frontend/app.js
- `Interaction and reliability` --references--> `sameHand()`  [INFERRED]
  BACKLOG.md → booth/frontend/closeup.js
- `Troubleshooting` --references--> `sameHand()`  [INFERRED]
  README.md → booth/frontend/closeup.js
- `31 December 2026` --references--> `drawCount()`  [INFERRED]
  CHANGELOG.md → booth/frontend/app.js
- `If you change this` --references--> `refreshUI()`  [INFERRED]
  map/processes/take-photos.md → booth/frontend/app.js

## Import Cycles
- None detected.

## Communities (19 total, 3 thin omitted)

### Community 0 - "filters.js"
Cohesion: 0.07
Nodes (63): changeFilter(), chooseFit(), drawFrames(), finish(), frameBorder(), polyPath(), refilter(), renderLayer() (+55 more)

### Community 1 - "closeup.js"
Cohesion: 0.07
Nodes (51): alike(), back(), bestSpot(), carryPoints(), comesBack(), drawView(), eachOnce(), evenOut() (+43 more)

### Community 2 - "map/AGENTS.md"
Cohesion: 0.06
Nodes (38): Check, Keeping it true, map - how to walk it and keep it true, Status, Words that mean two things, effects - open these before a change, Who points in from outside, schema - the two kinds of card (+30 more)

### Community 3 - "frames.js"
Cohesion: 0.08
Nodes (41): b1, b2, b3, blur(), blurTo(), clamp(), cv(), even (+33 more)

### Community 5 - "live-photo.js"
Cohesion: 0.16
Nodes (18): acted(), at, canvas(), card, chip, chipSoft, curveData, cut (+10 more)

### Community 6 - "app.js"
Cohesion: 0.05
Nodes (90): alignQuad(), area(), bigQuad(), centroid(), chosen(), clamp(), clampPt(), copies (+82 more)

### Community 8 - "guide.js"
Cohesion: 0.16
Nodes (14): CARDS, guide(), guideBox(), hands(), limbs(), person(), picture(), PICTURES (+6 more)

### Community 9 - "pairs.js"
Cohesion: 0.20
Nodes (20): cost(), gap(), heads, match(), mid(), offHead(), pairs, pairUp() (+12 more)

### Community 10 - "takePhoto3"
Cohesion: 0.11
Nodes (28): bestShot(), countdown(), cutOut(), showInsides(), sleep(), stackLayers(), takeInside(), takePhoto3() (+20 more)

### Community 11 - "views.js"
Cohesion: 0.09
Nodes (31): canTrack(), loadHands(), setTrack(), startReading(), brighten(), isDim(), LOOKS, measure() (+23 more)

### Community 14 - "windows.js"
Cohesion: 0.05
Nodes (37): After a change, interactive_cv_booth, Route by task, Where things live, Backlog, Interaction and reliability, Next tasks, Recently completed (+29 more)

### Community 17 - "strip.js"
Cohesion: 0.07
Nodes (34): asFile(), chooseStyle(), dropStrip(), freeLooks(), makeStrip(), saveFile(), savePicture(), saveStrip() (+26 more)

### Community 18 - "marks.js"
Cohesion: 0.36
Nodes (9): AXIS, box(), calm, drawMarks(), gap(), label(), rnd(), settle() (+1 more)

### Community 19 - "people-worker.js"
Cohesion: 0.54
Nodes (7): at(), line, look(), makeFitter(), makeSegmenter(), segment(), vision()

### Community 21 - "hands-worker.js"
Cohesion: 0.83
Nodes (3): blank(), file(), load()

### Community 23 - "counts.js"
Cohesion: 0.11
Nodes (20): badge(), BITS, clamp(), DESIGNS, drawCountdown(), ease(), MAIN, put() (+12 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `board()` connect `windows.js` to `filters.js`, `b`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `drawLive()` (e.g. with `edit()` and `2 January 2027`) actually correct?**
  _`drawLive()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `filters.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06746031746031746 - nodes in this community are weakly interconnected._
- **Why does `b` connect `b` to `windows.js`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `loop()` (e.g. with `newMaker()` and `startCamera()`) actually correct?**
  _`loop()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `closeup.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0655367231638418 - nodes in this community are weakly interconnected._
- **Why does `kit()` connect `frames.js` to `filters.js`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._