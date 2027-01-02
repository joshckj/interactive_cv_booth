---
type: object
description: Keeps fingertips steady, and finds them when the palm is out of view
universe: live
status: verified b009d36, 2027-01-02
---

# Fingertips

The thumb and index tips that become a frame's corners. Two steps sit between the hand model and the frame: closeup.js fills in hands the model lost, steady.js stops sudden jumps.

## Why this shape

The hand model needs to see the palm. Close to the camera, as for a big frame, the palm leaves the picture while the tips stay. A small network of our own then finds the five tips by their shape. It never uses skin colour, because people of all skin colours use the booth.

## Shape

- `keepHands` (`booth/frontend/closeup.js:199`) returns the hands to use. A hand it filled in carries `.followed`.
- `findTips` (`booth/frontend/closeup.js:58`) asks the network, at most two hands at a time.
- `sameHand` (`booth/frontend/closeup.js:125`) and `eachOnce` (`booth/frontend/closeup.js:131`) drop a hand that was found twice.
- `steadyHands` (`booth/frontend/steady.js:23`) gives each hand an `.id`. A tip that leaps must be confirmed by the next readings, and a lost hand keeps its place for a moment (`.held`, `.gone`).
- `run` (`booth/frontend/fingers/finder.js:28`) runs the network in `finder.bin` with TensorFlow.js.

## Connected to

- **fed by:** [hand-reading](hand-reading.md)
- **feeds:** [hand-pair](hand-pair.md)
- **looks like but is not:** marks.js, which only draws the boxes on the tips

## If you change this

- **Hits:** [hand-pair](hand-pair.md) (it relies on `.id`), [frame](frame.md) corners, the pinch, which uses the model's own tips (`.read`)
- **Does not hit:** the open palm that starts a photo. It ignores followed hands

## See

[closeup.js](../../booth/frontend/closeup.js), [steady.js](../../booth/frontend/steady.js), [finder.js](../../booth/frontend/fingers/finder.js), [marks.js](../../booth/frontend/marks.js)
