---
type: object
description: A photo that was taken: sharpest of six, cleaned up, filtered afterwards
universe: live
status: verified on a1620fb plus the 2 January strip changes, 2027-01-02
---

# Photo

A still picture from the camera, full size and mirrored. Inside photos belong to a frame. The main picture (background photo) is taken once for each of the three pictures of a strip, with that picture's framed photos on top of it.

## Why this shape

A webcam blurs when something moves, so the booth takes six pictures and keeps the sharpest. In a dim room the other five take the grain out of it. The filter is put on afterwards, from the clean photo, so the choice of fit can still change.

## Shape

- `bestShot` (`booth/frontend/app.js:627`) takes the pictures. `merge` (`booth/frontend/burst.js:65`) cleans up the best one, and `liftDim` (`booth/frontend/burst.js:99`) brightens a dark main picture.
- `filteredLayer` (`booth/frontend/filters.js:132`) makes the "layer": a see-through picture with only this frame on it.
- `addFrame` (`booth/frontend/filters.js:137`) draws that onto a picture of any size. The saved files use it at twice the camera's size.
- `photoPlace` (`booth/frontend/filters.js:95`) is how the photo sits in the frame: *Shrink to fit* or *Exact crop*.
- `study` (`booth/frontend/filters.js:122`) finds the people in this exact photo. The layer is drawn again when it is done.
- `state.photo3` is the main picture without frames, and `state.final` the one with them.
- There is one main picture for each of the three rounds, however many frames there are. `state.pictures` keeps the finished ones.

## Connected to

- **owned by:** [frame](frame.md)
- **joins:** [filter](filter.md)
- **feeds:** [picture-strip](picture-strip.md)

## If you change this

- **Hits:** [take-photos](../processes/take-photos.md), [picture-strip](picture-strip.md), the thumbnails, Retake
- **Does not hit:** the [live-window](live-window.md)

## See

[app.js](../../booth/frontend/app.js), [burst.js](../../booth/frontend/burst.js), [filters.js](../../booth/frontend/filters.js)
