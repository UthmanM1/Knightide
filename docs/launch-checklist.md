# Knightide launch checklist

About an hour in total. Do these before telling people to pay. Tick each box as you go.

## 1. Settings (10 min, you)
- [ ] **Vercel → Settings → Environment Variables:** `NEXT_PUBLIC_SITE_URL` = `https://www.knightide.com`, then redeploy.
- [ ] **Supabase → Authentication → URL Configuration:** Site URL `https://www.knightide.com`; Redirect URLs include `https://www.knightide.com/**`.
- [ ] **Stripe → Developers → Webhooks:** open the knightide endpoint. Recent deliveries show **200**, no failures.
- [ ] **Stripe → Settings → Billing → Subscriptions and emails:** turn on **trial ending reminders** and **failed payment emails**.
- [ ] **Vercel → Domains:** `knightide.com` (no www) redirects to `www.knightide.com` without a certificate warning. If it warns, add the domain in Vercel and set the Cloudflare A record to **DNS only** (grey cloud).

## 2. Real-device camera test (15 min, you)
Use your own phone and your laptop, good light, camera at hip height, whole body in view.
- [ ] Phone: open Strength and Core with **AI Trainer**. Do 10 squats. The count should land within 1 or 2 of 10.
- [ ] Phone: glute bridges and plank hold. Bridges count, the plank timer runs only while you hold.
- [ ] Laptop: same test with **Me big** and **Side by side** layouts. The skeleton follows your body.
- [ ] Try **Skeleton only** and the **I feel pain** button.
- [ ] Note anything that miscounts and send it to me with the exercise name.

## 3. Real money test (20 min, you)
Use a second email address you control (not your main account).
- [ ] **Member:** join Flex at `/access`. Pay with your own card (3-day trial starts, £0 today). Member key email arrives; enter it; finish onboarding.
- [ ] Open **Membership → Manage billing** and **cancel**. The plan shows it ends after the trial; you're not charged.
- [ ] **Trainer:** apply at `/trainers` with another email, pay £19. "Application received" email arrives, and support@ gets the staff email.
- [ ] Sign in as your staff account (uthmanmustapha.pro@gmail.com), open **Trainer applications**, click **Reject and refund**. The refund appears in Stripe and the rejection email arrives.
- [ ] Optional: apply again and **Approve** to see coach tools unlock.

## 4. Email (5 min, you)
- [ ] Send a test from **u.temi@knightide.com** in Gmail to another address. In Gmail use **Show original**: SPF **PASS**, DKIM **PASS**.
- [ ] Reply to it from the other address; the reply arrives in your Gmail.

## 5. Before posting the link publicly
- [ ] Approve your first 2 or 3 verified trainers so "Human Trainers" isn't empty for Complete members.
- [ ] Get a postal address for emails to US and Canadian contacts (GM Business Growth Hub, Bury Means Business, the British Library BIPC, or your accountant's address).

## Already done
- Plan descriptions now say "rolling out now" or "coming soon" for Human Trainers, messaging and events.
- The Events page shows a "coming soon" sign-up instead of the sample events.
- Phone and tablet install is hidden until the mobile app is ready.
- Every page image has a real photo.
