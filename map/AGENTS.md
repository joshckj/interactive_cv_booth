# map - what the booth is made of

The code is the source of truth. These cards point into it; they never replace it. Citations checked against commit 7758ff1 (3 January 2027); each card says when its text was last verified.

## The parts

| Say | In the code | Card |
|---|---|---|
| reading the hands | `trackHands`, `readHands`, `planViews` | [hand-reading](objects/hand-reading.md) |
| fingertips that hold still, big frames up close | `keepHands`, `steadyHands` | [fingertips](objects/fingertips.md) |
| one person's two hands | a "maker" | [hand-pair](objects/hand-pair.md) |
| a frame | `state.frames`, a "box" or "quad" | [frame](objects/frame.md) |
| the picture you see in a frame live | `drawLive`, a "view" | [live-window](objects/live-window.md) |
| a filter | a "look" | [filter](objects/filter.md) |
| a photo that was taken | `bestShot`, a "layer" | [photo](objects/photo.md) |
| the final strip | `pictureStrip` | [picture-strip](objects/picture-strip.md) |
| instruction box and countdown | `guide`, `drawCount`, `drawCountdown` | [guide-and-countdown](objects/guide-and-countdown.md) |

## How it moves

[read-and-draw](processes/read-and-draw.md) runs for every camera picture. Inside it, [make-a-frame](processes/make-a-frame.md) turns hands into locked frames, and [take-photos](processes/take-photos.md) turns locked frames into the strip.

## Before a change

[effects/CONTEXT.md](effects/CONTEXT.md) says which cards to open. How to read and keep the cards: [CONTEXT.md](CONTEXT.md).
