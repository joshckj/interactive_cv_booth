---
type: process
description: From locked frames to inside photos, the main picture and the strip
status: verified b009d36, 2027-01-02
consumes: [../objects/frame.md, ../objects/filter.md]
produces: [../objects/photo.md, ../objects/picture-strip.md]
---

# Take photos

An open palm takes one inside photo for each frame, in order. One more palm takes the main picture, and the strip follows by itself.

## Why this shape

Every photo needs its own palm, so people can take a moment to pose. Hands must be down for half a second first, or the hands that made the frame would set off the photo.

## Steps

1. `updatePalm` (`booth/frontend/app.js:331`) waits for lowered hands, then for a palm held for `PALM_MS` (`booth/frontend/app.js:60`). It presses the main button.
2. `takeInside` (`booth/frontend/app.js:664`) counts down, takes the photo for frame `state.insideIndex`, and filters it. It runs once for each frame.
3. After the last one, `stackLayers` (`booth/frontend/app.js:402`) puts all framed photos on one layer and `state.step` becomes 3.
4. `takePhoto3` (`booth/frontend/app.js:686`) takes the one main picture and draws that layer over it.
5. `makeStrip` (`booth/frontend/app.js:704`) makes the strip.

## If you change this

- **Hits:** `state.step`, which the buttons, the guide and `refreshUI` (`booth/frontend/app.js:783`) all read; Undo and Retake
- **Does not hit:** [make-a-frame](make-a-frame.md)

## See

[app.js](../../booth/frontend/app.js), [photo](../objects/photo.md), [picture-strip](../objects/picture-strip.md)
