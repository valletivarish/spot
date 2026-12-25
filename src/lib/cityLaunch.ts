/** How a city is doing on Spot, and who its founding members are. Pure, so it's easy to test. */

export const FOUNDING_LIMIT = 100;
/** Below this many people or upcoming plans, a city is still "just starting" and Home says so. */
export const STARTING_PEOPLE = 300;
export const STARTING_PLANS = 6;

export type CityPulse = {
  city: string;
  people: number;
  plansSoon: number;
  /** your place among people who joined here, 1 = first */
  rank: number;
  founding: boolean;
  starting: boolean;
};

export function cityPulse(city: string, people: number, plansSoon: number, rank: number): CityPulse {
  return {
    city,
    people,
    plansSoon,
    rank,
    founding: rank > 0 && rank <= FOUNDING_LIMIT,
    starting: people < STARTING_PEOPLE || plansSoon < STARTING_PLANS,
  };
}

export const inviteText = (city: string, url: string) =>
  `I'm on Spot, for meeting people in ${city || "our city"}: plans, games, groups, new friends. Join me and let's start something: ${url}`;
