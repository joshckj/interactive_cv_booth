# interactive_cv_booth

Frame Booth: a webcam photo booth in the browser. Visitors make frames with their hands, take a photo inside each, then a main picture, and get a picture strip.

## Where things live

| Place | What it holds |
|---|---|
| [booth/frontend/](booth/frontend/app.js) | the booth itself: plain JavaScript, no build step |
| [booth/backend/](booth/backend/serve.py) | the local server and the one-time download of the hand-tracking files |
| [map/](map/AGENTS.md) | what each part is, how it moves, and what a change hits |
| [graphify-out/](graphify-out/GRAPH_REPORT.md) | the graph of code, docs and map, for questions |
| `.claude/skills/` | the `icm-architect` and `graphify` skills |

## Route by task

| If you want to | Go to |
|---|---|
| find where something is, or what calls it | `graphify def NAME`, `graphify callers NAME`, `graphify query "question"` |
| understand a part before touching it | [map/AGENTS.md](map/AGENTS.md) |
| know what a change will hit | [map/effects/CONTEXT.md](map/effects/CONTEXT.md) |
| avoid repeating a mistake | "Tried and dropped" in [CHANGELOG.md](CHANGELOG.md) |
| see open work | [BACKLOG.md](BACKLOG.md) |
| run the booth or explain it to a visitor | [README.md](README.md) |

## After a change

1. Add what changed and why to [CHANGELOG.md](CHANGELOG.md).
2. Run `python -I map/_tools/cites.py`, and fix the cards it names.
3. Run `graphify update .` so the answers match the code.

`graphify` comes from `uv tool install graphifyy` (two y's). Without it, the map still works.
