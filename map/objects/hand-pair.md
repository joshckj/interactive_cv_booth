---
type: object
description: Sorts hands into people, and holds the frame each pair is making
universe: live
status: verified b009d36, 2027-01-02
---

# Hand pair

One person's two hands and the frame between them. The code calls it a "maker". Two people means two makers, each with its own hold timer, pinch and filter.

## Why this shape

Hands don't say whose they are. Every way of pairing them gets a cost, from distance, size and left or right, and the cheapest wins. With two heads in view, a pair whose middle lies between the heads costs more (`offHead`). When two ways are nearly equal nothing is paired, because waiting is better than a frame that joins two people.

## Shape

- `pairUp` (`booth/frontend/pairs.js:67`) returns the pairs for this reading. A pair is settled after `SETTLED_MS` (`booth/frontend/pairs.js:4`) and then stays together.
- `cost` (`booth/frontend/pairs.js:46`) is how unlikely a pair is. Two sure left hands or two sure right hands are never one person.
- `match` (`booth/frontend/pairs.js:56`) picks the cheapest way, or none when it is within `PAIR_MARGIN` (`booth/frontend/pairs.js:10`) of the next.
- `newMaker` (`booth/frontend/app.js:77`) is the record: `q` the corners or null, `look`, `view`, `pinch`, `hold`, and `spent` once its frame is locked.

## Connected to

- **fed by:** [fingertips](fingertips.md)
- **makes:** [frame](frame.md)
- **owns:** one [live-window](live-window.md) view while the frame is being made

## If you change this

- **Hits:** [make-a-frame](../processes/make-a-frame.md), whether two people can work at once, the cards in [guide-and-countdown](guide-and-countdown.md) that explain why no frame appears
- **Does not hit:** frames that are locked already

## See

[pairs.js](../../booth/frontend/pairs.js), [app.js](../../booth/frontend/app.js)
