# Figma Wrapped

An independent creative yearbook for available Figma metadata. Not affiliated with or endorsed by Figma.

## Setup

1. Install Node 20+ and run `npm install`.
2. Create a Figma OAuth app in Figma's developer settings. Set its callback to `http://localhost:3000/api/auth/callback` (or your deployed HTTPS origin followed by `/api/auth/callback`). Enable `current_user:read`, `file_metadata:read`, `file_versions:read`, and (for optional design details) `file_content:read` in the app configuration. Content access is requested only when the user selects Enable design details and reconnects. Scopes and availability depend on your Figma app and account.
3. Copy `.env.example` to `.env.local`, fill in the client ID and secret, exact redirect URI, and a random SESSION_SECRET of at least 32 characters (e.g. `openssl rand -base64 48`). Never commit these values.
4. Run `npm run dev`. Open the app and connect. Paste one or more Figma file links when prompted.
5. For Vercel, configure the same environment variables with the production callback URI registered in Figma and deploy the Next.js app.

## Scope and privacy

Figma does not offer a complete personal activity timeline or an endpoint to discover all personal projects. This implementation accepts up to 20 user-provided file links and reports those files, their latest content modification dates, and available version timestamps. Figma restricts folder file listing to private OAuth apps, so public apps cannot discover all files automatically. It processes up to ten pages of version history per file (50 versions per page), follows returned cursor directions, and removes duplicate version IDs. Results are marked partial if requests fail or the limit is reached; Figma may expose less history than exists in the editor. It does not infer hours, actions, screen counts, or creation dates. Version history access may be restricted. The demo is explicitly labelled and separate.

Tokens are AES-256-GCM encrypted in an HTTP-only, SameSite=Lax cookie, never exposed to client JavaScript. The callback verifies a short-lived state value. The app uses Figma's documented authorization-code flow (PKCE is not used). No refresh token is persisted; reconnect when the session expires. Disconnect removes the cookie and session recap; revoke the app separately in Figma settings. Results are held in browser session storage, not a database. Do not deploy without HTTPS and a strong secret.

This first implementation intentionally does not configure Supabase, persistent recap history, background jobs, revocation via API, or component/comment analysis. Share exports are generated locally as PNGs without private project information. Large projects may take time or encounter Figma rate limits. These limitations should be addressed before calling the application production-ready.

Run `npm run build` to type-check and build, and `npm test` for analysis tests.

## Story data and sharing

The private story uses the selected file names, folder names (when returned), editor types and latest content-modified dates, plus available version timestamps. Folder names are not project activity counts. A file's latest modification may be outside the selected year. The story does not infer who edited the file, how long they worked, or what changed. Version history may be unavailable or incomplete; results cover only the selected file links. Download cards omit names by default. The spotlight card includes its file name and latest modification only when explicitly opted in.

## Optional design details

Users can opt into a separate Figma authorization with `file_content:read`, then choose whether to include the analysis on each recap. The server requests current file snapshots at depth 4 and counts font families on text layers, solid fill colors per visible layer, and layer types such as components, instances, vectors, and auto-layout frames. This samples only the first four levels, not the entire file; it is not historical and cannot establish personal preference or design style. Figma responses can contain file content and text, which are processed transiently and not logged or stored; only aggregate counts are returned to browser session storage. File access and API limits may make results incomplete. Update your Figma app scopes and redeploy before testing this option.

Version charts show only version timestamps returned by Figma, not a complete editing-activity timeline. When retrieval is incomplete, counts are lower bounds and are not used to infer a busiest month or a version-based personality.

### Optional screen previews
After granting optional `file_content:read` access, users can separately opt in to rendering up to three large visible top-level frames per selected file. Selection is based on area, not importance; device mockups are approximate. Figma renders current file contents and returns temporary image URLs (documented to expire after up to 30 days). Anyone holding a URL may be able to view the image. URLs are kept in browser session storage, loaded directly by the browser, and are excluded from share cards. Disconnect clears the local recap but does not revoke previously issued image URLs. Rendering may be unavailable or partial.
