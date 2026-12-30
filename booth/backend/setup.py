"""One-time download of the hand-tracking and people-finding files (MediaPipe) into booth/frontend/vendor
so the booth runs fully from localhost afterwards. Run via `make setup` (make up does it for you)."""
import os
import sys
import urllib.request

VERSION = "0.10.21"
NPM = f"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@{VERSION}/"
MODELS = "https://storage.googleapis.com/mediapipe-models/"
MODEL = MODELS + "hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"

FILES = {
    "vision_bundle.mjs": NPM + "vision_bundle.mjs",
    "wasm/vision_wasm_internal.js": NPM + "wasm/vision_wasm_internal.js",
    "wasm/vision_wasm_internal.wasm": NPM + "wasm/vision_wasm_internal.wasm",
    "wasm/vision_wasm_nosimd_internal.js": NPM + "wasm/vision_wasm_nosimd_internal.js",
    "wasm/vision_wasm_nosimd_internal.wasm": NPM + "wasm/vision_wasm_nosimd_internal.wasm",
    "hand_landmarker.task": MODEL,
    # used by the filters: cutting people out of the picture, and finding eyes and mouths for Cat doodle
    "selfie_multiclass.tflite": MODELS + "image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite",
    "face_landmarker.task": MODELS + "face_landmarker/face_landmarker/float16/1/face_landmarker.task",
}

vendor = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "vendor")

for rel, url in FILES.items():
    dest = os.path.join(vendor, *rel.split("/"))
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        continue
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    print(f"downloading {rel} ...")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "booth-setup"})
        with urllib.request.urlopen(req, timeout=60) as r, open(dest + ".part", "wb") as f:
            f.write(r.read())
        os.replace(dest + ".part", dest)
    except Exception as e:  # noqa: BLE001
        sys.exit(f"Failed to download {url}: {e}\nCheck your internet connection and run `make setup` again.")

open(os.path.join(vendor, ".ok"), "w").write("ok\n")
print("hand-tracking files ready.")
