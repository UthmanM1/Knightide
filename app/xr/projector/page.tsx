import ProjectorScreen from "@/components/xr/ProjectorScreen";

export const metadata = { title: "Projector | Knightide", robots: { index: false, follow: false } };

// The second-screen view: opened from a session's "Send to second screen" button, then shown
// full screen on a projector or TV while the session is controlled from the laptop.
export default async function ProjectorPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ c?: string }> }) {
  const searchParams = await searchParamsPromise;
  return <ProjectorScreen channel={searchParams.c ?? ""} />;
}
