# MerQato One

MerQato One is a multi-tenant guest-experience and business-workspace platform for Palawan resorts, hotels, restaurants, cafés, tours and service businesses. A React single-page app and same-origin Cloudflare Worker API ship together as one Worker deployment.

The first live account is **Cayo Coco Island Glamping** on Barangonan Island, Linapacan, Palawan. Its guest hub uses the resort's real logo, photography, rooms, dining, services, contacts and Booking.com rating taken from the official resort site (`https://cayococoisland.com/`) and the supplied Booking.com listing details. Booking, order, feedback, loyalty and scan activity shown in the build workspace is clearly labelled sample data.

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
|-- wrangler.toml               Worker, static assets, D1, R2, x.merqato.digital route
|-- .dev.vars.example           Non-secret local Worker variables example
|-- worker/
|   |-- src/index.ts            Worker fetch handler: /api routes, static assets fallback
|   |-- src/lib.ts              Session, auth, D1 and API helpers
|   `-- migrations/0001_init.sql D1 schema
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
|       |-- buildMode.ts        BUILD_OPEN_ACCESS switch (browser-local build mode)
|       |-- cayoCoco.ts         Real Cayo Coco content: rooms, services, rating, transport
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
|       |   |-- Rewards.tsx                 Digital VIP loyalty pass (stamps, QR, member number) + published offers
|       |   |-- FeatureVisuals.tsx         Live generic previews for all six platform feature cards
|       |   |-- DashboardVisuals.tsx     SVG chart, metric, donut, progress, table primitives
|       |   |-- DashboardAnalytics.tsx   Overview/report panels, range tabs, export helpers
|       |   |-- DashboardOverview.tsx    Overview page and digital hub manager
|       |   |-- DashboardManagers.tsx    Menu, orders (+ front-desk charge), bookings, inquiries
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
| `/` | Platform marketing page with device showcase, animated feature previews, flip-card “How it works” steps and templates |
| `/onboarding` | Create a business workspace from a template |
| `/dashboard/*` | Owner/staff workspace: overview, hub, menu & catalog, stock & supplies, orders, bookings, rooms & rates, inquiries, payments, Wi-Fi, promotions, feedback/loyalty, QR/NFC tags, reports, staff, settings |
| `/g/:slug` | Public guest hub; Cayo Coco account: `/g/cayo-coco-island-glamping` |
| `/master-admin` | Platform-wide administration |

Guest hub sub-routes are `menu`, `book`, `payments`, `wifi`, `rewards`, `feedback` and `contact`. On `go.merqato.digital` the same hub is served at `/:slug`.

## Build-stage access

`src/merqato/buildMode.ts` sets `BUILD_OPEN_ACCESS = true`. While true:

- The app opens directly into the browser-local workspace on the Cayo Coco account.
- No sign-in or live API call is required for the UI.
- Workspace edits persist in `localStorage` under `merqato-one-demo-v2`.
- The Worker API and its authentication remain intact; the build UI simply does not call them.

Set `BUILD_OPEN_ACCESS = false` to restore live sign-in and D1-backed workspaces.

## Owner workspace data model and analytics

- **One source of truth.** Orders carry line items with unit price, optional sample unit cost/category, payment method, payment status, order status, channel, room and refund fields. Payment ledger rows, KPIs, charts and exports are derived from those orders rather than stored twice.
- **Shared selector layer.** `dashboardData.ts` resolves the selected period (7/30/90 days), previous-period comparisons, revenue/profit series, category/product performance, room occupancy/ADR/RevPAR, guest repeat rates, stock value/restock suggestions and booking patterns. Every dashboard view and export reads the same selectors, so changing the date range recomputes all panels.
- **Palawan business time.** Reporting groups dates in UTC+8 using `businessTime.ts`; UTC timestamps near midnight are attributed to the correct local business day.
- **Working CRUD in build mode.** `WorkspaceContext.tsx` exposes `markOrderPaid`, `refundOrder`, `recordCharge` (front-desk charge with multiple lines), `saveRoomType` and `saveInventoryItem`, each with validation and browser-local persistence under `merqato-one-demo-v2`. Stored workspaces from earlier builds are replaced with the current sample dataset when rooms, stock or the sample order history are missing.
- **Exports.** Orders, bookings, payments, rooms, stock and analytics panels export CSV. Reports also build a multi-sheet Excel 2003 XML workbook (`Summary`, `Daily sales`, `Transactions`, `Products`, `Guests`, `Bookings`, `Rooms`, `Inventory`, recent scans) with no extra dependency.
- **Rooms & Rates and Stock & Supplies** are first-class dashboard sections, feeding overview occupancy, stock alerts and restock suggestions.
- **Sample provenance.** For the Cayo Coco account, room types, unit counts, nightly rates/costs, stock items, prices/costs, orders, payments, bookings, scans, loyalty and feedback are deterministic sample data anchored to the current date. Real resort identity, menu, services, contacts, Wi-Fi network name and password and imagery remain the official Cayo Coco content; sample transactions and sample feedback are labelled as sample throughout the UI.

The demo business publishes seven payment methods: Moretta Pay (for foreign guests), GCash, Maya and QR Ph (grouped into one choice), Bank transfer, PayPal and Cash at the resort. Real details (GCash/Maya account numbers, bank details, Moretta link, QR Ph images, PayPal link) are entered in the owner dashboard payment settings; incomplete methods are hidden from guests. The guest Payments page (`guestPaymentGroups` in `payments.ts`) groups the wallet methods into a single choice card, expands each selected group's method details, and a “Show payment instructions” step shows the verified instructions without storing payment data. Order confirmation adds an “Open payment options” link that carries the order reference and total as query parameters.

## Local development

```sh
npm install
npm run db:migrate        # local D1 schema (only needed for Worker API work)
npm run dev:worker        # Worker + local D1/R2 on http://127.0.0.1:8787
npm run dev               # Vite app on http://127.0.0.1:8080 (proxies /api)
```

To bind Vite to loopback only, run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx wrangler deploy --dry-run
```

Current baseline: typecheck passes, 10 test files / 47 tests pass, production build succeeds.

## Production deployment

`wrangler.toml` is configured for:

- Worker `merqato-one`
- D1 database `merqato-one` (`cefb7f65-0124-443a-b31c-bb17b4cb16c7`)
- R2 bucket `merqato-one-files`
- Custom domain `x.merqato.digital` (`workers_dev = true`)
- Static assets from `./dist`, SPA fallback, Worker first on `/api/*`

```sh
npm run deploy
npx wrangler d1 migrations apply merqato-one --remote
```

Set `MASTER_ADMIN_EMAILS` as a comma-separated list in the Worker environment (or a secret) when admin access is needed. Never commit API keys, `.dev.vars`, or customer data.

## Integration status

| Item | Status |
| --- | --- |
| Cayo Coco guest hub content, logo and images | Done (official resort website + supplied Booking logo); reviews section shows the real Google rating (4.3/5, 70 reviews) first, the Booking.com score breakdown second, and a branded Google review guide whose button opens Cayo Coco's verified Google review form (`placeid=ChIJ-Zrrz34XtzMRJPi68T3jlIk`), plus a scannable QR code and a separate private feedback form |
| Cayo Coco owner dashboard (analytics, reports, rooms, stock, payments ledger) | Done with deterministic sample transactional data; dates, costs, rates and stock are sample |
| Cayo Coco booking/order/feedback/content persistence | Browser-local sample workspace only while `BUILD_OPEN_ACCESS = true` |
| Worker API routes, auth, D1 schema | Implemented and covered by local API tests |
| Remote D1 | Schema migrated; no live business row seeded yet |
| R2 bucket | Configured in `wrangler.toml`; not used by build-stage UI |
| `MASTER_ADMIN_EMAILS` | Empty; set before using live master admin |
| Live sign-in | Implemented; bypassed while build mode is on |
| Cayo Coco Booking.com public review text | Not imported; only supplied score, category scores and reviewer names are shown |
| Wi-Fi | Official network `Cayo Coco Starlink` with the guest password supplied by the owner; the guest page offers copy buttons, a one-tap "Copy & connect" and a `WIFI:` join QR. Editable from the owner dashboard |

## Data notes

- Real resort facts come from `cayococoisland.com` and the Booking.com listing details: location, contacts, rooms, included meals, restaurant/bar/spa/tours, prices published by the resort, transfer guidance and guest rating.
- Only priced menu items are individually orderable (extra breakfast at PHP 300 each, with one complimentary breakfast included). Included full-board meals and bar drinks are displayed as included or "Ask at the bar" and cannot be ordered.
- Promotions, rewards, bookings, orders, feedback and loyalty entries are sample workspace data, with sample feedback explicitly labelled.
- The platform header/marketing page keep Palawan Collective branding and generic sample imagery; Cayo Coco's logo, photography and copy appear only inside the Cayo Coco account (its guest hub and owner workspace).
- The Rewards & Offers hub (`components/Rewards.tsx`) is a dark emerald-and-gold digital VIP loyalty pass: Cayo Coco logo, a member name / membership number / valid-until date derived deterministically from the featured sample loyalty member, ten stamp circles with earned vs. pending states (5 and 10 marked as milestones), the count “N / 10 stamps collected”, a QR code that opens the Rewards page on another device, and a clearly labelled sample notice in the build workspace. The pass states only mechanics the business actually controls — stamps are added at reception and reception confirms what a completed card unlocks — with no invented discounts, prices or reward promises. Below it are the resort's real published offers (all-inclusive stay, Mobula Divers reef dives, private beach dinner) rendered as editorial cards; inactive promotions are hidden and an honest empty state appears when none are published. The platform homepage “Promotions & rewards” card uses the generic live preview `RewardsFeatureVisual` (no client logo, name or photos).
- Dashboard overview KPI cards (`MetricCard` in `components/DashboardVisuals.tsx`) each pair the headline figure with a visual that matches the same ledger totals: the Revenue hero card (dark emerald with a gold botanical accent) shows a smoothed daily-revenue area sparkline, Gross profit shows a margin ring, Collected shows the collected-vs-outstanding split bar, and Orders shows daily order columns. Every visual carries an accessible label with its figures; the cards still expose the plain values and breakdowns when a metric has no chart. Overview totals reconcile with the daily revenue series (revenue and profit sums match, and orders equal billable orders plus cancelled), with Rooms-tonight ADR/RevPAR labelled as 30-day period figures so they are not confused with tonight's occupancy.
- Guest Wi-Fi (`WifiFlow` in `pages/GuestPage.tsx`) is a cream-and-emerald panel on the Cayo Coco theme: ripple Wi-Fi emblem, Playfair "Guest Wi-Fi" heading, network-name and password fields each with a Copy button, a dark emerald "Copy & connect" button that copies both values, and a "Scan to connect directly" QR that encodes the standard `WIFI:T:WPA;S:…;P:…;;` payload so a phone camera can join the network in one tap. The page also notes resort-wide Starlink coverage, links to reception and the Google Maps resort pin, and falls back to "Ask reception" (no QR) if a business has not published a password.
- All six platform feature cards on the marketing homepage use generic live HTML previews in `components/FeatureVisuals.tsx` (menus with table QR, order ticket + booking request, checkout with payment methods, guest Wi-Fi panel, VIP loyalty pass, Google review guide) instead of static images. The old feature photos in `public/images/merqato/features/` are no longer referenced by the homepage. Every preview uses generic "YOUR BUSINESS / YOUR KITCHEN" sample identity and sample amounts — never Cayo Coco logo, name, photos or Wi-Fi credentials — and the cards link to the Cayo Coco demo hub. Marketing motion (scroll reveal, ambient image drift, hover sheen/spotlight, template reveals, and 3D flip cards for the three “How it works” steps with animated UI previews on the back) is CSS-driven and disabled under `prefers-reduced-motion`; on desktop the steps flip on hover, on touch devices on tap, and via keyboard Enter/Space.
- The reviews experience (`components/Reviews.tsx`) uses only verified public data: Google Business Profile rating 4.3/5 from 70 reviews and the 7.8/10 Booking.com score from 42 stays with its category scores. It does not show invented quotes, the reviewer list, or 5-star claims on Cayo Coco. **Google is the primary review channel for every business and the final button opens Google, never Booking.com:** Cayo Coco ships with its verified Google review form link (`https://search.google.com/local/writereview?placeid=ChIJ-Zrrz34XtzMRJPi68T3jlIk`) derived from the Maps place ID. Any owner can paste a Google review link (`https://g.page/r/…/review`, a `writereview?placeid=…` link, or a Google Maps link containing a `place_id:ChIJ…`) in Dashboard → Settings → Google reviews; place links are converted to a one-tap review form link automatically. That guide also shows a scannable QR code (SVG, download from Settings) that opens the same link from another device. When no Google link is saved, the guide opens the saved Google Maps listing or a real Google Maps search for the business and says so. No fake on-site review form is shown — reviews are always submitted on Google's own form. No unverified review deep link is invented.
