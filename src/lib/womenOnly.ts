export const GENDER_WAIT_DAYS = 30;

/**
 * Why someone can't join or start something women-only, or null when they can. Someone who changed
 * their gender waits 30 days, so switching it in settings for a minute opens nothing.
 */
export function womenOnlyBlock(u: { gender?: unknown; genderChangedAt?: unknown }, now = Date.now()): string | null {
  if (u.gender !== "female") return "This is for women only";
  if (!u.genderChangedAt) return null;
  const opens = +new Date(u.genderChangedAt as Date) + GENDER_WAIT_DAYS * 864e5;
  if (now > opens) return null;
  const day = Number.isNaN(opens) ? "" : ` You can from ${new Date(opens).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}.`;
  return `You changed your gender in the last ${GENDER_WAIT_DAYS} days, so women-only plans and groups aren't open to you yet.${day}`;
}
