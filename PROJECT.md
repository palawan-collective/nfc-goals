# PROJECT.md — MerQato One (nfc-goals)

Updated: 2026-12-26

## Goal

Give Palawan resorts, restaurants, cafes, tours and service businesses one permanent QR/NFC guest link plus an owner workspace, with agents doing the onboarding and daily maintenance work for business owners.

## Customer

- Business owners and staff: resorts, hotels, restaurants, cafes, tours and service businesses in Palawan.
- First live account: **Cayo Coco Island Glamping** (Barangonan Island, Linapacan, Palawan).
- Guests: open the public hub with no account, or enter a room-based guest pass to get their own portal, tab and single settlement.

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

## Current state (2026-12-26, free basics + pricing added)

- **Free basics (`/basics`)**: self-serve owner account + QR generator for Wi-Fi join, menu/hub link, and Google review; print-ready SVG downloads. Uses the real `/api/auth/signup`, `/api/businesses` and `/api/slug-available` endpoints; each owner sees only their own business.
- **Transparent pricing on home page (`#pricing`)**: Free basics ₱0; Full operating system for 1–8 units ₱5,000 one-time setup + ₱1,500/month maintenance & storage; Enterprise for 1–50 units by one-on-one meeting (custom quote). PHP default, USD/EUR indicative toggle clearly labelled as approximate conversions; billing remains manual — no gateway connected yet.

## Room-based guest passes (added 2026-12-26)

- **Room-based guest passes** (`0006_guest_passes.sql`, `worker/src/passes.ts`, `/dashboard/passes`): owner issues one pass per room/guest with a printable QR and `?pass=CODE` link. Guest portal shows their name, room, itemised tab and settled state. Orders and bookings made with a pass attach to `guest_pass_id`. Settlement is once per pass with a unique payment reference (409 on duplicate reference or repeat settlement); an unsettled tab cannot be checked out. Payment verification is still manual by reception — no payment gateway or webhooks.
- **Interactive room cards:** "Island rooms & cottages" cards open a room detail view with a "Request this room" button that prefills the booking form.

- **Owner AI agent** (`/dashboard/agent`, "AI Agent" in the Cayo Coco sidebar): owner connects OpenRouter (free+paid), Gemini, OpenAI, Anthropic, NVIDIA Build/NIM or Ollama with their own key; `POST /api/businesses/:id/ai/refresh` calls the provider's live model list, stores it with a fetch time (stale after 24h) and sends one real chat message ("Reply with the single word OK."). The status light turns green (`connected`) only after a real provider reply; the guest assistant stays off until then. Keys are encrypted with AES-256-GCM via Worker secret `AI_ENCRYPTION_SECRET` and never returned to the browser.
- **Agent tasks (on-demand, not scheduled):** `overview` (today's overview + full backend check), `onboarding` (checks all setup steps with Fix links to the exact dashboard screen), `guest_relations` (drafts replies to new feedback, pending bookings and orders needing attention for the owner to review and send). Reports stored in D1 `ai_runs` (last 30 kept). The owner must click Run each time; nothing runs automatically.
- **Guest assistant:** floating "Ask us" chat on the public guest page when the owner's connection is connected and a model is selected. Uses only public workspace content (no costs, internal rates, other guests' data or instructions), rate limited to 12 messages / 30 min per IP+slug (`ai_guest_rate`), generic failure message, cannot place orders/bookings/payments. Hidden in demo mode and while not connected.
- **Deployment complete**: D1 migration `0005_ai_agent.sql` applied to remote D1; Worker secret `AI_ENCRYPTION_SECRET` set; Worker deployed (version `d8670dbd` on `x.merqato.digital`). Owner must enter their own API key from a provider to activate functionality.
- **Ollama:** must be reachable by Cloudflare over HTTPS through a protected tunnel (e.g. Cloudflare Tunnel with access control); never an unauthenticated public Ollama. Local development can use `http://127.0.0.1:11434`. Local CPU models are slow (first message can take ~1 min); the Worker uses longer timeouts for Ollama. Free OpenRouter models are rate-limited and unreliable; use a paid API key or Ollama for best results.

## Previous go-live state (2026-12-26)

- Deployed: Worker `merqato-one` serves the PR #3 work at `https://x.merqato.digital/`; `GET /api/activity` now requires auth (401) instead of 404, `GET /api/access/cayo-coco` returns `{"authenticated":false}`, and `GET /api/public/cayo-coco-island-glamping` returns Cayo Coco's real content.
- Migration `0003_costs_and_rooms.sql` and `0004_access_attempts.sql` applied to remote D1.
- Cayo Coco loaded: 1 user, 1 business, 9 menu items, 4 room types, 3 promotions, 7 payment methods, 4 QR tags, 0 orders, 0 bookings.
- Worker secret `CAYO_COCO_ACCESS_CODE` is set to the owner-chosen short 4-digit code (stored only as the Worker secret, not in Git). The code check accepts 4+ characters and blocks an address for 15 minutes after 5 wrong tries (D1 table `access_attempts`). Verified wrong code → 401, 5 wrong tries → 429, correct code → 200 plus working owner session (`/api/owner` shows menu=9, rooms=4, offers=3, payment methods=7, tags=4).
- `go.merqato.digital` is attached as a Worker custom domain; authoritative Cloudflare DNS and public resolvers (1.1.1.1, 8.8.8.8) return A records, and requests forced to Cloudflare's IP return 200. The owner network's DNS (10.47.78.197) returns NXDOMAIN for `go.merqato.digital`, which caused dashboard "Open in a new tab" and QR scans on that network to fail. Fixed by pointing guest links and QR codes at `https://x.merqato.digital/g/<slug>`. `go.merqato.digital` remains an alias on public DNS.
- Endpoint check: `/api/health`, `/api/session`, `/api/access/cayo-coco`, `/api/owner`, `/api/activity`, `/api/master`, `/api/master/operations`, `/api/slug-available` and `/api/public/cayo-coco-island-glamping` all return 200 with a valid session; `/api/public/cayo-coco` now resolves the alias server-side too.
- Browser checks on live: `/cayo-coco` at 390/768/1440 with no horizontal overflow; wrong code shows inline error and keeps the form; correct code lands on `/dashboard?business=<id>` with Cayo Coco loaded; signed-in shortcut state works; `/g/cayo-coco` renders the guest hub.
- GitHub Actions still has no `CLOUDFLARE_API_TOKEN`, so the CI `publish` job is skipped and deploys are manual via `npm run go-live` / `wrangler deploy`.
- No scheduled/background agent-run onboarding or daily-maintenance service exists: the AI agent is on-demand only, and the deployment/loader scripts plus owner/master-admin UI are the only automation.

## Verification (latest)

- `npm run typecheck` — passes
- `npm run lint` — 0 errors, 21 warnings
- `npm run build` — passes
- `npx vitest run --testTimeout=20000` — 13 files / 89 tests pass (includes `worker/src/ai.test.ts` and `src/merqato/cayoCocoAccess.test.tsx`)
- Default `npm test` (5 s timeout) still times out locally on Windows Node 26 for pre-existing live-workspace tests; repo `.nvmrc` is Node 22 and CI runs Node 22.
- AI agent local end-to-end (`wrangler dev` on :8787 + local Ollama `qwen3.5:4b`): login with `5309`, initial state unconfigured with audit 8/12 done; guest assistant 503 while off; save Ollama + Refresh models → `connected`, model `qwen3.5:4b`, real test reply; `/api/public/cayo-coco-island-glamping` `assistant.enabled` false→true; guest assistant answered from guest page (200, ~83 s on local CPU); onboarding task returned a 981-character report from real data; OpenRouter with an invalid key loaded 490 live models (18 free, free sorted first) and failed the real test with OpenRouter's own error (`User not found`), status `failed`, guest assistant off again; anonymous requests to owner AI endpoints return 401. Test rows lived only in local D1.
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
