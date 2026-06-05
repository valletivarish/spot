# Spot for Business — role-gated business portal

**Date:** 2026-06-05
**Status:** Approved (user chose: portal model · approval-required · food-first-all-local; GST optional, quiet diner entry kept)

## Problem

The marketing suite was built, but the front door is still the old consumer flow:
any signed-in diner can hit `/business/new` and become a verified business owner in
**one tap** (`POST /api/businesses` sets `ownerId` + `verified:true` with no gate). The
listing screen reuses the **activity** taxonomy (Box Cricket, Football…), so for a
food-marketing product it looks unchanged. Diners and businesses share screens, and
there is no controlled, billable set of businesses.

## Decisions

1. **Role model — Spot for Business portal.** Same login, separate space. A diner
   becomes a business only by completing registration. The diner app stops exposing
   one-tap listing; it keeps a quiet "Own a business? Get started" link.
2. **Onboarding gate — approval required first.** Registration creates a `pending`
   business; it is invisible to diners and cannot spend money or go live until a
   founder approves it in the console.
3. **Scope — food-first, all local allowed.** Business taxonomy leads with food types
   (restaurant, café, pub/bar, cloud kitchen, bakery, QSR, fine dining, dessert,
   juice/tea/coffee, ice cream, food truck) then all-local (gym, salon, retail,
   clinic, other).
4. **GSTIN optional** (target users are newly-opened small businesses below the GST
   threshold). **Quiet diner entry kept** (owners are usually diners too).

## Data model (extend `Business` in `src/lib/types.ts`)

```
status: "pending" | "approved" | "rejected" | "suspended"   // replaces implicit verified:true
bizType: string            // BUSINESS_CATEGORIES id (the real classifier)
contactName?: string
contactPhone?: string
address?: string
gstin?: string
appliedAt?: Date
reviewedAt?: Date
reviewedBy?: Id
rejectionReason?: string
```

`BUSINESS_CATEGORIES` (code, not config — per the "keep it code only" rule) lives in
`src/lib/marketing.ts`: `{ id, label, group: "food" | "local", icon }`.

## Lifecycle / gating

- `POST /api/businesses` becomes **registration**: validates fields, creates
  `status:"pending"`, sets `ownerId`, pushes `"business"` into `user.roles`.
- `GET /api/businesses` (diner discovery) filters `status:"approved"`.
- Campaign go-live (`POST /api/businesses/[id]/campaigns`) and wallet spend require
  `status:"approved"` — otherwise 403 with an "under review" message; the cockpit shows
  a banner and disables launch.
- `GET /api/me/business` resolves the signed-in user's primary owned business (for
  portal routing + the diner "switch" affordance).

## Founder approval queue

- `GET /api/founder/businesses?status=` — list with owner + details.
- `POST /api/founder/businesses/[id]/review` — `{ action: "approve"|"reject"|"suspend", reason? }`.
- New **Businesses** tab in `/founder` with the pending queue and Approve / Reject / Suspend.

## Surfaces

- **Business portal** — `(business)` route group with its own shell + bottom nav
  (Cockpit · Campaigns · Customers · Growth · Profile) and a "Switch to Spot" link.
  - `/business/start` — landing ("Spot for Business").
  - `/business/start/register` — the food-first registration form.
  - Business dashboard renders pending/rejected/approved states; approved → existing
    `/business/[id]/marketing` cockpit.
- **Diner app** — remove the one-tap card from `(app)/business/page.tsx`; add a quiet
  footer link to `/business/start`. Cockpit shows the "under review" banner when not
  approved.

## Seed

Existing seeded businesses → `status:"approved"` (+ a food `bizType`). Add 2–3
`pending` demo businesses so the founder approval queue is non-empty on first open.

## Out of scope (kept as-is)

The single `biz.profiles` flag still gates the whole suite. Per-walk-in billing,
campaign fan-out, and the marketing modules (M3–M10) are unchanged; M6 attribution
spine resumes after this restructure lands.
