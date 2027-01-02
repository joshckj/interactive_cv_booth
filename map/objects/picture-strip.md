---
type: object
description: "The tall picture: one main picture on top, each inside photo under it"
universe: live
status: verified b009d36, 2027-01-02
---

# Picture strip

The tall picture visitors take home, as a file: the main picture on top and every inside photo under it. It is made once the main picture is on screen.

## Why this shape

Photos keep the size they were taken at, so the strip is as sharp as the camera. Up to three inside photos are stacked; more go two next to each other, or the strip gets too long.

## Shape

- `pictureStrip` (`booth/frontend/strip.js:22`) draws it from one `main` and a list of `photos`.
- `rows` (`booth/frontend/strip.js:13`) divides the photos over the rows.
- `makeStrip` (`booth/frontend/app.js:704`) filters each photo as a whole with `filteredPhoto` (`booth/frontend/filters.js:143`), then saves the strip as a PNG.
- `showFinal` (`booth/frontend/app.js:725`) switches the screen between the strip and the main picture.

## Connected to

- **fed by:** [photo](photo.md)
- **joins:** [filter](filter.md), for the names and the whole-photo version

## If you change this

- **Hits:** the saved file and the last screen. A strip with more than one main picture also needs [photo](photo.md) and [take-photos](../processes/take-photos.md) to change, because only one is taken
- **Does not hit:** the combined main picture, which is saved separately

## See

[strip.js](../../booth/frontend/strip.js), [app.js](../../booth/frontend/app.js)
