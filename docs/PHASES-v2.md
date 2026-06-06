# Spot v2 - phased rebuild

Built from scratch after the v1 app was archived (git branch `archive/v1-full`,
fully recoverable). New cinematic warm-dark design; two distinct worlds (Dating,
Friends) on one account. Each phase: build -> verify on :3001 -> commit. No
manual approval between phases.

Design rules carried forward: no emoji (SVG glyphs only), no em dashes. Photos
come from a portrait service as a stand-in until uploads exist. All people data
(names, ages, neighborhoods, interests, bios, city) is real, from the database,
never hardcoded in the UI.

Two worlds, two themes, deliberately NOT similar:
- Dating = night. Dark, cinematic, ember/rose, serif-forward, moody.
- Friends = day. Light, fresh, airy, mint-forward, social, energetic.

After every phase: open it on :3001 and judge it as a customer would, including
the micro-interactions, animation and motion, not just whether it renders.

## Phase 0 - Design system & foundation  [DONE]
Warm-espresso dark tokens, Fraunces serif + Instrument Sans, globals, root shell,
gender-aware portrait helper.

## Phase 1 - Entry & dual-world routing  [DONE]
Entry "two doors" screen (Dating rose / Friends mint); mode set + route; dating
shell + bottom nav; friends shell.

## Phase 2 - Dating world, core  [DONE]
Full-bleed swipe deck (drag physics, LIKE/NOPE overlays), discover API, like/pass
with reciprocity -> match, "It's a match" moment, matches grid, dating profile
editor (bio / age / show-me). Gender-correct photos.

## Phase 3 - Messaging  [NEXT]
Conversations model; start a chat from a match and from Friends "Say hi"; chat
list; chat thread (accent per world). Wire the current dead-ends.

## Phase 4 - Friends world, depth
Friends bottom nav (Home / People / Plans / Chats); plans this week; groups to
join; a person detail sheet. Make Friends as complete as Dating.

## Phase 5 - Onboarding & auth
Phone/OTP login stub; first-run world choice at entry; capture interests + age +
show-me + a photo; replace the dev-login shortcut with a real session.

## Phase 6 - Profile, settings, safety
Unified profile, settings, report / block, switch worlds, sign out.

## Phase 7 - Seed, polish & hardening  [DONE]
Production build PASS (every route compiles, type-check clean), unit tests 13/13,
route sweep 18 pages + 10 APIs all 200, unauth API 401 (entry gate holds). Fixed
5 real type errors surfaced by the build (User.blockedIds field; MongoDB driver
$pull/$push/$addToSet typings on array fields).

---

## v2 is complete

Spot v2, rebuilt from scratch: a logged-in person picks one of two worlds.
- Dating (night): full-bleed swipe deck, like/pass, match moment, themed chat.
- Friends (day): the full original Spot - home feed, plans (RSVP + create), groups
  (join), vibe rooms, recaps, scout, chats, profile.
- One account, real phone/OTP onboarding, live GPS location (OSM neighborhood),
  block/report + settings.
- Spot Ads: geo-targeted, in-feed + top banner on every surface, CPC billed to the
  business wallet (diners never pay), business-create -> founder-approve loop.

Old v1 archived at git branch archive/v1-full.
