import { SUPPORT_EMAIL } from "./send";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#080A09;font-family:Inter,Arial,sans-serif;color:#E8ECE9">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#121815;border:1px solid #26302B;border-radius:6px">
<tr><td style="padding:28px 32px">
<div style="font-size:12px;letter-spacing:.2em;color:#D9A94A;font-weight:700">KNIGHTIDE</div>
<h1 style="margin:12px 0 16px;font-size:24px;color:#fff">${esc(title)}</h1>${body}
<hr style="border:0;border-top:1px solid #26302B;margin:28px 0 16px">
<p style="font-size:12px;color:#8A948E;margin:0">Questions? Reply to this email or contact ${esc(SUPPORT_EMAIL)}. Knightide Support will never ask for your password or full member key.</p>
</td></tr></table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="background:#C8FF3A;color:#080A09;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:3px;display:inline-block">${esc(label)}</a></p>`;

export function welcomeEmail(opts: { planName: string; key: string; verifyUrl: string; receiptUrl?: string | null; trialEnds?: string | null; price?: string | null; explorer?: boolean }) {
  const intro = opts.explorer
    ? "Your free Knightide Explorer account is ready."
    : opts.trialEnds
      ? `Your ${esc(opts.planName)} free trial has started. You won't be charged until ${esc(opts.trialEnds)}${opts.price ? `, when your ${esc(opts.price)} monthly membership begins` : ""}. Cancel any time before then from Membership and you won't pay anything.`
      : `Your ${esc(opts.planName)} membership is active.`;
  const html = layout(`Welcome to Knightide ${opts.planName}`, `
<p style="color:#C5CCC8;line-height:1.6">${intro}</p>
<p style="color:#C5CCC8;line-height:1.6">Here is your one-time member key. Enter it on Knightide (or click the button) to verify your account and continue to setup:</p>
<p style="font-size:26px;letter-spacing:.12em;color:#C8FF3A;font-weight:700;margin:8px 0">${esc(opts.key)}</p>
${button(opts.verifyUrl, "Verify and continue")}
<p style="font-size:13px;color:#8A948E">Keep this key private. It works once.${opts.receiptUrl ? ` <a href="${esc(opts.receiptUrl)}" style="color:#D9A94A">View receipt</a>.` : ""}</p>`);
  const plain = opts.explorer
    ? "Your free Knightide Explorer account is ready."
    : opts.trialEnds ? `Your ${opts.planName} free trial has started. You won't be charged until ${opts.trialEnds}. Cancel any time before then from Membership.` : `Your ${opts.planName} membership is active.`;
  const text = `Welcome to Knightide ${opts.planName}.\n\n${plain}\n\nYour one-time member key: ${opts.key}\nEnter it on Knightide, or verify with this link: ${opts.verifyUrl}\n${opts.receiptUrl ? `Receipt: ${opts.receiptUrl}\n` : ""}\nKnightide Support will never ask for your password or full key.`;
  return { subject: `Your Knightide member key: ${opts.key}`, html, text };
}

export function verifyEmail(url: string) {
  return {
    subject: "Verify your Knightide email",
    html: layout("Verify your email", `<p style="color:#C5CCC8;line-height:1.6">Confirm this is your email address to finish setting up your account. The link works once and expires soon.</p>${button(url, "Verify email")}`),
    text: `Verify your Knightide email: ${url}`,
  };
}

export function recoveryEmail(url: string) {
  return {
    subject: "Reset your Knightide password",
    html: layout("Reset your password", `<p style="color:#C5CCC8;line-height:1.6">Use this one-time link to choose a new password. If you did not ask for this, you can ignore this email.</p>${button(url, "Choose a new password")}`),
    text: `Reset your Knightide password: ${url}`,
  };
}

export function paymentFailedEmail(portalUrl: string) {
  return {
    subject: "Action needed: your Knightide payment failed",
    html: layout("Your payment did not go through", `<p style="color:#C5CCC8;line-height:1.6">We could not take your latest Knightide payment. Update your card to keep your access.</p>${button(portalUrl, "Update payment method")}`),
    text: `Your Knightide payment failed. Update your card: ${portalUrl}`,
  };
}

const nl2br = (s: string) => esc(s).replace(/\n/g, "<br>");

export type ContactDetails = {
  kind: "support" | "event";
  name: string;
  email: string;
  message: string;
  context: string; // support topic title or event title
  order?: string;
  contactMethod?: string;
};

// Sent to the team inbox. Reply-to is the visitor, so "Reply" in your mail app answers them directly.
export function contactStaffEmail(d: ContactDetails) {
  const label = d.kind === "event" ? "Event assistance request" : "Support message";
  const rows: [string, string][] = [
    ["From", `${d.name} <${d.email}>`],
    [d.kind === "event" ? "Event" : "Topic", d.context],
    ...(d.order ? [["Order reference", d.order] as [string, string]] : []),
    ...(d.contactMethod ? [["Preferred contact", d.contactMethod] as [string, string]] : []),
  ];
  const table = rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8A948E;font-size:13px;vertical-align:top">${esc(k)}</td><td style="padding:4px 0;color:#E8ECE9;font-size:13px">${esc(v)}</td></tr>`).join("");
  const html = layout(label, `<table cellpadding="0" cellspacing="0">${table}</table>
<div style="margin-top:16px;padding:16px;background:#080A09;border:1px solid #26302B;border-radius:4px;color:#C5CCC8;line-height:1.6;font-size:14px">${nl2br(d.message)}</div>
<p style="font-size:13px;color:#8A948E;margin-top:16px">Reply to this email to answer ${esc(d.name)} directly.</p>`);
  const text = `${label}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${d.message}`;
  return { subject: `[${d.kind === "event" ? "Event" : "Support"}] ${d.context}: ${d.name}`, html, text };
}

// Confirmation sent to the visitor.
export function contactConfirmationEmail(d: ContactDetails) {
  const html = layout("We received your message", `<p style="color:#C5CCC8;line-height:1.6">Hi ${esc(d.name)}, thanks for contacting Knightide about <strong style="color:#fff">${esc(d.context)}</strong>. Our team will reply to this email address.</p>
<p style="color:#8A948E;font-size:13px;margin-top:16px">Your message:</p>
<div style="padding:16px;background:#080A09;border:1px solid #26302B;border-radius:4px;color:#C5CCC8;line-height:1.6;font-size:14px">${nl2br(d.message)}</div>`);
  const text = `Hi ${d.name}, thanks for contacting Knightide about ${d.context}. Our team will reply to this email address.\n\nYour message:\n${d.message}`;
  return { subject: "We received your message", html, text };
}

export function coachInviteEmail(opts: { coachName: string; acceptUrl: string }) {
  const html = layout(`${opts.coachName} invited you to train`, `<p style="color:#C5CCC8;line-height:1.6">${esc(opts.coachName)} is a verified Knightide Human Trainer and would like to set sessions for you and see how they go.</p>
<p style="color:#C5CCC8;line-height:1.6">If you accept, they'll see the sessions you complete, your rep counts and your check-in notes. They never see camera video. You can end the connection at any time.</p>
${button(opts.acceptUrl, "Review invitation")}
<p style="font-size:13px;color:#8A948E">You'll need to sign in to Knightide (or join) to accept. If you weren't expecting this, you can ignore it.</p>`);
  const text = `${opts.coachName} invited you to train on Knightide.\n\nIf you accept, they'll see the sessions you complete, your rep counts and check-in notes (never camera video). You can end the connection at any time.\n\nReview invitation: ${opts.acceptUrl}`;
  return { subject: `${opts.coachName} invited you to train on Knightide`, html, text };
}

export function trainerSubmittedEmail(opts: { name: string; coachUrl: string }) {
  const html = layout("Application received", `
<p style="color:#C5CCC8;line-height:1.6">Thanks ${esc(opts.name)}. Your payment went through and your Human Trainer application is now with the Knightide team.</p>
<p style="color:#C5CCC8;line-height:1.6">We check your qualifications and insurance, usually within 2 working days. Coach tools unlock as soon as you're approved. If we can't verify you, we cancel your subscription and refund your first payment in full.</p>
${button(opts.coachUrl, "View your application")}`);
  const text = `Thanks ${opts.name}. Your payment went through and your Human Trainer application is with the Knightide team.\n\nWe check your qualifications and insurance, usually within 2 working days. Coach tools unlock as soon as you're approved. If we can't verify you, we cancel your subscription and refund your first payment in full.\n\nView your application: ${opts.coachUrl}`;
  return { subject: "Your Knightide trainer application is in", html, text };
}

export function trainerApprovedEmail(opts: { name: string; coachUrl: string; note?: string | null }) {
  const html = layout("You're approved", `
<p style="color:#C5CCC8;line-height:1.6">Welcome to Knightide, ${esc(opts.name)}. Your qualifications are verified and your coach tools are open: build sessions with the 3D trainer and AI tracking, invite clients and see their results.</p>
${opts.note ? `<p style="color:#C5CCC8;line-height:1.6">${esc(opts.note)}</p>` : ""}
${button(opts.coachUrl, "Open coach tools")}`);
  const text = `Welcome to Knightide, ${opts.name}. Your qualifications are verified and your coach tools are open.\n${opts.note ? `\n${opts.note}\n` : ""}\nOpen coach tools: ${opts.coachUrl}`;
  return { subject: "You're approved as a Knightide Human Trainer", html, text };
}

export function trainerRejectedEmail(opts: { name: string; note?: string | null; refunded: boolean }) {
  const html = layout("About your trainer application", `
<p style="color:#C5CCC8;line-height:1.6">Thanks for applying, ${esc(opts.name)}. We weren't able to verify your application this time.</p>
${opts.note ? `<p style="color:#C5CCC8;line-height:1.6">${esc(opts.note)}</p>` : ""}
<p style="color:#C5CCC8;line-height:1.6">Your trainer subscription has been cancelled${opts.refunded ? " and your payment refunded in full. Refunds usually reach your account within 5 to 10 days" : ""}. You're welcome to apply again with updated details.</p>`);
  const text = `Thanks for applying, ${opts.name}. We weren't able to verify your application this time.\n${opts.note ? `\n${opts.note}\n` : ""}\nYour trainer subscription has been cancelled${opts.refunded ? " and your payment refunded in full" : ""}. You're welcome to apply again with updated details.`;
  return { subject: "Your Knightide trainer application", html, text };
}

export function trainerStaffEmail(opts: { name: string; email: string; disciplines: string[]; reviewUrl: string }) {
  const html = layout("New trainer application", `
<p style="color:#C5CCC8;line-height:1.6">${esc(opts.name)} (${esc(opts.email)}) has paid and is waiting for verification.</p>
<p style="color:#C5CCC8;line-height:1.6">Disciplines: ${esc(opts.disciplines.join(", ") || "not given")}</p>
${button(opts.reviewUrl, "Review application")}`);
  const text = `${opts.name} (${opts.email}) has paid and is waiting for verification.\nDisciplines: ${opts.disciplines.join(", ") || "not given"}\nReview: ${opts.reviewUrl}`;
  return { subject: `Trainer application: ${opts.name}`, html, text };
}
