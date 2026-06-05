// Reference data for the Spot Local for Business marketing suite.
// Code-only (not config) per the founder rule; the whole suite is gated by biz.profiles.

import type { CampaignType, Offer } from "./types";

export type OfferMechanic = NonNullable<Offer["mechanic"]>;

export const OFFER_MECHANICS: { id: OfferMechanic; label: string; hint: string; discount: boolean }[] = [
  { id: "free_addon", label: "Free add-on", hint: "Free starter / dessert / chai with a main", discount: false },
  { id: "combo", label: "Combo deal", hint: "Two items at a fixed friendly price", discount: false },
  { id: "loyalty_stamp", label: "Loyalty stamp", hint: "5th visit free, builds regulars", discount: false },
  { id: "time_window", label: "Happy window", hint: "Deal only 4 to 7pm, fills slow hours", discount: false },
  { id: "percent_off", label: "Percent off", hint: "Use sparingly, protects your margin", discount: true },
];

export type ChannelId = "whatsapp" | "instagram" | "facebook" | "gbp" | "spot_feed";
export const CHANNELS: { id: ChannelId; label: string }[] = [
  { id: "spot_feed", label: "Spot feed" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "gbp", label: "Google" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
];

// Business taxonomy for the "Spot for Business" registration. Food-first, then
// all-local. Code-only per the founder rule. `icon` is a lucide export name resolved
// in the UI. Food businesses are the marketing product's primary segment.
export type BusinessGroup = "food" | "local";
export type BusinessCategory = { id: string; label: string; group: BusinessGroup; icon: string };

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  // food
  { id: "restaurant", label: "Restaurant", group: "food", icon: "Utensils" },
  { id: "cafe", label: "Café", group: "food", icon: "Coffee" },
  { id: "pub", label: "Pub / Bar", group: "food", icon: "Beer" },
  { id: "cloudkitchen", label: "Cloud kitchen", group: "food", icon: "ChefHat" },
  { id: "bakery", label: "Bakery", group: "food", icon: "Croissant" },
  { id: "qsr", label: "QSR / Fast food", group: "food", icon: "Sandwich" },
  { id: "fine_dining", label: "Fine dining", group: "food", icon: "Wine" },
  { id: "dessert", label: "Dessert / Sweets", group: "food", icon: "Cookie" },
  { id: "juice_tea", label: "Juice / Tea / Coffee", group: "food", icon: "CupSoda" },
  { id: "icecream", label: "Ice cream", group: "food", icon: "IceCream" },
  { id: "foodtruck", label: "Food truck", group: "food", icon: "Truck" },
  // all-local
  { id: "gym", label: "Gym / Fitness", group: "local", icon: "Dumbbell" },
  { id: "salon", label: "Salon / Spa", group: "local", icon: "Scissors" },
  { id: "retail", label: "Retail / Store", group: "local", icon: "ShoppingBag" },
  { id: "clinic", label: "Clinic / Wellness", group: "local", icon: "Stethoscope" },
  { id: "other", label: "Other local", group: "local", icon: "Store" },
];

export const bizCategory = (id?: string) => BUSINESS_CATEGORIES.find((c) => c.id === id);
export const isFoodBusiness = (id?: string) => bizCategory(id)?.group === "food";

export type Template = {
  key: string;
  label: string;        // the occasion / goal (NOT a specific deal)
  type: CampaignType;
  groups: BusinessGroup[]; // which business kinds this template fits (food / local)
  blurb: string;
  defaultMechanic: OfferMechanic;
  examples: string[];   // optional example offers, shown as tappable hints. The owner
                        // always writes their own deal - we never presume what they sell.
  captionEn: string;    // uses {offer} + {area} tokens, filled from the owner's input
  captionHi: string;
  defaultChannels: ChannelId[];
  perWalkInRupees: number;
};

// The campaign gallery. A template provides the OCCASION + how you're charged +
// channels + a few example ideas. The actual offer is always written by the owner,
// because only they know their menu, pricing and what they want to give away.
export const CAMPAIGN_TEMPLATES: Template[] = [
  // ---- works for any business ----
  {
    key: "launch", label: "Opening launch", type: "launch", groups: ["food", "local"],
    blurb: "Pack your first weeks with a launch offer + buzz across every channel.",
    defaultMechanic: "free_addon",
    examples: ["Free welcome treat", "10% off your first visit", "Buy 1 get 1"],
    captionEn: "We just opened in {area}! Come say hi - {offer} all week.",
    captionHi: "Hum {area} mein khul gaye hain! Aaiye - {offer} is hafte.",
    defaultChannels: ["spot_feed", "whatsapp", "gbp", "instagram"], perWalkInRupees: 30,
  },
  {
    key: "festival", label: "Festival special", type: "festival", groups: ["food", "local"],
    blurb: "Festivals drive a big share of yearly revenue. Plan a few weeks ahead.",
    defaultMechanic: "combo",
    examples: ["Festival combo", "15% off for the festival", "Free festive gift"],
    captionEn: "Celebrate {festival} with us - {offer}.",
    captionHi: "{festival} humare saath manaayein - {offer}.",
    defaultChannels: ["spot_feed", "whatsapp", "gbp", "instagram"], perWalkInRupees: 30,
  },
  {
    key: "winback", label: "Win back regulars", type: "winback", groups: ["food", "local"],
    blurb: "Bring back customers who haven't visited in 30+ days. Highest ROI.",
    defaultMechanic: "free_addon",
    examples: ["A treat on your return", "20% off your next visit"],
    captionEn: "Been a while! {offer} on your next visit.",
    captionHi: "Kaafi time ho gaya! Agli visit par {offer}.",
    defaultChannels: ["whatsapp"], perWalkInRupees: 25,
  },
  {
    key: "review_drive", label: "Review drive", type: "review_drive", groups: ["food", "local"],
    blurb: "A jump from 4.1 to 4.5 stars measurably lifts footfall. Ask happy customers.",
    defaultMechanic: "loyalty_stamp",
    examples: ["Loyalty stamp for a review", "A small thank-you for a review"],
    captionEn: "Enjoyed your visit? A 30-second Google review means the world.",
    captionHi: "Accha laga? 30 second ka Google review bahut maayne rakhta hai.",
    defaultChannels: ["whatsapp", "gbp"], perWalkInRupees: 15,
  },
  {
    key: "off_peak", label: "Off-peak deal", type: "off_peak", groups: ["food", "local"],
    blurb: "Fill your quiet hours with a time-windowed offer.",
    defaultMechanic: "time_window",
    examples: ["Off-peak pricing", "Happy-hour rate", "Weekday afternoon deal"],
    captionEn: "Beat the rush! {offer} during off-peak hours in {area}.",
    captionHi: "Bheed se bachein! {area} mein off-peak hours mein {offer}.",
    defaultChannels: ["spot_feed", "whatsapp", "gbp"], perWalkInRupees: 20,
  },
  // ---- food & drink ----
  {
    key: "weekend_brunch", label: "Weekend brunch", type: "weekend_brunch", groups: ["food"],
    blurb: "Own the weekend crowd with a time-windowed brunch deal.",
    defaultMechanic: "time_window",
    examples: ["Bottomless coffee with brunch", "Free dessert with brunch", "Brunch combo price"],
    captionEn: "Weekend brunch sorted - {offer}, Sat & Sun.",
    captionHi: "Weekend brunch ready - {offer}, Sat aur Sun.",
    defaultChannels: ["spot_feed", "instagram", "gbp"], perWalkInRupees: 20,
  },
  {
    key: "ipl", label: "Match night", type: "ipl", groups: ["food"],
    blurb: "Turn match nights into full tables with a group combo.",
    defaultMechanic: "combo",
    examples: ["Group combo platter", "Pitcher + platter deal", "Squad combo"],
    captionEn: "Big match tonight! {offer}. Get your table.",
    captionHi: "Aaj bada match! {offer}. Table pakka karein.",
    defaultChannels: ["spot_feed", "whatsapp", "instagram"], perWalkInRupees: 35,
  },
  {
    key: "menu_spotlight", label: "Menu spotlight", type: "menu_spotlight", groups: ["food"],
    blurb: "Push one signature item hard with a photo across channels.",
    defaultMechanic: "free_addon",
    examples: ["Free drink with our signature dish", "Signature dish at a special price"],
    captionEn: "{offer} - the talk of {area} this week.",
    captionHi: "{offer} - is hafte {area} mein charcha mein.",
    defaultChannels: ["spot_feed", "instagram", "gbp"], perWalkInRupees: 20,
  },
  // ---- other local (gym, salon, clinic, retail...) ----
  {
    key: "first_visit", label: "First visit free", type: "first_visit", groups: ["local"],
    blurb: "Get new customers through the door with a free first session or visit.",
    defaultMechanic: "free_addon",
    examples: ["First session free", "Free trial class", "Free first consultation"],
    captionEn: "New to {area}? {offer} for new customers. Come try us out.",
    captionHi: "{area} mein naye hain? Naye customers ke liye {offer}. Aake try karein.",
    defaultChannels: ["spot_feed", "whatsapp", "gbp", "instagram"], perWalkInRupees: 30,
  },
  {
    key: "membership", label: "New member offer", type: "membership", groups: ["local"],
    blurb: "Convert trials into members with a first-month or package discount.",
    defaultMechanic: "percent_off",
    examples: ["20% off your first month", "Special package price", "Joining fee waived"],
    captionEn: "Join us this month - {offer}.",
    captionHi: "Is mahine join karein - {offer}.",
    defaultChannels: ["spot_feed", "whatsapp", "instagram"], perWalkInRupees: 35,
  },
];

export const templateByKey = (key: string) => CAMPAIGN_TEMPLATES.find((t) => t.key === key);

// Templates that fit a given business type (food vs other local). Falls back to food.
export const templatesForBiz = (bizType?: string) => {
  const group = bizCategory(bizType)?.group ?? "food";
  return CAMPAIGN_TEMPLATES.filter((t) => t.groups.includes(group));
};

// Fill caption tokens from the owner's own input. Never invents a dish or deal.
export const fillCaption = (tpl: string, vars: { offer?: string; area?: string; festival?: string }) =>
  tpl
    .replace(/\{offer\}/g, vars.offer?.trim() || "a special offer")
    .replace(/\{area\}/g, vars.area?.trim() || "your area")
    .replace(/\{festival\}/g, vars.festival?.trim() || "the festival");

// 2026 India festival/occasion calendar (lead days = how far ahead to plan).
export const FESTIVALS_2026: { key: string; label: string; date: string; leadDays: number; mechanic: OfferMechanic }[] = [
  { key: "pongal", label: "Pongal / Sankranti", date: "2026-01-15", leadDays: 21, mechanic: "combo" },
  { key: "republic", label: "Republic Day", date: "2026-01-26", leadDays: 14, mechanic: "combo" },
  { key: "valentines", label: "Valentine's Day", date: "2026-02-14", leadDays: 21, mechanic: "combo" },
  { key: "holi", label: "Holi", date: "2026-03-04", leadDays: 21, mechanic: "combo" },
  { key: "ugadi", label: "Ugadi / Gudi Padwa", date: "2026-03-19", leadDays: 21, mechanic: "combo" },
  { key: "eid", label: "Eid al-Fitr", date: "2026-03-21", leadDays: 28, mechanic: "combo" },
  { key: "ipl", label: "IPL season", date: "2026-03-29", leadDays: 14, mechanic: "combo" },
  { key: "onam", label: "Onam", date: "2026-08-26", leadDays: 28, mechanic: "combo" },
  { key: "ganesh", label: "Ganesh Chaturthi", date: "2026-09-14", leadDays: 21, mechanic: "combo" },
  { key: "dussehra", label: "Dussehra", date: "2026-10-20", leadDays: 21, mechanic: "combo" },
  { key: "diwali", label: "Diwali", date: "2026-11-08", leadDays: 35, mechanic: "combo" },
  { key: "christmas", label: "Christmas", date: "2026-12-25", leadDays: 28, mechanic: "combo" },
  { key: "newyear", label: "New Year's Eve", date: "2026-12-31", leadDays: 28, mechanic: "time_window" },
];

// WhatsApp message templates (bilingual). Stubbed BSP now; credential swap later.
export const WHATSAPP_TEMPLATES: { key: string; label: string; en: string; hi: string }[] = [
  { key: "todays_special", label: "Today's special", en: "Hi {name}, today at {biz}: {deal}. Show code {code} at the counter. Reply STOP to opt out.", hi: "Hi {name}, aaj {biz} mein: {deal}. Counter par code {code} dikhaayein. STOP likhein band karne ke liye." },
  { key: "festival", label: "Festival offer", en: "{name}, celebrate {festival} at {biz}: {deal}. Code {code}. Reply STOP to opt out.", hi: "{name}, {festival} {biz} mein manaayein: {deal}. Code {code}. STOP likhein." },
  { key: "winback", label: "Win-back", en: "We miss you at {biz}, {name}! {deal} on your next visit. Code {code}. Reply STOP to opt out.", hi: "{biz} aapko miss karta hai, {name}! Agli visit par {deal}. Code {code}. STOP likhein." },
  { key: "review_request", label: "Review request", en: "Thanks for visiting {biz}, {name}! A quick Google review would mean a lot: {link}", hi: "{biz} aane ke liye shukriya, {name}! Ek chhota Google review bahut maayne rakhta hai: {link}" },
];

// Local food-page influencer directory (sample; a real product would source these).
export const INFLUENCERS: { handle: string; platform: "instagram" | "youtube"; followers: number; engagementRate: number; neighborhood: string; city: string; cuisineTags: string[]; rateBandRupees: number; barterOk: boolean }[] = [
  { handle: "@hyderabadi_foodie", platform: "instagram", followers: 42000, engagementRate: 6.2, neighborhood: "Madhapur", city: "Hyderabad", cuisineTags: ["biryani", "cafe"], rateBandRupees: 8000, barterOk: true },
  { handle: "@cafehopper.hyd", platform: "instagram", followers: 18500, engagementRate: 7.8, neighborhood: "Gachibowli", city: "Hyderabad", cuisineTags: ["cafe", "brunch"], rateBandRupees: 4000, barterOk: true },
  { handle: "@spice.diaries", platform: "instagram", followers: 31000, engagementRate: 5.1, neighborhood: "Jubilee Hills", city: "Hyderabad", cuisineTags: ["fine-dine", "pub"], rateBandRupees: 12000, barterOk: false },
  { handle: "@blr.bites", platform: "instagram", followers: 47000, engagementRate: 4.9, neighborhood: "Indiranagar", city: "Bengaluru", cuisineTags: ["pub", "cafe"], rateBandRupees: 10000, barterOk: false },
  { handle: "@koramangala.eats", platform: "instagram", followers: 22000, engagementRate: 8.3, neighborhood: "Koramangala", city: "Bengaluru", cuisineTags: ["cafe", "dessert"], rateBandRupees: 5000, barterOk: true },
  { handle: "@hsr.foodwalk", platform: "instagram", followers: 13000, engagementRate: 9.1, neighborhood: "HSR Layout", city: "Bengaluru", cuisineTags: ["street", "cafe"], rateBandRupees: 3000, barterOk: true },
];

export const rs = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
