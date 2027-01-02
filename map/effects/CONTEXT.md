# effects - open these before a change

The cards say what a change hits. This list only says which to open. If it disagrees with a card, the card wins.

| Changing | Open |
|---|---|
| lag, or how often hands are read | [hand-reading](../objects/hand-reading.md), [live-window](../objects/live-window.md), [read-and-draw](../processes/read-and-draw.md) |
| two people making frames at once | [hand-pair](../objects/hand-pair.md), [hand-reading](../objects/hand-reading.md), [make-a-frame](../processes/make-a-frame.md) |
| corners that jump, or big frames up close | [fingertips](../objects/fingertips.md) |
| how sharp the live picture is | [live-window](../objects/live-window.md) |
| how a filter looks, or a new filter | [filter](../objects/filter.md) |
| quality of saved photos | [photo](../objects/photo.md), [filter](../objects/filter.md) |
| what is on the strip, or how many pictures are taken | [take-photos](../processes/take-photos.md), [picture-strip](../objects/picture-strip.md), [photo](../objects/photo.md) |
| instruction box, countdown, wording | [guide-and-countdown](../objects/guide-and-countdown.md) |
| palm or pinch | [take-photos](../processes/take-photos.md), [filter](../objects/filter.md) |

## Who points in from outside

- `make up` runs `booth/backend/setup.py`, then `serve.py`, which serves `booth/frontend/`.
- `people-worker.js` loads `heads.js` and the files in `vendor/` by path, so moving them breaks filters without an error on the page.
- The tests in the shared project folder (`booth-checks/`, `booth-finder/`) open the booth by its path and read its page elements.
