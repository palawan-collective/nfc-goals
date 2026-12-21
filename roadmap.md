# MerQato One roadmap

## Done

- [x] Repository unpacked into a normal source tree (no zip), CI added
- [x] Multi-business owner workspaces and template onboarding
- [x] Guest destinations, menus, orders, bookings, payments and QR/NFC displays
- [x] Cloudflare Worker API and D1 database migration (local + remote ready)
- [x] Demo mode with mock data (`?demo=1`) covering the full UI without a backend

## In progress

- [ ] Overview interface: dashboard overview fed by real workspace endpoints
- [ ] Data endpoints hardening pass (validation, pagination, tests)

## Next

- [ ] Production deployment and domain routing (`go.merqato.digital`)
- [ ] Live tenant-isolation and invitation testing against the Worker
- [ ] Password reset / email verification
- [ ] Mark-paid payment confirmation flow (endpoint + UI)
- [ ] Staff removal / invitation resend & revoke
- [ ] Loyalty member creation endpoint
- [ ] Billing, plans and custom-domain support
