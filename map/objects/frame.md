---
type: object
description: A locked four-sided frame with its filter, photo and place in the order
universe: live
status: verified b009d36, 2027-01-02
---

# Frame

A four-sided shape a visitor locked in place. It can be any shape with straight sides, and it always looks flat.

## Why this shape

Frames are numbered in the order they lock, and that is the order their photos are taken in. Each frame keeps its clean photo beside the filtered one, so a filter is never put on top of another.

## Shape

- `state` (`booth/frontend/app.js:21`) holds `frames`, a list of `{box, look, view, photo, layer}`. `box` is four corners, clockwise, in picture pixels.
- `lockFrames` (`booth/frontend/app.js:655`) adds one. `tipsToQuad` (`booth/frontend/app.js:263`) turns four fingertips into corners.
- `state.draft` is the frame being drawn with the mouse. It is not in the list until it is locked.

## Connected to

- **made by:** [hand-pair](hand-pair.md), or the mouse
- **owns:** its [photo](photo.md) and its [live-window](live-window.md) view
- **joins:** [filter](filter.md), by number (`look`)

## If you change this

- **Hits:** [live-window](live-window.md), [photo](photo.md), [picture-strip](picture-strip.md), and Undo and Retake, which clear these fields
- **Does not hit:** [filter](filter.md) designs. They take any four corners

## See

[app.js](../../booth/frontend/app.js)
