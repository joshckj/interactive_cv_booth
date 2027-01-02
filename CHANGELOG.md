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
| A big instruction card on the camera picture (31 Dec) | It covered up to 12% of the picture. Now it is one short line, and the explanation is in the side panel. |
| A countdown low in the frame, to keep off faces (31 Dec) | It looked off-centre. The number is now exactly in the middle and shrinks after it pops in. |
| A strip with one main picture and its inside photos repeated under it (31 Dec) | We want three independent full pictures. |
| The same pink countdown for every filter (31 Dec) | Each filter should have its own. The pink one is now only for Cat doodle. |
| One hand model for 4 hands over the whole picture (30 Dec) | Each reading took about 1.8 times as long, and hands further back were too small to be found. Now each person has their own view. |

## 3 January 2027

- **Every filter has its own countdown** (`booth/frontend/counts.js`, `drawCount` in `booth/frontend/app.js`), made of the same stuff as its frame: a film leader for Black and white, light bulbs for
  Vintage booth, hearts that run out for Big pixels. Why: one pink style didn't suit the other eleven. Cat doodle keeps it. The same design also counts down the 3 seconds that lock a frame.
  The main picture has no filter, so its countdown and the frame numbers are now plain white on dark. The number stays exactly in the middle of the frame.
  They are only on the screen, never in a photo. Five small fonts came with it, each holding only the letters that are needed.
- **Four styles for the strip** (`booth/frontend/strip.js`, `makeStrip`, `chooseStyle` and `saveStrip` in `booth/frontend/app.js`, `styles` in `booth/frontend/index.html`).
  Why: visitors should choose how their strip looks. After the last picture they see their own strip as *Simple*, *Cute*, *Sci-fi* and *Old-timey*, and pick with the
  buttons or the arrow keys. A new strip starts as Simple again. No style recolours the pictures, so the filters look the same on all of them.
  The strip on screen is made from small copies, so it shows without waiting; the full-size file is made when somebody presses Save.
  Dropped: the old pink and lilac strip, and the list of filter names at its foot.
- **3 or 4 pictures on a strip** (`setTotal` in `booth/frontend/app.js`, `totals` in `booth/frontend/index.html`). Why: visitors should be able to choose. Buttons in the side panel and in full screen, or the keys `3` and `4`,
  until the first picture is finished. The booth remembers the choice; it starts with 3.

  Tested in Chrome with a sample photo as the webcam and frames drawn with the mouse: a whole round with 3 and one with 4 pictures, and all countdowns in wide, tall, tilted and very small frames. Not with a real webcam.

- **Hands are read in the background** (`booth/frontend/hands.js`, `booth/frontend/hands-worker.js`, `startReading` and `trackHands` in `booth/frontend/app.js`). Why: the
  page stood still during every reading. On the laptop it was measured on, four hands took 31 ms of the 33 ms between two camera pictures, which
  left nothing for drawing two filtered frames. If the background can't be used, the page reads the hands itself, as before.
- **Each person has their own zoomed view** (`booth/frontend/views.js`). Why: the hand model shrinks the picture before it looks for hands, so those of people further back
  were too small to be found, and the search for a second person often never found one. The views follow the heads the people finder sees.
- **Heads help to tell whose hands are whose** (`offHead` in `booth/frontend/pairs.js`). Why: with four hands found, the inner hands of two people side by side could
  become one frame. A settled pair also gives way when all four hands are there and another way of pairing them is clearly better.

  Measured in Chrome without a graphics card, on a made-up video with one TokiCam clip placed twice. Share of the time with two frames at once, and screen updates a second:

  | Two people | Two frames, before and after | Screen updates, before and after |
  | --- | --- | --- |
  | Both near | 87%, about 75% | 4, 38 |
  | Both a bit further back | 0%, 93% | 10, 49 |
  | One near, one far | 0%, 59 to 80% | 8, 46 |

  In a few readings a frame still joined two people. Not tested with real people or a webcam. A dim room with two people is still weak.

## 2 January 2027

- **Map and graph of the code** (`AGENTS.md`, `map/`, `graphify-out/`, `.claude/skills/`). Why: several people and agents now work on the booth, and
  each had to read all of `app.js` to find out what a change would affect. `map/` has a short card for each part, laid out with the ICM method, and
  `graphify-out/` is a graph of the code and the map that can be asked questions. No booth code changed. Start at `AGENTS.md`.
  After a change, run `python -I map/_tools/cites.py` and `graphify update .`, or both fall behind the code.
  Left out: graphify's automatic hooks, because they fail on a computer without graphify.

## 2 January 2027

All of this was tested in Chrome with a sample photo as the webcam and frames drawn with the mouse, and hand-made frames on a TokiCam clip, on a
computer without a graphics card. Not yet with a real webcam.

- **The strip holds three full pictures** (`takePhoto3`, `nextPicture`, `finish` and `makeStrip` in `booth/frontend/app.js`, `booth/frontend/strip.js`).
  Each has its own frames, inside photos and background photo. A finished picture stays on screen for 5 seconds, then the next one starts by itself.
  Why: the strip used to repeat one picture's inside photos. With a strip half done and no hands for 90 seconds it starts over, so nobody gets
  a stranger's pictures. The strip is made faster, because whole photos are no longer filtered a second time for it.
- **Sharper saved pictures** (`addFrame` in `booth/frontend/filters.js`). Why: a whole photo is shrunk into a frame, and at the camera's own size most of its
  detail was lost. Files are now made at twice that size, in the background while the picture is being looked at. They are JPGs, or the strip would be far too big.
- **Brighter inside pictures** (`booth/frontend/filters/frames.js`, `expose` in `booth/frontend/filters/photo.js`). Why: the clear-window change of 31 December also made
  them about a fifth darker, and a quarter darker in a dim room, which looked dull. Measured on the same photo, a face in Starlight went from 178 back to 205 (162 to 189 in a
  dim room), while black stayed near 10 instead of the old foggy 50. Old TV, Vintage booth and ASCII art keep their settings.
- **Locked frames keep their detail** (`drawFrames` in `booth/frontend/app.js`, `drawLive` in `booth/frontend/filters.js`). Why: every frame on screen got an equal share
  of the pixels, also the ones only waiting for their turn. Now only what is painted this round counts, and locked frames take turns when all at once would be too much.
  With two locked frames each was painted at 512 x 320 and is now painted at 768 x 512, the same as one frame alone.
- **Small instructions** (`booth/frontend/guide.js`): one line, 1 to 2% of the camera picture instead of up to 12%.
- **Countdown in the middle of the frame** (`drawCount` in `booth/frontend/app.js`), for all three countdowns. "Pose!" is left out when it would run off the frame.

## 31 December 2026

- **Picture strip** (`booth/frontend/strip.js`). After the main picture the booth makes one tall print: the main picture on top,
  every inside photo under it with its own filter and object, and the date and filter names at the bottom. *Picture strip* and
  *Main picture* choose what is on screen, and each has its own **Save PNG**. Why: the finished picture was a plain composite,
  without the portrait, poster-like result of a real photo booth. Photos keep their camera size in the strip. The strip always
  shows the whole inside photo; *Exact crop* only changes the frames in the main picture.
  Tested in Chrome with a simulated webcam (16:9 and 4:3) and frames drawn with the mouse, not with a real webcam.

- **Clearer photos in a dim room** (`booth/frontend/burst.js`). The booth already took six frames for every photo and threw five away.
  Now it lines those five up with the sharpest one and averages them in where they show the same thing, which removes grain without
  blurring. The main picture is also brightened part of the way when the room is dim. Why: the main picture came out dark and grainy next
  to the brightened inside photos, and their filters turned the grain into speckles. With good light nothing is merged or brightened.
  Measured on a simulated dim webcam with a known clean original: 34 dB before, 40 dB after, also with fast movement and without ghosts.
  A photo in a dim room takes about a second longer. Not tested with a real webcam.
- **Fixed:** a photo could briefly show its frame without the filter, because the cut-out of the person had already been thrown away.

- **Sharper live picture inside the frame** (`booth/frontend/filters.js`, `booth/frontend/app.js`). Why it was soft: a frame was painted at about half
  the camera's size, and the limit only ever went down, so one slow moment kept the picture soft for the rest of the session. The page also read the
  hands and painted the filter again on every refresh of the screen, although the camera had no new picture. Now each camera picture is handled once,
  and the time that saves goes into resolution. The limit follows the time the hand tracking leaves over, and comes back up after a slow moment.
  Measured in Chrome with a simulated 30-a-second webcam and a frame covering 63% of the width, in full screen size: painted at 1.0 instead of 0.5 times
  the camera's size, with 30 hand readings a second (29 with the processor slowed down 6 times, but the picture then often drops to its smallest size). The processor fallback is not sharper, only smoother.
- **The top right now counts real camera pictures**, so about 30 a second is the most a normal webcam gives. It used to count repeats too.

- **Clear filter window** (`booth/frontend/filters/frames.js`, `booth/frontend/filters/photo.js`). With the resolution fixed, what still looked like fog was
  tone. Faces were set so bright that pale walls and clothes went white, several looks turned black into grey, and in a dim room the exposure lifted
  the dark wall along with the face. Faces now sit a little darker, blacks stay black, the cute looks have less bloom, and the room is no longer softened
  in Black and white, Dizzy and Cat doodle. Measured on the same picture before and after: Starlight's black went from 12 to 4 in good light and from
  60 to 22 in a dim room, with about half as much washed-out white. Old TV and Vintage booth keep their settings, because they are meant to look
  faded; only their blacks are deeper in a dim room. The simulated webcam was used, not a real one.

- **Redrawn frame designs** (`booth/frontend/filters/windows.js`). Why: most of the 12 were the same card in another colour, a flat border with a name on
  the left and the date on the right, all in one pixel font. Each now has its own layout and material: a stamp with a postmark, a fortune card with an arched
  window, film marked in red wax pencil, a wooden television, a CD with a paper band, a drawn notebook page, a terminal with a status line, an album page with
  a deckled print, a game with a tiled border and message box, a comic cover. The object throws a soft shade on the picture, only inside the frame.
  Four fonts were added for this (Bangers, Cinzel, Patrick Hand, Yellowtail, about 80 KB together). Names and dates no longer run into each other on a tall
  frame, and tiny frames leave out some of the small print. Checked on six shapes, from wide to wedge. Drawing one takes about 0.3 to 0.6 ms (0.2 to 0.5 before).
  Tried and dropped: a postmark with the date in it, because it was unreadable on a dark photo.

- **Countdown that leaves the face free** (`lettering` and `drawCount` in `booth/frontend/app.js`). Why: the number stood in the middle, over the face of
  whoever was posing, its pink edge vanished on pink, and the main photo had a different, plainer countdown. It now stands low in the frame. Each number pops
  in big, then shrinks onto its foot. The letters have a dark edge around the pink one, and "Pose!" is left out in a frame too small to read it. The main photo
  uses the same lettering, with "Smile!". Cherry Bomb One stays, because it is also the booth's title font.
  Tested with a simulated webcam: when a face is low in the frame, the number can still touch the chin.

## 1 January 2027

- **Fixed: a frame could jump to the other person** (`booth/frontend/app.js`, `booth/frontend/pairs.js`). Why: with one person known, the hand model follows
  two hands. When one of them dropped out for a moment, it took the other person's hand instead, and that was accepted from anywhere in the picture. After
  1.5 seconds the mixed pair counted as settled, and it could even lock. Now a hand that turns up somewhere else only counts after a search for four hands.
  Left and right are known from the first reading instead of after about five, a right hand to the left of a left hand counts against a pair when there are
  more than two hands, and a close call no longer takes away a frame that is already there.
  Tested with the booth's own code, scripted hands and a simulated clock: 20 situations, 20 runs each, with jitter, dropouts and left and right mixed up.
  Readings with a frame between two people went from about 2,170 to 230, and wrong locks from 2 to none.
- **Checked: lag and frame growth.** With the real hand model on a made-up clip of two people, it stays at 30 readings a second with four hands,
  about 20 with the processor slowed down 4 times and 13 with 6 times. The side of a frame grew from 229 to 397 pixels as the hands came closer. Neither was tested with real people at a webcam.

- **Guide card with drawings** (`booth/frontend/guide.js`, `palmGuide` and `frameGuide` in `booth/frontend/app.js`). Why: the only guidance on
  the camera picture was one line of small text, and the longer explanation beside it is hidden in full screen. Now a card shows a drawing, a few
  big words and one short line for the next thing to do, in a size that follows the camera picture. When there are hands but no frame it says what is in
  the way: a second hand is missing, fingers aren't spread, hands are too close together, or too close to the camera. While the booth waits for a palm
  it shows a pose idea, a new one every 4 seconds. The texts in the side panel are shorter and have the same drawings.
  A card must be wanted for about a third of a second before it changes, so it doesn't flicker, and it moves to the top when a frame reaches low, because
  the countdown is there. The countdown that locks a frame now says "Hold!" instead of "Pose!", as no photo is taken then.
  Tested in Chrome with simulated hands, and with frames drawn with the mouse: normal page, full screen and narrow windows. Not tried with real
  visitors. The cards for moving back, standing further apart, lowering your hands first and a failed strip did not come up in these tests.

- **Sharper live picture without a fast graphics card** (`sketch` and `finer` in `booth/frontend/filters/photo.js`). Why: the processor did the whole
  photo edit for every pixel, so it could only paint a small picture. Now a small copy gets a lighter version of the same edit, and the camera's own
  fine detail is put back at full size with one look in a table for each pixel. In a dim room more of that detail is treated as noise. Saved photos still
  use the full edit and are the same to the last pixel. Measured with a frame of 1210 x 1015 pixels being shaped, before and after:

  | Computer (simulated) | Painted at | Hand readings a second |
  | --- | --- | --- |
  | Fast processor, graphics card not used for the filter | 448 x 384, now 1216 x 1024 | 30, still 30 |
  | The same, processor slowed down 4 times | 256 x 256, now 256 x 256 to 384 x 320 | 20, now 29 |
  | No graphics card | 256 x 256, now 448 x 384 to 576 x 512 | 3, now 15 |

- **Hands are read much faster without a graphics card** (`loadHands` in `booth/frontend/app.js`). The browser then lets the processor act as a graphics card,
  which is very slow. The booth notices that and runs the hand model on the processor directly.
- **The size of the live picture settles faster** (`booth/frontend/filters.js`). A few slow pictures at the start could keep it at its smallest for a minute.
  Now it goes to the size that fits, and only waits longer after a step up that was too much.
  All of this was tested in Chrome with a simulated webcam on one fast computer, not on a real older one.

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
