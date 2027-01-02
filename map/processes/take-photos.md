---
type: process
description: From locked frames to inside photos and the main picture, three times, then the strip
status: verified on a1620fb plus the 2 January strip changes, 2027-01-02
consumes: [../objects/frame.md, ../objects/filter.md]
produces: [../objects/photo.md, ../objects/picture-strip.md]
---

# Take photos

An open palm takes one inside photo for each frame, in order. One more palm takes the main picture. That is one full picture. The next one starts by itself with new frames, and after the third the strip follows.

## Why this shape

Every photo needs its own palm, so people can take a moment to pose. Hands must be down for half a second first, or the hands that made the frame would set off the photo.

## Steps

1. `updatePalm` (`booth/frontend/app.js:338`) waits for lowered hands, then for a palm held for `PALM_MS` (`booth/frontend/app.js:69`). It presses the main button.
2. `takeInside` (`booth/frontend/app.js:678`) counts down, takes the photo for frame `state.insideIndex`, and filters it. It runs once for each frame.
3. After the last one, `stackLayers` (`booth/frontend/app.js:409`) puts all framed photos on one layer and `state.step` becomes 3.
4. `takePhoto3` (`booth/frontend/app.js:700`) takes the main picture, draws that layer over it, and keeps the result in `state.pictures`.
5. `nextPicture` (`booth/frontend/app.js:720`) goes back to making frames after 5 seconds, until there are three.
6. `makeStrip` (`booth/frontend/app.js:758`) makes the strip.

## If you change this

- **Hits:** `state.step`, which the buttons, the guide and `refreshUI` (`booth/frontend/app.js:837`) all read; Undo and Retake
- **Does not hit:** [make-a-frame](make-a-frame.md), which starts from nothing in every round

## See

[app.js](../../booth/frontend/app.js), [photo](../objects/photo.md), [picture-strip](../objects/picture-strip.md)
