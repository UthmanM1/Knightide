import Link from "next/link";
import { provisionTrainerCheckout } from "@/lib/trainers";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Application submitted | Knightide", referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

// Stripe returns trainers here after paying. We confirm the payment directly with Stripe,
// so the application is submitted even if the webhook is late.
export default async function TrainerWelcome({ searchParams: searchParamsPromise }: { searchParams: Promise<{ session_id?: string }> }) {
  const searchParams = await searchParamsPromise;
  let result: Awaited<ReturnType<typeof provisionTrainerCheckout>> = null;
  if (searchParams.session_id?.startsWith("cs_")) {
    result = await provisionTrainerCheckout(searchParams.session_id).catch((e) => { console.error("Trainer provisioning failed:", e); return null; });
  }
  let verified = false;
  if (result?.app) {
    const { data } = await createAdminClient().from("entitlements").select("verified").eq("user_id", result.app.user_id).maybeSingle();
    verified = !!data?.verified;
  }

  return (
    <section className="section pb-20 pt-12 sm:pt-16">
      <div className="section-inner max-w-2xl">
        {result?.app ? (
          <>
            <span className="eyebrow">Payment received</span>
            <h1 className="mt-4 text-4xl">Application submitted</h1>
            <p className="mt-4 text-mist-300">
              Thanks {result.app.full_name.split(" ")[0]}. Your Human Trainer subscription is active and your application is with the Knightide team.
              We check qualifications and insurance, usually within 2 working days, and email you as soon as your coach tools are open.
            </p>
            <ol className="mt-8 space-y-4 text-sm text-mist-300">
              <li className={verified ? "text-mist-500 line-through" : ""}><strong className="text-mist-100">1. Verify your email.</strong> We&apos;ve emailed your one-time member key. Enter it on the next page.</li>
              <li><strong className="text-mist-100">2. Finish your member setup.</strong> A few quick preferences.</li>
              <li><strong className="text-mist-100">3. Wait for approval.</strong> Your Coach page shows your application status.</li>
            </ol>
            <Link href={verified ? "/app/coach" : "/welcome"} className="btn-primary mt-8 inline-flex">{verified ? "Go to your Coach page" : "Verify my email"}</Link>
          </>
        ) : (
          <>
            <h1 className="text-4xl">We&apos;re confirming your payment</h1>
            <p className="mt-4 text-mist-300">This can take a moment. Refresh this page in a few seconds. If you were charged and this doesn&apos;t update, contact Support and we&apos;ll sort it out.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/app/coach" className="btn-primary">Check my application</Link>
              <Link href="/support" className="btn-secondary">Contact Support</Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
