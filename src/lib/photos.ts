import { hashString } from "./utils";

// Real portraits until people upload their own: Unsplash photos (Unsplash license) of
// Indian adults, hand-checked so the face is clear and no two ids show the same person.
// Values are Unsplash image ids; crop=faces keeps the face centred in round avatars too.
const MALE_FACES = ["1704722408439-fb23ed6187ea", "1670110531916-41045e83cb0a", "1712425718085-cdd2b2298669", "1729157661483-ed21901ed892", "1637651808680-d054b0744fe8", "1644966486873-39171635ab43", "1782323709687-43675cbddd46", "1761435756843-0ca5f4ff1d59", "1747373354116-671ba01db71b", "1525457136159-8878648a7ad0", "1581581911147-772c259e7eec", "1790575545510-85807524d1c6", "1633115736673-898da33369e5", "1694185749841-b501fc75faa9", "1621960883434-e910537c8052", "1633116180879-9eb29c978e7e", "1680506727554-3ba2d9f99129", "1586790170083-2f9ceadc732d", "1546567850-8a49d669d37a", "1552358155-515e264cb8b8", "1762709412743-3395ed866302", "1534339480783-6816b68be29c", "1609770653328-a4d1dd377970", "1662145349402-f78c521eccb0", "1543084951-1650d1468e2d", "1625327009034-039a65fa3153", "1694125397918-cc7171e2ff9b", "1633931764492-8ecb7742ebc5"];
const FEMALE_FACES = ["1536766768598-e09213fdcf22", "1617297873650-aef8f4e00b9b", "1663560455456-7c2fb0c8cfca", "1689580298851-d4482a124290", "1686829375456-7e2899d63c23", "1761125135357-99cbe52a6271", "1518102439785-01f8b89b00b1", "1771507057202-353aee0a508e", "1725033489648-a819750348eb", "1787072623435-3dcb7754fd75", "1766749365634-0b6852c2a7e4", "1764740185159-7bbfe02caa7a", "1706943262459-3ef6ce03305c", "1624610806209-82a4cbb4339a", "1618245472177-2a74ad3b994a", "1624610260135-8b3504b3ea27", "1628620835051-8f40f48c928d", "1678855904567-d9e73fa2e01d", "1639591903821-9b5e38f97bbd", "1586866628184-e07bda20abaa", "1654764745978-7f5513053d57", "1773899337957-098246c21026", "1629050516563-495e1ded1b9d", "1771507057209-08252afbe9ef"];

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
  const id = list[pinned >= 0 ? pinned : h % list.length];
  return `https://images.unsplash.com/photo-${id}?w=600&h=800&fit=crop&crop=faces&q=80&auto=format`;
}
