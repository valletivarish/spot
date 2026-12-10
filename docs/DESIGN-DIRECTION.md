# Spot design direction (round 2: alive, premium, unmistakably Spot)

Every screen agent follows this. It replaces "white rounded card for everything".

## Direction

- **Product:** Spot puts the plans, live rooms and people in your neighbourhood in front of you, so tonight you actually go out (and, on the Dating side, meet someone).
- **Character:** neighbourly, buzzing, warm at dusk.
- **World:** a Hyderabad / Bengaluru neighbourhood after 6 pm: floodlit box-cricket turf, chai stalls, cafe windows, rooftop evenings.
- **Moments (where the richness goes):**
  1. The **Up next hero** on Home: a dark block (`bg-hero`, white text) with the next plan, a live countdown and a ring of faces.
  2. **Photo-led plan cards**: the photo *is* the card, faces sit on the photo.
  3. **Live presence**: rooms and plans that are happening now pulse, counts tick.
- **Signature:** time is always visible. Every plan, session and room shows a `WhenChip` ("Live now" with a pulsing dot, "Starts in 40 min", "Tonight 8 pm", "Sat 6 am"). The pulsing `LiveDot` is used only for things that are actually live.

## Shared parts (already built, use them, do not re-create locally)

- `src/components/ui.tsx`: `Tick` (rolling number), `LiveDot`, `Avatars` (overlapping faces + "+N"), `WhenChip`, `SectionHeader`.
- `src/lib/when.ts`: `whenLabel`, `dayBucket`, `groupByDay` (tested).
- `src/components/Skeleton.tsx`: `Skeleton`, `CardSkeleton`, `ListSkeleton`.
- `src/lib/covers.ts` (being added): `coverFor(category, seed)` and `businessPhotoFor(category, seed)` return curated real photos. Replace every `picsum.photos` usage you own with these.
- CSS (globals.css): `.press`, `.lift`, `.stagger`, `.rise`, `.pop-in`, `.skeleton`, `.pulse-ring`, `.no-bar`. Tokens: `bg-hero` (deep green-black #0f1a14, Friends world dark block), `mint/mint-deep/mint-soft`, `rose/ember`, `surface/surface-2`, `ink/ink-soft/ink-faint`, `line`. Shadows `--shadow-card/pop/mint/rose`.
- Fonts: Fraunces (`font-display`) for titles, big and confident (screen titles 30-36px, card titles 18-22px); Instrument Sans for everything else. Weights 400-600 only. Sentence case, no uppercase tracked labels, no exclamation marks, no emoji in UI.

## Shapes per content type (the shape says what the thing is)

| Content | Shape |
| --- | --- |
| Plan | Photo card `aspect-[16/10] rounded-[28px] overflow-hidden`, gradient scrim `from-black/70 via-black/10 to-transparent`, `WhenChip` top-left, faces (`Avatars` with `ring-black/30`) + "N going" bottom-left on the photo. Title in Fraunces 20px below the photo, venue + spots left on one muted line. Capacity bar only when nearly full. |
| Up next (Home) | `bg-hero text-white rounded-[28px] p-5`: label "Up next", plan title (Fraunces 26-28px), venue, big countdown (`tnum`, h / m units small), faces ring, primary mint pill + secondary `bg-white/10` pill. |
| Group | Cover photo banner fading into the card, name, member faces, and the **rhythm**: weekday dots (M T W T F S S) with the meeting days filled mint, plus "Next: Sun 8 am, 8 going". |
| Live room (vibe) | Mint-tinted tile (`bg-mint-soft`) not a white card: `LiveDot` + "N here" (Tick), stacked faces, topic in Fraunces. The busiest room is a larger featured tile. |
| Person | Portrait `aspect-[3/4] rounded-3xl` photo with name + neighbourhood on a scrim, shared-interest chip in glass (`bg-white/20 backdrop-blur`). |
| Post | White card stays (it is text content), but author row with face, and photos full-width inside. |
| Ad | Native shape of the slot it sits in, quiet "Sponsored" text label, never louder than real content. At most one ad block per screen viewport. |

## Rules

- One dark `bg-hero` block per screen at most; everything else light. Dating keeps its dark espresso world.
- Real photos and real faces on every card that represents a place, plan, group or person. No random stock.
- Horizontal rails: `snap-x snap-mandatory`, cards ~78% width so the next one peeks, `no-bar`, `-mx-4 px-4`.
- Screen title area: Fraunces 32-34px, one-line context under it in ink-soft ("Sitaphalmandi · 6 plans tonight").
- Empty states: an icon tile, a one-line reason and one action. No floating or looping decoration.
- Motion: existing system. Entrances via `.stagger` or `.rise`; numbers via `Tick`; countdowns update every second (`setInterval` cleared on unmount, paused when `document.hidden`). Respect `useReducedMotion`.
- Bottom navigation is fixed in `src/app/meet/layout.tsx` (Home, Plans, +, Nearby, Inbox). Do not add page-level bottom padding beyond what the layout's `pb-28` gives, and never add fixed bars above the tab bar.
- Accessibility: tap targets 40px+, `aria-label` on icon-only buttons, visible focus.
