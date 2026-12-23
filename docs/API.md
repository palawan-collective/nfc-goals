# MerQato One API map

Base URL: same origin as the site (`/api`). All responses are JSON.
Auth is a company-issued `merqato_session` cookie set by the signup/signin
endpoints. “Member” means the signed-in user belongs to the business in
question (checked server-side per endpoint). Frontend wrapper for all of
these: `src/merqato/live.ts`.

With the variable `NO_LOGIN=true`, which `npm run dev:worker` sets, nobody signs in:
every request counts as a master admin, and the user in the answers has `noLogin: true`.

## Auth & session

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | — | `{ ok: true }` |
| `GET /api/session` | cookie | Current user or `null` |
| `GET /api/open/{key}` | — | A link that signs in by itself: sets the cookie and goes to `/dashboard`. `npm run load:cayo-coco` makes the key |
| `POST /api/auth/signup` | — | Create account `{ name, email, password }`, sets cookie |
| `POST /api/auth/signin` | — | Sign in `{ email, password }`, sets cookie |
| `POST /api/auth/signout` | cookie | Deletes session, clears cookie |
| `GET /api/slug-available?slug=` | — | `{ available: boolean }` |

## Public guest endpoints (no auth, published businesses only)

| Method & path | Purpose |
| --- | --- |
| `GET /api/public/{slug}` | Public workspace: business with its `guestInfo`, menu without costs, rooms without units, rates and costs, promotions, enabled payment methods. A draft answers its own signed-in team and master admins; everyone else gets `{ data: null }` |
| `POST /api/orders` | Create order `{ businessId, input: { customerName, customerPhone, items[], paymentMethod } }` — prices/total computed server-side from the catalogue |
| `POST /api/orders/{id}/payment-verification` | Submit `{ reference, note }` → order becomes `pending_verification` |
| `POST /api/bookings` | Create booking request |
| `POST /api/feedback` | Create private feedback |
| `POST /api/scans` | Record QR/NFC scan `{ businessId, tagKey?, source }` |
| `GET /api/files/{business}/{file}` | A photo a business uploaded |

## Owner workspace (auth + membership)

| Method & path | Permission | Purpose |
| --- | --- | --- |
| `GET /api/owner?business={id}&invite={token}` | signed in | Workspace for one of my businesses (claims `invite` token when present) |
| `GET /api/activity?business={id}` | member | `{ orders, bookings, feedback }`: when the newest of each came in, or `null`. An open dashboard asks this every 10 seconds |
| `POST /api/files?business={id}` | member | Store a photo sent as the request body (JPEG, PNG or WebP, up to 5 MB) → `{ url }` |
| `POST /api/businesses` | signed in | Create business (+ optional payment methods in same batch) |
| `PUT /api/businesses/{id}` | `business:edit` | Update business profile/settings |
| `PUT /api/businesses/{id}/payment-methods` | `payments:edit` | Replace all payment methods |
| `PUT /api/menu/{id}` | `menu:edit` | Create/update one menu item (id in body) |
| `PATCH /api/orders/{id}/status` | `orders:manage` | `pending → confirmed → preparing → ready → completed/cancelled` |
| `POST /api/charges` | `orders:manage` | Record a front-desk charge `{ businessId, input }` |
| `POST /api/orders/{id}/mark-paid` | `orders:manage` | Mark an order paid `{ reference? }`; refused if cancelled or refunded |
| `POST /api/orders/{id}/refund` | `orders:manage` | Refund a paid order in full and cancel it (records it only; no money is moved) |
| `PATCH /api/bookings/{id}/status` | `bookings:manage` | `pending → confirmed/completed/cancelled` |
| `PATCH /api/feedback/{id}/status` | `feedback:manage` | `new → read → replied` |
| `PUT /api/inventory/{id}` | `business:edit` | Create/update a stock item |
| `PUT /api/rooms/{id}` | `business:edit` | Create/update a room type: what guests read (`description`, `imageUrl`, `highlight`, `details`) and `units`, `nightlyRate`, `nightlyCost` |
| `PUT /api/promotions/{id}` | `promotions:manage` | Create/update promotion |
| `PUT /api/tags/{id}` | `tags:manage` | Create/update QR/NFC tag |
| `POST /api/invitations` | `staff:invite` | Invite staff → `{ member, token }` (token is the shareable link; no email is sent) |
| `POST /api/invitations/claim` | signed in | Claim invite `{ token }` for the signed-in email |
| `PUT /api/loyalty/{id}` | `loyalty:manage` | Add a loyalty member or change its name, phone and `active`; 409 when the phone number already has a card |
| `PATCH /api/loyalty/{id}` | `loyalty:manage` | Set loyalty stamps |

Workspace owners (role `owner`) and master admins bypass the per-permission
checks. Cross-business IDs are rejected (e.g. a menu item id that belongs to
another business returns 403).

## Master admin (auth + master only)

| Method & path | Purpose |
| --- | --- |
| `GET /api/master` | All businesses + templates |
| `GET /api/master/operations` | All QR tags, latest 100 orders, support tickets |
| `PUT /api/templates/{id}` | Create/update a template |
| `PUT /api/hosting` | Save platform hosting settings |
| `PATCH /api/support/{id}` | Update support ticket status |

`POST /api/support` (any signed-in user) creates a support ticket.

## Demo mode

Anything with `?demo=1` runs entirely in the browser on the mock dataset in
`src/merqato/demo.ts` (state in `localStorage`, key `merqato-one-demo-v3`).
Demo mode never calls the API; the same UI components render both modes.
