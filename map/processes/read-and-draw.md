---
type: process
description: The loop: one hand reading and one drawing for every camera picture
status: verified b009d36, 2027-01-02
consumes: [../objects/hand-reading.md, ../objects/frame.md]
produces: [../objects/live-window.md]
---

# Read and draw

For every new camera picture the booth reads the hands once, updates the frames, and draws everything over the picture.

## Why this shape

While a frame is being made, the screen shows the picture the hands were read from, not the newest one. So the corners sit on the fingertips even when a reading is slow. The price: a slow reading or a slow filter slows down the video itself, because both run one after the other on the same thread.

## Steps

1. `loop` (`booth/frontend/app.js:537`) runs on every screen refresh, and reads the hands only when `countPictures` (`booth/frontend/app.js:135`) saw a new camera picture.
2. `trackHands` (`booth/frontend/app.js:177`) reads the hands. `keepPace` (`booth/frontend/app.js:213`) notices when readings get slower with a frame on screen.
3. `pairUp` (`booth/frontend/pairs.js:53`) sorts them into people.
4. `readPinches` (`booth/frontend/app.js:532`), `updatePalm` (`booth/frontend/app.js:331`) and `shape` (`booth/frontend/app.js:307`) act on them.
5. The guide picks its card.
6. `draw` (`booth/frontend/app.js:505`) paints each frame with `drawLive` (`booth/frontend/filters.js:191`), then the countdown and the fingertip boxes.

Finding people for the filters runs beside this, in a worker.

## If you change this

- **Hits:** lag, hand readings a second, everything that is drawn
- **Does not hit:** taking photos. Hands aren't read during a countdown

## See

[app.js](../../booth/frontend/app.js), [hand-reading](../objects/hand-reading.md), [live-window](../objects/live-window.md)
