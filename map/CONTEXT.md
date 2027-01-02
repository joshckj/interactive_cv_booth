# map - how to walk it and keep it true

Start at [AGENTS.md](AGENTS.md), open one card, then its source. Don't read the whole folder.

## Words that mean two things

- **Frame**: the shape a visitor makes. A picture from the camera is called a "picture" here, though code comments sometimes say "video frame".
- **`FRAMES`** in `filters/frames.js` is the list of filters, not of visitors' frames.
- **A reader** is one copy of the hand model in its own worker. There are two, one for each person, and **a view** is the part of the picture it looks at.
- **Window**: the filter's object (CD case, stamp) in `filters/windows.js`. The [live-window](objects/live-window.md) card is about the live picture.

## Status

- `universe`: `live` is in use, `leftover` is no longer the main path, `ghost` is named but not wired.
- `status`: `verified` names the commit its citations were checked against. `stale` means the code has moved on.

## Keeping it true

1. Copy a new card from `_templates/`. One card for each part. The rules are in [_meta/schema.md](_meta/schema.md).
2. Write a citation as the name, then the place: `name` (`path:line`).
3. Run `python -I map/_tools/index.py objects processes`, then the checks.

## Check

`python -I map/_tools/links.py` finds links that lead nowhere. `python -I map/_tools/cites.py` finds citations whose name is no longer on that line, and says where it went.
