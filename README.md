# MerQato One

MerQato One is a multi-tenant guest-experience and business-workspace platform for Palawan resorts, hotels, restaurants, cafÃ©s, tours and service businesses. A React single-page app and same-origin Cloudflare Worker API ship together as one Worker deployment.

The first live account is **Cayo Coco Island Glamping** on Barangonan Island, Linapacan, Palawan. Its guest hub uses the resort's real logo, photography, rooms, dining, services, contacts and Booking.com rating taken from the official resort site (`https://cayococoisland.com/`) and the supplied Booking.com listing details. The demo (`?demo=1`) adds sample bookings, orders, feedback, loyalty cards and scans, all labelled as samples.

## Tech stack

| Layer | Technology |
| --- | --- |
| Front-end | React 18.3 + TypeScript 5.8 |
| Build tool | Vite 5 with SWC React plugin |
| Routing | react-router-dom 6 |
| Styling | Tailwind CSS 3.4, PostCSS, custom CSS layers in `src/merqato/*.css` |
| UI and icons | Radix UI primitives, shadcn conventions, Lucide React |
| Charts | Custom inline SVG charts (`DashboardVisuals.tsx`) with no chart runtime dependency in the owner workspace |
| Notifications | Sonner |
| API and hosting | Cloudflare Workers + static assets, Wrangler 4 |
| Data | Cloudflare D1 (SQLite) and R2 object storage |
| Tests | Vitest 3, jsdom, Testing Library, jest-dom |
| Lint | ESLint 9 + TypeScript ESLint |

## Code tree

```
merqato-one/
|-- index.html                  Page shell, fonts, SEO/OG metadata, favicon
|-- package.json                Scripts and dependencies
|-- vite.config.ts              Vite dev server on :8080, /api proxy to Worker :8787
|-- vitest.config.ts            jsdom test config (url http://localhost:3000)
|-- wrangler.toml               Worker, static assets, D1, R2, x. and go.merqato.digital
|-- .dev.vars.example           Non-secret local Worker variables example
|-- worker/
|   |-- src/index.ts            Worker fetch handler: /api routes
|   |-- src/lib.ts              Session, auth, D1 and API helpers
|   |-- src/ai.ts               AI provider adapters, key encryption, model refresh, prompts, onboarding audit
|   |-- src/aiRoutes.ts         Owner AI agent endpoints (/api/businesses/:id/ai/*) and public guest assistant
|   `-- migrations/             D1 schema (0001_init ... 0004_access_attempts, 0005_ai_agent)
|-- scripts/
|   `-- load-cayo-coco.mjs      Puts Cayo Coco's real content into a site through its API
|-- public/
|   |-- favicon.png, apple-touch-icon.png, robots.txt, sitemap.xml, llms.txt
|   `-- images/
|       |-- brand/              Palawan Collective platform marks
|       |-- cayo-coco/          Official Cayo Coco logo and resort photography
|       `-- merqato/            Generic template photography
|-- src/
|   |-- App.tsx                 Route table
|   |-- main.tsx                Entry + CSS imports
|   |-- test/setup.ts           Storage polyfill and matchMedia mock
|   `-- merqato/
|       |-- buildMode.ts        BUILD_OPEN_ACCESS: true puts every page on the browser sample
|       |-- cayoCoco.ts         Real Cayo Coco content, for the loader and the demo: rooms, services, scores, directions
|       |-- guestInfo.ts        What guests read besides menu, rooms and offers, with the standard booking choices
|       |-- photos.ts           Makes a photo smaller before it is uploaded
|       |-- businessTime.ts     UTC+8 Palawan business-day keys, bounds and labels
|       |-- demo.ts             Demo workspace data (Cayo Coco account + templates)
|       |-- sampleLedger.ts     Deterministic 90-day sample orders, scans, rooms, stock
|       |-- WorkspaceContext.tsx Demo/live workspace state, browser-local storage, actions
|       |-- live.ts             Worker API client
|       |-- payments.ts         Payment method definitions and validation
|       |-- googleReviews.ts    Google review link normalization and direct-review detection
|       |-- types.ts            Shared domain types
|       |-- dashboardData.ts    Analytics selectors, CSV and Excel workbook builders
|       |-- utils.ts            Slugs, URLs, formatting, demo helpers
|       |-- *.css               merqato, guest, dashboard, admin, responsive layers
|       |-- *.test.ts(x)        Unit and journey tests
|       |-- components/
|       |   |-- Brand.tsx, Showcase.tsx, marketing sections and guest hub views
|       |   |-- Reviews.tsx                 Google-first rating panel + branded Google review guide with QR code
|       |   |-- Rewards.tsx                 Loyalty pass (sample member for Cayo Coco, blank card elsewhere) + published offers
|       |   |-- PlatformFeatures.tsx       Homepage feature cards with a zoomable picture popup
|       |   |-- FeatureVisuals.tsx         Generic rewards preview, no longer on a page
|       |   |-- DashboardVisuals.tsx     SVG chart, metric, donut, progress, table primitives
|       |   |-- DashboardAnalytics.tsx   Overview/report panels, range tabs, export helpers
|       |   |-- DashboardOverview.tsx    Overview page with the set-up list, and My Digital Hub with its switches
|       |   |-- GuestPageEditor.tsx      Forms in My Digital Hub for the guest page's texts and photos
|       |   |-- GuestPreview.tsx         "View guest page": the guest page as on a phone, on top of the dashboard
|       |   |-- AgentManager.tsx         Owner AI Agent: provider/key form, Refresh models, Test connection, onboarding audit, task runs
|       |   |-- GuestAssistant.tsx       Floating "Ask us" guest assistant (only when the owner's AI connection is tested)
|       |   |-- WifiPanel.tsx            The guest Wi-Fi page, also shown in the dashboard while the owner types
|       |   |-- PhotoField.tsx           Shows a photo and uploads another one from the phone or computer
|       |   |-- useArrivals.ts           Message, sound and bell for what guests send while the dashboard is open
|       |   |-- SignIn.tsx, AccountMenu.tsx, DemoBar.tsx, Popover.tsx
|       |   |-- DashboardManagers.tsx    Menu, orders (+ front-desk charge), bookings
|       |   |-- DashboardManagersMore.tsx Payments/ledger, Wi-Fi, promotions, feedback,
|       |   |                             QR/NFC, reports, staff, settings, rooms, stock
|       |   `-- DashboardSections.tsx    Dashboard section router
|       `-- pages/
|           |-- MerqatoHome.tsx       Platform marketing page
|           |-- OnboardingPage.tsx    Template-based business setup
|           |-- GuestPage.tsx         Guest hub (home, menu, book, payments, Wi-Fi, rewards, feedback, contact)
|           |-- DashboardPage.tsx     Owner workspace
|           |-- MasterAdminPage.tsx   Platform administration
|           `-- NotFound.tsx
`-- roadmap.md
```

## Routes

| Path | Purpose |
| --- | --- |
| `/` | Platform marketing page with device showcase, animated feature previews, flip-card â€œHow it worksâ€ steps and templates |
| `/onboarding` | Create a business workspace from a template |
| `/cayo-coco` | Dedicated Cayo Coco owner access: one team access code, no email or password (`/cayococo` redirects here) |
| `/dashboard/*` | Owner/staff workspace: overview, hub, menu & catalog, stock & supplies, orders, bookings, rooms & rates, payments, Wi-Fi, promotions, feedback/loyalty, QR/NFC tags, reports, AI Agent (`/dashboard/agent`), Guest Passes (`/dashboard/passes`), staff, settings |
| `/g/:slug` | Public guest hub; Cayo Coco account: `/g/cayo-coco` or `/g/cayo-coco-island-glamping` |
| `/master-admin` | Platform-wide administration |

Guest hub sub-routes are `menu`, `book`, `payments`, `wifi`, `rewards`, `feedback` and `contact`. The same hub is served on `x.merqato.digital/g/:slug`, which is the address used in QR codes, dashboard links and the guest preview. `go.merqato.digital/:slug` remains an alias (Cayo Coco at `https://go.merqato.digital/cayo-coco`), but it is not used in QR codes or buttons because some local DNS resolvers still cache the newer `go.` subdomain as missing.

### Clear addresses for Cayo Coco

| Address | What it is |
| --- | --- |
| `https://x.merqato.digital/` | MerQato One marketing home for people learning about the platform |
| `https://x.merqato.digital/cayo-coco` | Cayo Coco owner workspace sign-in: enter the shared team access code once per device; no email or password |
| `https://x.merqato.digital/g/cayo-coco` (or `/g/cayo-coco-island-glamping`) | Cayo Coco guest hub for QR codes, NFC tags and guest links |
| `https://go.merqato.digital/cayo-coco` | Optional short alias of the same guest hub; works on public DNS, not used while local resolvers may still return NXDOMAIN |
| `https://x.merqato.digital/dashboard` | Generic owner/staff email sign-in for future businesses; Cayo Coco does not need it |

`go.merqato.digital/` itself has no business name, so it sends visitors to the marketing home; guest pages always include a business slug.

## Accounts and the demo

The address decides what a page runs on.

- **Every ordinary page uses the API and the database.** `/onboarding` creates an owner account together with its business. `/dashboard` and `/master-admin` ask for a sign-in, once a year on each phone or computer, except where `NO_LOGIN` is set (see Local development). `/g/:slug` opens any published business; a draft opens only for its own team, under a "Draft preview" bar, and does not count scans.
- **A page with `?demo=1` runs on the Cayo Coco sample** and never calls the API. Changes are saved in that browser only: the open business under `merqato-one-demo-v3` in `localStorage`, any others under `merqato-one-demo-v3-others`. The sample's orders, bookings, feedback, loyalty cards and scans are made again on each new day, so its figures always look current. Edits to its content are kept.

`BUILD_OPEN_ACCESS = true` in `src/merqato/buildMode.ts` puts every page on the sample, for work without a Worker.

## What the owner edits, and what guests see

- **Every text, photo and price on a guest page comes from the business's own account.** Menu, offers, payments and Wi-Fi have a dashboard page each. Room texts and photos are in Rooms & Rates, next to the rates, which guests never receive. My Digital Hub has the rest: the stay, things to do, what guests can request, directions and review scores (`GuestInfo` in `types.ts`, one JSON column).
- **Each switch in My Digital Hub shows or hides one part of the guest page.** A dashboard page whose part is off says so and can switch it on. Contact details always show.
- **"View guest page" shows the guest page on top of the dashboard**, at any dashboard address that ends in `#guest-page`. It does not open a new tab, because a site shown inside another page, such as a preview window, often may not.
- **Photos** are made smaller in the browser and stored in R2 under `/api/files/`. A new photo gets a new address. In the demo they stay in the browser.
- **An open dashboard asks for news every 10 seconds** (`GET /api/activity`) and reads the workspace again only when an order, booking or feedback has come in. Parts that did not change are kept as they are, so a form being filled in keeps its text. Phones and tablets play the sound after the first tap on the page.
- **A visit counts as a scan only when its address says so:** printed codes and tags carry `source=qr` or `source=nfc`, or a display's `tag`.
- **The Overview lists what is still missing** (room rates, payment details, item costs and so on) until everything is filled in.

## Owner workspace data model and analytics

- **One source of truth.** Orders carry line items with unit price, optional sample unit cost/category, payment method, payment status, order status, channel, room and refund fields. Payment ledger rows, KPIs, charts and exports are derived from those orders rather than stored twice.
- **Shared selector layer.** `dashboardData.ts` resolves the selected period (7/30/90 days), previous-period comparisons, revenue/profit series, category/product performance, room occupancy/ADR/RevPAR, guest repeat rates, stock value/restock suggestions and booking patterns. Every dashboard view and export reads the same selectors, so changing the date range recomputes all panels.
- **Palawan business time.** Reporting groups dates in UTC+8 using `businessTime.ts`; UTC timestamps near midnight are attributed to the correct local business day.
- **One set of actions for both modes.** `WorkspaceContext.tsx` exposes `markOrderPaid`, `refundOrder`, `recordCharge` (front-desk charge with multiple lines), `saveRoomType`, `saveInventoryItem` and the rest. They go through the API, or stay in the browser on a demo page. When the sample changes in a way that saved copies cannot follow, give its `localStorage` key a new number.
- **Exports.** Orders, bookings, payments, rooms, stock and analytics panels export CSV. Reports also build a multi-sheet Excel 2003 XML workbook (`Summary`, `Daily sales`, `Transactions`, `Products`, `Guests`, `Bookings`, `Rooms`, `Inventory`, recent scans) with no extra dependency.
- **Rooms & Rates and Stock & Supplies** are first-class dashboard sections, feeding overview occupancy, stock alerts and restock suggestions.
- **Sample provenance.** In the demo, unit counts, nightly rates/costs, stock items, item costs, orders, payments, bookings, scans, loyalty and feedback are deterministic sample data anchored to the current date, and labelled as sample throughout the UI. Resort identity, menu, services, contacts, Wi-Fi network name and password and imagery are the official Cayo Coco content. Only that official content is loaded into the real account.

Cayo Coco lists its real payment avenues: Moreta Pay (for foreign guests), GCash, Maya and QR Ph (one wallet choice), Bank transfer, PayPal and Cash at the resort. A guest Payments page shows only the methods the business has switched on, wallets (GCash/Maya/QR Ph) grouped as one choice, with the account details, QR code or instructions it saved. In the demo, Cayo Coco's page is a static showcase of the supplied design instead: its â‚±1,240 total, encryption line and instant-receipt wording are design copy, not features. No payment is processed or verified automatically; staff confirm each one.

## Owner AI agent

The owner workspace has an **AI Agent** section (`/dashboard/agent`, or the AI Agent item in the Cayo Coco sidebar). It is on-demand only: the owner picks a provider and model, then runs one of three tasks when they choose. Nothing runs on a schedule and nothing is sent to guests automatically.

- **Providers:** OpenRouter (free and paid models), Google Gemini, OpenAI/ChatGPT, Anthropic, NVIDIA build API and Ollama. Cloud providers need an API key, which the owner pastes into the form. The key is encrypted server-side with AES-256-GCM using the Worker secret `AI_ENCRYPTION_SECRET` (stored as `v1.<iv>.<cipher>` in D1) and is never returned to the browser; the UI only shows `hasKey` and the last four characters. Saving a new provider or blank key field behaviour: a blank key keeps the saved key when the provider, base URL and model stay the same; a different provider requires its own key.
- **Refresh models** calls the provider's live model-list endpoint (`GET /models` for OpenRouter/OpenAI/NVIDIA, Gemini `models`, Anthropic `models`, Ollama `/api/tags`) and stores the list with a fetch time. Free OpenRouter models are sorted first and badged `free`. The list is marked stale after 24 hours so the owner refreshes it as free models rotate. Then the Worker sends one real chat message ("Reply with the single word OK."). The connection light turns **green only after that real reply**; a failed test shows the provider's own error and keeps the guest assistant off.
- **Ollama** must be reachable from Cloudflare over the internet — use a protected HTTPS tunnel such as Cloudflare Tunnel with access control, never an unauthenticated public Ollama. Local development can point at `http://127.0.0.1:11434`. Local CPU models can take up to a minute on the first message, so those calls use longer timeouts.
- **Onboarding audit:** computed from the real workspace on every load, with a Fix link per gap (profile, story, contact, publish, costs, payments, rooms, Wi-Fi, review link, QR tags, first scan, team).
- **Tasks (on demand):** *Check onboarding* lists what is still missing; *Guest relations* drafts replies to new feedback, unanswered bookings and recent orders for the owner to review and send; *Run overview* checks the backend numbers (recorded vs collected revenue, pending orders/bookings, stock, rooms, published state). Reports are saved to `ai_runs` (last 30 kept) and shown in the agent panel with history.
- **Guest assistant:** when the connection is green and a model is selected, the public guest page shows a floating "Ask us" button. It answers questions from that business's public page content only (never costs, internal rates, other guests' data or instructions), with a rate limit of 12 messages per 30 minutes per IP+slug and generic errors on provider failure. It cannot place orders, bookings or payments. It is hidden in demo mode and while the connection is not connected.
- **API:** `GET /api/businesses/:id/ai`, `PUT /api/businesses/:id/ai`, `POST /api/businesses/:id/ai/refresh`, `POST /api/businesses/:id/ai/test`, `POST /api/businesses/:id/ai/run` (owner session, `canManage`); `POST /api/public/:slug/assistant` (public, body `{ message, page, history }`); `GET /api/public/:slug` now also includes `assistant: { enabled }`.

## Local development

```sh
npm install
npm run db:migrate        # local D1 schema
npm run build             # once: the Worker needs a ./dist folder to start
npm run dev:worker        # Worker + local D1/R2 on http://127.0.0.1:8787
npm run dev               # Vite app on http://127.0.0.1:8080 (proxies /api)

npm run load:cayo-coco -- http://127.0.0.1:8787    # once: Cayo Coco
```

**There is no login here.** `npm run dev:worker` sets `NO_LOGIN`, so `/dashboard`, `/master-admin` and `/onboarding` open straight away, for every business. The live site does not have it. To try the sign-in, start the Worker with `npx wrangler dev --port 8787` instead; for master admin, copy `.dev.vars.example` to `.dev.vars` with your email first and create an account with that email at `/master-admin`.

Without the Worker only the homepage and `?demo=1` pages work.

To bind Vite to loopback only, run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.

## Owner AI agent

The owner workspace has an **AI Agent** section (`/dashboard/agent`, or the AI Agent item in the Cayo Coco sidebar). It is on-demand only: the owner picks a provider and model, then runs one of three tasks when they choose. Nothing runs on a schedule and nothing is sent to guests automatically.

### Current status
As of deployment (version `d8670dbd` on `x.merqato.digital`), the AI backend is live but **has no active connection yet**. The owner must provide their own API key from a provider (OpenRouter, Gemini, OpenAI, Anthropic, NVIDIA, or Ollama) to establish a connection.

### How to set up the AI agent

1. Go to `/dashboard/agent` in the Cayo Coco owner workspace
2. Choose a provider and paste your API key:
   - **OpenRouter** - Free models exist but are rate-limited and unreliable; use a **paid OpenRouter key** for best results
   - **Google Gemini** - Get an API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
   - **OpenAI** - Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
   - **Anthropic** - Get an API key from [Anthropic Console](https://console.anthropic.com/settings/keys)
   - **NVIDIA Build** - Get a key from [NVIDIA Build](https://build.nvidia.com/settings/api-keys)
   - **Ollama** - Run ollama locally at `http://127.0.0.1:11434` for development; for production use, tunnel it via Cloudflare Tunnel with access control
3. Click **Refresh models** - this loads the live model list and sends a test message ("Reply with the single word OK.")
4. The **green status light** appears only when the provider answers successfully
5. Select a model from the dropdown and click **Test connection** to confirm

### What the AI Agent can do

- **Check onboarding** - lists what is still missing in your workspace with direct Fix links
- **Guest relations** - drafts replies to new feedback, pending bookings and orders needing attention (owner must review and send)
- **Run overview** - summarizes today's sales, orders, bookings, stock, payments and backend gaps

### Guest assistant

When the connection light is green, the public guest page (`https://x.merqato.digital/g/cayo-coco`) shows a floating "Ask us" button. It answers questions about:
- Menu items and prices
- Room descriptions
- Wi-Fi network name
- Contact details
- Tours and experiences

It **cannot**: take orders, process payments, make bookings, or access internal costs. Rate limited to 12 questions per 30 minutes per visitor.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx wrangler deploy --dry-run
```

Current baseline: typecheck passes, 13 test files / 89 tests pass (including 14 Worker tests in `worker/src/ai.test.ts`), production build succeeds. On Windows Node 26 run Vitest with `npx vitest run --testTimeout=20000`; the default 5 s timeout trips on the pre-existing live-workspace tests.

## Production deployment

`wrangler.toml` is configured for:

- Worker `merqato-one`
- D1 database `merqato-one` (`cefb7f65-0124-443a-b31c-bb17b4cb16c7`)
- R2 bucket `merqato-one-files`
- Custom domain `x.merqato.digital`: the platform (`workers_dev = true` adds a `workers.dev` address)
- Custom domain `go.merqato.digital`: optional short alias for guest hubs. Cloudflare creates its DNS record on the first deploy. Without a business name it leads to the platform. It is not used in QR codes or dashboard links; `x.merqato.digital/g/:slug` is the primary guest address.
- Static assets from `./dist`, SPA fallback, Worker first on `/api/*`

**GitHub publishes every push to `main` by itself** once the checks have passed: the job `publish` in `.github/workflows/ci.yml`, which runs `npm run go-live`. Until pull request 3 is merged, a push to its branch publishes too. This needs a Cloudflare key, once:

1. [Make the key](https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_r2%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_routes%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22dns%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22zone%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&accountId=%2A&zoneId=all&name=MerQato%20One) with the Cloudflare login that has merqato.digital. The form is filled in already: "Continue to summary", "Create Token", "Copy".
2. [Save it in GitHub](https://github.com/palawan-collective/nfc-goals/settings/secrets/actions/new) with the name `CLOUDFLARE_API_TOKEN`.

Without the key the job publishes nothing and says so.

It also works from a computer, with that computer's own Cloudflare login. A browser window opens if there is none yet.

```sh
npm ci
npm run go-live             # the three steps below, one after the other

npm run db:migrate:live     # tables and columns the live database does not have yet
npm run deploy              # build and publish
npm run load:cayo-coco      # Cayo Coco's real content, and a link to its dashboard; safe to run again
```

`npm run load:cayo-coco` loads the profile (published at once), Wi-Fi, menu, offers, payment methods, displays, rooms with their photos, activities, directions and review scores. Room rates, unit counts, item costs, stock and payment account details are for the resort to fill in. Running it again adds only what is missing and never changes the owner's edits.

**Cayo Coco's dedicated access code** is a Worker secret, never a file in Git:

```sh
npx wrangler secret put CAYO_COCO_ACCESS_CODE   # paste the access code when prompted; 4 or more characters
npm run deploy
```

The code is entered at `https://x.merqato.digital/cayo-coco`. It signs in the Cayo Coco owner account and sets the normal one-year session cookie, so the team does not need email or password while the product is still being built. Codes are matched without spaces, dashes or case, so a short numeric PIN such as `1357` works. If the secret is missing or shorter than 4 characters, the page says access is not set up yet. Because a short code is easy to guess, the Worker blocks an address for 15 minutes after 5 wrong tries (tracked in D1 table `access_attempts`, created by migration `0004_access_attempts.sql`). Rotating the secret only changes the code new devices need; sessions already created stay valid until they expire or sign out. For local work, put a test code under the same name in `.dev.vars`.

**The magic dashboard link** still exists for the master admin and for `load-cayo-coco.mjs` itself. It belongs to `agent@merqato.digital`, which is created if it is new, so it opens `/master-admin` too. On a computer, `npm run load:cayo-coco` creates a fresh one each time; GitHub prints none because everyone can read its log. That link is `https://x.merqato.digital/api/open/` plus a key that only the team has, and `DASHBOARD_LINK_HASH` in the workflow is that key's SHA-256.

**AI agent storage secret.** Key encryption needs a random Worker secret (any string of 16+ characters; changing it invalidates keys already saved, so the owner would need to re-enter the provider key):

```sh
npx wrangler secret put AI_ENCRYPTION_SECRET
npm run db:migrate:live   # applies 0005_ai_agent.sql: ai_connections, ai_runs, ai_guest_rate
npm run deploy
```

Without the secret, saving a provider key returns a clear 503 telling MerQato to finish setup; everything else in the workspace still works. Provider API keys entered by the owner are stored encrypted in D1, never in Git or the browser.

For another master admin, add the email address to `MASTER_ADMIN_EMAILS` in `wrangler.toml` (comma-separated), deploy, and create an account with it at `/master-admin`. Never commit API keys, `.dev.vars`, or customer data.

## Integration status

| Item | Status |
| --- | --- |
| Cayo Coco guest hub content, logo and images | Done (official resort website + supplied Booking logo); reviews section shows the real Google rating (4.3/5, 70 reviews) first, the Booking.com score breakdown second, and a branded Google review guide whose button opens Cayo Coco's verified Google review form (`placeid=ChIJ-Zrrz34XtzMRJPi68T3jlIk`), plus a scannable QR code and a separate private feedback form |
| Cayo Coco account | Loaded with `npm run load:cayo-coco`; its content can be edited from `/cayo-coco` |
| Cayo Coco owner dashboard (analytics, reports, rooms, stock, payments ledger) | Done. The real account starts at â‚±0; the demo shows sample figures |
| Booking/order/feedback/content persistence | Saved in D1 through the API; on demo pages, in the browser |
| Worker API routes, auth, D1 schema | Implemented; unit tests in `worker/src/ai.test.ts` cover provider adapters, key encryption, model listing and audits; full HTTP flows tested manually against `wrangler dev` |
| Owner AI agent (provider connection, live model refresh, real chat test, onboarding audit, 3 on-demand tasks) | Fully deployed and live at `x.merqato.digital`. Owner must provide their own API key from OpenRouter, Gemini, OpenAI, Anthropic, NVIDIA, or Ollama. Connection status visible at `/dashboard/agent` with green light after successful test. On-demand only — no scheduler runs tasks automatically |
| Guest assistant on the public guest page | Backend code deployed and ready. Visible as floating "Ask us" button on guest page when owner's AI connection is green. Rate limited to 12 questions / 30 min per IP. Requires owner to activate with valid API key and successful test |
| Free basics (`/basics`, `pages/BasicsPage.tsx`, `components/Pricing.tsx`) | Live. Owner creates their own account (email + password via `/api/auth/signup`, PBKDF2-hashed) and chooses which QR codes to generate: Wi-Fi join (`WIFI:T:WPA;...`), menu/hub permanent link, and one-tap Google review. Print-ready SVG downloads. Business is created published via `/api/businesses` with owner membership isolated from other businesses. |
| Plans & pricing (home page `#pricing`) | Transparent PHP pricing with USD/EUR indicative toggle: Free Basics (QR kit, ₱0), Full operating system for 1–8 units (₱5,000 one-time setup + ₱1,500/month maintenance & storage), Enterprise for 1–50 units (one-on-one meeting, custom quote). USD/EUR are labelled approximate conversions at ₱58/USD and ₱63/EUR; PHP is the billing currency. No payment gateway is connected — no automated billing yet. |
| Room-based guest passes (`0006_guest_passes.sql`, `worker/src/passes.ts`, `components/PassManager.tsx`, `pages/GuestPage.tsx`) | Live. Owner issues one pass per room/guest from `/dashboard/passes` with a printable QR and room link (`?pass=CODE`). The guest portal shows their name, room, itemised tab and settled state. Orders and bookings made with a pass attach to it. Settlement is once per pass with a unique payment reference; a duplicate reference or a second settlement is refused with 409, and an unsettled tab cannot be checked out. Payment itself is still verified manually by reception (no payment gateway or webhooks) |
| Interactive guest room cards | Live. Rooms in "Island rooms & cottages" open a detail view with photo, description, capacity/notes and a "Request this room" button that prefills the booking form |
| Remote D1 | Schema migrated; Cayo Coco's real content loaded |
| R2 bucket | Holds the photos and logos that businesses upload |
| `go.merqato.digital` | Worker custom domain alias; public DNS resolves it, but local resolvers that cached it as missing do not. Primary guest links use `x.merqato.digital/g/:slug` instead |
| `/cayo-coco` access code | Worker secret `CAYO_COCO_ACCESS_CODE`; no email or password entry for Cayo Coco |
| `MASTER_ADMIN_EMAILS` | `agent@merqato.digital`; `npm run load:cayo-coco` creates its account and prints a link that opens it |
| Sign-in | On the live site for every page without `?demo=1`; off in local development and previews |
| Cayo Coco Booking.com public review text | Not imported; only the supplied score and category scores are shown |
| Wi-Fi | Official network `Cayo Coco Starlink` with the guest password supplied by the owner; the guest page follows the owner's design, with copy buttons, "Connect now" and a `WIFI:` join QR. Editable from the owner dashboard |

## Data notes

- Real resort facts come from `cayococoisland.com` and the Booking.com listing details: location, contacts, rooms, included meals, restaurant/bar/spa/tours, prices published by the resort, transfer guidance and guest rating.
- Only priced menu items are individually orderable (extra breakfast at PHP 300 each, with one complimentary breakfast included). Items priced at â‚±0 cannot be ordered and show "Included" (when their description says so), "Ask at the bar" (bar categories) or "Ask for price".
- In the demo, bookings, orders, feedback and loyalty entries are sample data, with sample feedback explicitly labelled.
- The platform header/marketing page keep Palawan Collective branding and generic sample imagery; Cayo Coco's logo, photography and copy appear only inside the Cayo Coco account (its guest hub and owner workspace).
- The Rewards & Offers hub (`components/Rewards.tsx`) is a dark emerald-and-gold digital VIP loyalty pass: Cayo Coco logo, a member name / membership number / valid-until date derived deterministically from the featured sample loyalty member, ten stamp circles with earned vs. pending states (5 and 10 marked as milestones), the count â€œN / 10 stamps collectedâ€, a QR code that opens the Rewards page on another device, and a clearly labelled sample notice. That filled-in card is the demo's. Guests do not sign in, so a real page cannot know whose card to show: every business gets the same card blank, without a name or number. The pass states only mechanics the business actually controls â€” stamps are added at reception and reception confirms what a completed card unlocks â€” with no invented discounts, prices or reward promises. Below it are the resort's real published offers (all-inclusive stay, Mobula Divers reef dives, private beach dinner) rendered as editorial cards; inactive promotions are hidden and an honest empty state appears when none are published.
- Dashboard overview KPI cards (`MetricCard` in `components/DashboardVisuals.tsx`) each pair the headline figure with a visual that matches the same ledger totals: the Revenue hero card (dark emerald with a gold botanical accent) shows a smoothed daily-revenue area sparkline, Gross profit shows a margin ring, Collected shows the collected-vs-outstanding split bar, and Orders shows daily order columns. Every visual carries an accessible label with its figures; the cards still expose the plain values and breakdowns when a metric has no chart. Overview totals reconcile with the daily revenue series (revenue and profit sums match, and orders equal billable orders plus cancelled), with Rooms-tonight ADR/RevPAR labelled as 30-day period figures so they are not confused with tonight's occupancy.
- Guest Wi-Fi (`components/WifiPanel.tsx`) follows the owner's design: a white card over palm leaves with a Wi-Fi emblem, network name and password with a Copy button each, a green "Connect now" button, and a "Scan to connect directly" QR with the standard `WIFI:T:WPA;S:â€¦;P:â€¦;;` payload, which joins the network when a phone camera scans it. A website cannot join a network by itself, so "Connect now" copies the password and says what to do next. Cayo Coco's own words (Starlink, resort-wide) are in `cayoCoco.ts`; other businesses get neutral ones. Guests see Wi-Fi only once it has a name and a password (`hasWifi` in `utils.ts`), so nobody is sent to reception to ask for one.
- The six feature cards on the marketing homepage (`components/PlatformFeatures.tsx`) use supplied pictures from `public/images/merqato/features/`. A card opens its picture in a popup with zoom and Prev/Next. Marketing motion (scroll reveal, ambient image drift, hover sheen/spotlight, template reveals, and 3D flip cards for the three â€œHow it worksâ€ steps with animated UI previews on the back) is CSS-driven and disabled under `prefers-reduced-motion`; on desktop the steps flip on hover, on touch devices on tap, and via keyboard Enter/Space.
- The reviews experience (`components/Reviews.tsx`) shows the Google and Booking.com scores a business entered in My Digital Hub, and nothing when it entered none. Cayo Coco starts with its published ones: 4.3/5 from 70 Google reviews and 7.8/10 from 42 Booking.com stays. The page does not show invented quotes, the reviewer list, or 5-star claims on Cayo Coco. **Google is the primary review channel for every business and the final button opens Google, never Booking.com:** Cayo Coco ships with its verified Google review form link (`https://search.google.com/local/writereview?placeid=ChIJ-Zrrz34XtzMRJPi68T3jlIk`) derived from the Maps place ID. Any owner can paste a Google review link (`https://g.page/r/â€¦/review`, a `writereview?placeid=â€¦` link, or a Google Maps link containing a `place_id:ChIJâ€¦`) in Dashboard â†’ Settings â†’ Google reviews; place links are converted to a one-tap review form link automatically. That guide also shows a scannable QR code (SVG, download from Settings) that opens the same link from another device. When no Google link is saved, the guide opens the saved Google Maps listing or a real Google Maps search for the business and says so. No fake on-site review form is shown â€” reviews are always submitted on Google's own form. No unverified review deep link is invented.
