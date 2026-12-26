# PROJECT.md — MerQato One (nfc-goals)

Updated: 2026-12-26

## Goal

Give Palawan resorts, restaurants, cafes, tours and service businesses one permanent QR/NFC guest link plus an owner workspace, with agents doing the onboarding and daily maintenance work for business owners.

## Customer

- Business owners and staff: resorts, hotels, restaurants, cafes, tours and service businesses in Palawan.
- First live account: **Cayo Coco Island Glamping** (Barangonan Island, Linapacan, Palawan).
- Guests: no account needed; scan a QR/NFC tag or open the business link.

## Repository inventory

- Main repo: `https://github.com/palawan-collective/nfc-goals`
- Local working copy: `C:\Users\growp\nfc-goals`
- Active branch: `arena/2450cbe9-nfc-goals` (PR #3, open, supersedes `main` at `1ed5059`, 2026-12-21)
- Default branch: `main` (at `1ed5059`, 2026-12-21)
- Related existing services: `palawan-collective/workstation-hub` (operations dashboard), `palawan-collective/palawan-invoicing`, `palawan-collective/palawan-books`, `palawan-collective/social-content-factory`, `palawan-collective/document-intelligence`
- Existing scripts:
  - `scripts/go-live.mjs` — applies live D1 migrations, builds and deploys, loads Cayo Coco, and creates the long-lived dashboard link
  - `scripts/load-cayo-coco.mjs` — idempotent loader for Cayo Coco's real content through the site API

## Environment

- Local app: `http://127.0.0.1:8080` (`npm run dev`); local Worker API: `http://127.0.0.1:8787` (`npm run dev:worker`; sets `NO_LOGIN=true`)
- Production: `https://x.merqato.digital/` (marketing home, `/cayo-coco` owner access, `/dashboard/*`, `/g/:slug`)
- Primary guest address: `https://x.merqato.digital/g/:slug` (Cayo Coco: `/g/cayo-coco` and `/g/cayo-coco-island-glamping`). This is what QR codes, dashboard labels and preview links use.
- Optional short alias: `https://go.merqato.digital/` (Worker custom domain; `/cayo-coco` and `/cayo-coco-island-glamping` serve Cayo Coco's guest hub). Public DNS returns Cloudflare A records, but the owner network's resolver (10.47.78.197) returns NXDOMAIN for the newer `go.` name, so it is not used in UI links.
- Cloudflare account: MerQato Digital (`4322261acf290539b992fbd803039ca7`)
- Worker: `merqato-one`
- D1: `merqato-one` (`cefb7f65-0124-443a-b31c-bb17b4cb16c7`)
- R2: `merqato-one-files`
- Git deploy automation: `.github/workflows/ci.yml` runs checks on push/PR and publishes pushes to `main` or `arena/2450cbe9-nfc-goals` when the GitHub secret `CLOUDFLARE_API_TOKEN` is present
- Master admin: `agent@merqato.digital` via `MASTER_ADMIN_EMAILS` in `wrangler.toml`
- Cayo Coco owner entry: `https://x.merqato.digital/cayo-coco` (`/cayococo` redirects); one shared team access code checked server-side against Worker secret `CAYO_COCO_ACCESS_CODE`, then normal one-year owner session. No email or password.

## Brand

- Platform: Palawan Collective / MerQato One editorial hospitality style; Cayo Coco's own logo and photography appear only inside the Cayo Coco account.
- Global MerQato accent: `#D6001C` crimson; product guest/owner surfaces currently use emerald, cream and gold from the owner-supplied designs.
- Theme color: `#0d3034` (from `index.html`).
- Typography: Playfair Display (headings), DM Sans (body/UI), Montserrat, Alegreya SC and Ruda, loaded from Google Fonts in `index.html`.

## Constraints

- Budget: follow the MerQato planning targets (development PHP 6,000/month; live operations PHP 10,000/month) — planning targets, not invoices.
- Timeline: get PR #3 safely live and then add agent-run onboarding and daily maintenance.
- Compliance: no secrets in Git or browser-visible source; D1/R2 credentials only server-side; no auto-charging payment processing (staff confirm payments); customer data belongs to each business tenant.
- Tenant isolation: owner endpoints check membership server-side per business.

## Current state (2026-12-26, after go-live)

- Deployed: Worker `merqato-one` serves the PR #3 work at `https://x.merqato.digital/`; `GET /api/activity` now requires auth (401) instead of 404, `GET /api/access/cayo-coco` returns `{"authenticated":false}`, and `GET /api/public/cayo-coco-island-glamping` returns Cayo Coco's real content.
- Migration `0003_costs_and_rooms.sql` and `0004_access_attempts.sql` applied to remote D1.
- Cayo Coco loaded: 1 user, 1 business, 9 menu items, 4 room types, 3 promotions, 7 payment methods, 4 QR tags, 0 orders, 0 bookings.
- Worker secret `CAYO_COCO_ACCESS_CODE` is set to the owner-chosen short 4-digit code (stored only as the Worker secret, not in Git). The code check accepts 4+ characters and blocks an address for 15 minutes after 5 wrong tries (D1 table `access_attempts`). Verified wrong code → 401, 5 wrong tries → 429, correct code → 200 plus working owner session (`/api/owner` shows menu=9, rooms=4, offers=3, payment methods=7, tags=4).
- `go.merqato.digital` is attached as a Worker custom domain; authoritative Cloudflare DNS and public resolvers (1.1.1.1, 8.8.8.8) return A records, and requests forced to Cloudflare's IP return 200. The owner network's DNS (10.47.78.197) returns NXDOMAIN for `go.merqato.digital`, which caused dashboard "Open in a new tab" and QR scans on that network to fail. Fixed by pointing guest links and QR codes at `https://x.merqato.digital/g/<slug>`. `go.merqato.digital` remains an alias on public DNS.
- Endpoint check: `/api/health`, `/api/session`, `/api/access/cayo-coco`, `/api/owner`, `/api/activity`, `/api/master`, `/api/master/operations`, `/api/slug-available` and `/api/public/cayo-coco-island-glamping` all return 200 with a valid session; `/api/public/cayo-coco` now resolves the alias server-side too.
- Browser checks on live: `/cayo-coco` at 390/768/1440 with no horizontal overflow; wrong code shows inline error and keeps the form; correct code lands on `/dashboard?business=<id>` with Cayo Coco loaded; signed-in shortcut state works; `/g/cayo-coco` renders the guest hub.
- GitHub Actions still has no `CLOUDFLARE_API_TOKEN`, so the CI `publish` job is skipped and deploys are manual via `npm run go-live` / `wrangler deploy`.
- No agent-run onboarding or daily-maintenance service exists in the codebase yet; current automation is limited to the two deployment/loader scripts and owner/master-admin UI.

## Verification (latest)

- `npm run typecheck` — passes
- `npm run lint` — 0 errors, 21 pre-existing warnings
- `npm run build` — passes
- `npx vitest run --testTimeout=20000` — 12 files / 75 tests pass (includes `src/merqato/cayoCocoAccess.test.tsx`)
- Default `npm test` (5 s timeout) still times out locally on Windows Node 26 for pre-existing live-workspace tests; repo `.nvmrc` is Node 22 and CI runs Node 22.
- Live verification via API session and real browser as listed above.

## Verification baseline

- `npm run typecheck` — passes
- `npm run lint` — 0 errors, 21 warnings
- `npm run build` — passes
- `npx wrangler deploy --dry-run` — passes
- `npm test` — 11 files / 71 tests pass with `--testTimeout=20000`; the default 5 s timeout trips locally on Windows Node 26. Repo `.nvmrc` is Node 22 and CI passes on Node 22.

## Definition of done (project-specific)

- [Done] PR #3 work deployed to `https://x.merqato.digital/`, migration `0003` applied, Cayo Coco loaded, dedicated `/cayo-coco` access live and verified at 390/768/1440 px.
- Guest hub works at `https://x.merqato.digital/g/cayo-coco` and `/g/cayo-coco-island-glamping`; QR codes and preview links use that domain so they resolve on the owner's network. `go.merqato.digital` works on public DNS as an alias only.
- PR #3 merged to `main` so GitHub matches production, and GitHub Actions auto-publish enabled with `CLOUDFLARE_API_TOKEN`.
- Agent onboarding can create a business workspace from a template, seed content, and produce the owner's dashboard link and guest link without manual dashboard work.
- Agent daily maintenance runs on a schedule with logs: new orders/bookings/feedback triage, stock/room/report checks, content/publishing checks, backup/health checks, and an audit trail visible to the owner.
- Verified in a real browser at 390 / 768 / 1440 px widths, with happy and failure paths tested.
