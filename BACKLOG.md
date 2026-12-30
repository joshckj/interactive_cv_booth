# Backlog

Open work for Frame Booth. Completed items are listed at the end for context; they are no longer active tasks.

## Photo output

- [ ] Make the booth produce a virtual photo booth picture strip with a cohesive portrait/poster layout.
- [ ] Improve saved-photo detail and low-light consistency. Keep the source image clear unless a filter intentionally gives it an aged look.
- [ ] Raise the live filtered preview resolution while keeping hand tracking responsive. Current per-frame pixel caps and CPU fallback sampling make the image inside a frame look soft; saved photos are rendered separately at the camera source size.

## Filters and frame design

- [ ] Make the general filter window feel clear. The current preview still looks soft; investigate preview resolution and any remaining haze separately from the blue color.
- [ ] Improve the variety and finish of the filter frame designs.

## Interaction and reliability

- [ ] Refine the countdown font. Cherry Bomb One and “Pose!” are already in place; this item is for further polish or a different choice.
- [ ] Test two-person frame creation, pairing, and lag with real webcam users. Check frame growth when hands move closer too.
- [ ] Add clearer on-screen guidance for frame setup and posing, including concise visual tips.

## Recently completed

- Locked frame filters stay fixed while a new frame is shaped.
- After an inside-frame photo, the booth waits for another open palm before starting the next frame’s countdown.

These two items were removed from the active backlog after implementation. See [CHANGELOG.md](CHANGELOG.md) for why they changed.
