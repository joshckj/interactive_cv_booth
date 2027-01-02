---
type: object
description: "The tall picture: three full pictures under each other"
universe: live
status: verified on a1620fb plus the 2 January strip changes, 2027-01-02
---

# Picture strip

The tall picture visitors take home, as a file: three full pictures under each other, each with its own frames and its own background photo. It is made once the third one is taken.

## Why this shape

Each picture is a round of its own, so the three are independent. They are made at twice the camera's size, because whole photos are shrunk into the frames.

## Shape

- `pictureStrip` (`booth/frontend/strip.js:12`) draws it from a list of `pictures`.
- `PICTURES` (`booth/frontend/app.js:50`) is how many pictures a strip has. `state.pictures` holds the finished ones.
- `finish` (`booth/frontend/app.js:729`) makes the detailed version of one picture, in the background.
- `makeStrip` (`booth/frontend/app.js:758`) waits for all three, then saves the strip as a JPG.
- `showFinal` (`booth/frontend/app.js:776`) switches the screen between the strip and the single pictures.

## Connected to

- **fed by:** [photo](photo.md)
- **joins:** [filter](filter.md), for the names

## If you change this

- **Hits:** the saved file and the last screen. Another number of pictures also needs the buttons under `finals` in index.html
- **Does not hit:** the single pictures, which are saved separately

## See

[strip.js](../../booth/frontend/strip.js), [app.js](../../booth/frontend/app.js)
