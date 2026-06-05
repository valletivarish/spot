# How Spot works (the flow)

## 1. One sentence

Spot is a local app. Regular people discover plans and places near them. Businesses
pay only when someone they reached actually walks in. **Diners never pay.**

## 2. Three roles, three doors

| Role | Who | Where they live |
|------|-----|-----------------|
| Diner | everyone | the main app (Feed / Plans / Groups / Local) |
| Business owner | a cafe/gym/pub owner | "Spot for Business" portal + cockpit |
| Founder | you | the `/founder` console |

A person can be both a diner and an owner on one login, but the two spaces never mix.

## 3. Diner journey (no money, ever)

```
Open app -> phone + OTP -> location (auto/GPS) -> interests
   -> Feed / Plans / Groups (the social side)
   -> Local tab: nearby approved places + offers
        -> tap "Get offer"
        -> one-time code on screen
        -> show it at the counter
        -> done. Free for the diner, always.
```

The diner never sees a wallet, a price, or a dashboard. Their only "business" touch
is a quiet "Own a restaurant or cafe?" link at the bottom of Local.

## 4. Business owner journey

```
Local tab "Own a business?"  OR  /for-business
   -> Register: business type (Restaurant / Cafe / Pub / Gym / ...) + contact
                + "Use my current location" (fills area + city) + GSTIN (optional)
   -> status = PENDING  (invisible to diners, cannot spend, cannot go live)
   -> ...founder approves...
   -> status = APPROVED -> cockpit unlocks
   -> Top up wallet (prepaid, e.g. Rs 2000)
   -> Launch a campaign:
        pick an occasion template (Opening launch / Festival / Win back / ...)
        write YOUR offer in your own words (e.g. "Free filter coffee with any dosa")
        pick channels (Spot feed, WhatsApp, Google, Instagram)
        Go live  -> reaches nearby diners
   -> a diner claims it and walks in
   -> you "Redeem a code" at the counter  ===> THIS is the only charge
   -> Growth shows walk-ins, cost-per-walk-in, repeat rate, by-channel, wallet ledger
```

Everything money-related lives ONLY here, inside the clearly-branded "Spot for
Business" cockpit.

## 5. Founder journey (your control room)

```
/founder
   -> Businesses : approve / reject (with reason) / suspend every new business
                   (this is the money-control gate)
   -> Flags      : turn the whole business/marketing layer on or off (biz.profiles),
                   scope to a city / cohort / % rollout, no deploy
   -> Config     : categories, copy, etc. as JSON
```

## 6. The money loop (how Spot earns)

```
Business prepays wallet
        |
        v
Diner claims an offer  (free)  --->  walks in  --->  staff confirms the code
        |                                                    |
        |                                                    v
        |                                        wallet debited Rs X (the fee)
        |                                                    |
        +----------------------------------------------------+
                                 |
                                 v
                Rs X = Spot's revenue  +  attribution
                (which channel drove that walk-in)
```

No walk-in, no charge. Empty wallet auto-pauses the offers.

## 7. Where money is and is not (the hard rule)

- Diner app: never. No wallet, no price, no dashboard.
- Business cockpit: always. Wallet, cost-per-walk-in, ledger.
- The public business page is identical-feeling for everyone; an owner only gets a
  single "You manage this business -> open cockpit" link.

## 8. What is live vs coming

- Live now: register -> approve -> cockpit, Redeem a code, Wallet + top-up,
  Campaigns (Spot feed + records for the other channels), Growth + attribution.
- Coming (each adds a tile to the cockpit when built): WhatsApp broadcasts,
  Customer contacts + opt-in QR, Reviews, Google profile, Festivals, Content,
  Influencers.

## 9. The 30-second demo path

1. As founder: `/founder` -> Businesses -> approve a pending one.
2. As that owner: open the cockpit -> top up wallet -> launch a campaign.
3. As a diner: Local -> open that business -> Get offer -> note the code.
4. Back as owner: cockpit -> Redeem a code -> see the wallet drop and Growth update.
```
