/** One spelling per number, so "+91 90000 00001" and "9000000001" are the same account. */
export function normalizePhone(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/** The fixed demo code works only off production, or when a demo deploy turns it on. */
export const demoOtp = process.env.NODE_ENV !== "production" || process.env.SPOT_DEMO_OTP === "1";
