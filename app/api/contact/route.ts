import { NextResponse } from "next/server";
import { isEmail } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail, SUPPORT_EMAIL } from "@/lib/email/send";
import { contactConfirmationEmail, contactStaffEmail, type ContactDetails } from "@/lib/email/templates";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// POST { kind, name, email, message, context, order?, contactMethod? } - public contact forms.
// Emails the team inbox (reply-to = visitor) and sends the visitor a confirmation.
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  if (body.website) return NextResponse.json({ ok: true }); // honeypot: bots fill this in

  const kind = body.kind === "event" ? "event" : body.kind === "support" ? "support" : null;
  const d: ContactDetails = {
    kind: kind ?? "support",
    name: str(body.name, 100),
    email: str(body.email, 254).toLowerCase(),
    message: str(body.message, 5000),
    context: str(body.context, 150),
    order: str(body.order, 100) || undefined,
    contactMethod: str(body.contactMethod, 20) || undefined,
  };
  if (!kind || !d.context) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!d.name) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
  if (!isEmail(d.email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (d.message.length < 2) return NextResponse.json({ error: "Enter a message" }, { status: 400 });

  if (!(await rateLimit(`contact:${clientIp(request)}`, 5, 3600))) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  const staff = contactStaffEmail(d);
  const sent = await sendEmail(SUPPORT_EMAIL, staff.subject, staff.html, staff.text, d.email);
  if (!sent.ok) {
    return NextResponse.json({ error: `We couldn't send your message. Please email ${SUPPORT_EMAIL} directly.` }, { status: 502 });
  }
  const confirm = contactConfirmationEmail(d);
  await sendEmail(d.email, confirm.subject, confirm.html, confirm.text);
  return NextResponse.json({ ok: true });
}
