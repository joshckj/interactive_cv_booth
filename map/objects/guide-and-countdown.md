---
type: object
description: The instruction card and the countdown drawn over the camera picture
universe: live
status: verified b009d36, 2027-01-02
---

# Guide and countdown

What the booth tells people while they stand in front of it. The guide is a card in the page, over the picture. The countdown is drawn into the picture. Neither is ever in a photo.

## Why this shape

People stand a few steps away and don't read paragraphs, so a card is a drawing and a few big words. The countdown sits low in the frame on purpose, to keep the face free.

## Shape

- `guide` (`booth/frontend/guide.js:84`) shows a card from `CARDS` (`booth/frontend/guide.js:54`). A card waits `CALM_MS` (`booth/frontend/guide.js:76`) before it changes. Its size is set under `.guide` in style.css.
- `guideAway` (`booth/frontend/guide.js:82`) moves the card to the top when a frame reaches low.
- `frameGuide` (`booth/frontend/app.js:358`) and `palmGuide` (`booth/frontend/app.js:348`) pick the card.
- `drawCount` (`booth/frontend/app.js:455`) draws every countdown: locking, inside photo and main picture. `low` in it is how far below the middle it sits.
- `drawHold` (`booth/frontend/app.js:426`) is the blue outline that fills while hands hold still.

## Connected to

- **reads:** [hand-pair](hand-pair.md), to say what is in the way of a frame
- **drawn over:** [frame](frame.md)

## If you change this

- **Hits:** all three countdowns at once, and `guideAway`, which makes room for a low countdown
- **Does not hit:** [photo](photo.md) timing. That is `countdown` (`booth/frontend/app.js:634`)

## See

[guide.js](../../booth/frontend/guide.js), [app.js](../../booth/frontend/app.js), [style.css](../../booth/frontend/style.css)
