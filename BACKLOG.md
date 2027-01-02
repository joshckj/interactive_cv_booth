# Backlog

Open work for Frame Booth. Completed items are listed at the end for context; they are no longer active tasks.

## Next tasks

Requested on 3 January 2027. None of these has been started.

- [ ] **Speed:** the booth gets laggier towards the third full picture and needs further optimisation. The cause has not been looked into yet. One place to
  start: every finished picture is kept in memory at up to twice the camera's size (`finish` in `booth/frontend/app.js`), and it is made while the next picture is starting.
- [ ] **Picture-taking screen:** it looks a little plain and could be designed better.
- [ ] **Email:** let visitors type in their email address, so their photo strip can be sent to it. The booth has no way to send anything yet, and the README
  promises that photos never leave the computer, so that text has to change with it.
- [ ] **Delete one frame:** let visitors remove a specific frame. Now only the newest one can be taken back, with *Undo last frame*.
- [ ] **ASCII art filter:** make it brighter (`ascii-art` in `booth/frontend/filters/frames.js`). It was left out when the other filters were brightened on 2 January.
  It is drawn in two ways, on the graphics card for the live view and letter by letter otherwise, so both need the change.

## Interaction and reliability

- [ ] Try two-person frames with two real people at a webcam. Pairing, lag and frame growth pass in simulation (see [CHANGELOG.md](CHANGELOG.md)); this is what it can't show:
  - [ ] Side by side, both make a frame at the same time. Each frame should stay with its own person and lock after 3 seconds.
  - [ ] One person makes a frame, then the other joins in. The second frame should appear within about a second.
  - [ ] Stand shoulder to shoulder, then cross arms with each other. A frame may take longer to appear, but should never join two people.
  - [ ] One person locks a frame and lowers their hands while the other is still making one.
  - [ ] Alone, move both hands slowly toward the camera. The frame should grow without jumping.
  - [ ] Note the hand readings a second at the top right with one and with two people.
- [ ] In a dim room the hands of two people are still found less reliably than in good light.
- [ ] A person standing much further back isn't found while their hand is right next to a much bigger hand of the person in front. The rule that ignores a hand found twice (`sameHand` in `booth/frontend/closeup.js`) takes it for a mistake.
- [ ] Try the strip with real visitors, with 3 and with 4 pictures: is 5 seconds between pictures right, and is the whole round too long for a queue?

## Recently completed

- Visitors choose the strip's style after the last picture: Simple, Cute, Sci-fi or Old-timey.
- Visitors choose 3 or 4 pictures for the strip. Each is a full picture, with its own frames and background photo.
- Every filter has its own countdown, in the middle of the frame. The pink one is only for Cat doodle.
- Two people's hands are read in the background, with a zoomed view for each person, so making two frames at once lags less. Tested on sample footage only.
- The instructions are one short line on the camera picture; longer tips and poses are in the side panel.
- Inside pictures are brighter, and pictures are saved with more detail.
- The code has a map (`map/`) and a graph that can be asked questions (`graphify-out/`).
- Without a fast graphics card the live picture inside a frame is much sharper, at the camera's own size on a fast processor. Still to be tried on a real older computer.
- When no frame appears, the booth says what is in the way. Still to be tried with real visitors.
- A frame no longer jumps to the other person when a hand drops out for a moment. Tested in simulation only.
- The 12 frame designs are redrawn: each has its own layout, lettering and material, and the picture sits a little deeper than the frame.
- The filter window looks clear: real blacks, less washed-out white and crisper edges, also in a dim room. Still to be judged on a real webcam.
- With a graphics card, the live picture inside a frame is painted at the camera's own size, and drops only while the computer can't keep up.
- Saved photos in a dim room have less grain and more detail, and the main picture is no longer far darker than the inside photos. Still to be checked with a real webcam.
- Locked frame filters stay fixed while a new frame is shaped.
- After an inside-frame photo, the booth waits for another open palm before starting the next frame’s countdown.

These items were removed from the active backlog after implementation. See [CHANGELOG.md](CHANGELOG.md) for why they changed.
