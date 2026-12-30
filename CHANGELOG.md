# Changes, and why

Add an entry here with every feature update: what changed, why, and anything that was tried and dropped.
Read "Tried and dropped" before starting something new, so the same thing isn't built twice.

## Tried and dropped

| Idea | Why it was dropped |
| --- | --- |
| Frame that snaps to a rectangle (26 Dec) | It followed the hands less well, and we want irregular shapes. |
| Flat rectangle fitted to the four fingertips (29 Dec) | We want irregular shapes. The frame now keeps any four-sided shape and only its design looks flat. |
| Live preview of the shrunken photo inside the frame | It felt less real than looking through a life-size window. |
| Finding hands by skin colour | People of all skin colours may use the booth. |
| A default frame resting on the screen | A frame should appear only when fingers make one. |
| Guessing the next hand position to hide lag | Straight-line guesses were further off than not guessing, measured on TokiCam clips. |
| Finding people on the graphics card | It froze the camera view and the hand tracking, so it runs on the processor. |
| Tint, shadow or glow outside the frame | The main picture around the frame should stay unchanged. |
| Always tracking 4 hands | Each reading took about 1.8 times as long in tests, so 4 hands are tracked only when a second person is there. |

## 30 December 2026

- **Follow-up: restore Starlight's diamonds and raise live preview detail** (`booth/frontend/filters/frames.js`, `booth/frontend/filters.js`). The first clarity pass did not solve the perceived low resolution, and the user preferred the original diamonds. The diamond ring is restored. The live GPU budget is raised from 150k to 450k pixels, with the existing frame-time feedback still lowering it on slower devices; the CPU fallback sample width is raised from 360/520 to 720. This affects the live preview path; saved frames already render from the captured camera canvas at its source dimensions. Reopened the clear-window and live-preview quality backlog items pending a webcam check.

- **Clearer cute filters and more natural Starlight glints** (`booth/frontend/filters/frames.js`). Why: the shared dreamy recipe added blur and strong fading across the photo, making the window feel fogged; Starlight's evenly spaced diamond ring read as cartoon decoration. The cute looks now retain more source detail while keeping their colour grades. Starlight keeps its blue palette, uses sparse soft glints with only a rare faint diffraction ray, and has less wash and bloom. Vintage looks are unchanged. The corresponding clear-window and realistic-star backlog items are complete.

**Tracking follow-up not tested yet:** the changes below still need a two-person webcam check. Earlier behavior was tested with TokiCam footage and simulated hands.

- **The live frame is a life-size window** showing exactly what is behind it, and the room is no longer dimmed
  while posing. Why: the shrunken preview felt less real.
- **Choose how the photo fills the frame:** *Shrink to fit* (the starting choice) or *Exact crop*, with the
  buttons or `C`, also after the photo.
- **X or Y number under each fingertip box**, switched on or off with the checkbox or `N`.
- **New countdown font**, Cherry Bomb One, with "Pose!" under the number, inside the frame.
- **The frame design looks flat** on any four-sided shape: even border thickness and text that isn't slanted
  (`board` in `booth/frontend/filters/windows.js`). Why: the design used to stretch towards the longer side,
  which looked like depth.
- **Several frames at once**, also from two people with their own hands (`booth/frontend/pairs.js`). Photos are
  taken in the order the frames lock, and each frame has its own filter.

Known limits: a hand must show its palm once to be found. Hands can still be paired wrongly if people stand close
or cross arms; ambiguous pairings now pause frame creation instead of guessing. The slower four-hand search runs
less often to reduce camera pauses, so a second person can take longer to appear.

### Two-person tracking follow-up

- **Safer hand pairing:** confidently same-side hands are no longer allowed in one pair. When the two best assignments for four hands are too close to call, the booth waits instead of choosing one. Why: webcam use showed that hands from different people could be joined into one frame.
- **Less frequent four-hand searches:** the slower search now has a longer minimum interval and backoff. Why: it was adding visible pauses while the faster two-hand tracker was running. A second person can take longer to appear as a result.
- **Not webcam-verified:** the changes still need a two-person webcam check, especially with people standing close or crossing arms.

### Manual frame photos and locked filters

- **Each frame photo now waits for its own open-palm trigger.** After one inside photo, the booth waits for the next palm before starting the next countdown. Why: people need time to choose their pose between frames.
- **A locked frame keeps its filter.** Pinches and filter buttons only change a frame while it is still being shaped. Why: pinches from a new frame could otherwise select an already locked frame.
- **These changes have not been tested on a webcam.** The current check covers JavaScript syntax and the hand-pairing rules only.

### TokiCam comparison and backlog review

- **Removed the completed filter-lock and between-photo-wait items from the README backlog.** Both behaviors are implemented above.
- **Moved the open work to `BACKLOG.md` and linked it from the README.** The checklist now distinguishes saved-image detail from filter-window clarity, and records the request to make the window look clear rather than fogged. Why: “poor filter quality” was too broad to guide a useful change.
- **Added saved-photo quality and clearer setup/posing guidance.** The TokiCam clips show a portrait poster-like finished presentation and short visual tips; the current booth still has a plain composite output and mostly text guidance.

## 29 December 2026

- **Five-fingertip tracker** (`booth/frontend/fingers/`), which finds the fingertips without the palm. Why: the
  palm tracker often got turned, close or cut-off hands wrong.
- **Steadier frame** (`booth/frontend/steady.js`): it stays at its last good place for up to about a second when
  the tracking is unsure. Why: so it doesn't jump.
- **Boxes on the fingertips** with a readout (`booth/frontend/marks.js`), and **full screen** (`F`).
- **Fixed:** a frame could appear between the fingers of one hand. A frame now needs two hands.

## 27 December 2026

- **12 filters**, changed by pinching, plus following hands close to the camera and in dim rooms.
