# Google and Apple sign-in

Buttons appear on /access only when their flag is `true`, so nothing breaks before setup.
People who sign in this way are treated as email-verified (Google/Apple verified the address)
and then choose a plan on /membership as usual.

## Supabase (once)
Authentication -> URL Configuration:
- Site URL: `https://knightide.com`
- Redirect URLs: add `https://knightide.com/auth/callback` (and `http://localhost:3000/auth/callback` for testing)

## Google (free)
A Google account is needed, but not Gmail: create one with any email at accounts.google.com/signup
("Use your existing email"), e.g. `u.temi@knightide.com`.
1. console.cloud.google.com -> create project "Knightide".
2. APIs & Services -> OAuth consent screen: External, app name Knightide, support email, logo,
   authorised domain `knightide.com`, privacy policy `https://knightide.com/privacy`,
   terms `https://knightide.com/terms`. Scopes: email, profile, openid. Publish the app.
3. Credentials -> Create credentials -> OAuth client ID -> Web application.
   Authorised redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (shown in Supabase -> Authentication -> Providers -> Google).
4. Supabase -> Authentication -> Providers -> Google: enable, paste Client ID and Client secret.
5. Vercel: `NEXT_PUBLIC_AUTH_GOOGLE=true`, redeploy.

## Apple (requires Apple Developer Program, £79/year)
1. developer.apple.com -> enrol (needs an Apple Account, which can use any email).
2. Certificates, Identifiers & Profiles:
   - Identifiers -> App ID with "Sign in with Apple".
   - Identifiers -> Services ID (e.g. `com.knightide.web`), enable Sign in with Apple, domain `knightide.com`,
     return URL `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Keys -> new key with Sign in with Apple; download the `.p8` file and note the Key ID and Team ID.
3. Supabase -> Authentication -> Providers -> Apple: enable, Services ID as client ID, and generate the secret
   from the `.p8` key (Supabase docs have a generator). The secret expires every 6 months: set a reminder.
4. Vercel: `NEXT_PUBLIC_AUTH_APPLE=true`, redeploy.
