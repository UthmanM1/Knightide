// Phones and tablets (including iPadOS, which reports itself as a Mac only in the browser, not here).
// Headset browsers (Meta Quest) are not phones or tablets even though some are Android based.
export function isPhoneOrTablet(ua: string | null | undefined): boolean {
  if (!ua) return false;
  if (/OculusBrowser|Quest|Pico|VR/i.test(ua)) return false;
  return /iPhone|iPad|iPod|Android|Mobile|Tablet|Silk|Kindle/i.test(ua);
}

/** The phone and tablet app isn't released yet: installing is offered on desktop and headsets only. */
export const MOBILE_APP_AVAILABLE = false;
