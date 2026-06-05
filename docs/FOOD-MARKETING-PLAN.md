# Spot Local for Business (the marketing cockpit)

> A phone-first, rupee-cheap marketing cockpit inside Spot where an Indian food-business owner runs every local-growth lever (GBP, WhatsApp, Instagram, festivals, reviews, influencers, offers) in under two minutes a day, owns their first-party customer list, and every spend attributes back to a confirmed walk-in. The diner never pays; all revenue is the business's prepaid ad wallet plus pay-per-walk-in.

## Monetization
Customers never pay, ever. All revenue comes from the business via the existing prepaid ad-wallet plus pay-per-walk-in spine: the owner tops up the wallet (min Rs 500), and the single billing event is a staff-confirmed redemption code (a real walk-in), debiting the per-walk-in fee. Every marketing channel (WhatsApp broadcast, GBP post, festival campaign, influencer deal, Spot-feed offer) stamps a unique code so the same one wallet is debited only on confirmed footfall, making cost-per-walk-in the natural unit of pricing. No commission, no per-impression charge, no diner-side fee. Payments are simulated in this build; going live is a Razorpay/UPI credential swap behind the existing pay.enabled flag with no rebuild. Future optional add-on (flag-gated, off by default): a flat low-rupee monthly subscription for power tools (unlimited broadcasts, multi-outlet, advanced attribution) layered on top of pay-per-walk-in, never replacing the free-to-diner rule.

## Market insights
- Aggregator extraction is the bleeding wound: Zomato/Swiggy take 18-28% (up to 37% for cloud kitchens) plus GST and gateway fees, ~35% of restaurants want to quit, and they deny the owner customer data. The wedge is owned-channel growth that captures first-party contacts the aggregators withhold.
- Google Business Profile is the single highest-leverage asset: ~73% of high-intent discovery is Google, dine-in walk-ins carry ~70% margin vs ~30% on delivery, and a 4.1 to 4.5 star jump measurably lifts footfall. Proven cadence is 3-5 fresh photos/month plus weekly Posts; owners do not know GBP is a growth lever.
- WhatsApp is the highest-ROI underused channel: 98% open, 80% read within 5 minutes, 3-5x ROI (top performers 8-10x), ~Rs 0.30-0.80/conversation. A daily 11 AM special yields 5-15 extra orders/day from a 200-person list and shifting 30-40% of repeats to direct WhatsApp saves a Rs 5L/mo restaurant Rs 30-60k/mo in commission.
- Reviews compound footfall and the request must fire at bill-payment: a WhatsApp/QR review request at billing produces ~3x more reviews; route 4-5 stars to Google and intercept 1-3 stars privately to protect the star average.
- Discounting is a dead-end (NRAI): 50% off cuts margins to a third with net margins now 5-15%. The product must lead with non-discount mechanics (free add-on, combo, loyalty stamp, time-window special) and only offer percent-off as a last resort.
- Festivals and occasions drive 25-40% of annual revenue and yield 2-3x normal revenue (Rs 50k-2L per Diwali/Eid push), but must be planned 4-6 weeks ahead; owners lack a structured calendar and a launch playbook (Rs 1-2 lakh typical opening spend, unstructured).
- Micro/nano food influencers (10k-50k followers, 4-8% engagement) beat celebs for footfall at barter-to-Rs15k vs Rs 2-5 lakh, returning ~3.2x on a structured 2-visit / 1-reel + 3-stories brief; this deal-flow is entirely unserved by incumbents.
- Instagram organic reach collapsed to 8-12% and Reels (+22% engagement, reach non-followers) plus the Instagram-as-review surface (72% of under-35 Indians check IG before a first visit) mean content velocity, not one viral hit, is the differentiator; owners freeze at a blank canvas.

## Competitor gaps
- Zomato/Swiggy/Magicpin are delivery-extractive and offline-blind: CPC charged even with no order, 25-35% total take, no local/dine-in reach and no first-party customer data for the owner. We are commission-free, dine-in-first, and hand the owner their customer list.
- Dotpe/Petpooja/UrbanPiper/Thrive are POS/ordering-first where marketing is a bolt-on: no GBP growth, no festival auto-pilot, no Instagram/Reel content engine, no influencer matching. We are a campaign engine, not an ordering tool with a promo blast tacked on.
- EazyDiner/Dineout are premium fine-dine discount memberships useless to new and budget SMBs and cloud kitchens; Restroworks/Posist is enterprise-priced and SMS-era. We are phone-first, rupee-cheap, and built for the just-opened single outlet.
- Review/GBP point tools (Birdeye $299+, Podium $249, BrightLocal, Reputigo) are USD-priced, English-first, and single-purpose with no India localization. We bundle the review loop with GBP, WhatsApp, festivals and influencers in one cockpit, in Hindi/Hinglish, priced in rupees.
- Nobody offers closed-loop attribution from a message or post to a redeemed walk-in. Every incumbent sells impressions/clicks; we tie each campaign to confirmed footfall via the existing pay-per-walk-in redemption primitive, making cost-per-walk-in the hero number.
- Nobody bundles non-discount offer mechanics with a 2026 India festival/occasion calendar (Diwali, Eid, Onam, Holi, IPL, weekend brunch) that auto-drafts campaigns 4-6 weeks ahead for one-tap owner approval.

## What owners need
- A Today cockpit they open once between rush hours that shows the 2-3 actions worth doing now (send today's special, reply to 3 new reviews, approve the Diwali campaign) and two hero numbers only: walk-ins this week and cost-per-walk-in. No charts above the fold, no impressions or CTR.
- A first-party customer list they actually own, built passively from table/receipt/checkout QR opt-in, phone-keyed, consent-stamped, that no aggregator can take away. This is the moat and the line that justifies the product.
- One-tap WhatsApp campaigns: a 'today's special' generator at 11 AM, festival pushes, and win-back blasts, with frequency capped at 2-3/week and opt-out enforced server-side so they never spam or get banned.
- Reviews on autopilot: a review request that fires at bill-payment, gates 4-5 stars to Google and catches low ratings privately, plus AI-drafted bilingual owner replies, to push the star average from 4.1 toward 4.5.
- A festival and occasion calendar that nudges them 4-6 weeks ahead with a pre-filled, non-discount offer and creative they just confirm, so they never miss the 25-40% of revenue that festivals drive.
- Ready-made content so they never face a blank canvas: auto-generated Reel hooks, GBP photo prompts, and bilingual caption packs, rendered server-side into WhatsApp/GBP/Reel aspect ratios, edit-in-place, one-tap schedule.
- Influencer deal-flow: a directory of local 10k-50k food pages with structured barter-to-Rs15k briefs (2 visits, 1 reel + 3 stories, geo-tag + branded hashtag) and deliverable tracking, so they stop guessing who to call.
- Proof that any spend brought people in: cost-per-walk-in and repeat-visit rate per campaign, attributed via redemption codes back to the ad wallet, in rupees not vanity metrics.
- Everything in Hindi/Hinglish with a per-field language toggle, mobile-first, offline-tolerant drafts, and a confirm sheet on anything that sends a message or spends money.
- Pricing that never charges their diner: a prepaid ad wallet plus pay-per-walk-in, with simulated payments now and a Razorpay/UPI credential swap behind the pay.enabled flag, no rebuild.

## Modules
### [P0] TodayCockpit (home)
- Problem: Owners have ~10 free minutes between rush; a SaaS dashboard of charts dies unused. They need to know what to do now and whether it worked.
- Does: Renders a vertical 'Today' stack of action cards (post today's special, send the WhatsApp broadcast, reply to N new reviews, approve the festival campaign firing in 4 weeks) plus a KPI strip of two hero numbers (walk-ins this week, cost-per-walk-in) and secondary chips (new reviews, GBP views, WhatsApp opens). Each card deep-links into the relevant module pre-filled. Cards are generated server-side from open ReviewRequests, due Broadcasts, pending FestivalTriggers, and GBP freshness.
- Screens: /business/[id]/marketing (Today cockpit); KPI strip; action-card feed; language toggle (Hindi/Hinglish/English)
- Entities: Business, GrowthSnapshot, AttributionEvent, ReviewRequest, BroadcastJob, FestivalTrigger
- Automations: A daily server job recomputes GrowthSnapshot (walk-ins, cost-per-walk-in, repeat rate, review velocity, GBP views) and assembles the action-card queue from due/overdue items so the cockpit is always current on load.

### [P0] CustomerContacts (the first-party moat)
- Problem: Aggregators own the diner, so owners cannot reactivate or build loyalty. Owning the customer list is the single biggest non-commission grievance.
- Does: Captures phone-keyed, consent-stamped contacts passively via table/receipt/checkout QR (the same one-time-code QR flow the existing redemption primitive already uses) and at offer claim. Stores optInSource, optInStatus, lastVisit, visitCount, tags. Powers segments (lapsed, regulars, new) used as broadcast audiences. Enforces opt-out and consent centrally so every send is compliant.
- Screens: /business/[id]/marketing/contacts (list + segments); opt-in QR generator (table/bill); contact detail (visits, tags, consent); import/export
- Entities: CustomerContact, OptInLedger, Segment
- Automations: QR scan or offer claim auto-creates/updates a CustomerContact with optInSource; redemption confirmation stamps lastVisit and increments visitCount; STOP keyword flips optInStatus to opted_out and excludes them from all future BroadcastJobs.

### [P0] WhatsAppBroadcast
- Problem: WhatsApp is 98% open, 3-5x ROI and the cheapest retention channel, but owners send nothing, send too much, or risk bans with no opt-out handling.
- Does: Builds a broadcast from a segment, picks a MessageTemplate (today's special, festival, win-back), schedules into approved windows (11-11:30 AM, 5:30-6 PM), enforces a 2-3/week cap and opt-out server-side, throttles sends, and stamps a redemption code on each message for attribution. Uses a BSP/WhatsApp Cloud API adapter (stubbed/simulated now, credential swap later) behind the marketing flag.
- Screens: /business/[id]/marketing/broadcasts (list + new); broadcast composer (segment, template, schedule, preview); send-confirm sheet; broadcast results (sent/read/redeemed)
- Entities: Broadcast, BroadcastJob, MessageTemplate, Segment, CustomerContact, AttributionEvent
- Automations: Idempotent, deduped cron worker fires queued BroadcastJobs in send windows with throttle; frequency cap and quiet hours enforced centrally; delivery/read receipts and code redemptions flow back as AttributionEvents tied to cost-per-walk-in.

### [P0] ReviewEngine
- Problem: The 4.1 to 4.5 star jump is the highest-margin lever owners have and they do not know it exists; review requests fired at billing produce 3x more reviews.
- Does: Fires a WhatsApp/QR review request at bill-payment (a webhook/button on the existing redeem-code confirmation), gates 4-5 star intent to the Google review deep link and routes 1-3 stars to a private owner inbox, tracks clicked/landed, and drafts bilingual (Hindi/English/regional) owner replies for the owner to approve. Surfaces star-trajectory and review velocity, not just count.
- Screens: /business/[id]/marketing/reviews (inbox + star trend); review-request settings; QR-at-counter generator; AI-reply suggestion sheet
- Entities: ReviewRequest, Review, ReplyTemplate, CustomerContact
- Automations: Bill-payment (code confirm) auto-creates and sends a ReviewRequest to that contact; star-gate routes high vs low ratings; weekly nudge if review velocity drops; reply drafts auto-generated for pending reviews.

### [P1] GBPManager (GBP growth + local SEO)
- Problem: GBP drives ~73% of high-intent, high-margin discovery but is under-managed; owners miss the weekly-Post, monthly-photo cadence that lifts footfall.
- Does: Connects the profile (gbpPlaceId), schedules weekly GBP Posts (offer/event/new-dish), forces a 3-5 photos/month nudge, syncs hours/holiday-hours, seeds Q&A, and shows a GBP Health meter (photos this month, last post, star trend) plus the metrics that matter (views, direction requests, calls). Pulls weekly GBP Posts from the same campaign creative. Google Business Profile API behind the flag, simulated now.
- Screens: /business/[id]/marketing/gbp (Health meter + scheduler); GBP post composer; photo-upload nudge; hours/holiday sync
- Entities: GbpLocation, GbpPost, ContentAsset, GrowthSnapshot
- Automations: Weekly cron auto-drafts a GBP Post from the active offer/festival for one-tap approval; monthly photo-reminder card; festival trigger auto-queues a GBP Post 4-6 weeks ahead; GBP metrics sync into GrowthSnapshot.

### [P0] CampaignStudio (templates + offers + launch)
- Problem: Owners need to launch in under 2 minutes without facing a blank canvas, and they must grow without discounting margins to death.
- Does: A template gallery (Opening Launch, Festival, Weekend Brunch, IPL/Match Night, Lapsed-Guest Win-Back, Review Drive, Menu Spotlight) where the owner fills 3 fields (dish, photo, offer) and everything else is pre-filled. OfferEngine leads with non-discount mechanics (free add-on, combo, loyalty stamp, time-window) over raw percent-off, and every offer carries a redemption code wired to the existing pay-per-walk-in billing. Channel toggles (WhatsApp, Instagram, GBP Post, Spot feed) default ON; auto-generates bilingual caption + multi-aspect creative server-side.
- Screens: /business/[id]/marketing/campaigns (gallery + active); 3-step campaign wizard (template, confirm offer + creative, publish); OfferEngine mechanic picker; launch playbook checklist
- Entities: Campaign, CampaignTemplate, Offer, ContentAsset, Redemption, AdWallet
- Automations: Selecting a template pre-fills offer mechanic, caption, creative and channel set; publish fans out to WhatsAppBroadcast, GbpPost and Spot feed as scheduled jobs; redemptions debit the ad wallet and auto-pause the campaign when the wallet can no longer cover a walk-in (reusing the existing offer auto-pause).

### [P1] FestivalCalendar (festival + event auto-pilot)
- Problem: Festivals/occasions drive 25-40% of annual revenue but must be planned 4-6 weeks ahead; owners miss them.
- Does: Ships a preloaded 2026 India calendar (Diwali, Eid, Onam, Holi, Pongal, Christmas, New Year, IPL, weekend brunch) as FestivalEvents. Each fires a FestivalTrigger leadDays ahead that auto-drafts a campaign (offer + caption + creative) and surfaces it as a one-tap approve card in the Today cockpit. Also hosts owner-created event promotions (live music night, tasting, launch party).
- Screens: /business/[id]/marketing/calendar (trigger chips + month view); festival campaign approve sheet; custom event composer
- Entities: FestivalEvent, FestivalTrigger, Campaign, CampaignTemplate
- Automations: A cron seeded from the 2026 calendar creates a FestivalTrigger leadDays before each event, drafts the suggested non-discount offer and creative, and queues an approval card; on approval it spawns a Campaign across channels.

### [P2] ContentStudio (Instagram/Facebook + menu promotion)
- Problem: Instagram organic reach collapsed to 8-12%, Reels are the engine, and owners freeze at a blank canvas; menu items go unpromoted.
- Does: Auto-generates a 30-day calendar of Reel hooks, GBP photo prompts, and bilingual caption packs tied to FestivalEvents, and a Menu Spotlight flow that turns a dish + photo into WhatsApp/GBP/Reel-ready creative in three aspect ratios (rendered server-side). Edit-in-place, one-tap schedule, IG/FB cross-post via the Meta publisher adapter (behind the flag). Never a blank canvas.
- Screens: /business/[id]/marketing/content (30-day calendar); menu spotlight composer; asset editor (multi-aspect preview); scheduler
- Entities: ContentAsset, ScheduledPost, MenuItem, SocialAccount, FestivalEvent
- Automations: Festival/weekly triggers auto-populate the content calendar with pre-filled assets; Scheduler cron cross-posts approved assets to IG/FB and queues GBP Posts and Reel reminders in the right windows.

### [P2] InfluencerMatch (food-blogger collab)
- Problem: Local micro/nano influencers are the highest-ROI footfall lever (~3.2x) but owners do not know who to contact or how to structure a deal.
- Does: A directory/board of local 10k-50k food pages (handle, followers, engagementRate, neighborhood, rate band) with a structured barter-to-Rs15k brief (2 visits, 1 reel + 3 stories each, geo-tag + branded hashtag), an outreach queue with stages (contacted, agreed, visited, delivered), and deliverable tracking. Influencer-driven footfall attributes via a dedicated code so ROI is provable.
- Screens: /business/[id]/marketing/influencers (directory + board); deal brief builder; outreach pipeline (Kanban); deliverable + ROI tracker
- Entities: InfluencerLead, InfluencerDeal, AttributionEvent
- Automations: Outreach queue advances stages with reminder nudges; a unique redemption code per deal ties resulting walk-ins back to the deal cost for a clear return figure.

### [P1] GrowthTracker + AdWallet + Attribution
- Problem: Incumbents sell impressions; a phone-first owner needs proof that spend brought people in, in rupees.
- Does: Extends the existing prepaid ad wallet and pay-per-walk-in redemption into a closed-loop attribution layer: every Broadcast, GbpPost, Campaign, and InfluencerDeal stamps AttributionEvents from code redemptions back to confirmed walk-ins. GrowthTracker shows cost-per-walk-in and repeat-visit rate (the two metrics that matter) per channel and over time, plus wallet balance, spend pacing, and top-up. Razorpay/UPI swap sits behind pay.enabled, simulated now.
- Screens: /business/[id]/marketing/growth (cost-per-walk-in, repeat rate, by-channel); ad wallet + top-up sheet; wallet ledger; attribution drill-down
- Entities: AdWallet, WalletTransaction, AttributionEvent, Redemption, GrowthSnapshot
- Automations: Each confirmed code redemption writes a WalletTransaction (debit) and an AttributionEvent; daily job rolls up GrowthSnapshot; budget-pacing auto-pauses campaigns on an empty wallet and re-activates on top-up (reusing existing wallet logic).

## Data model
- **Business (extend existing)**: _id, name, category (cafe|restaurant|pub|cloudkitchen|bakery), neighborhood, city, ownerId, verified, photoSeed, location (GeoPoint), walletBalanceCents (existing ad wallet), gbpPlaceId, metaPageId, whatsappBspId, marketingEnabled, createdAt
- **CustomerContact**: _id, businessId, phone, name, optInSource (table_qr|bill_qr|checkout|offer_claim|manual), optInStatus (opted_in|opted_out|pending), consentAt, tags (regular|lapsed|new|...), lastVisit, visitCount, spendCentsTotal, createdAt
- **OptInLedger**: _id, businessId, contactId, event (opt_in|opt_out), source, ip, at
- **Campaign**: _id, businessId, type (launch|festival|weekend_brunch|ipl|winback|review_drive|menu_spotlight|whatsapp_broadcast|gbp_post|influencer), templateId, offerId, channels (whatsapp|instagram|facebook|gbp|spot_feed), audienceQuery, status (draft|scheduled|live|paused|ended), scheduleAt, createdAt
- **CampaignTemplate**: _id, key, label, type, defaultMechanic, captionTemplate (en|hi), creativeSpec, defaultChannels, leadDays
- **Offer (extend existing)**: _id, businessId, campaignId, title, deal, mechanic (free_addon|combo|loyalty_stamp|time_window|percent_off), category, neighborhood, location, radiusKm, perRedemptionCents, validFrom, validTo, redemptionCap, claimedCount, redeemedCount, status (active|paused|ended), createdAt
- **Redemption (extend existing)**: _id, offerId, campaignId, businessId, userId, contactId, code, sourceChannel (whatsapp|gbp|instagram|influencer|spot|counter), influencerDealId, status (claimed|redeemed), claimedAt, redeemedAt
- **MessageTemplate**: _id, businessId (or global), channel (whatsapp), key (todays_special|festival|winback|review_request), locale (en|hi|kn|ta|te), body, vars, bspTemplateName, approved
- **Broadcast**: _id, businessId, campaignId, segmentId, templateId, sendWindow, scheduledAt, audienceSize, status (draft|scheduled|sending|sent|failed), createdAt
- **BroadcastJob**: _id, broadcastId, businessId, contactId, code, throttleKey, status (queued|sent|delivered|read|failed|skipped_optout), sentAt, readAt, attempts, dedupeKey
- **Segment**: _id, businessId, name, rule (lapsed_30d|regulars|new_7d|all_opted_in|custom), lastCount, updatedAt
- **ReviewRequest**: _id, businessId, contactId, redemptionId, channel (whatsapp|qr), sentAt, clicked, ratingIntent (high|low), reviewLanded, status (sent|clicked|landed|low_intercepted)
- **Review**: _id, businessId, source (gbp|spot), rating, text, authorName, reply, replyStatus (none|drafted|posted), createdAt
- **ReplyTemplate**: _id, businessId (or global), locale, tone, body
- **GbpLocation**: _id, businessId, gbpPlaceId, connected, lastSyncAt, viewsWeekly, directionRequestsWeekly, callsWeekly, starAvg, photoCountThisMonth
- **GbpPost**: _id, businessId, campaignId, offerId, mediaRef, body, publishAt, status (draft|scheduled|published|failed), createdAt
- **ContentAsset**: _id, businessId, kind (reel|gbp_photo|caption_pack|menu_spotlight), menuItemId, captionEn, captionHi, renders (whatsapp|gbp|reel aspect refs), festivalEventId, createdAt
- **ScheduledPost**: _id, businessId, assetId, channel (instagram|facebook|gbp), scheduleAt, status (scheduled|posted|failed)
- **MenuItem**: _id, businessId, name, priceCents, photoSeed, isSignature, category, active
- **SocialAccount**: _id, businessId, platform (instagram|facebook), handle, metaPageId, connected, tokenRef
- **FestivalEvent**: _id, key (diwali|eid|onam|holi|pongal|christmas|newyear|ipl|weekend_brunch), label, date, region, suggestedTemplateKey, suggestedMechanic, leadDays
- **FestivalTrigger**: _id, businessId, festivalEventId, fireAt, draftCampaignId, status (pending|approved|dismissed|fired), createdAt
- **InfluencerLead**: _id, handle, platform, followers, engagementRate, neighborhood, city, cuisineTags, rateBandCents, barterOk
- **InfluencerDeal**: _id, businessId, influencerLeadId, stage (contacted|agreed|visited|delivered|paid), feeCents, deliverables (visits|reels|stories), code, resultWalkIns, createdAt
- **AdWallet / WalletTransaction (extend existing)**: walletBalanceCents on Business, WalletTransaction: _id, businessId, kind (topup|debit_walkin|refund), amountCents, redemptionId, campaignId, balanceAfterCents, createdAt
- **AttributionEvent**: _id, businessId, source (broadcast|gbp_post|campaign|influencer|festival|spot_feed), campaignId, redemptionId, walkIn (bool), valueCents, contactId, createdAt
- **GrowthSnapshot**: _id, businessId, periodStart, walkIns, costPerWalkInCents, repeatVisitRate, reviewVelocity, starAvg, gbpViews, directionRequests, broadcastOpenRate, optInListSize, computedAt
- **Flag (existing control plane)**: new keys under group 'marketing': local.suite (master), local.whatsapp, local.reviews, local.gbp, local.campaigns, local.festivals, local.content, local.influencers, local.contacts, local.attribution, all defaultEnabled false

## Screens
- **Marketing Today Cockpit** `/business/[id]/marketing`: The home screen owners open daily: action-card feed plus the two hero numbers (walk-ins, cost-per-walk-in). Replaces the chart-heavy dashboard. (KpiStrip, ActionCardFeed, ActionCard, LanguageToggle, WalletChip)
- **Campaign Gallery + Active** `/business/[id]/marketing/campaigns`: Browse templates (launch, festival, brunch, IPL, win-back, review drive, menu spotlight) and see live campaigns with their walk-in attribution. (TemplateGallery, TemplateCard, CampaignRow, AttributionBadge)
- **Campaign Wizard** `/business/[id]/marketing/campaigns/new`: The under-2-minute 3-step flow: pick template, confirm auto-filled offer + bilingual creative + channels, publish. (WizardStepper, OfferMechanicPicker, CreativePreview (multi-aspect), ChannelToggleRow, RadiusMapSlider, ConfirmSheet, Button)
- **WhatsApp Broadcasts** `/business/[id]/marketing/broadcasts`: List broadcasts and compose a new one to a segment with template, schedule window, frequency-cap guard, and results. (BroadcastComposer, SegmentPicker, TemplatePicker, SendWindowPicker, FrequencyCapBanner, ConfirmSheet, BroadcastResultBar)
- **Customer Contacts** `/business/[id]/marketing/contacts`: The owned first-party list with segments, consent state, and the opt-in QR generator for table/bill. (ContactList, SegmentChips, OptInQrGenerator, ConsentTag, ContactDetailSheet)
- **Review Inbox** `/business/[id]/marketing/reviews`: New reviews with AI-suggested bilingual replies, star-trend meter, low-rating private intercepts, and review-request settings. (ReviewInbox, ReviewRow, AiReplySheet, StarTrendMeter, ReviewRequestSettings, CounterQrGenerator)
- **GBP Manager** `/business/[id]/marketing/gbp`: GBP Health meter (photos this month, last post, star trend), weekly post scheduler, photo nudge, hours sync, and views/directions/calls. (GbpHealthMeter, GbpPostComposer, PhotoNudgeCard, HoursSyncForm, GbpMetricRow)
- **Festival Calendar** `/business/[id]/marketing/calendar`: Trigger chips for upcoming festivals/occasions firing 4-6 weeks ahead, one-tap approve, and custom event promotion. (FestivalTriggerChips, MonthGrid, FestivalApproveSheet, CustomEventComposer)
- **Content Studio** `/business/[id]/marketing/content`: 30-day auto-filled calendar of Reel hooks, GBP photos, caption packs, plus the menu-spotlight composer; one-tap schedule. (ContentCalendar, AssetCard, MenuSpotlightComposer, AspectPreviewTabs, SchedulerSheet)
- **Influencer Match** `/business/[id]/marketing/influencers`: Local 10k-50k food-page directory plus an outreach pipeline board with structured briefs and deliverable/ROI tracking. (InfluencerDirectory, InfluencerCard, DealBriefBuilder, PipelineBoard, DeliverableTracker)
- **Growth Tracker + Wallet** `/business/[id]/marketing/growth`: Cost-per-walk-in and repeat-visit rate by channel over time, ad-wallet balance, top-up, ledger, and attribution drill-down. (HeroMetricPair, ByChannelTable, WalletPanel, TopUpSheet, WalletLedger, AttributionDrillDown)
- **Customer offer surfaces (existing, reused)** `/offers and /business/[id]`: Where the free diner discovers and claims offers and shows a one-time code; unchanged billing spine, now fed by campaigns. (OfferCard, ClaimedCodeModal, OptInQr)

## Reusable components
KpiStrip and HeroMetricPair: rupee-first stat row (walk-ins, cost-per-walk-in) reused across cockpit and growth, extending the existing Stat component pattern., ActionCard / ActionCardFeed: the vertical thumb-reachable card the whole cockpit is built from; one component, many card types (review, broadcast, festival, photo nudge)., WizardStepper + ConfirmSheet: the 3-step campaign flow and the mandatory confirm sheet on any send/spend action (destructive-action guard), reused by broadcasts, campaigns, top-up., OfferMechanicPicker: non-discount-first mechanic selector (free add-on, combo, loyalty stamp, time window, then percent-off) shared by campaign wizard and the existing CreateOfferSheet., CreativePreview / AspectPreviewTabs: server-rendered multi-aspect (WhatsApp/GBP/Reel) creative preview, shared by ContentStudio, Campaign Wizard, GbpPostComposer., LanguageToggle: per-field Hindi/Hinglish/English toggle bound to i18n.hindi/i18n.regional flags, droppable on any text field., SegmentPicker + SegmentChips: audience selector over CustomerContact segments, reused by broadcasts and campaigns., QrGenerator: one component for opt-in (table/bill), review-at-counter, and claimed-code QR, reusing the existing one-time-code flow., TemplateGallery / TemplateCard: the template browser reused by campaigns and festival approve flow., WalletPanel + TopUpSheet: the existing ad-wallet UI extracted from the business page into a shared component for growth and cockpit., Existing UI kit reused as-is: Button, Tag, EmptyState, Skeleton, SegmentedControl, Stepper, Stat, CategoryCover, MiniCalendar, AppHeader, SpotPin (no gradients, no emojis, Daylight tokens)., Existing client/server helpers reused: fetcher/apiPost/apiSend (SWR), json/fail/requireUser/requireFounder/flagsFor (route handlers), the db() typed collection accessor, serialize(), distanceKm/geo helpers, the flag-resolution control plane.

## Build sequence
1. Step 0 - Foundation behind one flag. Add the marketing flag family to FLAG_DEFS (group 'marketing', master local.suite plus per-module sub-flags, all defaultEnabled false). Add new collections to collections.ts and types to types.ts (CustomerContact, Campaign, CampaignTemplate, MessageTemplate, Broadcast, BroadcastJob, Segment, ReviewRequest, Review, GbpLocation, GbpPost, ContentAsset, FestivalEvent, FestivalTrigger, InfluencerLead, InfluencerDeal, WalletTransaction, AttributionEvent, GrowthSnapshot, OptInLedger, MenuItem, SocialAccount, ReplyTemplate). Extend Business (gbpPlaceId, metaPageId, marketingEnabled), Offer (campaignId, mechanic), Redemption (campaignId, contactId, sourceChannel, influencerDealId). Add indexes and empty-collection seeding (Day-1 Shipping Principle). Verify pnpm test (flag table) and pnpm build (typecheck) stay green.
2. Step 1 - Extend the wallet/attribution spine. Refactor the existing redeem routes to write a WalletTransaction and an AttributionEvent on every confirmed code, carrying sourceChannel/campaignId. Add the GrowthSnapshot rollup. This makes cost-per-walk-in real before any new channel exists, and proves the closed loop on the primitive that already works.
3. Step 2 - CustomerContacts + opt-in (the moat). Build the CustomerContact model, the table/bill opt-in QR (reusing the one-time-code flow), the contacts screen with segments, and the OptInLedger with STOP/opt-out enforcement. Wire offer-claim and redemption to upsert contacts and stamp lastVisit/visitCount.
4. Step 3 - ReviewEngine. Fire a ReviewRequest at code confirmation (bill-payment), star-gate high vs low, build the review inbox with AI-drafted bilingual replies and the counter QR. This is the highest-margin, lowest-build lever and rides the redemption hook from Step 1.
5. Step 4 - WhatsAppBroadcast. MessageTemplate library (today's special/festival/win-back), Broadcast composer over segments, send-window scheduler, central 2-3/week cap and opt-out enforcement, BroadcastJob queue with idempotent/deduped processing and a stubbed BSP adapter. Each job stamps an attribution code.
6. Step 5 - CampaignStudio + OfferEngine. The template gallery and 3-step wizard, OfferMechanicPicker (non-discount-first), multi-aspect creative preview, channel fan-out to WhatsApp/GBP/Spot-feed jobs, all debiting the one wallet. This unifies launch, weekend-brunch, IPL, win-back, review-drive, and menu-spotlight templates.
7. Step 6 - TodayCockpit + GrowthTracker. Assemble the action-card feed from open ReviewRequests, due Broadcasts, pending FestivalTriggers, and GBP freshness; ship the KPI strip and the Growth screen (cost-per-walk-in, repeat rate, by channel) on top of GrowthSnapshot and AttributionEvent.
8. Step 7 - GBPManager. Connect gbpPlaceId, weekly GBP Post scheduler, 3-5 photo/month nudge, hours/holiday sync, GBP Health meter, with a stubbed Google Business Profile API adapter behind the flag.
9. Step 8 - FestivalCalendar auto-pilot. Seed the 2026 India FestivalEvents, the FestivalTrigger cron that drafts a campaign leadDays ahead, and the one-tap approve card in the cockpit; add custom event promotion.
10. Step 9 - ContentStudio. 30-day auto-filled calendar of Reel hooks/GBP photos/caption packs, menu-spotlight composer, server-side multi-aspect render, Scheduler cron, and a stubbed Meta (IG/FB) publisher adapter behind the flag.
11. Step 10 - InfluencerMatch. Seed a local InfluencerLead directory, the deal-brief builder, the outreach pipeline board, and per-deal attribution codes feeding the same AttributionEvent ledger.
12. Step 11 - Automation hardening + go-live readiness. Centralize the cron workers (broadcast send windows, festival triggers, weekly GBP draft, daily GrowthSnapshot) as idempotent/deduped jobs with retry and compliance logging; document the credential swaps (WhatsApp BSP, Google Business, Meta, Razorpay/UPI) that flip from simulated to live behind pay.enabled and the marketing flags, with no rebuild. Final pnpm test + pnpm build gate.