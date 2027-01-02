---
type: process
description: From two hands in view to a locked, numbered frame
status: verified b009d36, 2027-01-02
consumes: [../objects/fingertips.md, ../objects/hand-pair.md]
produces: [../objects/frame.md]
---

# Make a frame

Two hands spread thumb and index finger, a frame appears between the four tips, and it locks after three still seconds.

## Why this shape

There is no frame until fingers make one, so it also tells visitors the booth has seen them. Hands that just locked a frame must be lowered, closed or moved away first, or the same hands would lock a second one on the spot.

## Steps

1. `shape` (`booth/frontend/app.js:315`) runs once per pair for each reading.
2. `followTips` (`booth/frontend/app.js:249`) smooths the tips: calm when still, without lag when moving.
3. `spawnFrame` (`booth/frontend/app.js:283`) lets a frame appear after `SPAWN_READINGS` (`booth/frontend/app.js:62`) good readings, or `SPAWN_APART` (`booth/frontend/app.js:63`) when the hands look like two different people's.
4. `updateHold` (`booth/frontend/app.js:309`) restarts the timer when a corner moves more than `HOLD_MOVE` (`booth/frontend/app.js:59`).
5. After `HOLD_MS` (`booth/frontend/app.js:57`), `lockFrames` (`booth/frontend/app.js:637`) puts it in the list.

The mouse does the same with `state.draft` and the **Lock frame here** button.

## If you change this

- **Hits:** [frame](../objects/frame.md), the cards that explain a missing frame, two people at once
- **Does not hit:** the palm. It waits while any frame is being made

## See

[app.js](../../booth/frontend/app.js), [hand-pair](../objects/hand-pair.md), [fingertips](../objects/fingertips.md)
