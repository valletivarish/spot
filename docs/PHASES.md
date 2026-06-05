# Spot - phased build record

Built phase by phase, each on a feature branch (build -> tsc + tests -> verify on
:3001 -> merge to build/spot-v1). Real browser references drove the design.

## Phase 0 - Foundation
- Fixed the "Today shows Saturday" bug: real IST calendar windows for the Plans
  time filter (Today = rest of today, Weekend = actual Sat+Sun) instead of a
  rolling 24h window.
- `scripts/refresh-demo-dates.ts`: non-destructive, repeatable demo-date refresh
  so the seeded world never goes stale (no re-seed, no session wipe).

## Phase 1 - Global design interface (the shared language)
The premium base both modes inherit, within the no-gradient / no-emoji rules:
- Motion tokens (`--ease-out`, `--ease-spring`), `.press` tactile feedback,
  native mobile feel (tap-highlight removed, smooth scroll), premium
  focus/selection rings, balanced headings, `.tnum` figures, `--shadow-coral`.
- Coral-lift Button, ping-motif EmptyState (location-ping rings), tactile AppHeader.

## Phase 2 - Friends / Meet (premium)
- Plans: premium empty state + Luma-style filter declutter (a Filters sheet).
- Meet-people set: #1 discovery with "why you match", #2 welcoming-plans filter +
  social proof, #3 waves (accept-gated intros, no cold DMs), #4 "people you've met"
  (co-attendance graph).

## Phase 3 - Dating mode (full, separate interface)
- Chosen via a mode switch; same account + people graph, its own rose-accented
  shell + nav. Discover card stack (like/pass), "it's a match", Matches, dating
  profile editor (bio/age/seeking). A "like" reuses the wave->match spine.
- DM unification: DM/match chats now render in the existing chat UI (keyed
  `dm_<id>` on the shared message store) - also fixed a latent waves bug.

## Phase 4 - Spot Ads (production, flag-OFF)
Hyperlocal CPC advertising, dark behind one flag (`ads.enabled`), single-click on:
- Ad + AdEvent model; geo-matched feed; CPC click billing off the wallet with
  auto-pause; business Ads manager; consumer SponsoredCard; founder ad-review.
- Loop: business submits (pending) -> founder approves (active) -> nearby users
  see it -> a tap bills the wallet. Verified: a click debited Rs 5.

## Phase 5 - Hardening (verification)
- Production build: PASS (every route compiles, both modes + business + founder).
- Type-check: PASS. Unit tests: 13/13. Route health: 18 routes 200, unauth 307.

## How modes + monetization are gated
- Login mode (`user.mode`): meet (default) or dating.
- `biz.profiles`: the whole Spot-for-Business / marketing suite.
- `ads.enabled`: the Spot Ads CPC engine. Off until there are users.
