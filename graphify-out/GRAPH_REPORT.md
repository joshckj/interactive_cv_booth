# Graph Report - repo  (2027-01-02)

## Corpus Check
- 46 files · ~65,411 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .woff2 6, (none) 3, .bin 1)

## Summary
- 598 nodes · 1369 edges · 23 communities (21 shown, 2 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 113 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cf0a9eaa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- filters.js
- closeup.js
- map/AGENTS.md
- frames.js
- Changes, and why
- live-photo.js
- app.js
- steady.js
- guide.js
- pairs.js
- makeStrip
- views.js
- shape
- loop
- b
- refreshUI
- drawCount
- forgetHands
- marks.js
- people-worker.js
- tipsToQuad
- hands-worker.js

## God Nodes (most connected - your core abstractions)
1. `drawLive()` - 25 edges
2. `loop()` - 22 edges
3. `k` - 22 edges
4. `trackHands()` - 18 edges
5. `keepHands()` - 17 edges
6. `draw()` - 16 edges
7. `refreshUI()` - 16 edges
8. `addFrame()` - 16 edges
9. `shape()` - 15 edges
10. `b` - 15 edges

## Surprising Connections (you probably didn't know these)
- `If you change this` --references--> `refreshUI()`  [INFERRED]
  map/processes/take-photos.md → booth/frontend/app.js
- `Interaction and reliability` --references--> `sameHand()`  [INFERRED]
  BACKLOG.md → booth/frontend/closeup.js
- `Troubleshooting` --references--> `sameHand()`  [INFERRED]
  README.md → booth/frontend/closeup.js
- `Shape` --references--> `newMaker()`  [INFERRED]
  map/objects/hand-pair.md → booth/frontend/app.js
- `1 January 2027` --references--> `loadHands()`  [INFERRED]
  CHANGELOG.md → booth/frontend/app.js

## Import Cycles
- None detected.

## Communities (23 total, 2 thin omitted)

### Community 0 - "filters.js"
Cohesion: 0.06
Nodes (61): drawFrames(), addFrame(), areaOf(), around(), asFaces(), askForPeople(), bigEnough(), canvas() (+53 more)

### Community 1 - "closeup.js"
Cohesion: 0.06
Nodes (51): alike(), back(), bestSpot(), carryPoints(), comesBack(), drawView(), eachOnce(), evenOut() (+43 more)

### Community 2 - "map/AGENTS.md"
Cohesion: 0.05
Nodes (43): Check, Keeping it true, map - how to walk it and keep it true, Status, Words that mean two things, effects - open these before a change, Who points in from outside, schema - the two kinds of card (+35 more)

### Community 3 - "frames.js"
Cohesion: 0.10
Nodes (22): b1, b2, b3, blur(), blurTo(), clamp(), cv(), even (+14 more)

### Community 4 - "Changes, and why"
Cohesion: 0.05
Nodes (29): After a change, interactive_cv_booth, Route by task, Where things live, Backlog, Interaction and reliability, Recently completed, Handler (+21 more)

### Community 5 - "live-photo.js"
Cohesion: 0.11
Nodes (38): acted(), at, canvas(), card, chip, chipSoft, curveData, cut (+30 more)

### Community 6 - "app.js"
Cohesion: 0.07
Nodes (29): asFile(), copies, drawGhost(), frameAt(), grabFrame(), inPoly(), job, many (+21 more)

### Community 7 - "steady.js"
Cohesion: 0.29
Nodes (11): gap(), hard(), kept, palmOf(), steadyHands(), TIPS, turned(), Before a change (+3 more)

### Community 8 - "guide.js"
Cohesion: 0.16
Nodes (14): CARDS, guide(), guideBox(), hands(), limbs(), person(), picture(), PICTURES (+6 more)

### Community 9 - "pairs.js"
Cohesion: 0.19
Nodes (21): cost(), gap(), heads, match(), mid(), offHead(), pairs, pairUp() (+13 more)

### Community 10 - "makeStrip"
Cohesion: 0.07
Nodes (45): bestShot(), chooseFit(), countdown(), cutOut(), dropStrip(), finish(), frameBorder(), makeStrip() (+37 more)

### Community 11 - "views.js"
Cohesion: 0.09
Nodes (31): canTrack(), loadHands(), setTrack(), startReading(), brighten(), isDim(), LOOKS, measure() (+23 more)

### Community 12 - "shape"
Cohesion: 0.24
Nodes (17): alignQuad(), area(), bigQuad(), cornerAt(), dist(), followTips(), isPalm(), isPinch() (+9 more)

### Community 13 - "loop"
Cohesion: 0.22
Nodes (17): countPictures(), draw(), frameGuide(), handles(), holdTime(), keepPace(), labelMain(), locks() (+9 more)

### Community 15 - "refreshUI"
Cohesion: 0.22
Nodes (11): changeFilter(), chosen(), lockFrames(), readPinches(), refreshUI(), resetHold(), resetPalm(), showFilter() (+3 more)

### Community 16 - "drawCount"
Cohesion: 0.31
Nodes (10): centroid(), clamp(), drawCount(), drawHold(), drawNumber(), drawPalm(), lettering(), guideAway() (+2 more)

### Community 17 - "forgetHands"
Cohesion: 0.29
Nodes (7): forgetHands(), newRound(), startOver(), resetHands(), resetPairs(), resetSteady(), resetViews()

### Community 18 - "marks.js"
Cohesion: 0.36
Nodes (9): AXIS, box(), calm, drawMarks(), gap(), label(), rnd(), settle() (+1 more)

### Community 19 - "people-worker.js"
Cohesion: 0.54
Nodes (7): at(), line, look(), makeFitter(), makeSegmenter(), segment(), vision()

### Community 20 - "tipsToQuad"
Cohesion: 0.40
Nodes (5): clampPt(), cross(), crossing(), tipsToQuad(), Shape

### Community 21 - "hands-worker.js"
Cohesion: 0.83
Nodes (3): blank(), file(), load()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `board()` connect `Changes, and why` to `filters.js`, `b`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `drawLive()` (e.g. with `edit()` and `2 January 2027`) actually correct?**
  _`drawLive()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `filters.js` be split into smaller, more focused modules?**
  _Cohesion score 0.061072261072261075 - nodes in this community are weakly interconnected._
- **Why does `b` connect `b` to `Changes, and why`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `loop()` (e.g. with `newMaker()` and `startCamera()`) actually correct?**
  _`loop()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `closeup.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06240084611316764 - nodes in this community are weakly interconnected._
- **Why does `kit()` connect `frames.js` to `filters.js`, `live-photo.js`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._