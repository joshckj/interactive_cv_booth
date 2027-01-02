# interactive_cv_booth

**Frame Booth** - a webcam photo booth for one or two people, with a plain white, modern look. You shape a
four-sided frame with your fingers and hold still to lock it, take a photo inside it, then take a main
picture with the framed photo in place. Everything runs locally; photos never leave your computer.

## Current status

This is a work in progress. Known problems right now:

- **The booth gets laggier towards the third full picture.** The cause has not been looked into yet.
- **The ASCII art filter is too dark.**
- **The newest picture and filter changes have not been checked on a real webcam yet**, only on a simulated one. Without a fast
  graphics card the live picture inside a frame is sharper than it was, but on a slow processor it is still soft.
- **Two-person frames still need a try with two real people.** Earlier webcam use showed lag and frames that joined two people.
  In simulation the joined frames are fixed, a fast computer shows no lag, and frames grow when the hands come closer, but none of
  it has been checked on a webcam since.
  The steps to try are in [BACKLOG.md](BACKLOG.md).

## Backlog

Next up: make the booth faster towards the third picture, a better-looking picture-taking screen, sending strips by email, deleting
one specific frame, and a brighter ASCII art filter. The details and all other open work are in [BACKLOG.md](BACKLOG.md).

What changed in each version and why, and what was tried and dropped, is in [CHANGELOG.md](CHANGELOG.md).

## Quick start

    make up              # http://localhost:8000, opens your browser, Ctrl+C to stop
    make up PORT=8080    # use another port
    make make-up         # alias for `make up`
    make setup           # only download the hand-tracking files
    make help            # list targets

**Requirements:** Python 3, GNU Make, and Chrome / Edge / Firefox with a webcam.
The first `make up` downloads the hand-tracking and people-finding files (about 45 MB, needs internet once) into
`booth/frontend/vendor/`. After that it works offline. When the browser asks for the camera, pick
"Allow while visiting the site": the booth then starts by itself every time you open or reload it;
the page must be opened from `localhost` for the camera to work.

## How it works

A short line on the camera picture always says the next thing to do, with a small drawing and which picture of the strip this is (such as `1/3`).
When there are hands but no frame it says what is in the way, such as *Show your other hand too* or *Move your hands apart*. The longer
explanation and the pose ideas are in the side panel, which full screen hides. The line moves to the top when a frame reaches low, and it is never in a photo.

To take a photo, lower your hands, then show one open palm for a second. That starts a countdown (3, 5
or 8 seconds, set with the Timer dropdown), so you have time to put your hand down and pose. The
buttons and `Space` still work too.

1. **Place the frame** - there is no frame until you make one. Hold up both hands with thumbs and
   index fingers spread and it appears; lower your hands and it goes away. The tips of your
   thumbs and index fingers are the four corners and the frame follows them, so it can be any shape
   with four straight sides. The frame always looks flat, like a cut-out: its border has the same thickness on every side, so no side seems nearer. For a tall frame, turn your hands sideways and hold one above the other.
   Moving your hands closer to the camera makes the frame bigger. Hold still for 3 seconds and the frame locks by itself; the outline fills in
   blue while you hold, and moving your hands restarts the 3 seconds. Small boxes mark every fingertip the booth sees, with
   how sure it is (`SIG`) and how many tips (`ID:TIP`) beside each hand. The small number under each box is where that fingertip is, across (`X`) or down (`Y`)
   the picture. Turn the numbers on or off with *Fingertip numbers* or the `N` key. When it is unsure, the frame stays at its last good place
   for up to about a second (`HOLDING`) instead of jumping. The boxes are never in a photo.
2. **Photo inside the frame** - on screen the locked frame is a window: it shows exactly the piece of the
   camera view it covers, with its filter. Show your palm and the countdown runs inside the frame, in the style of its filter. You then choose
   what the photo puts in the frame, with the two buttons or the `C` key, also after it has been taken:
   - *Shrink to fit*: the whole camera picture, made smaller until it just fills the frame and tilted along with it. It is never
     stretched and as little as possible is cut off; how much depends on the frame's shape.
   - *Exact crop*: only the piece of the picture behind the frame, at its real size, as you saw it live.
3. **Main picture** - the big shot. While you pose, the framed photo is shown live in its place;
   after the countdown the combined picture is shown straight away.
   It stays for 5 seconds (*Retake main photo* takes it again), then the next picture starts by itself.
4. **Picture strip** - a strip holds **three or four full pictures**, each with its own frames and its own background photo, so steps 1 to 3
   run that many times. Choose *3 pictures* or *4 pictures* with the buttons or the keys `3` and `4`, until the first picture is finished. After the last one the booth puts them under each other in one tall print, and you choose its style with your own pictures in each: *Simple*, *Cute*, *Sci-fi* or *Old-timey* (buttons, or `←` and `→`). *Strip*, *1*, *2*, *3* and *4* choose what is on
   screen, and everything has its own **Save**; in full screen the button saves what you see. With a strip half done and no hands in view
   for 90 seconds, the booth starts over, so the next people don't get somebody else's pictures.

### More than one frame

- Once a frame is locked it gets a number, and you can make another one the same way: lower your hands first, or move them somewhere else. There is no fixed limit.
- Two people can each make a frame at the same time, with their own two hands. Pairing rejects confidently same-side hands and waits when two assignments look equally likely, rather than guessing and joining people. Each frame locks when its own hands are still.
- Two hands make a frame, **one** open palm starts the first photo. After each photo, show an open palm again when you're ready for the next frame; it will not start its countdown by itself. You can take a moment to choose your pose. The main button also starts the next photo.
- Frames are numbered in the order they lock. Where frames overlap, the later one lies on top.
- A pinch changes the filter only while those hands are shaping a frame. After a frame locks, its filter and the filter buttons are locked too.
- *Undo last frame* takes back the newest one.

If two people stand close or cross arms, frame creation may pause while the booth tries to tell their hands apart. Each person gets their own zoomed view for the hand tracking, so both are found further back too, except very far back.

Buttons let you redo a step: *Move the frame*, *Retake inside photo* (all of them if there are several), *Retake main photo*, or
*Start over*.

**Full screen:** click *Full screen* on the camera picture, or press `F`. Only the camera and the small buttons in
the corner stay. Press `F` or `Esc` to leave; the timer, filter names and small photos are on the normal page.

### Filters

The picture inside the frame has one of 12 filters, shown live and saved in the final picture; the
main picture around it gets no filter; it is only brightened a little when the room is dim. Every frame has its own filter, which is chosen while shaping
that frame and stays locked after the frame is fixed. Each filter has its own object around it, such as a
desktop window, a postage stamp, a CD case or a comic cover, with its own lettering. The booth first takes a clean photo (the sharpest of a few
frames in a row), then edits that photo at full size, so the saved picture is clearer than the live view.
**Pinch** your thumb and index finger together, then open them, to move to the next filter while you shape
the frame. Pinching restarts the 3-second hold. The `‹` `›` buttons also change the filter of the frame
currently being shaped.

### Mouse fallback (step 1)

If hand tracking is unavailable or you just want precision, set the shape with the mouse and click
**Lock frame here** (the 3-second hold only applies to hands):

| Action | Result |
| --- | --- |
| Drag a corner dot | Reshape the frame |
| Drag inside the frame | Move it |
| Drag anywhere else | Draw a new square |
| Scroll wheel | Resize around the centre |

## Project layout

    Makefile                 make up / setup / help
    BACKLOG.md               open work
    CHANGELOG.md             what changed, why, and what was dropped
    AGENTS.md                where to start for anyone (or any AI) changing the code
    map/                     a short card for each part of the booth
    graphify-out/            graph of the code and the map, for questions
    booth/
      backend/
        serve.py             tiny localhost static server (binds 127.0.0.1, opens the browser)
        setup.py             one-time download of the hand-tracking and people-finding files
      frontend/
        index.html           page structure
        style.css            white modern UI + background design
        app.js               camera, hand tracking, hold-to-lock, preview, capture flow
        hands.js             the two hand readers, one for each person
        hands-worker.js      reads the hands in the background, so the page never waits for it
        views.js             chooses which part of the picture each hand reader looks at
        closeup.js           keeps the frame going when hands are too close for the hand tracker
        counts.js            the countdowns, one design for each filter and a plain one for the main picture
        cherry-bomb-one.woff2  title font, and the countdown of Cat doodle (Cherry Bomb One from Google Fonts, SIL Open Font License)
        pairs.js             sorts the hands into pairs, one pair for each person
        steady.js            holds the frame still while the tracking is unsure
        marks.js             the boxes and readout on the fingertips
        fingers/             finds the five fingertips without the palm: finder.js, its network finder.bin,
                             and TensorFlow.js to run it
        burst.js             merges the frames of one photo to remove grain in a dim room
        guide.js             the short line with a drawing on the camera picture, and the longer tips in the side panel
        strip.js             draws the finished picture strip in its four styles
        strip-fonts/         lettering on the strips (Google Fonts: Special Elite is Apache 2.0, the others OFL)
        eyes.js              brightens the picture the hand tracker reads when the room is dim
        filters.js           draws the filter in the frame, live and for photos; detects the pinch
        filters/
          frames.js          the 12 looks
          windows.js         the object around each picture and the white border
          live-photo.js      the photo edit on the graphics card, for the live view
          photo.js           the photo edit under every look: noise, exposure, sharpness, softer room
          heads.js           finds heads and faces
          people-worker.js   cuts people out of the picture, in the background
          dotgothic16.woff2  caption font (DotGothic16, SIL Open Font License)
          bangers, cinzel, patrick-hand, yellowtail .woff2  lettering on the objects, from Google Fonts
                             (SIL Open Font License; Yellowtail: Apache License 2.0)
          anton, limelight, press-start-2p, shrikhand, vt323 .woff2  lettering of the countdowns, from Google Fonts (SIL Open Font License), only the letters they need
        vendor/              MediaPipe files (downloaded by setup, git-ignored)

## Tech notes

- Hand tracking: [MediaPipe](https://ai.google.dev/edge/mediapipe) Hand Landmarker (tasks-vision
  0.10.21), GPU delegate, or the CPU when there is no real graphics card. Two readers run in the background, each
  looking for one person's two hands in their own part of the picture (`hands.js`, `views.js`). If that can't run, the page reads the hands itself, which is slower.
- The frame is a 4-corner polygon. Its window, CD case and so on are drawn at even distances from its sides (`board` in `filters/windows.js`), without perspective. The inside photo is clipped to it at the same position and size as
  on screen, then cached as a layer reused for the live preview and the final image.
- Hold-to-lock settings (hold time, how much movement is allowed) are the constants at the top of
  `app.js`. The locked shape is the middle of the last 5 readings, so one bad reading is ignored.
- In step 1 the page shows the exact picture the hands were read from, so the corners sit on the
  fingertips even if a reading is slow. The top right shows how many readings a second it manages, at most one for each camera picture;
  below about 20, close other apps or check that the browser's graphics acceleration is on.
- Filters that treat people and background differently use MediaPipe's selfie segmenter in a worker, on
  the processor so it doesn't hold up the camera view. The
  live view draws only the part inside the frame, at the camera's own size when the computer can keep up. When it can't, the
  picture gets smaller for a while, so the hand tracking stays quick. Saved pictures are always full size.
- Pinch settings are the constants near the end of `filters.js`.
- Every picture is saved as a JPG at twice the camera's size (3840x2160 with a 1920x1080 webcam), mirrored like a selfie view, because whole photos are shrunk into the frames and would lose detail otherwise. The
  picture strip holds them at that same size, so with a 1920x1080 webcam the strip is about 4300 to 4700 pixels wide, depending on its style.

## Troubleshooting

- **Nothing happens after Start camera:** click the camera icon in the address bar and allow
  it, or close other apps that are using the webcam.
- **"Hand tracking unavailable":** run `make setup` again (needs internet), or use the mouse
  fallback.
- **Port already in use:** `make up PORT=8080`.
- **Shape jumps or won't appear:** hold both hands fully in view with thumbs and index fingers
  spread; very small shapes are ignored.
- **Hands aren't found in a dim room:** the tracker reads a brightened copy of the picture, and the top right then
  says "dim room". If it still shows 0 hands, turn the screen brightness up or put any lamp in front of you, not behind.
- **Frame won't start with your hands very close:** the tracker has to see your palms to find your hands.
  Start with both palms in view, then move closer for a big frame. From there on only your thumbs and index
  fingers have to be in view. If a frame gets lost up close, move back until your palms show.
- **A frame appears between fingers of one hand:** it should need two different hands. One hand found twice is ignored
  (`sameHand` in `closeup.js`), so if it still happens, check that no other hands are in view behind you.
- **Palm doesn't start the timer:** lower both hands first, then hold one open palm up, fingers
  straight, facing the camera.
- **Pinch doesn't change the filter with your hands very close:** the camera has to see your palm for a pinch.
  Move back a little, or use the filter buttons while shaping the frame.
- **Pinch doesn't change the filter:** open your thumb and index finger wide first, then touch the tips
  together for a moment, facing the camera.
- **Rings or drawings aren't on the faces:** run `python booth/backend/setup.py` again; the people-finding
  files may be missing.
- **Frame won't lock:** keep both hands in view and still, with each thumb and index finger spread
  apart. Raise `HOLD_MOVE` in `app.js` to allow more movement.
