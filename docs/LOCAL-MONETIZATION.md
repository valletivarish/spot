# Spot Local — Monetization Model (founder roundtable decision)

> Decided by a 6-role roundtable (Product Owner, Customer, CEO, Founder, Co-founder/Growth, Digital-Marketing Strategist) + facilitator synthesis. Build code-only, gated by the single `biz.profiles` (Local market) flag.


## One-line
Spot Local becomes a pay-per-walk-in local ads engine: a business loads a prepaid wallet, posts one time-boxed offer that rides the Feed/Local map to nearby interest-matched users, and is charged a flat fee ONLY when a customer redeems a one-time code the staff confirms in-app — no subscriptions, no listing fee, customers never pay.


## Model
Performance-based hyperlocal advertising, settled on verified real-world visits (CPA / pay-per-redemption). DECISION: kill the flat ₹999/₹2,999 subscription and the "claim this listing" button entirely. Ship exactly ONE paid product first — the Boosted Offer on pure pay-per-redemption — funded by a prepaid business wallet. The unit of value is a verified walk-in: a customer claims an offer, gets a one-time code, the shop staff taps it as redeemed, and only then is a flat fee deducted from the wallet. No redemption, no charge. Reach Boost (CPM, push to more nearby users) and Spotlight (top-of-Local placement) are deferred upsells that unlock only after one neighborhood proves the redemption loop and there is enough density for impressions/auctions to be honest. This is the near-unanimous room decision; the CPM/CPC-auction-first camp (CEO, Strategist) is overruled for launch because impressions are unprovable and untrustworthy on a cold, low-density network, which is exactly the trust gap we are killing. The whole model maps cleanly onto primitives already in the codebase (businesses collection, sponsorships collection with budgetCents, ads.coupons / ads.promotedSpots flags, sponsoredBy "Promoted" card rendering, and an existing simulated payment path).


## Why the current flow is wrong
- It sells presence, not outcomes: a price-sensitive Hyderabad turf/gym owner pays ₹999-₹2,999/month BEFORE a single new face walks in, with zero line of sight from rupees to footfall — that is churn-in-90-days the moment they cannot name a customer Spot sent.
- Flat tiers misprice the network: a turf filling 40 slots/week and a dying cafe pay the same. We overcharge losers, leave money on the table with winners, and revenue cannot expand with usage — not venture-grade.
- The owner cannot tell what ₹2,999 buys versus ₹999, so the tier choice is a guessing game and they pick nothing.
- 'Claim this listing' implies we scraped them into a directory of unclaimed shells and now charge them to defend what is theirs. It is coercive and defensive (the JustDial reputation problem), it makes us a database company instead of a demand-generation channel, and to users it signals the app is full of dead listings — the instant Spot smells like JustDial, users mute Local.
- A subscription charges whether or not the phone rings, which is the opposite of how an SMB thinks — they think in deals and footfall, not rent for a page.
- Subscriptions push businesses to extract value (post constantly to justify the cost), which is exactly how a clean feed degrades into an ad sewer and drives users away.


## Paid products (ship order)

### Boosted Offer (pay-per-redemption / CPA) — THE LAUNCH PRODUCT, ship this first and alone
- **When:** FIRST and ONLY at launch. One neighborhood, one SKU.
- **How:** Business creates a real, time-boxed offer (e.g. 'First gym session free', '₹300 off first month', 'Free turf hour before 5pm Tue-Thu', 'Flat white + cookie ₹149, 4-7pm'). It surfaces as a clearly-labeled native 'Nearby offer' card inside the Feed and the Local map, geofenced to ~3km and matched to users whose interests fit the category (cricket/turf, gym, cafe, etc.). A user taps 'Claim' for free and gets a one-time redemption code/QR. At the counter the SHOP STAFF taps the code as redeemed in the Spot business view (NOT self-reported by the shop, and confirmed via the customer's one-time code so neither side can game it). Only on that staff-confirmed redemption do we deduct a flat per-redemption fee from the business's prepaid wallet. No redemption = no charge. Guardrails are non-negotiable: geofenced, interest-matched, at most one offer card per session, dismissible.
- **Pricing:** Prepaid wallet, ₹500 minimum top-up. ₹20 per verified redemption as the default, with a per-category band of ₹15-₹40 (cafes lower ~₹15, gyms/turfs/academies higher ~₹30-₹40 since a converted walk-in is worth more). Seed the launch neighborhood with the first ~50 redemptions free (or ₹10 intro) so the owner sees footfall before spending. Wallet auto-pauses the offer at zero balance; owner tops up because they can watch it working.

### Reach Boost (CPM) — DEFERRED UPSELL
- **When:** Second — only after one neighborhood proves the CPA loop and has impression density.
- **How:** Pay to push an existing offer (or a Group/Plan) to MORE nearby users for a fixed window (e.g. 48 hours), priced per 1,000 local impressions. Good for launches and weekends. Held back deliberately: impressions are unprovable on a cold network and reintroduce the exact 'I paid and nobody walked in' trust gap, so it ships only after the redemption loop is proven in one neighborhood and there is enough user density for impressions to be honest.
- **Pricing:** Sold as prepaid reach packs from the same wallet (e.g. ₹500 ≈ a few thousand nearby impressions over 48h). Always positioned as an accelerator on top of a live Boosted Offer, never as the entry product.

### Spotlight (top-of-Local placement) — DEFERRED UPSELL
- **When:** Third — after density exists; auction form last.
- **How:** Premium top-of-Local-in-a-locality placement for an offer, sold as a fixed weekend/weekly rate first, and only later as a per-locality auction once there are enough competing businesses to make an auction fair. Frequency-capped to roughly one labeled card per session so Local never turns into an ad wall.
- **Pricing:** Fixed weekly/weekend rate per locality at first (e.g. a flat ₹499/week 'Featured in your area' slot), debited from the wallet; auction pricing only once density supports it.

## Customer experience
- A genuinely useful, specific, time-boxed nearby deal surfaces as ONE clearly-labeled 'Nearby offer' card in the Feed and on the Local map — geofenced to ~3km and matched to interests the user already has (the same intent signal that powers Plans/Groups).
- The card is dismissible and frequency-capped to about one per session, so Local feels like a helpful local tip, not a banner barrage.
- The user taps 'Claim' in two taps and gets a one-time code/QR — free, instantly.
- At the shop they show the code; staff taps it confirmed and the discount applies. The user saves real money.
- The customer NEVER pays Spot — no user fees, no virtual currency, ever. The only money moving is the business's wallet being debited for the verified visit.
- Bonus social loop: a good offer is shareable/joinable with a friend, tying back into Plans (e.g. a turf offer that fills a football plan).


## Business flow
1. Open Spot, tap the 'For businesses' entry in Local. No 'claim this listing', no directory tax, no tier menu.
2. Create your spot in seconds: name, category, area (prefilled from location). This is identity only, never a paid step.
3. Create an Offer: pick a template ('First session free', '₹X off', 'Free hour before 5pm'), set the deal, set validity window and a redemption cap (e.g. max 100 redemptions).
4. Set radius (default 3km) and interest match (auto from category).
5. Load the wallet — ₹500 minimum top-up (simulated payment now; going live is a Razorpay/UPI credential swap, no rebuild).
6. Go live. The offer rides the Feed/Local map to nearby interest-matched users. Each verified redemption deducts the flat per-redemption fee; the offer auto-pauses at zero balance.
7. At the counter: open the offer, the customer shows their one-time code, staff taps 'Mark redeemed'. That single confirmed action is the billing event.
8. Watch a live dashboard: claims, verified redemptions (= real walk-ins), wallet balance, and cost-per-visit. Owner tops up when they can see it working.
9. Later, when prompted by performance: optionally add Reach Boost or a Spotlight slot from the same wallet (deferred upsells).


## Build changes
- DELETE the subscription model: remove the PLANS array (Free/Pro ₹999/Premium ₹2,999) and the choosePlan/PATCH subscriptionTier flow in src/app/(app)/business/[id]/page.tsx; remove the 'claim this listing' button and the claim() POST path (src/app/(app)/business/[id]/page.tsx and the POST claim handler in src/app/api/businesses/[id]/route.ts). Retire the biz.subscriptions and biz.claim flags in src/lib/flags.ts; deprecate subscriptionTier on the Business type in src/lib/types.ts.
- REWRITE copy in src/app/(app)/business/new/page.tsx and src/app/(app)/business/page.tsx: 'List your business / pick a plan' becomes 'Promote an offer to nearby people'. The business-creation step is free and is identity-only; money enters only at wallet top-up.
- ADD a wallet to the Business type/collection: balanceCents, plus a walletTopups ledger (amount, at). Reuse the existing simulated payment path already in business/[id]/page.tsx (setTimeout sandbox) for top-up; live = Razorpay/UPI credential swap behind the existing pay.enabled flag.
- ADD an Offer collection (new type in src/lib/types.ts + accessor in src/lib/collections.ts): businessId, title, deal, category, neighborhood, location (GeoPoint), radiusKm, validFrom/validTo, redemptionCap, perRedemptionCents, status, redeemedCount, claimedCount. Add the matching collection to src/lib/collections.ts.
- ADD a Redemption collection: offerId, businessId, userId, code (one-time), status ('claimed' | 'redeemed'), claimedAt, redeemedAt. The redeem step (staff confirms the customer's code) is the single billing event: atomically mark redeemed AND decrement the business wallet by perRedemptionCents. Guard against double-charge and over-cap server-side.
- ADD API routes: POST /api/offers (create, wallet-funded), GET /api/offers (geofenced + interest-matched feed query, mirroring the existing nearby activity query in src/app/api/businesses/[id]/route.ts and geo helpers in src/lib/geo.ts), POST /api/offers/[id]/claim (issue code), POST /api/offers/[id]/redeem (staff confirms code -> bill wallet).
- RENDER offer cards in the Feed and Local map reusing the existing 'Promoted'/sponsoredBy tag pattern already in src/components/ActivityCard.tsx and src/components/PostCard.tsx; add a dismissible, once-per-session 'Nearby offer' card variant. Enforce the one-card-per-session + dismissible + geofence guardrails in the feed assembly.
- REPURPOSE flags: drive the new layer off ads.coupons (offers) and ads.promotedSpots/ads.promotedListings (the labeled cards) instead of biz.subscriptions. Keep the whole layer dark by default and flip on per-neighborhood via the existing hierarchical flag resolver (resolveFlag in src/lib/flags.ts) to launch one neighborhood.
- REPLACE the demo dashboard stats in business/[id]/page.tsx (demoStats views/taps/follows) with the real loop: claims, verified redemptions, wallet balance, cost-per-visit. Keep the existing Sponsorship collection (budgetCents) as the basis for the later Reach Boost/Spotlight upsells.
- DEFER (do not build at launch): CPM Reach Boost, Spotlight auction, and any impression billing. Leave the Sponsorship primitive in place but unwired until the CPA loop is proven.


## Worked pricing example
"A Madhapur gym owner opens Spot, creates 'Anytime Fitness, Madhapur', then an offer: 'First session free + ₹300 off first month, valid this week, cap 100 redemptions, 3km radius'. He tops up his wallet with ₹1,000 (simulated payment). The offer rides the Feed and Local map to gym/fitness-interested users within 3km. Over the week 60 people tap 'Claim'; 22 actually walk in and staff taps their one-time code as redeemed. At ₹30/redemption for the gym category, he is charged 22 × ₹30 = ₹660, leaving ₹340 in the wallet — and 22 real bodies in the door he can name. The other 38 claims that never walked in cost him nothing. Contrast with the old model: he would have paid ₹2,999 flat for a Premium 'page' with zero proof anyone came. Cost-per-walk-in is visible (₹30), so he tops up again. (Cafe example: ₹149 combo offer billed at ₹15/redemption; turf 'free hour before 5pm' at ₹35/redemption.)"


## Risks & mitigations
- Redemption fraud / collusion: a shop could mark fake redemptions to look busy, or a user-shop pair could farm the cap. MITIGATION: redemption requires the CUSTOMER's one-time code that staff taps (two-sided), per-user and per-day caps per offer, redemption-cap ceilings, and anomaly flags on suspiciously high redeem rates. This is the single most important integrity control — get it right or businesses fear overcharge and users stop trusting offers.
- Cold-start density: CPA needs enough nearby users for offers to get claimed at all, and impressions/auctions (deferred SKUs) are meaningless until density exists. MITIGATION: launch one neighborhood only, seed first ~50 redemptions free, and keep Reach Boost/Spotlight dark until the loop is proven.
- Offer quality / fake discounts: untargeted, uncapped, or fake-discounted offers make users mute Local permanently. MITIGATION: enforce geofence + interest-match + one-dismissible-card-per-session as hard product invariants, and review/curate offers in the launch neighborhood.
- Staff friction at the counter: if marking a redemption is clumsy, shops won't do it and billing breaks. MITIGATION: redemption is a single tap on the customer's code in a dead-simple business view; no separate login dance.
- Margin thinness: at ₹15-₹40 per redemption, payment-gateway fees and ops can eat the unit. MITIGATION: prepaid wallet (top-ups, not per-transaction charges) amortizes gateway fees across one payment; tune the per-category band upward for high-value categories as data comes in.
- Payments go-live gap: today's flow is simulated. MITIGATION: the wallet/top-up is built behind the existing pay.enabled flag so going live is a Razorpay/UPI credential swap, not a rebuild — but it is a real dependency to schedule before charging anyone.
- Channel-conflict / leakage: businesses may try to push users off-platform to dodge the per-redemption fee. MITIGATION: keep the offer itself genuinely better in-app (the discount is tied to the in-app code), and price per-redemption low enough that gaming it isn't worth the effort.