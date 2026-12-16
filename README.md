# Spot — *Plans, not posts.*

A hyperlocal activity & community app for **Hyderabad**: discover real-world activities nearby, RSVP, build recurring communities, and gather your people — **participation over passive scrolling**. The opposite of a doomscroll feed.

> Strategy & full product analysis: `~/.claude/plans/you-are-a-multi-agent-moonlit-harbor.md`

## Stack
- **Next.js 16** (App Router, Turbopack) · TypeScript · React 19
- **Tailwind CSS v4** — the *"Daylight"* design system (warm light theme, coral + turf-green, Bricolage Grotesque / Hanken Grotesk / Geist Mono)
- **MongoDB** (native driver) · **Framer Motion** · **MapLibre GL** (OSM tiles, no key)
- **Vitest** (unit) · **Playwright** (e2e/visual)

## Run it
```bash
# MongoDB must be running locally (mongodb://localhost:27017/spot)
pnpm install
pnpm seed     # seeds a living Hyderabad: Gachibowli to the Old City
pnpm dev      # http://localhost:3000
```
**Log in:** phone `9000000001`, OTP `123456` → signs in as the **founder** (Tarun, Gachibowli).
Any other number runs the full onboarding (phone → OTP → profile).

## What's here
- **Home** — local-first feed (Nearby default), live-vibes rail, "this week near you" ticket cards
- **Spots** (the wedge) — discover (filters + list/map), detail + **RSVP/waitlist/spots-left**, create (**specific time, category-aware defaults, recurrence, women-only**)
- **Groups** — permanent community pages, roster, schedule, join, chat
- **Vibes** — live local chat rooms (no virtual currency, ever)
- **Recaps · Scout · Chats · Profile · Safety** (report/block, women-only mode)
- **Founder Console** (`/founder`, founder-gated) — the control plane

## The control plane (config-driven, flag-flippable)
Everything ships in code; behavior is toggled from the Founder Console with **no deploy**:
- **Feature flags** (`src/lib/flags.ts`, 40 flags): wedge/social/safety **ON**; marketing/monetization/verticals/AI/i18n **OFF**. Hierarchical resolution: `user > cohort > neighborhood > city > global` + percentage rollout.
- **JSON config** (`src/config/*.json`): categories (21, broad), skill levels, filters, nav, copy — editable as JSON in the console, Zod-validated, versioned. Add a category → it appears app-wide, no code change.
- The **marketing/monetization layer** (business profiles, promoted spots, sponsored listings) is built but dark by default — flip `biz.profiles` / `ads.promotedSpots` to reveal it.

## Tests
```bash
pnpm test     # vitest: flag resolution, default-state table, config validation
pnpm build    # full typecheck (41 routes)
```

## Architecture notes
- `src/lib/` — `db` (Mongo singleton), `types`/`dto`, `collections`, `enrich` (DTO mappers), `flags`(+`-server`), `config`(+`-server`), `session`, `api` (route helpers), `geo`, `utils`.
- `src/app/(app)/` — authed app shell (bottom nav, user+flags context); `src/app/onboarding`, `src/app/founder` sit outside it.
- API routes are Node-runtime route handlers; client pages use SWR.
- Keep the project **out of iCloud-synced folders** (Desktop/Documents) or the file watcher can lose access mid-run.
