---
type: object
description: The 12 looks: a photo edit, a drawing on top, and the object around it
universe: live
status: verified b009d36, 2027-01-02
---

# Filter

A look for the picture inside a frame. The code says "look" for its number and `FRAMES` for the list. Each has three layers: a photo edit, an optional drawing, and the object it sits in, such as a CD case.

## Why this shape

Every look starts from the same clean photo edit, so pictures stay sharp and the looks differ only in their settings. A filter may change nothing outside its frame.

## Shape

- `FRAMES` (`booth/frontend/filters/frames.js:206`) is the list. `kit` (`booth/frontend/filters/frames.js:53`) gives each look its drawing tools.
- `enhance` (`booth/frontend/filters/photo.js:148`) is the full edit for saved photos. live-photo.js does the same steps on the graphics card.
- `trim` (`booth/frontend/filters/windows.js:238`) draws the object and the white border. `TRIMS` (`booth/frontend/filters/windows.js:86`) has one design for each look.
- `findPeople` (`booth/frontend/filters.js:41`) asks people-worker.js to cut people out, for looks that draw behind them. `NO_PEOPLE` (`booth/frontend/filters.js:23`) lists the looks that don't need it.
- `pinched` (`booth/frontend/filters.js:271`) is the pinch that moves to the next look.

## Connected to

- **used by:** [live-window](live-window.md), [photo](photo.md), [picture-strip](picture-strip.md)
- **looks like but is not:** [frame](frame.md). `FRAMES` are filters

## If you change this

- **Hits:** the live picture, the saved photo and the strip. An edit setting has to work in both photo.js and live-photo.js, or live and saved pictures differ
- **Does not hit:** hand tracking, except through the time it takes

## See

[frames.js](../../booth/frontend/filters/frames.js), [windows.js](../../booth/frontend/filters/windows.js), [photo.js](../../booth/frontend/filters/photo.js), [people-worker.js](../../booth/frontend/filters/people-worker.js), [heads.js](../../booth/frontend/filters/heads.js)
