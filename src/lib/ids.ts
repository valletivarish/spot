import { ObjectId } from "mongodb";

/**
 * A user, plan or group id from a request in its one true form, or null. ObjectId.isValid also accepts
 * upper case, so comparing the raw text would let "ABC…" slip past a check made against "abc…".
 */
export const cleanId = (x: unknown): string | null => (typeof x === "string" && /^[0-9a-f]{24}$/i.test(x) ? x.toLowerCase() : x instanceof ObjectId ? x.toHexString() : null);
