import Link from "next/link";
import PageTitle from "@/components/app/PageTitle";
import { SignOutButton } from "@/components/app/Actions";
import { ConfirmButton } from "@/components/coach/Actions";
import { getMember, fmtDate } from "@/lib/member";

export const metadata = { title: "Settings | Knightide" };
const items = [
  ["Account and sessions", "Password, sign out everywhere, delete account", "/app/account"],
  ["Devices and sync", "Linked devices", "/app/devices"],
  ["Notifications", "Email and push choices", "/app/notifications"],
  ["Privacy", "Permissions and your data", "/app/privacy"],
  ["Accessibility", "Motion, contrast and adaptive defaults", "/app/accessibility"],
];

export default async function Settings() {
  const { supabase, user } = await getMember();
  const { data: coaches } = await supabase.from("coach_clients").select("id, coach_id, accepted_at").eq("client_id", user.id).eq("status", "active");
  const ids = (coaches ?? []).map((c) => c.coach_id);
  const { data: trainers } = ids.length ? await supabase.from("trainers").select("user_id, full_name").in("user_id", ids) : { data: [] };
  const nameFor = new Map((trainers ?? []).map((t) => [t.user_id, t.full_name]));
  return (
    <>
      <PageTitle title="Settings" description="Controls for your session, devices and communication." />
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map(([t, d, h]) => (
          <Link key={h} href={h} className="card block hover:border-lime-500/60"><h2 className="font-display text-lg uppercase">{t}</h2><p className="mt-1 text-sm text-mist-400">{d}</p></Link>
        ))}
      </div>
      <section className="card mt-6">
        <h2 className="font-display text-lg uppercase">Your Human Trainers</h2>
        <p className="mt-1 text-sm text-mist-400">Trainers you&apos;ve connected with can assign sessions and see the sessions you complete, your AI Trainer counts and check-ins. Never camera video.</p>
        {coaches?.length ? (
          <ul className="mt-3 space-y-2">
            {coaches.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="text-mist-100">{nameFor.get(c.coach_id) ?? "Trainer"} <span className="text-xs text-mist-500">since {fmtDate(c.accepted_at)}</span></span>
                <ConfirmButton url={`/api/coach/clients/${c.id}`} label="End connection" confirmText="End this connection? Their sessions will disappear from your list and they'll stop seeing your results." />
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-mist-500">You&apos;re not connected to a trainer.</p>}
      </section>
      <div className="mt-6"><SignOutButton /></div>
    </>
  );
}
