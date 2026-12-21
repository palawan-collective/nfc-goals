# MerQato One

MerQato One is a multi-tenant business platform for Palawan resorts, hotels,
restaurants, cafés, tours and service businesses. One link per business gives
guests the menu, bookings, payments, guest services and feedback, and gives
the owner one dashboard.

The site, guest pages and API are served from one Cloudflare Worker with
static assets, so the frontend and ` /api` are same-origin.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 + TypeScript + Vite, React Router |
| Styling | Tailwind CSS (shadcn/ui primitives in `src/components/ui`) |
| Backend | Cloudflare Workers (`worker/src`) |
| Database | Cloudflare D1 (SQLite), schema in `worker/migrations` |
| File storage | Cloudflare R2 binding `FILES` (declared, not used yet — images are URLs for now) |
| Auth | Email/password accounts, PBKDF2-hashed passwords, `HttpOnly` cookie sessions (D1 `sessions` table) |
| Tests | Vitest + Testing Library (frontend/demo flows) |

Requires Node.js 22 (see `.nvmrc`).

## Repository layout

```
src/
  App.tsx                  Routes (main host + go.merqato.digital guest host)
  main.tsx                 Entry point, global CSS
  merqato/
    WorkspaceContext.tsx   Single state layer: demo mode (mock) or live API mode
    live.ts                Typed client for every /api endpoint
    demo.ts                Mock/demo dataset used when ?demo=1
    types.ts, utils.ts, payments.ts, dashboardData.ts
    components/            Dashboard managers, visuals, payment editor, brand
    pages/                 MerqatoHome, GuestPage, DashboardPage,
                           OnboardingPage, MasterAdminPage, NotFound
  components/ui/           shadcn/ui primitives (mostly unused by the app UI)
  hooks/, lib/             Toast hook, theme provider, cn() helper
  test/                    Vitest setup
worker/
  src/index.ts             Worker router: auth + all /api/* endpoints
  src/lib.ts               D1 helpers, session cookies, mappers, permissions
  migrations/0001_init.sql D1 schema (users, businesses, members, orders, ...)
public/                    Static assets (images, robots.txt, sitemap.xml)
docs/API.md                Endpoint map
wrangler.toml              Worker + D1 + R2 + assets configuration
```

## Local development (mock / demo data)

There are two ways to run the app locally — no production logins or secrets
are needed for either:

1. **Demo mode (all mock data, no backend needed)**
   Open <http://localhost:8080/?demo=1> (or `/dashboard?demo=1`,
   `/g/island-escape?demo=1`). Data comes from `src/merqato/demo.ts` and is
   kept in browser `localStorage`. Nothing is sent to a server.

2. **Live mode (local Worker + local D1 simulation)**
   This exercises the real API endpoints against a throwaway local database:

   ```sh
   npm install
   cp .dev.vars.example .dev.vars   # local-only vars, gitignored

   # 1. Create the local database tables (once)
   npm run db:migrate

   # 2. Terminal A — Worker API on port 8787
   npm run dev:worker

   # 3. Terminal B — Vite app on port 8080 (proxies /api to the Worker)
   npm run dev
   ```

   Then open <http://localhost:8080>. Create a test account on the sign-in
   page, onboard a business, publish it, and visit `/g/{slug}`. The local
   database lives in `.wrangler/state/` and can be deleted any time to reset.

## Routes

- `/` — platform marketing site
- `/onboarding` — template-based business creation
- `/dashboard` — owner/staff workspace (sections: hub, menu, orders,
  bookings, inquiries, payments, wifi, promotions, feedback, tags,
  reports, staff, settings)
- `/master-admin` — platform administration
- `/g/{slug}` — guest destination on the main host
- `go.merqato.digital/{slug}` — permanent guest destination (QR/NFC)

See [docs/API.md](docs/API.md) for the full endpoint list.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx wrangler deploy --dry-run   # needs dist/ from the build above
```

CI (`.github/workflows/ci.yml`) runs the same checks on every push/PR.

## Production

1. Create a D1 database named `merqato-one` and an R2 bucket named
   `merqato-one-files`.
2. Replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.toml` with the D1 id.
3. Build, migrate the remote database, then deploy:

   ```sh
   npm run build
   npx wrangler d1 migrations apply merqato-one --remote
   npx wrangler deploy
   ```

4. Point the production hostnames at the Worker and configure
   `go.merqato.digital` for guest destinations.

Do not deploy before applying migrations — the API expects the tables.

## Notes

- The API checks workspace membership server-side for every owner mutation.
- Public guest endpoints only serve published businesses.
- Manual payments are never auto-confirmed: a submitted reference moves an
  order to `pending_verification` for staff to check.
- Keep secrets in Cloudflare Worker secrets / `.dev.vars` (gitignored),
  never in the browser bundle or Git.
