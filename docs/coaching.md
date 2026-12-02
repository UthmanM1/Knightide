# Human Trainer, AI Trainer and coach tools

## Guidance modes (members choose per session; remembered in `profiles.guidance_mode`)
- **Human Trainer**: follow the trainer's plan and cues. No camera. Results go to the trainer.
- **AI Trainer**: the camera tracks movement on the device (MediaPipe Pose) and the Knightide engine
  counts reps, times holds and gives form cues. Only aggregate counts and timings are saved.
- **Both**: the trainer's plan plus AI tracking; the trainer sees counts and check-ins, never video.

AI tracking runs in screen sessions (desktop, phone, tablet). Inside a VR/AR headset the camera is not
available to web pages, so the 3D trainer demonstrates and the member follows.

## Setup (once)
1. Run `supabase/migration-003-coaching.sql` in the Supabase SQL editor.
2. Make a verified trainer a coach: in the `trainers` table, set `user_id` to their Knightide account id
   (Authentication -> Users), `is_verified = true`, `is_active = true`. Only verify after checking
   qualifications. They then see **Coach** in the member sidebar.

## Coach flow
1. **Coach -> New session**: pick exercises from the 36-exercise library (8 disciplines), set time,
   rep/hold targets and their own cues. The 3D trainer demonstrates each exercise.
2. **Invite client** by email. The client signs in with that same email and accepts at
   `/app/coach/accept`. They can end the connection from Settings; the coach can from the client page.
3. **Assign** a session to a client with an optional note. It appears under "From your trainer" in
   the client's XR sessions.
4. After each session the client gives an effort rating (1-10), can flag pain and leave a note. The coach
   sees this with AI counts on the client page and in "Recent client activity".

## What's tracked by the camera
`lib/xr/library.ts` maps every catalogue exercise to a robot movement and a tracking level:
- **AI counts it** (15 exercises): reps or holds from one joint angle (e.g. squat, push-up, plank,
  lunge, glute bridge, stances, step-up). Thresholds are starting values, **not yet validated against
  real camera data**; test with real people before relying on counts.
- **Self-counted** (9): the member counts or times it.
- **Demo only** (12): combat and multi-step movements (boxing, footwork, sprint starts, Shuttertack
  positioning). Knightide does not score technique, power or fighting effectiveness.

## Privacy
- The pose model and WASM runtime are served from Knightide's own domain (`public/mediapipe/`,
  copied at build by `scripts/copy-mediapipe.mjs`; the model's SHA-256 is pinned in
  `public/mediapipe/models.lock.json`). No camera-related request goes to a third party.
- Frames never leave the device. `xr_completions` stores only counts, timings, tracking quality,
  effort, pain flag and note.

## Source
`lib/trainer-core/` (engine + catalogue) and `lib/trainer-pose/` (MediaPipe web provider) are vendored
from the Knightide stage-2 checkpoint. One data fix was applied: the squat's `halfway_there` cue had
`cooldownMs: 999999`, above the validator's 600000 maximum, which stopped the catalogue loading.
