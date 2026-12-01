# Email setup

Free setup for knightide.com: Cloudflare Email Routing receives mail and forwards it to
personal Gmail inboxes; Resend sends mail (site emails, and Gmail "Send mail as").

## Addresses

| Address | Purpose |
|---|---|
| `u.temi@knightide.com` | Personal |
| `support@knightide.com` | Customer support. Contact forms and replies to site emails land here |
| `privacy@knightide.com` | Privacy requests (listed on /privacy) |
| `legal@knightide.com` | Legal (listed on /terms) |
| `accessibility@knightide.com` | Accessibility (listed on /accessibility) |
| `hello@knightide.com` | Sender address for site emails (optional route) |

## Receiving: Cloudflare Email Routing
1. DNS for knightide.com is on Cloudflare (nameservers `seamus.ns.cloudflare.com`, `sima.ns.cloudflare.com`,
   set at names.co.uk; registrar stays names.co.uk).
2. Email -> Email Routing -> **Destination addresses**: add each person's personal inbox and verify it.
3. Email Routing -> knightide.com -> **Routing rules -> Custom addresses**: create each address above and
   send it to a destination. One address forwards to one destination.
4. Cloudflare manages the root MX and SPF records (shown as "Locked"). Don't add other MX/SPF records on the root.

## Sending: Resend
- Resend -> Domains: knightide.com (EU region). Its records live on `send`, `rsend` and the DKIM name, all
  **DNS only (grey cloud)** in Cloudflare. Leave Resend's "Enable receiving" **off**.
- DMARC: TXT `_dmarc` = `v=DMARC1; p=none;`
- Free tier: 100 emails/day, 3,000/month, shared by the site and Gmail.

## Replying from Gmail ("Send mail as")
Gmail -> Settings -> Accounts and Import -> Send mail as -> Add another email address:
- SMTP server `smtp.resend.com`, port `465` (SSL), username `resend`
- Password: a Resend API key with **Sending access** limited to knightide.com
- Gmail emails a code to the address; Cloudflare forwards it back to you.
Optionally choose "Reply from the same address the message was sent to".

## Site configuration (Vercel environment variables)
- `RESEND_API_KEY`: Resend API key used by the site
- `EMAIL_FROM` = `Knightide <hello@knightide.com>`
- `SUPPORT_EMAIL` = `support@knightide.com`

What the site sends:
- Account emails (verification, password reset, welcome, payment failed): reply-to is `SUPPORT_EMAIL`.
- Support form (/support/[topic]) and event assistance form (/events/[slug]) post to `/api/contact`, which emails
  `SUPPORT_EMAIL` with **reply-to set to the visitor** and sends the visitor a confirmation. Limited to 5
  messages per hour per IP, with a hidden honeypot field for bots.
