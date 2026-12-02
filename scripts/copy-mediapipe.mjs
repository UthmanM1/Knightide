// Copies the MediaPipe WASM runtime from node_modules into public/ so pose detection
// loads from Knightide's own domain, never a third-party CDN. Runs before dev and build.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = path.join(root, "node_modules/@mediapipe/tasks-vision/wasm");
const dest = path.join(root, "public/mediapipe/wasm");
const files = ["vision_wasm_internal.js", "vision_wasm_internal.wasm", "vision_wasm_nosimd_internal.js", "vision_wasm_nosimd_internal.wasm"];

fs.mkdirSync(dest, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(src, f), path.join(dest, f));

// The pose model is committed; check it is the file we pinned.
const model = path.join(root, "public/mediapipe/models/pose_landmarker_lite.task");
const lock = JSON.parse(fs.readFileSync(path.join(root, "public/mediapipe/models.lock.json"), "utf8"));
const sha = crypto.createHash("sha256").update(fs.readFileSync(model)).digest("hex");
if (sha !== lock["pose_landmarker_lite.task"]) {
  console.error(`pose_landmarker_lite.task hash mismatch: ${sha}`);
  process.exit(1);
}
console.log("MediaPipe runtime copied; pose model hash verified.");
