---
type: object
description: "The tall picture: three or four full pictures under each other"
universe: live
status: verified on a1620fb plus the changes up to 3 January, 2027-01-03
---

# Picture strip

The tall picture visitors take home, as a file: three or four full pictures under each other, each with its own frames and its own background photo. It is made once the last one is taken.

## Why this shape

Each picture is a round of its own, so they are independent. They are made at twice the camera's size, because whole photos are shrunk into the frames.

## Shape

- `pictureStrip` (`booth/frontend/strip.js:134`) draws it from a list of `pictures`, in one of the four `STRIP_STYLES` (`booth/frontend/strip.js:129`): simple, cute, sci-fi, old-timey.
- `pictures` (`booth/frontend/app.js:50`) is how many pictures a strip has, 3 or 4. `setTotal` (`booth/frontend/app.js:702`) changes it, only before the first one is finished. `state.pictures` holds the finished ones.
- `finish` (`booth/frontend/app.js:723`) makes the detailed version of one picture, in the background.
- `makeStrip` (`booth/frontend/app.js:755`) draws it in every style from small copies, for the screen and the style buttons. `chooseStyle` (`booth/frontend/app.js:782`) picks one.
- `saveStrip` (`booth/frontend/app.js:907`) makes the full-size JPG of the chosen style (`stripFile`), once the detailed pictures are ready.
- `showFinal` (`booth/frontend/app.js:791`) switches the screen between the strip and the single pictures.

## Connected to

- **fed by:** [photo](photo.md)

## If you change this

- **Hits:** the saved file and the last screen. A style is one entry in strip.js, with its margins and a `paint`; its button appears by itself, and its font goes in `strip-fonts/`, style.css and `FONTS`. More than four pictures also needs buttons under `finals` and `totals` in index.html
- **Does not hit:** the single pictures, which are saved separately

## See

[strip.js](../../booth/frontend/strip.js), [app.js](../../booth/frontend/app.js)
