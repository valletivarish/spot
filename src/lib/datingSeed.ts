import { HABITS, INTENTS, LANGUAGES, PROFESSIONS, type DatingDetails } from "./datingProfile";
import { hashString } from "./utils";

const JOBS: Record<string, string[]> = {
  software: ["Backend engineer", "Product manager", "Data scientist", "QA lead"],
  doctor: ["Resident doctor", "Dentist", "Physiotherapist", "Pharmacist"],
  engineer: ["Civil engineer", "Mechanical engineer", "Electrical engineer"],
  design: ["Product designer", "Architect", "Illustrator"],
  business: ["Chartered accountant", "Investment analyst", "Sales lead"],
  founder: ["Running a D2C brand", "Building an edtech startup"],
  teacher: ["Maths teacher", "PhD scholar", "Lecturer"],
  law: ["Corporate lawyer", "Legal counsel"],
  media: ["Content strategist", "Journalist", "Brand manager"],
  govt: ["Preparing for civils", "Bank officer"],
  hospitality: ["Chef", "Cafe owner"],
  student: ["Masters student", "Final year B.Tech"],
  other: ["Photographer", "Musician"],
};

/** Plausible, stable demo details for seed people (seeded by their id), so Discover has something to show. */
export function demoDetails(seed: string, gender?: string): DatingDetails {
  const h = (salt: string) => hashString(`${seed}:${salt}`);
  const at = <T,>(list: readonly T[], salt: string) => list[h(salt) % list.length];
  const profession = at(PROFESSIONS.slice(0, 12), "pro").id; // "something else" stays rare
  const langs = new Set(["English", at(["Telugu", "Telugu", "Telugu", "Hindi", "Urdu"], "l1"), at(LANGUAGES, "l2")]);
  return {
    profession,
    jobTitle: at(JOBS[profession], "job"),
    intent: at(INTENTS, "intent").id,
    habits: {
      drink: at(HABITS.drink.options, "drink"),
      smoke: at(["No", "No", "No", "No", "Sometimes"], "smoke"),
      workout: at(HABITS.workout.options, "workout"),
      diet: at(["Vegetarian", "Non-veg", "Non-veg", "Eggetarian", "Vegetarian", "Vegan"], "diet"),
    },
    languages: [...langs],
    heightCm: (gender === "female" ? 152 : 165) + (h("height") % 20),
  };
}
