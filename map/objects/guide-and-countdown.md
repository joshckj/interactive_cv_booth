---
type: object
description: The instruction line and the countdown drawn over the camera picture
universe: live
status: verified on a1620fb plus the 2 January strip changes, 2027-01-02
---

# Guide and countdown

What the booth tells people while they stand in front of it. The guide is one line in the page, over the picture, with its longer explanation in the side panel. The countdown is drawn into the picture. Neither is ever in a photo.

## Why this shape

People stand a few steps away and don't read paragraphs, so the guide is a small drawing and a few words, and covers 1 to 2% of the picture. The countdown sits exactly in the middle of the frame. It was low once, and a big card was tried too: see "Tried and dropped" in the changelog.

## Shape

- `guide` (`booth/frontend/guide.js:86`) shows a card from `CARDS` (`booth/frontend/guide.js:53`). A card waits `CALM_MS` (`booth/frontend/guide.js:76`) before it changes. Its size is set under `.guide` in style.css.
- `guideAway` (`booth/frontend/guide.js:83`) moves the card to the top when a frame reaches low.
- `frameGuide` (`booth/frontend/app.js:365`) and `palmGuide` (`booth/frontend/app.js:355`) pick the card.
- `drawCount` (`booth/frontend/app.js:462`) draws every countdown: locking, inside photo and main picture. `word0` in it is how far below the middle the word sits.
- `drawHold` (`booth/frontend/app.js:433`) is the blue outline that fills while hands hold still.

## Connected to

- **reads:** [hand-pair](hand-pair.md), to say what is in the way of a frame
- **drawn over:** [frame](frame.md)

## If you change this

- **Hits:** all three countdowns at once
- **Does not hit:** [photo](photo.md) timing. That is `countdown` (`booth/frontend/app.js:648`)

## See

[guide.js](../../booth/frontend/guide.js), [app.js](../../booth/frontend/app.js), [style.css](../../booth/frontend/style.css)
