# Stripe setup

The code is complete: hosted Checkout, Customer Portal, and a signed, idempotent webhook that is the only
thing that grants or removes access. What's needed is configuration. Do it in **Test mode** first.

## 1. Products and prices
Stripe Dashboard -> Product catalogue -> Add product:

| Product | Price | Env var for the price ID |
|---|---|---|
| Knightide Complete | £29.00 GBP, recurring monthly | `STRIPE_PRICE_COMPLETE` |
| Knightide Flex | £12.00 GBP, recurring monthly | `STRIPE_PRICE_FLEX` |

Copy each **price ID** (`price_...`), not the product ID. Prices must match the Membership page.

## 2. API key
Developers -> API keys -> Secret key (`sk_test_...`) -> `STRIPE_SECRET_KEY`.

## 3. Webhook
Developers -> Webhooks -> Add endpoint:
- URL: `https://knightide.com/api/stripe/webhook`
- Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
  `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`
- Copy the **signing secret** (`whsec_...`) -> `STRIPE_WEBHOOK_SECRET`

The webhook URL must be publicly reachable. Vercel Deployment Protection blocks Stripe, so point it at the
public production domain, not a protected `*.vercel.app` deployment URL.

## 4. Customer Portal
Settings -> Billing -> Customer portal -> Activate. Allow: update payment method, cancel at period end,
switch between Complete and Flex, view invoices.

## 5. Free trial
New members get a free trial (default **3 days**, set by `NEXT_PUBLIC_TRIAL_DAYS`; `0` turns it off).
The card is collected at checkout and charged when the trial ends. Anyone who has subscribed before pays
from day one. If the card is missing when the trial ends, the subscription is cancelled.
- Settings -> Billing -> Subscriptions and emails: turn on **"Send a reminder email before a free trial ends"**
  (and the trial-ending email). UK consumer rules expect a reminder before the first charge.
- Trialing members count as active, so they get full access during the trial.

## 6. Branding and emails
Settings -> Branding: logo, colours. Settings -> Customer emails: turn on successful payment receipts.
Public details: support email `support@knightide.com`, website `https://knightide.com`.

## 7. Vercel
Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_COMPLETE`, `STRIPE_PRICE_FLEX`,
`NEXT_PUBLIC_SITE_URL=https://knightide.com`, then redeploy.

## 8. Test
Subscribe with card `4242 4242 4242 4242`, any future date, any CVC. Expect: /success page showing
"Free trial started", a welcome email saying when the first charge happens, and the member area unlocked. In Stripe -> Webhooks -> your endpoint, every event should show `200`.

## 9. Go live
Activate your Stripe account (business details, bank account), switch to Live mode, repeat steps 1-4 with
live keys (`sk_live_...`, new price IDs, new webhook secret), and update Vercel.
