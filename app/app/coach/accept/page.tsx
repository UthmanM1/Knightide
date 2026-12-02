import PageTitle from "@/components/app/PageTitle";
import { AcceptInvite } from "@/components/coach/Actions";
import { getMember } from "@/lib/member";

export const metadata = { title: "Trainer invitation | Knightide" };

export default async function AcceptPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ token?: string }> }) {
  const searchParams = await searchParamsPromise;
  await getMember();
  const token = searchParams.token ?? "";
  return (
    <>
      <PageTitle title="Trainer invitation" description="A Knightide Human Trainer has invited you to train with them." />
      <div className="card max-w-2xl">
        <h2 className="font-display text-lg uppercase">If you accept, your trainer can</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300">
          <li>Assign sessions that appear in your XR sessions</li>
          <li>See the sessions you complete, your AI Trainer counts, effort ratings, pain reports and notes</li>
        </ul>
        <h2 className="mt-5 font-display text-lg uppercase">They can&apos;t</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300">
          <li>See camera video or images (these never leave your device)</li>
          <li>See your payment details or anything else in your account</li>
        </ul>
        <p className="mt-4 text-sm text-mist-400">You can end the connection at any time from Settings.</p>
        <div className="mt-5">{token ? <AcceptInvite token={token} /> : <p className="text-sm text-danger-text">This invitation link is incomplete.</p>}</div>
      </div>
    </>
  );
}
