---
type: object
description: The instruction line and the countdown drawn over the camera picture
universe: live
status: verified on a1620fb plus the changes up to 3 January, 2027-01-03
---

# Guide and countdown

What the booth tells people while they stand in front of it. The guide is one line in the page, over the picture, with its longer explanation in the side panel. The countdown is drawn into the picture. Neither is ever in a photo.

## Why this shape

People stand a few steps away and don't read paragraphs, so the guide is a small drawing and a few words, and covers 1 to 2% of the picture. The countdown sits exactly in the middle of the frame. Every filter has its own design, because one style didn't suit them all. It was low once, and a big card was tried too: see "Tried and dropped" in the changelog.

## Shape

- `guide` (`booth/frontend/guide.js:87`) shows a card from `CARDS` (`booth/frontend/guide.js:53`). A card waits `CALM_MS` (`booth/frontend/guide.js:77`) before it changes. Its size is set under `.guide` in style.css.
- `guideAway` (`booth/frontend/guide.js:84`) moves the card to the top when a frame reaches low.
- `frameGuide` (`booth/frontend/app.js:366`) and `palmGuide` (`booth/frontend/app.js:356`) pick the card.
- `drawCount` (`booth/frontend/app.js:448`) places every countdown: locking, inside photo and main picture.
- `drawCountdown` (`booth/frontend/counts.js:166`) draws it. `DESIGNS` (`booth/frontend/counts.js:33`) has one for each filter id, `MAIN` (`booth/frontend/counts.js:144`) is the plain one for the main picture.
- `drawHold` (`booth/frontend/app.js:434`) is the blue outline that fills while hands hold still.

## Connected to

- **reads:** [hand-pair](hand-pair.md), to say what is in the way of a frame
- **drawn over:** [frame](frame.md), in the style of its [filter](filter.md)

## If you change this

- **Hits:** `drawCount` all three countdowns at once. A design in `DESIGNS` only its own filter. A new filter without one gets the plain one
- **Does not hit:** [photo](photo.md) timing. That is `countdown` (`booth/frontend/app.js:630`)

## See

[guide.js](../../booth/frontend/guide.js), [counts.js](../../booth/frontend/counts.js), [app.js](../../booth/frontend/app.js), [style.css](../../booth/frontend/style.css)
