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

/** Seed accounts use 10-digit numbers starting 90 (see scripts/seed.ts); real sign-ups never get touched. */
export const isDemoPhone = (phone: unknown) => typeof phone === "string" && /^90\d{8}$/.test(phone);
