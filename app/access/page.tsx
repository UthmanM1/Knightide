import { Suspense } from "react";
import Link from "next/link";
import { Pill } from "@/components/Bits";
import AccessPanel from "@/components/auth/AccessPanel";
import JoinForm from "@/components/JoinForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Join or sign in | Knightide" };
export const dynamic = "force-dynamic";

export default async function AccessPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ plan?: string }> }) {
  const searchParams = await searchParamsPromise;
  const plan = searchParams.plan === "explorer" || searchParams.plan === "flex" ? searchParams.plan : "complete";
  const { data: { user } } = await (await createClient()).auth.getUser();
  return (
    <>
      <section id="join" className="section scroll-mt-24 pb-10 pt-12 sm:pt-16">
        <div className="section-inner">
          <Pill>Join Knightide</Pill>
          <h1 className="mt-4 text-4xl sm:text-5xl">Choose your plan</h1>
          <p className="mt-4 max-w-2xl text-base text-mist-300">
            Start free with Explorer, or try Flex or Complete free for 3 days. After signing up you&apos;ll get a one-time member
            key to verify your account, then a short setup before your dashboard.
          </p>
          <div className="mt-10"><JoinForm defaultPlan={plan} signedInEmail={user?.email ?? null} /></div>
        </div>
      </section>

      <section id="signin" className="section scroll-mt-24 border-t border-ink-800">
        <div className="section-inner grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <span className="eyebrow">Already a member?</span>
            <h2 className="mt-4 text-3xl sm:text-4xl">Sign in</h2>
            <p className="mt-4 max-w-md text-sm text-mist-400">
              Signed up but haven&apos;t verified yet? Sign in and we&apos;ll show your member key again, or{" "}
              <Link href="/welcome" className="text-lime-500 hover:text-lime-400">go to your key</Link>.
            </p>
          </div>
          <Suspense fallback={<div className="card h-72" />}>
            <AccessPanel />
          </Suspense>
        </div>
      </section>
    </>
  );
}
