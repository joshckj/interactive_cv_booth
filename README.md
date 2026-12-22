# interactive_cv_booth

**Frame Booth** - a single-user, webcam photo booth with a plain white, modern look. You shape a
four-sided box with your fingers, fill it with a second photo, then take a main picture with the
box and its contents composited in. Everything runs locally; photos never leave your computer.

## Quick start

    make up              # http://localhost:8000, opens your browser, Ctrl+C to stop
    make up PORT=8080    # use another port
    make make-up         # alias for `make up`
    make setup           # only download the hand-tracking files
    make help            # list targets

**Requirements:** Python 3, GNU Make, and Chrome / Edge / Firefox with a webcam.
The first `make up` downloads the hand-tracking files (about 25 MB, needs internet once) into
`booth/frontend/vendor/`. After that it works offline. Allow camera access when the browser asks;
the page must be opened from `localhost` for the camera to work.

## How it works (3 photos)

Each photo uses a countdown (3, 5 or 8 seconds, set with the Timer dropdown). `Space` triggers the
main button.

1. **Place the box** - make any 4-sided shape with your fingers. The thumb tip and index tip of
   each hand are the four corners, joined by straight edges, so it can be a square, trapezoid or
   any slanted shape. A translucent box follows your hands. Photo 1 locks in where it goes.
2. **Fill the box** - photo 2 is what ends up inside the box (the centre square of the shot, shown
   as a dashed guide), warped in perspective to fit the shape.
3. **Main picture** - photo 3 is the big shot. While you pose, photo 2 is shown live inside the
   box; after the countdown it is composited into the saved image. Click **Save PNG**.

Buttons let you redo a step: *Move the box again*, *Retake photo 2*, *Retake photo 3*, or
*Start over*.

### Mouse fallback (step 1)

If hand tracking is unavailable or you just want precision:

| Action | Result |
| --- | --- |
| Drag a corner dot | Reshape the box |
| Drag inside the box | Move it |
| Drag outside the box | Draw a new square |
| Scroll wheel | Resize around the centre |

## Project layout

    Makefile                 make up / setup / help
    booth/
      backend/
        serve.py             tiny localhost static server (binds 127.0.0.1, opens the browser)
        setup.py             one-time download of the hand-tracking files
      frontend/
        index.html           page structure
        style.css            white modern UI + background design
        app.js               camera, hand tracking, box geometry, perspective warp, capture flow
        vendor/              hand-tracking files (downloaded by setup, git-ignored)

## Tech notes

- Hand tracking: [MediaPipe](https://ai.google.dev/edge/mediapipe) Hand Landmarker (tasks-vision
  0.10.21), tracking 2 hands, GPU delegate with CPU fallback.
- The box is a 4-corner polygon. Photo 2 is mapped into it with a projective transform, drawn as a
  14x14 mesh of textured triangles on a 2D canvas, then cached as a layer reused for the live
  preview and the final image.
- Output is a PNG at the camera's resolution (for example 1280x720), mirrored like a selfie view.

## Troubleshooting

- **Stuck on "Waiting for camera permission":** click the camera icon in the address bar and allow
  it, or close other apps that are using the webcam.
- **"Hand tracking unavailable":** run `make setup` again (needs internet), or use the mouse
  fallback.
- **Port already in use:** `make up PORT=8080`.
- **Shape jumps or won't appear:** hold both hands fully in view with thumbs and index fingers
  spread; very small shapes are ignored.
