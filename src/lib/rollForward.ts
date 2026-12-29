const WEEK = 7 * 864e5;

/**
 * Move a past start time forward by whole weeks so it lands in the future on the same
 * weekday and clock time, at least `leadMins` from now. Future times are returned as they are.
 */
export function rollForward(start: Date, now: Date, leadMins = 30): Date {
  const floor = now.getTime() + leadMins * 6e4;
  if (start.getTime() >= floor) return start;
  const weeks = Math.ceil((floor - start.getTime()) / WEEK);
  return new Date(start.getTime() + weeks * WEEK);
}

/**
 * The number range seed accounts use (see scripts/seed.ts). Real people can have these numbers too, so this
 * alone never proves an account is a demo: check isDemoSeed(avatarSeed) with it.
 */
export const isDemoPhone = (phone: unknown) => typeof phone === "string" && /^900[01]000\d{3}$/.test(phone);
