import PageTitle from "@/components/app/PageTitle";
import XRPlayer from "@/components/xr/XRPlayer";
import { XR_SESSIONS } from "@/lib/xr/sessions";
import { getMember } from "@/lib/member";

export const metadata = { title: "XR sessions | Knightide" };

export default async function XRSessions() {
  await getMember();
  return (
    <>
      <PageTitle
        title="XR sessions"
        description="Guided sessions with a 3D trainer. Train in VR or AR on a supported headset, or on screen on any device."
      />
      <XRPlayer sessions={XR_SESSIONS} signedIn />
    </>
  );
}
