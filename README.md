# SpendSync

SpendSync is a mobile-first personal finance PWA for expenses, income, investments and monthly budgets. Records work offline through user-scoped IndexedDB and synchronize with a private Google Spreadsheet when Google OAuth is configured.

> **Demo mode is explicit:** demo records remain in the browser and are never represented as Google-synchronized data.

## Architecture

```text
React PWA -- Supabase Auth -- secure Vercel API -- Google OAuth 2.0 -- Google Sheets API
    |
    +-- IndexedDB -- idempotent pending queue -- synchronization API
    +-- Postgres -- one encrypted Google connection per authenticated user
```

- React, Vite, TypeScript and React Router
- centralized CSS tokens plus Tailwind utilities
- Zustand for product state; TanStack Query is available for remote query caching
- Dexie/IndexedDB for offline data and the pending operation queue
- React Hook Form and Zod validation
- Recharts analytics and Motion route/micro-interactions
- Vite PWA/Workbox application-shell caching
- Supabase email/password authentication with persistent, refreshable browser sessions
- encrypted Google credentials stored in a server-only per-user database record; refresh tokens never enter browser JavaScript
- Vercel serverless endpoints for OAuth and Sheets operations

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- a Google Cloud project for live synchronization
- a Supabase project for account authentication and persistent connection storage
- Vercel CLI for local serverless API testing or a Vercel deployment

## Local UI development

```bash
npm install
npm run dev
```

Vite serves the application at `http://localhost:5173`. UI-only development and demo mode work without Google credentials. Vite by itself does not execute the `/api` serverless functions; use `npx vercel dev` for OAuth and live Sheets work.

On Windows, if the native Vercel CLI reports `DEV_SYSCALL_ERROR` or an `EPERM` symlink error, use the repository command:

```powershell
npm run dev:vercel
```

This command runs the JavaScript Vercel CLI through `npx` and bypasses the native builder's symlink requirement. The repository's Vercel development command reads the assigned `PORT` directly, so it works consistently in PowerShell and Unix shells without requiring Windows Developer Mode.

## Supabase account configuration

1. Create a Supabase project and keep email/password authentication enabled.
2. In the Supabase SQL editor, run `supabase/migrations/202612040001_user_connections.sql`. This creates the server-managed, row-level-security-enabled connection table.
3. In **Authentication > URL Configuration**, set the production site URL and add `http://localhost:3000/login` plus the production `/login` URL as allowed redirects.
4. Copy the project URL and public anon key to `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Copy the same project URL and the server-only service-role key to `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
6. Generate a separate random value of at least 32 characters for `CONNECTION_ENCRYPTION_SECRET`. Never expose the service-role key or encryption secret through a `VITE_` variable.

Account passwords are hashed and managed by Supabase Auth. SpendSync stores only the authenticated user's encrypted Google credentials and Sheet metadata. A returning user therefore restores the same connection on another device without entering the Sheet ID again.

## Google Cloud configuration

1. Create or select a Google Cloud project.
2. Enable **Google Sheets API** and **Google Drive API**.
3. Configure the OAuth consent screen. Add the application name, support email and privacy links.
4. Add these scopes:
   - `openid`, `email`, `profile`
   - `https://www.googleapis.com/auth/spreadsheets`
   - `https://www.googleapis.com/auth/drive.file`
5. Create a **Web application** OAuth client.
6. Add an authorized JavaScript origin such as `http://localhost:3000` for `vercel dev` and the production domain.
7. Add the exact redirect URIs:
   - local: `http://localhost:3000/api/auth/callback`
   - production: `https://YOUR_DOMAIN/api/auth/callback`
8. Copy `.env.example` to `.env.local` and replace placeholders. Generate `SESSION_SECRET` with a cryptographically secure random generator; use at least 32 characters.
9. Restart the server. The connection screen verifies server configuration through `/api/config` without exposing credential values.

Google may keep an OAuth application in testing mode. Testing apps are limited to explicitly added test users, and refresh-token behavior may be restricted. Sensitive-scope production applications may require Google verification. Review the current Google OAuth policy before launch.

## Spreadsheet behavior

Creating a sheet initializes these tabs with stable headers and formatting:

- Transactions
- Categories
- Monthly Budgets
- Recurring Transactions
- Monthly Summary
- Settings

The server validates the Supabase access token and loads the spreadsheet associated with that exact user. It rejects attempts to synchronize a different client-supplied Sheet ID. Values are sent with `RAW` input and formula-leading text is escaped. Unique IDs and queue idempotency keys prevent retry duplicates. Deletes are retained as soft-deleted spreadsheet rows for audit safety. Manual sheet changes refresh on launch, focus, reconnection and periodic active sync; a local unsynchronized edit is marked as a conflict rather than silently overwritten.

## Security notes

- `GOOGLE_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, Google refresh tokens and encryption secrets are server-only.
- OAuth state is encrypted and short-lived.
- Account sessions use Supabase's persistent refresh-token rotation and all private APIs require a validated bearer access token.
- Google credentials are encrypted at rest before they are stored in Postgres.
- The connection table has row-level security enabled and is inaccessible to browser roles; only server-side service-role code reads it.
- Connected spreadsheet IDs are checked against the authenticated user record.
- private API responses use `Cache-Control: no-store` and are not placed in Workbox runtime caches.
- signing out clears the current user's IndexedDB records after confirmation; it never deletes the Google Spreadsheet.
- production requires HTTPS, which Vercel provides by default.

Rotate the connection-encryption secret through a planned token re-encryption process; changing it without migration requires users to reconnect Google Sheets.

## PWA and offline support

`npm run build` generates the manifest and Workbox service worker. The app shell is cached, while authenticated API responses are intentionally excluded. Transactions created offline are stored in IndexedDB, queued and synchronized when the application reconnects or regains focus. Install and safe update prompts are contextual. Test installation over HTTPS or `localhost`.

## Commands

```bash
npm run typecheck   # strict TypeScript validation
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run build       # production PWA build
npm run preview     # preview the production build
npm run dev:vercel  # full local app with Vercel API functions on port 3000
npm run test:e2e    # Playwright desktop and mobile core flow
```

Install Playwright browsers once before E2E testing:

```bash
npx playwright install chromium
```

## Vercel deployment

1. Import this Git repository in Vercel.
2. Keep framework preset **Vite**; build command `npm run build`; output directory `dist`.
3. Add all server variables from `.env.example` using production values.
4. Add the two public `VITE_SUPABASE_*` values to the Vercel build environment, and keep the service-role and encryption values server-only.
5. Apply the Supabase migration before deploying the account-enabled build.
6. Update `APP_URL` and `GOOGLE_REDIRECT_URI` to the production HTTPS domain.
7. Add that exact redirect URI to the Google OAuth client and add the production `/login` URL to Supabase Auth redirects.
8. Deploy first to a preview environment, test registration, confirmation (if enabled), first-time setup, returning login in a fresh browser, reconnect/sync and sign-out isolation, then promote through the repository's branch workflow.

## Troubleshooting

- **Google connection actions are disabled:** confirm all server variables from `.env.example` are configured. For local OAuth, run `npx vercel dev`; on Windows, use `npm run dev:vercel` if symlink creation is denied. Vite alone does not execute `/api` functions.
- **Account authentication is not configured:** confirm the public Supabase URL/anon key and server-only URL/service-role key are present in the same environment, then rebuild so Vite receives the public values.
- **Account configuration is temporarily unavailable:** apply the `user_connections` migration and confirm the server service-role key belongs to the same Supabase project as the public keys.
- **redirect_uri_mismatch:** the Google Cloud redirect URI must exactly match `GOOGLE_REDIRECT_URI`, including scheme, host, port and path.
- **Authorization required:** reconnect the account; the grant may have expired or been revoked.
- **Spreadsheet unavailable:** confirm it still exists and the connected Google account retains edit access. Local pending records are preserved.
- **PWA install action missing:** use a supported browser over HTTPS/localhost and confirm the app is not already installed.
- **Changes do not sync while offline:** this is expected; the sync queue resumes on reconnect, focus or manual **Sync now**.
