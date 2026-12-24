# Figma Wrapped

An independent creative yearbook for available Figma metadata. Not affiliated with or endorsed by Figma.

## Setup

1. Install Node 20+ and run `npm install`.
2. Create a Figma OAuth app in Figma's developer settings. Set its callback to `http://localhost:3000/api/auth/callback` (or your deployed HTTPS origin followed by `/api/auth/callback`). Enable `current_user:read`, `file_metadata:read`, and `file_versions:read` in the app configuration. Scopes and availability depend on your Figma app and account.
3. Copy `.env.example` to `.env.local`, fill in the client ID and secret, exact redirect URI, and a random SESSION_SECRET of at least 32 characters (e.g. `openssl rand -base64 48`). Never commit these values.
4. Run `npm run dev`. Open the app and connect. Paste one or more Figma file links when prompted.
5. For Vercel, configure the same environment variables with the production callback URI registered in Figma and deploy the Next.js app.

## Scope and privacy

Figma does not offer a complete personal activity timeline or an endpoint to discover all personal projects. This implementation accepts up to 20 user-provided file links and reports those files, their latest content modification dates, and available version timestamps. Figma restricts folder file listing to private OAuth apps, so public apps cannot discover all files automatically. It processes up to five pages of version history per file; the API may return less. It does not infer hours, actions, screen counts, or creation dates. Version history access may be restricted. The demo is explicitly labelled and separate.

Tokens are AES-256-GCM encrypted in an HTTP-only, SameSite=Lax cookie, never exposed to client JavaScript. The callback verifies a short-lived state value. The app uses Figma's documented authorization-code flow (PKCE is not used). No refresh token is persisted; reconnect when the session expires. Disconnect removes the cookie and session recap; revoke the app separately in Figma settings. Results are held in browser session storage, not a database. Do not deploy without HTTPS and a strong secret.

This first implementation intentionally does not configure Supabase, persistent recap history, background jobs, revocation via API, or component/comment analysis. Share exports are generated locally as PNGs without private project information. Large projects may take time or encounter Figma rate limits. These limitations should be addressed before calling the application production-ready.

Run `npm run build` to type-check and build, and `npm test` for analysis tests.
