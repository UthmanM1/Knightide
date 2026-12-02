import type { XRSessionPlan } from "@/lib/xr/sessions";
import type { PlayerState } from "./engine";

// Messages between the controlling window (laptop) and the projector window, over a
// same-device BroadcastChannel. Nothing leaves the device; no camera frames are sent.
export type ProjectorMessage =
  | { type: "hello" }
  | { type: "plan"; plan: XRSessionPlan }
  | { type: "state"; state: Pick<PlayerState, "stepIndex" | "remaining" | "paused" | "done">; tracking: string | null }
  | { type: "control"; action: "next" | "prev" | "pause" }
  | { type: "bye" };

export const channelName = (id: string) => `knightide-projector-${id}`;
export const newChannelId = () => Math.random().toString(36).slice(2, 10);

/** Open the projector page, on a second display when the browser can tell us where it is. */
export async function openProjectorWindow(id: string): Promise<Window | null> {
  const url = `/xr/projector?c=${id}`;
  let features = "popup,width=1280,height=720";
  try {
    const w = window as Window & { getScreenDetails?: () => Promise<{ screens: { isPrimary: boolean; availLeft: number; availTop: number; availWidth: number; availHeight: number }[] }> };
    if (w.getScreenDetails) {
      const details = await w.getScreenDetails();
      const other = details.screens.find((s) => !s.isPrimary);
      if (other) features = `popup,left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`;
    }
  } catch {
    // Permission refused or unsupported: open a normal window the user can drag to the projector.
  }
  return window.open(url, `knightide-projector-${id}`, features);
}
