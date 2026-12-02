# Installable app and XR

No app store accounts needed. Knightide is a Progressive Web App and uses WebXR.

## Install (desktop, phone, tablet)
- `app/manifest.ts`, `public/sw.js`, icons in `public/icons/`.
- Install button: `components/pwa/InstallApp.tsx` (on /devices#install and /app/downloads).
- Chrome/Edge on Windows, macOS, Linux, ChromeOS and Android show a real install prompt.
  Safari: iPhone/iPad Share -> Add to Home Screen; Mac File -> Add to Dock.
- The service worker never caches pages or API responses (account data always fresh); it caches static
  build assets and shows /offline without a connection. Bump `VERSION` in `sw.js` to force a refresh.

## XR sessions
- Public demo: `/xr` (three sessions). Members: `/app/xr` (all starter sessions plus sessions assigned by their trainer).
- Guidance: Human Trainer, AI Trainer (camera pose tracking) or Both. See `docs/coaching.md`.
- Headsets: Meta Quest Browser (VR + passthrough AR), Safari on Apple Vision Pro (VR),
  Chrome on Android XR (VR + AR). Desktop/phone/tablet run the same session on screen.
- Starter sessions are in `lib/xr/sessions.ts`; trainer-built sessions are stored in `xr_programs`.
  Each step uses one of the 35 robot movements in `lib/xr/moves.ts` and, optionally, a catalogue exercise id.
- Trainer: `components/xr/trainer.ts` (procedural, no 3D asset files). Engine: `components/xr/engine.ts`.
- Input: mouse/touch/keyboard on screen; controllers, hand pinch and Vision Pro gaze-and-pinch in XR, all
  via the floating panel's Back / Start-Pause / Next / Exit buttons. Sessions pause automatically when the
  headset is removed or the tab is hidden.

## Later: app stores
With an Apple Developer account and a Google Play account you can wrap this same app for the stores
(e.g. PWABuilder for Microsoft Store, Google Play via Trusted Web Activity, and Meta Quest Store via
PWA packaging) without rewriting it.
