# Spot — Acquisition & Retention Backlog

> **Owner:** Product + Growth
> **Scope:** Features that drive *new-user acquisition* and *repeat-user retention*, built on the existing Next.js / MongoDB stack.
> **Ground rule (from strategy doc §11):** every feature must move at least one of — *show up to an activity more often*, *keep a group together longer*, *grow supply*, *increase neighborhood density*. If it doesn't, it's not here.
> **Already built (do not re-propose):** auth+OTP, GPS onboarding, local-first feed, Spots (discover/RSVP/waitlist/create/recurrence/women-only), Groups, Vibes, Recaps, Scout, Chats, Profile+reputation, Safety, Founder Console (40 flags), flag-gated marketing layer. Items below are **net-new** or explicit **enhancements** to those.

Legend — **Effort:** S ≤1wk · M 1–3wk · L 3–8wk. **Priority:** NOW (ship next) · NEXT (this quarter) · LATER (post-density).

---

## 1. Top 12 Acquisition + Retention Features

### 1. Bring-a-Friend RSVP ("+1") with auto-invite card
**What:** On any RSVP, a "+1 a friend" action that takes a phone contact / share target and pre-fills a guest slot the friend claims via deep link.
**Growth mechanic:** Viral loop (direct invite seed) + activation (a friend's first action is a real RSVP, not a cold signup).
**Why it gets/keeps customers:** The #1 reason people skip activities is "no one I know is going." Letting a member drag a friend in solves the loneliness barrier *and* every +1 is a warm install. Compounds: each game with 4 attendees can mint 4 invites.
**Effort:** S · **Priority:** NOW

### 2. WhatsApp Share Card for Spots & Groups (rich OG preview)
**What:** Every Spot and Group has a deep link that renders a rich card (cover, title, venue, time, distance, "X going / Y spots left") when pasted into WhatsApp/Instagram. One-tap "Share to WhatsApp" on the detail screen.
**Growth mechanic:** Viral loop in India's default distribution channel — "replace the planning, keep the chitchat" (strategy §3.7).
**Why it gets/keeps customers:** Hosts already paste plans into WhatsApp groups; today that paste is plain text that leaks. A rich card with live spots-left turns existing WhatsApp coordination into an install funnel we own. PepChat has no permanent shareable surface to compete (their content expires in 30 days).
**Effort:** S · **Priority:** NOW

### 3. Reminder & Confirm Ladder (24h → 2h → night-before host confirm)
**What:** Push ladder on every RSVP: 24h-before reminder, 2h-before with venue map + meeting-point pin, and a night-before "Game still on?" prompt to the host that broadcasts confirm/cancel to all attendees.
**Growth mechanic:** Retention hook (habit-loop trigger) + trust (kills silent cancellation).
**Why it gets/keeps customers:** This is the core habit loop (strategy §2.6). The night-before host confirm directly attacks the "one person flakes, group collapses" death spiral that kills every WhatsApp group. Showing up reliably is what turns a curious installer into a weekly regular.
**Effort:** M (S if reminder infra exists; the host-confirm broadcast is the new part) · **Priority:** NOW

### 4. First-Week Activation Engine (guided "join 1 in 7 days")
**What:** A server-driven post-onboarding state machine that walks a brand-new user to their first attended Spot in 7 days: detect interests+skill+neighborhood → surface 3 joinable Spots this week → nudge RSVP → send reminders → post-event "rate the vibe." Tracked as a cohort metric in Founder Console.
**Growth mechanic:** Activation (the only number that matters: % attending ≥1 in week 1, ≥4 in 28 days — strategy §2.7).
**Why it gets/keeps customers:** Acquisition is wasted if the new user never attends. This is the single highest-leverage retention investment: it converts an install into the first real-world repeat-exposure event that creates habit. See activation checklist (§3).
**Effort:** M · **Priority:** NOW

### 5. Recurring-Group Habit Loop ("Your usual is filling up")
**What:** Enhancement to existing Groups: a weekly auto-generated next-occurrence Spot from the recurrence rule + a Friday push to all members ("Your Sunday 8am is 8/12 — you in?") + one-tap re-RSVP. Surface a 4-week schedule on the group page.
**Growth mechanic:** Retention hook (the strongest loop — recurring habit + anticipation) + network effect (group survival).
**Why it gets/keeps customers:** Recurrence is the structural moat PepChat *cannot* ship without a data-model rewrite (strategy §3.11). A user who re-RSVPs to "their Tuesday badminton" 6 weeks running is retained for life; the group becomes their reason to keep the app. Anchors groups, not one-off events.
**Effort:** M · **Priority:** NOW

### 6. No-Show Accountability (attendance %, soft streak-protect, host-visible)
**What:** Track attended vs RSVP'd (host one-tap "who showed" at check-in). Surface a private attendance % on profile, organizer-visible reliability badge, and soft warnings ("you've missed 3 — your spot may go to the waitlist next time"). No money, no public shaming.
**Growth mechanic:** Trust + retention (reputation scaffolding).
**Why it gets/keeps customers:** No-shows are the #1 churn driver across Playo/Meetup reviews (strategy §4.1). A reliability signal lets hosts trust strangers and protects the people who *do* show up from wasted Saturdays — the experience that makes them come back. Cheap precursor to refundable deposits (deferred to LATER).
**Effort:** M · **Priority:** NEXT

### 7. Group Invite Links + Founding-Member Seeding
**What:** Permanent, preview-rich group invite deep links; plus a "founding member" badge for the first N joiners of any new group and an empty-state that shows "12 badminton players within 2km — invite them" instead of a blank screen.
**Growth mechanic:** Viral loop (group-formation) + activation (never show emptiness) + trust (social proof).
**Why it gets/keeps customers:** Groups are the retention unit. Letting a host bulk-migrate their existing WhatsApp crew via one link is how we absorb (not fight) WhatsApp (strategy §7.3). Founding-member status gives early users identity equity that makes them defend and grow the group.
**Effort:** M · **Priority:** NEXT

### 8. Streaks & Place-Based Identity Badges
**What:** "X weeks in a row" streak per group, plus identity badges (Regular, Founding Member, Captain, Verified, "HSR local"). Surfaced on profile and group leaderboards.
**Growth mechanic:** Retention hook (loss-aversion streak) + brand (identity-by-doing).
**Why it gets/keeps customers:** People take pride in being "a Koramangala regular" (strategy §2.8). Streaks create a small loss-aversion cost to skipping; badges turn attendance into status. Both are near-zero marginal cost and compound emotional moat. Deliberately *no virtual currency* — status, not coins.
**Effort:** M · **Priority:** NEXT

### 9. Social Proof on Every Card ("Rahul + 3 you've met are going")
**What:** Enrich Spot/Group cards with overlap signals: people-you've-played-with going, "47 did this last week," host name + rating + #events run + attendance %. Replaces the trust-free PepChat card (icon + distance + "X going").
**Growth mechanic:** Trust + retention (FOMO + familiarity).
**Why it gets/keeps customers:** A stranger deciding whether to show at a stadium has *zero* signal on PepChat's cards (strategy §3.11 obs #10). Showing host reputation + people-overlap removes the fear-of-strangers barrier (the #1 adoption blocker, §2.3) and the "people I've met" line creates the repeat-encounter pull that forms friendships.
**Effort:** M · **Priority:** NEXT

### 10. Host Toolkit (duplicate plan, co-hosts, fill alerts, health)
**What:** One-tap "repeat last plan," co-host roles, a host dashboard (fill rate, member retention, who's recurring), and "your Spot has 2 spots left / is under-filled" nudges so hosts can rally.
**Growth mechanic:** Supply (reduces organizer burnout) + network effect.
**Why it gets/keeps customers:** Supply is the binding constraint; organizer burnout kills every Meetup/FB group (strategy §4.1). If creating *next week's* game is one tap, hosts keep the rhythm going — and every active host is the gravitational center for 8–12 retained attendees. This is a depth moat PepChat hasn't built.
**Effort:** M · **Priority:** NEXT

### 11. Calendar Export + Smart Notification Digest
**What:** iCal/Google "add to calendar" on every RSVP; plus granular per-group notification controls, default quiet hours (10pm–8am), and a single daily digest instead of per-event blasts.
**Growth mechanic:** Retention hook (stickiness + anti-fatigue).
**Why it gets/keeps customers:** Calendar export is trivial and hugely sticky — once a weekly game is on someone's Google Calendar, the app is in their life without opening it (strategy §6.2 high-impact/low-effort). The digest prevents the notification-overload churn that kills WhatsApp/Discord-style apps (§4.1). Together they keep the app *useful* without being noisy.
**Effort:** S · **Priority:** NOW

### 12. Year-in-Review + Group Anniversary Recaps ("Spot Wrapped")
**What:** Auto-generated per-user and per-group recap cards (games played, streaks, people met, top venue, "your most-played teammate") with one-tap share. Surface group anniversaries as celebratory moments. Builds on existing Recaps.
**Growth mechanic:** Viral loop (shareable identity content) + retention (nostalgia/belonging).
**Why it gets/keeps customers:** A Spotify-Wrapped-style annual moment is a proven late-year viral driver (strategy §7.7) and a strong re-engagement hook for lapsed users. Unlike a generic feed post, it's *earned* content that reinforces "showing up > posting" — and every share is brand exposure tied to real local activity.
**Effort:** L (start with a static template; M for the first cut) · **Priority:** LATER

---

### Priority rollup

| Priority | Features |
|---|---|
| **NOW** | 1 +1 RSVP · 2 WhatsApp share card · 3 Reminder/confirm ladder · 4 First-week activation engine · 5 Recurring-group loop · 11 Calendar + digest |
| **NEXT** | 6 No-show accountability · 7 Group invite + founding members · 8 Streaks & badges · 9 Social proof cards · 10 Host toolkit |
| **LATER** | 12 Spot Wrapped (post-density; needs history to be meaningful) |

---

## 2. Adopt from PepChat (Improved)

Concrete UI/feature ideas observed in the screenshots, and how Spot does them better — **no virtual currency** anywhere.

1. **The 4-step IRL create wizard is genuinely tight** (map pin → title → headcount → date/access). *Adopt the brevity.* **Improve:** their step 2 hard-codes headcount to **4** and step 3 offers only **Morning/Afternoon/Evening** over "next 14 days." Spot's create flow already has specific time + recurrence + category-aware defaults — keep that lead, and match their ≤4-tap *feel* so we're not slower despite being deeper. Also: their entry step shows **"Free / PEP Coins"** mid-create — never interrupt creation with monetization. Ours stays clean.

2. **Map ↔ list toggle with distance on every card** (their IRL "Nearby" tab). *Adopt directly* — we already have MapLibre. **Improve:** their cards show "11.3 km / 12.8 / 13.8 km" while *calling themselves hyperlocal*. Lead with a real 3km radius so distance is a *feature*, not an embarrassment; make 13km feel as wrong as it is.

3. **Profile completion meter (the "40% — Complete Profile" card).** *Adopt the gamified meter* — it's a proven onboarding hook. **Improve:** PepChat asks for **"Profession, Bio, Interests"** (LinkedIn confusion). Spot's meter should require the four fields that actually drive matching: **sports played + skill level + neighborhood + availability**. This also fuels the first-week activation engine (§3).

4. **Avatar stack + "X going" social proof on cards.** *Adopt the avatar pile* — it reads instantly. **Improve:** PepChat's card stops at headcount and has *no trust info*. Add host name + rating + "people you've met" overlap (feature #9). A pile of strangers is intimidating; a pile that includes someone you've played with is inviting.

5. **Default cover art per category** (their clapper/coffee/racket tiles). *Adopt as a fallback* so the list is never blank. **Improve:** their list is a wall of identical default icons (low tap-through). Make a venue or host photo soft-required; auto-pull venue partner photos when missing for visual variety.

6. **Bilingual native-script map labels (English + Telugu).** *Adopt* as a genuine cultural-fit win — render Kannada/Tamil/Marathi natively on maps and category labels for tier-1 cities. Cheap trust.

### Do NOT copy (anti-patterns confirmed in screenshots)
- **PEP Coins / any virtual currency** — wrong-order onboarding, interrupts the create flow. If anti-flake is needed later, use refundable INR deposits (LATER), not an economy.
- **AI concierge as primary discovery** — their "Pep" returns profiles at **"0.0km" with empty avatars** on first use, destroying trust in the first 60 seconds. If our radius is real we don't need to fake density. (Scout stays a *helper*, not the discovery surface.)
- **Public Twitter-style feed at launch** — their Trending tab's first impression is an **IPL ticket scalper** and a **GitHub repo plug**. Keep Spot's home local-first; never default to a global "trending" wall.
- **30-day content expiry** — kills SEO/permanence. Spot's group pages stay permanent and indexable.
- **City-string onboarding** ("Search your city") — performative geo. Spot's GPS-required onboarding is the architectural difference; don't regress it.

---

## 3. First-Week Activation Checklist

The 3–4 things a brand-new user **must** experience in 7 days to become a repeat user. (This is the spec for feature #4. Instrument each as a funnel step in Founder Console; the north-star is *% attending ≥1 activity in week 1*.)

1. **Day 0 — Set up for matching, not for LinkedIn.** Within onboarding, capture the four fields that make discovery non-empty: **sport(s) + skill level + home neighborhood (GPS) + availability windows.** Show the completion meter. *Success: profile complete enough to surface ≥3 relevant Spots within 3km this week.*

2. **Day 0–1 — See a full, local, this-week feed (never emptiness).** Land on a local-first home showing **3+ joinable Spots within 7 days**, each with social proof (host rating, "X going," any people-overlap). If supply is thin, auto-expand radius and/or show "12 players near you" — never a blank screen. *Success: user views ≥3 Spot details.*

3. **Day 1–6 — RSVP to one Spot (ideally with a +1).** Get the user to a single confirmed RSVP, prompted by the activation nudge and offered a "bring a friend" option. *Success: ≥1 confirmed RSVP. Bonus: a +1 invite sent (acquisition loop fires).*

4. **Day 2–7 — Actually show up, then close the loop.** Reminder ladder (24h/2h + meeting-point pin) gets them to the venue; immediately after, prompt **"rate the vibe" + add a recap photo**, and surface **"join the recurring group / see it again next week."** *Success: 1 attended activity + either a group join or a re-RSVP intent — the start of the recurring habit loop (feature #5).*

> **Why this is the whole game:** repeated real-world exposure to the same people is what creates friendship and habit (strategy §2.6, §2.7). A user who completes all four steps has met people, has a reason to return next week, and has likely pulled in a friend. Everything in §1 exists to make these four steps happen reliably.

---

## 4. Build Notes (existing stack)

- **All new features ship flag-gated** via the existing Founder Console pattern (40 flags + JSON config). Default-on for the HSR/Koramangala launch cohort, off elsewhere.
- **Reuse what's built:** +1 RSVP and waitlist auto-promotion extend the existing RSVP/waitlist model; share cards reuse Next.js OG-image generation + deep links; recurring-group loop reads the existing recurrence rule; Spot Wrapped builds on Recaps; social-proof cards read existing reputation/attendance data.
- **New data the backlog introduces:** attendance ledger (RSVP'd vs showed), streak counters per (user, group), invite-attribution on deep links, and an activation-funnel cohort table. All MongoDB-native, no schema migrations beyond additive collections/fields.
- **No new infra required for NOW items** beyond push (already present for reminders) and OG-image rendering.
