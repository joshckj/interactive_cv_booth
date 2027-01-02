---
type: object
description: Paints the filtered live picture inside a frame, within a time budget
universe: live
status: verified b009d36, 2027-01-02
---

# Live window

The moving picture inside a frame. It shows exactly the piece of the camera picture behind the frame, at its real size, with the filter on it.

## Why this shape

Painting a filter and reading the hands compete for the same time. So the picture has a budget in pixels: it goes down when painting takes too long and comes back up when there is time to spare. All frames on screen share one budget, so **each extra frame makes every frame's picture smaller**. That is why it can look softer with two people.

## Shape

- `drawLive` (`booth/frontend/filters.js:191`) paints one frame. `share` is how many frames split the budget.
- `live` (`booth/frontend/filters.js:154`) holds the budget: `quickMost` while hands are shaping, `most` otherwise.
- `handsTook` (`booth/frontend/filters.js:245`) and `easeLive` (`booth/frontend/filters.js:247`) lower it when hand reading gets slow.
- `newView` (`booth/frontend/filters.js:156`) is what one frame needs to be painted. Each frame and each maker has its own.
- `edit` (`booth/frontend/filters/live-photo.js:75`) does the photo edit on the graphics card. Without one, `sketch` (`booth/frontend/filters/photo.js:78`) and `finer` (`booth/frontend/filters/photo.js:103`) do it on the processor.
- `drawFrames` (`booth/frontend/app.js:481`) lets locked frames take turns while another is being made.

## Connected to

- **joins:** [filter](filter.md) for the look, [hand-reading](hand-reading.md) for the time left
- **looks like but is not:** the saved [photo](photo.md), which is always made at full size

## If you change this

- **Hits:** how sharp the live picture is, hand readings a second, lag with more than one frame
- **Does not hit:** saved photos or the [picture-strip](picture-strip.md)

## See

[filters.js](../../booth/frontend/filters.js), [live-photo.js](../../booth/frontend/filters/live-photo.js), [photo.js](../../booth/frontend/filters/photo.js)
