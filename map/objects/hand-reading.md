---
type: object
description: Runs the hand model on each camera picture, for 2 or 4 hands
universe: live
status: verified b009d36, 2027-01-02
---

# Hand reading

Finds up to four hands in a camera picture, 21 points each, in mirrored picture pixels.

## Why this shape

Looking for four hands takes longer than for two, because the model searches the whole picture again for the missing ones. So the booth follows two hands and only now and then looks for four, until a second person is there. From then on every picture uses the four-hand model.

## Shape

- `trackHands` (`booth/frontend/app.js:177`) does one reading. It runs on the page's main thread, the same one that draws the filters.
- `loadHands` (`booth/frontend/app.js:84`) loads the model twice: `landmarker` for 2 hands, `crowd` for 4. Without a real graphics card both run on the processor.
- `many` (`booth/frontend/app.js:175`) holds whether four hands are followed. `LOOK_MS` (`booth/frontend/app.js:165`) and `ALONE_MS` (`booth/frontend/app.js:167`) decide when that changes.
- `strangers` (`booth/frontend/app.js:171`) spots a hand that may be someone else's.
- `brighten` (`booth/frontend/eyes.js:32`) makes the brighter copy the model reads in a dim room.

## Connected to

- **feeds:** [fingertips](fingertips.md)
- **shares its time with:** [live-window](live-window.md), which gets what a reading leaves over (`handsTook`)

## If you change this

- **Hits:** [fingertips](fingertips.md), [hand-pair](hand-pair.md), how fast everything else runs
- **Does not hit:** how the pictures look. Filters never see the hands

## See

[app.js](../../booth/frontend/app.js), [eyes.js](../../booth/frontend/eyes.js)
