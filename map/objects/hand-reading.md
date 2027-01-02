---
type: object
description: Runs the hand model on each camera picture, in the background, with one view per person
universe: live
status: verified in the working copy, 2027-01-03
---

# Hand reading

Finds up to four hands in a camera picture, 21 points each, in mirrored picture pixels.

## Why this shape

The model shrinks what it gets to a small square before it looks for hands, so hands further back disappear in a whole camera picture. So there are two readers, each with its own part of the picture and at most two hands: one per person. They run in workers, because a reading takes about as long as a camera picture lasts and used to hold up the page.

## Shape

- `trackHands` (`booth/frontend/app.js:192`) takes in a finished reading. `startReading` (`booth/frontend/app.js:178`) sends off the next camera picture. The picture on screen is the one the hands were read from.
- `loadHands` (`booth/frontend/app.js:94`) starts the readers: `loadReaders` and `readHands` in `hands.js`, which use `hands-worker.js`, or the page itself when workers fail. Without a real graphics card they run on the processor.
- `planViews` (`booth/frontend/views.js:68`) picks the part of the picture for each reader, around heads from the people finder (`seekHeads` in `filters.js`) or around hands. A reader with no hands sweeps the rest of the picture.
- `many` (`booth/frontend/app.js:169`) holds whether there are two people. `ALONE_MS` (`booth/frontend/app.js:165`) decides when one is gone.
- `strangers` (`booth/frontend/app.js:172`) spots a hand that may be someone else's.
- `brighten` (`booth/frontend/eyes.js:32`) makes the brighter copy the model reads in a dim room.

## Connected to

- **feeds:** [fingertips](fingertips.md)
- **shares its time with:** [live-window](live-window.md), which gets what a reading leaves over (`handsTook`)

## If you change this

- **Hits:** [fingertips](fingertips.md), [hand-pair](hand-pair.md), how fast everything else runs
- **Does not hit:** how the pictures look. Filters never see the hands

## See

[app.js](../../booth/frontend/app.js), [hands.js](../../booth/frontend/hands.js), [views.js](../../booth/frontend/views.js), [eyes.js](../../booth/frontend/eyes.js)
