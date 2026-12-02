"use client";

import { useState } from "react";

type XRNav = Navigator & { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } };

// WebXR feature detection only. It never starts an immersive session.
export default function HeadsetCheck() {
  const [note, setNote] = useState("");
  const check = async () => {
    const xr = (navigator as XRNav).xr;
    if (!xr) {
      setNote("This browser can’t start an immersive session. Use the Quest or Vision Pro browser, or continue in screen mode.");
      return;
    }
    try {
      const ok = await xr.isSessionSupported("immersive-vr");
      setNote(
        ok
          ? "Headset ready. A boundary check and exit control appear before anything starts. Open Try XR to begin."
          : "No VR headset detected. Screen mode and captions are available."
      );
    } catch {
      setNote("Headset support couldn’t be checked. Continue in screen mode.");
    }
  };
  return (
    <>
      <button type="button" onClick={check} className="btn-primary">
        Check headset support
      </button>
      <p role="status" className="basis-full text-[13.5px] text-mist-400 empty:hidden">
        {note}
      </p>
    </>
  );
}
