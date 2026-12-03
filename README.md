# SpendSync

SpendSync is a mobile-first personal finance PWA for expenses, income, investments and monthly budgets. Records work offline through user-scoped IndexedDB and synchronize with a private Google Spreadsheet when Google OAuth is configured.

> **Demo mode is explicit:** demo records remain in the browser and are never represented as Google-synchronized data.

## Architecture

```text
React PWA ── secure Vercel API ── Google OAuth 2.0 ── Google Sheets API
    │
    └── IndexedDB ── idempotent pending queue ── synchronization API
```

- React, Vite, TypeScript and React Router
- centralized CSS tokens plus Tailwind utilities
- Zustand for product state; TanStack Query is available for remote query caching
- Dexie/IndexedDB for offline data and the pending operation queue
- React Hook Form and Zod validation
- Recharts analytics and Motion route/micro-interactions
- Vite PWA/Workbox application-shell caching
- encrypted HTTP-only OAuth session cookies; refresh tokens never enter browser JavaScript
- Vercel serverless endpoints for OAuth and Sheets operations

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- a Google Cloud project for live synchronization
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

The server validates that the requested spreadsheet is the one bound to the signed-in session. Values are sent with `RAW` input and formula-leading text is escaped. Unique IDs and queue idempotency keys prevent retry duplicates. Deletes are retained as soft-deleted spreadsheet rows for audit safety. Manual sheet changes refresh on launch, focus, reconnection and periodic active sync; a local unsynchronized edit is marked as a conflict rather than silently overwritten.

## Security notes

- `GOOGLE_CLIENT_SECRET`, refresh tokens and `SESSION_SECRET` are server-only.
- OAuth state is encrypted and short-lived.
- Sessions use encrypted, HTTP-only, same-site cookies.
- mutations require a same-site CSRF token.
- connected spreadsheet IDs are checked against the authenticated session.
- private API responses use `Cache-Control: no-store` and are not placed in Workbox runtime caches.
- signing out clears the current user's IndexedDB records after confirmation; it never deletes the Google Spreadsheet.
- production requires HTTPS, which Vercel provides by default.

For a high-scale production deployment, replace the encrypted-cookie token store with a durable encrypted session database or managed key-value store and implement key rotation/revocation centrally.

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
4. Update `APP_URL` and `GOOGLE_REDIRECT_URI` to the production HTTPS domain.
5. Add that exact redirect URI to the Google OAuth client.
6. Deploy first to a preview environment, test OAuth, sheet creation, offline entry, reconnect/sync and sign-out isolation, then promote through the repository's branch workflow.

## Troubleshooting

- **Google connection actions are disabled:** confirm all server variables from `.env.example` are configured. For local OAuth, run `npx vercel dev`; on Windows, use `npm run dev:vercel` if symlink creation is denied. Vite alone does not execute `/api` functions.
- **redirect_uri_mismatch:** the Google Cloud redirect URI must exactly match `GOOGLE_REDIRECT_URI`, including scheme, host, port and path.
- **Authorization required:** reconnect the account; the grant may have expired or been revoked.
- **Spreadsheet unavailable:** confirm it still exists and the connected Google account retains edit access. Local pending records are preserved.
- **PWA install action missing:** use a supported browser over HTTPS/localhost and confirm the app is not already installed.
- **Changes do not sync while offline:** this is expected; the sync queue resumes on reconnect, focus or manual **Sync now**.
