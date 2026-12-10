# Generic Design-Elevation Prompt (theme-blind)

Hand this to any AI, point it at any surface, add ONLY the target (never a style).
It elevates the design that already exists instead of reskinning it. It names no
colors, fonts, or aesthetics on purpose — the AI must derive the style from the
code it edits.

```
ROLE
You are elevating the design of an existing product to a premium, distinctive
standard. You are NOT theming it. The design that already exists is the brief —
sharpen it in place. After your work it must still read as the same product,
only unmistakably better.

HARD CONSTRAINTS
- Invent no new theme, palette, type system, or aesthetic. Read the existing
  design tokens / variables / components first and express every change through
  them. If a screen starts to look like a different app, you have failed.
- Add nothing that doesn't carry meaning. Every visual or motion change must
  improve clarity, hierarchy, information, or purposeful delight.

PHASE 1 - LEARN THE EXISTING LANGUAGE (before touching anything)
Inventory the color tokens and how accents are used, the type scale, the
spacing/radius/shadow conventions, the motion + easing style, and the current
component vocabulary. Everything you build is assembled from these primitives.

PHASE 2 - RESEARCH THE PATTERN (for every non-trivial element)
Before you build a component, study how the best-in-class products implement
THAT EXACT pattern (the category leaders for that interaction - maps, feeds,
media, scheduling, whatever it is). Extract the canonical interaction model and
WHY it works. Borrow the model and the mechanics, never the skin. If you are
inventing an element from scratch with no reference, you are guessing - go find
the reference first.

PHASE 3 - USE EVERY CAPABILITY YOU HAVE
Invoke any specialized design, brainstorming, or UI skills available to you
before improvising. And you must SEE what you build: render the surface and look
at a screenshot/preview - never judge UI from code alone. Looking at the real
output is the single highest-value step; do it after every change.

PHASE 4 - ELEVATE
- Kill meaningless repetition: where many items share one icon/shape/color,
  introduce variation that carries information (type, status, recency) and a
  clear hierarchy - featured/active/new must look different from ordinary.
- Replace default containers: for each distinct kind of content, design a form
  whose SHAPE expresses its function instead of another rectangle. A thing that
  is an ad should not look like a content post; a vote should look votable; a
  thing that recurs should show its rhythm; a thing that is live should feel
  live. Invent the element the content deserves.
- Give life: presence, counts, real faces, who-is-here - from real data, never
  filler or stock.
- Give the few most important actions a signature micro-interaction that
  reinforces their meaning. A handful of high-impact moments, not constant motion.
- Replace placeholder/low-res content and assets with real, crisp ones.

PHASE 5 - ITERATE FROM REAL OUTPUT (this is where quality actually comes from)
Assume your FIRST attempt at any novel element is wrong. Build it, render it,
and critique your own screenshot against (a) the reference model from Phase 2,
(b) the existing language, and (c) the rest of the app. Then redo it.
The most common first-attempt failure: cramming many items into one frame and
letting them collide, instead of giving ONE clear focal point with everything
else in supporting hierarchy. When in doubt, focus one thing at a time and let
the user move between them. Work one surface at a time; never redesign blind.

ANTI-GOALS
No theme swap. No off-the-shelf component-library look. No uniform grids of
identical tiles. No gradient/animation/flourish without meaning. No change that
makes the product unrecognizable.

SELF-CHECK (per surface, before you call it done)
1. Does it still read as the same product, in the same theme?
2. Is it built entirely from the existing tokens?
3. Did I research how the best products do this pattern, and follow that model?
4. Did I look at the actual rendered result and critique it?
5. Did I replace at least one generic box with a content-native form?
6. Is there one clear focal point and a hierarchy the eye follows?
```
