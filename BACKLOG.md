# Backlog

Open work for Frame Booth. Completed items are listed at the end for context; they are no longer active tasks.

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

- Every filter has its own countdown, and visitors choose 3 or 4 pictures for the strip. Still to be seen on a real webcam.
- The strip holds full pictures, each with its own frames and background photo.
- Small instructions, a centred countdown, and brighter inside pictures saved with more detail.

- Without a fast graphics card the live picture inside a frame is much sharper, at the camera's own size on a fast processor. Still to be tried on a real older computer.
- The camera picture shows a drawing and a few big words for what to do next, says what is in the way when no frame appears, and suggests poses. Still to be tried with real visitors.
- A frame no longer jumps to the other person when a hand drops out for a moment. Tested in simulation only.
- The countdown stays off the face, reads on any background, and looks the same for the inside photos and the main one.
- The 12 frame designs are redrawn: each has its own layout, lettering and material, and the picture sits a little deeper than the frame.
- The filter window looks clear: real blacks, less washed-out white and crisper edges, also in a dim room. Still to be judged on a real webcam.
- With a graphics card, the live picture inside a frame is painted at the camera's own size, and drops only while the computer can't keep up.
- Saved photos in a dim room have less grain and more detail, and the main picture is no longer far darker than the inside photos. Still to be checked with a real webcam.
- The booth makes a portrait picture strip from the main picture and every inside photo.
- Locked frame filters stay fixed while a new frame is shaped.
- After an inside-frame photo, the booth waits for another open palm before starting the next frame’s countdown.

These items were removed from the active backlog after implementation. See [CHANGELOG.md](CHANGELOG.md) for why they changed.
