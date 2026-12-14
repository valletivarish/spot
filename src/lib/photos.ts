import { hashString } from "./utils";

// AI-generated portraits (ChatGPT), stored in public/img/people. No real people.
// m00..m23 and f00..f07; crop the face into the upper middle so round avatars work too.
const MALE_FACES = Array.from({ length: 24 }, (_, i) => `m${String(i).padStart(2, "0")}`);
const FEMALE_FACES = Array.from({ length: 8 }, (_, i) => `f${String(i).padStart(2, "0")}`);

// The demo people each get their own face, so nobody shares one. Anyone else is hashed
// into the pool. ponytail: hashing can repeat faces once real users sign up; uploads fix that.
const PINNED: Record<string, readonly string[]> = {
  male: ["tarun", "rahul-kumar0", "arjun-reddy0", "vikram-singh0", "karthik-rao0", "rohit-verma0", "aditya-joshi0", "sanjay-gowda0", "varun-shetty0", "akash-patel0", "manish-gupta1", "nikhil-jain1", "suresh-babu1", "gaurav-malhotra1", "harsha-vardhan1", "deepak-nayak1", "vivek-anand1", "rakesh-pillai1", "yash-thakur1", "varish19", "varish97"],
  female: ["priya-sharma0", "sneha-nair0", "ananya-iyer0", "divya-menon0", "meera-krishnan0", "pooja-hegde0", "nisha-pillai0", "kavya-desai0", "riya-kapoor0", "shreya-bose1", "tanvi-shah1", "lakshmi-raghavan1", "ishita-roy1", "aishwarya-rao1", "sakshi-agarwal1", "neha-saxena1", "aparna-kamath1", "sruthi-menon1"],
};

export function portraitFor(seed: string, gender?: string): string {
  const h = hashString(seed);
  const g = gender === "female" || gender === "male" ? gender : h % 2 === 0 ? "female" : "male";
  const list = g === "female" ? FEMALE_FACES : MALE_FACES;
  const pinned = PINNED[g].indexOf(seed);
  const id = list[(pinned >= 0 ? pinned : h) % list.length]; // ponytail: 8 female faces for 18 pinned women, so some repeat
  return `/img/people/${id}.jpg`;
}
