// Who can appear in someone's deck, and so who they can like. Discover, likes and "Liked you" all ask here,
// so a like sent by hand can't reach anyone the deck would never have shown.
import { datingStatus } from "./datingAccess";
import { datingAgeOf } from "./dating";
import { cleanFilters, passesFilters, type DatingDetails } from "./datingProfile";
import { latLngOf, roughKm } from "./geo";
import { datingPhotosOf } from "./photos";
import { ageRangeOf, wants } from "./utils";

type Person = {
  _id?: unknown; name?: unknown; gender?: string; seeking?: string; dob?: unknown; age?: unknown; phone?: unknown; avatarSeed?: unknown;
  datingJoinedAt?: unknown; datingOff?: unknown; datingAge?: unknown; datingScope?: unknown; datingPhotoIds?: unknown;
  datingDetails?: unknown; datingFilters?: unknown; closedIds?: unknown; city?: unknown; location?: unknown;
};
const has = (list: unknown, id: string) => Array.isArray(list) && list.map(String).includes(id);

/** Both could still meet: in Dating and not paused, a real name, 18+, not blocked, no ended match. Enough to answer a like they sent. */
export function canAnswer(me: Person, u: Person, hidden: Set<string>): boolean {
  const myId = String(me._id);
  const id = String(u._id);
  return (
    id !== myId &&
    datingStatus(u) === "on" &&
    !hidden.has(id) &&
    !has(me.closedIds, id) &&
    !has(u.closedIds, myId) &&
    typeof u.name === "string" &&
    u.name.trim() !== "" &&
    (datingAgeOf(u) ?? 0) >= 18
  );
}

/** Everything the deck asks for: the above, a real photo, each wants the other, and my own age range, city and filters. */
export function canShow(me: Person, u: Person, hidden: Set<string>): boolean {
  const [lo, hi] = ageRangeOf(me);
  const age = datingAgeOf(u) ?? 0;
  return (
    canAnswer(me, u, hidden) &&
    datingPhotosOf(u).length > 0 &&
    wants(me, u) &&
    wants(u, me) &&
    age >= lo &&
    age <= hi &&
    (me.datingScope !== "city" || !me.city || u.city === me.city) &&
    passesFilters({ details: u.datingDetails as DatingDetails | undefined, km: roughKm(latLngOf(me.location), latLngOf(u.location)) }, cleanFilters(me.datingFilters))
  );
}
